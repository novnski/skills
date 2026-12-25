// Compare trusted, already captured evidence. No browser, model call or page mutation.
// node changes.mjs manifest.json
import { readFileSync, realpathSync, statSync } from "node:fs";
import { dirname, isAbsolute, relative, resolve, sep } from "node:path";
import { createHash } from "node:crypto";
import { decodePng } from "./palette.mjs";

const check = (ok, message) => { if (!ok) throw Error(message); };
const nonempty = v => typeof v === "string" && v.trim().length > 0;
const linear = Array.from({length:256},(_,i)=>{
  const x = i/255;
  return x<=.04045 ? x/12.92 : ((x+.055)/1.055)**2.4;
});
function light({data,bpp},index) {
  const i=index*bpp;
  check(bpp!==4 || data[i+3]===255,"Flatten color samples on the actual background");
  return .2126*linear[data[i]]+.7152*linear[data[i+1]]+.0722*linear[data[i+2]];
}
function match(a,b) { check(a.width===b.width && a.height===b.height,"Unmatched capture sizes"); }

function contrast(job, load) {
  check(Array.isArray(job.frames) && job.frames.length>=2 &&
    Number.isFinite(job.minimum) && job.minimum>=1 && job.minimum<=21,"Need ordered matched frames and a ratio");
  let prior=-Infinity;
  const frames=job.frames.map(frame=>{
    const {t} = frame;
    check(Number.isFinite(t) && t>=0 && t>prior,"Frame times must increase");
    prior=t;
    const ink=load(frame.shown), paper=load(frame.ground), mask=load(frame.mask);
    match(ink,paper);match(ink,mask);
    let sampled=0, weak=0, worst=null;
    for(let i=0;i<ink.width*ink.height;i++){
      const j=i*mask.bpp;
      if ((mask.bpp===4 && mask.data[j+3]<250) || Math.min(mask.data[j],mask.data[j+1],mask.data[j+2])<250) continue;
      const a=light(ink,i), b=light(paper,i);
      const ratio=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);
      sampled++;
      if(ratio<job.minimum)weak++;
      if(!worst || ratio<worst.ratio)worst={x:i%ink.width,y:Math.floor(i/ink.width),ratio};
    }
    return {t,sampled,weak,worst,status:!sampled?"UNVERIFIED":weak?"REVIEW":"CLEAR"};
  });
  return {mode:"contrast",firstWeakMs:frames.find(f=>f.weak)?.t??null,frames,
    status:frames.some(f=>!f.sampled)?"UNVERIFIED":frames.some(f=>f.weak)?"REVIEW":"CLEAR"};
}

// Group adjacent changed rows. Coordinates refer to the observed device pixels.
function bands(reference, actual, threshold) {
  match(reference,actual);
  const {width,height}=reference;
  const regions=[];
  let changed=0, active=null;
  for(let y=0;y<height;y++){
    let left=width, right=-1;
    for(let x=0;x<width;x++){
      const i=y*width+x, a=i*reference.bpp, b=i*actual.bpp;
      let delta=0;
      for(let c=0;c<4;c++){
        const v=c===3 && reference.bpp===3 ? 255 : reference.data[a+c];
        const w=c===3 && actual.bpp===3 ? 255 : actual.data[b+c];
        delta=Math.max(delta,Math.abs(v-w));
      }
      if(delta<=threshold)continue;
      left=Math.min(left,x);right=x;changed++;
    }
    if(right<0){active=null;continue;}
    if(!active){active={top:y,bottom:y,left,right};regions.push(active);}
    active.bottom=y;
    active.left=Math.min(left,active.left);
    active.right=Math.max(right,active.right);
  }
  return {changedPixels:changed,firstRow:regions[0]?.top??null,regionCount:regions.length,regions:regions.slice(0,16)};
}

function progress(job,load) {
  const {attempts,reference,threshold=0}=job;
  check(nonempty(job.scope) && Array.isArray(attempts) && attempts.length>=2,"Need a scope and at least two attempts");
  check(Number.isInteger(threshold) && threshold>=0 && threshold<=255,"Invalid byte tolerance");
  const referenceImage=reference ? load(reference) : null;
  const seen=new Set();
  let previous;
  const rounds=attempts.map(row=>{
    check(row.scope===job.scope && nonempty(row.id) && !seen.has(row.id),"Different scopes or repeated attempts");
    seen.add(row.id);
    check(Array.isArray(row.open) && row.open.every(nonempty) && new Set(row.open).size===row.open.length,
      "List unresolved issue IDs explicitly, including an empty list when clear");
    const observed = load(row.capture);
    const diff=referenceImage ? bands(referenceImage,observed,threshold) : null;
    const now=new Set(row.open);
    const added=previous ? row.open.filter(k=>!previous.open.has(k)) : [];
    const resolved=previous ? [...previous.open].filter(k=>!now.has(k)) : [];
    const persistent=previous ? row.open.filter(k=>previous.open.has(k)) : [];
    const stalled=!!previous && persistent.length>0 && !resolved.length &&
      (!diff || diff.changedPixels>=previous.diff.changedPixels);
    previous={open:now,diff};
    return {id:row.id,hash:observed.hash,open:row.open,added,resolved,persistent,stalled,diff};
  });
  return {mode:"progress",scope:job.scope,referenceHash:referenceImage?.hash,rounds,
    status:rounds.at(-1).open.length || rounds.at(-1).diff?.changedPixels ? "REVIEW":"CLEAR"};
}

function inspect(file) {
  const base=dirname(realpathSync(file));
  const spec=JSON.parse(readFileSync(file,"utf8"));
  let size;
  function load(name) {
    check(nonempty(name) && !isAbsolute(name),"Use relative PNG paths");
    const location=realpathSync(resolve(base,name)), rel=relative(base,location);
    check(rel.split(sep)[0]!==".." && !isAbsolute(rel) && statSync(location).isFile(),"Missing local capture");
    const data=decodePng(location);
    if(size)match(size,data);
    size={width:data.width,height:data.height};
    data.hash=createHash("sha256").update(readFileSync(location)).digest("hex");
    return data;
  }
  if (spec.mode==="contrast")return contrast(spec,load);
  if (spec.mode==="progress")return progress(spec,load);
  throw Error("Use contrast or progress");
}
try {
  if(process.argv.length!==3)throw Error("Use node changes.mjs manifest.json");
  const report=inspect(process.argv[2]);
  console.log(JSON.stringify(report,null,2));
  process.exitCode=report.status==="UNVERIFIED"?2:0;
} catch(e) {console.error("Unverified:",e.message);process.exitCode=2;}
