import { readFileSync } from "node:fs";

function expect(ok, why) { if (!ok) throw Error(why); }
const valid = name=>typeof name==="string" && name.trim().length;
const color = (v,n)=>Array.isArray(v) && v.length===n && v.every(x=>Number.isFinite(x) && x>=0 && x<=1);
function audit({ frames, bypasses = [], edges = [], tolerance = 0 }) {
  expect(Array.isArray(frames) && frames.length && Array.isArray(edges) && Array.isArray(bypasses), "Missing pass trace");
  expect(Number.isFinite(tolerance) && tolerance>=0 && tolerance<=1,"Expected an edge tolerance in [0,1]");
  const issues=[],unknown=[], flags=[], names=new Set();
  let last;
  for(const f of frames){
    const {id,width,height,source,passes,presented,transforms}=f;
    expect(valid(id) && !names.has(id) && valid(source) && Array.isArray(passes) &&
      [width,height].every(n=>Number.isSafeInteger(n)&&n>0),"Invalid frame");
    names.add(id);
    let changed=!last || !!f.cut || !!f.resetHistory || width!==last.width || height!==last.height;
    let input=source;
    const seen=new Set();
    for (const [index,pass] of passes.entries()){
      expect([pass.id,pass.input,pass.output].every(valid) && !seen.has(pass.id),"Name each pass and buffer uniquely");
      seen.add(pass.id);
      changed ||= pass.id!==last?.passes[index]?.id;
      if (pass.input!==input)issues.push({id,pass:pass.id,reason:"Wrong upstream texture"});
      if (pass.input===pass.output || pass.output===source)issues.push({id,pass:pass.id,reason:"Read/write alias"});
      if (pass.temporal && changed){
        if (typeof pass.cleared!=="boolean")unknown.push({id,pass:pass.id,reason:"Missing history evidence"});
        else if (!pass.cleared)issues.push({id,pass:pass.id,reason:"History survived discontinuity"});
      }
      input=pass.output;
    }
    if (!valid(presented) || !Number.isSafeInteger(transforms))unknown.push({id,reason:"Missing presentation observations"});
    else if (presented!==input || transforms!==1)issues.push({id,reason:"Wrong image or display transform count"});
    last=f;
  }
  for(const row of bypasses){
    expect(valid(row.pass) && valid(row.controlScope) && valid(row.bypassScope),"Missing comparison scope");
    if (row.controlScope!==row.bypassScope || !valid(row.fullHash) || !valid(row.bypassHash)) {
      unknown.push({pass:row.pass,reason:"Compare matched captures with hashes"});
    } else if (row.fullHash===row.bypassHash) flags.push({pass:row.pass,reason:"No byte difference. Inspect contribution"});
  }
  for (const edge of edges) {
    const {id,rgba,black,white,alpha}=edge;
    expect(valid(id) && color(rgba,4) && color(black,3) && color(white,3) &&
      ["straight","premultiplied"].includes(alpha),"Unknown or incomplete edge test");
    const a=rgba[3];
    const delta=Math.max(...black.flatMap((v,i)=>{
      const base=rgba[i]*(alpha==="straight"?a:1);
      return [Math.abs(base-v),Math.abs(base+1-a-white[i])];
    }));
    if (delta>tolerance) issues.push({id,delta,reason:"Unexpected compositing over black or white"});
  }
  return {frames:frames.length,bypasses:bypasses.length,edges:edges.length,issues,unknown,flags,
    status:unknown.length?"UNVERIFIED":issues.length?"FAIL":flags.length?"REVIEW":"PASS"};
}
try {
  const result=audit(JSON.parse(readFileSync(process.argv[2],"utf8")));
  console.log(JSON.stringify(result,null,2));
  process.exitCode=result.unknown.length?2:Number(!!result.issues.length);
} catch(e){console.error("Unverified:",e.message);process.exitCode=2;}
