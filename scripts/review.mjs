// Offline evaluator for supplied records only. It never launches a builder or reads model histories.
// node scripts/review.mjs /path/to/private/records.json
import { readFileSync, realpathSync, statSync, createReadStream } from "node:fs";
import { dirname, isAbsolute, relative, resolve, sep } from "node:path";
import { createHash } from "node:crypto";

function need(ok, reason) { if (!ok) throw Error(reason); }
const text = s => typeof s === "string" && s.trim();
const clean = s => s.trim().toLowerCase().replace(/\s+/g," ");
const receipt = new Map();
async function digest(root,file) {
  need(text(file) && !isAbsolute(file),"Name a relative evidence file");
  const full=realpathSync(resolve(root,file)), rel=relative(root,full);
  need(!isAbsolute(rel) && rel.split(sep)[0]!=="..","Evidence outside review folder");
  if (!receipt.has(full)) {
    const info=statSync(full);
    need(info.isFile() && info.size>0,"Empty or invalid evidence");
    const hash=createHash("sha256");
    for await (const part of createReadStream(full)) hash.update(part);
    receipt.set(full,hash.digest("hex"));
  }
  return receipt.get(full);
}

const controls=["task","prompt","assets","model","effort","cli","permissions","startState","capture"];
const choices=["representation","firstAction","motif","type","color"];
async function inspect(file) {
  const root=dirname(realpathSync(file));
  const {entries,pairs=[]}=JSON.parse(readFileSync(file,"utf8"));
  need(Array.isArray(entries) && entries.length && Array.isArray(pairs),"Expected entries and optional pairs");
  const byId=new Map(), repeated=new Map(), results=[], missing=[];
  for(const row of entries) {
    const {id,condition,skills,taskResult,visual,cost,decisions={},fixed=[]}=row;
    need(text(id) && !byId.has(id) && text(condition),"Missing or duplicate entry ID or condition");
    need(controls.every(k=>text(row[k])),"Missing experimental controls for "+id);
    need(["prompt","assets"].every(k=>/^[a-f0-9]{64}$/i.test(row[k])),"Use SHA-256 for the brief and asset manifest");
    need(Array.isArray(fixed) && fixed.every(k=>choices.includes(k)) &&
      decisions && typeof decisions==="object" && Object.keys(decisions).every(k=>choices.includes(k)),"Invalid decision fields");
    const status=taskResult?.status??"unverified";
    need(["pass","fail","unverified"].includes(status),"Invalid task status");
    const test=taskResult?.evidence ? await digest(root,taskResult.evidence) : null;
    need(status==="unverified" || test,"Task conclusion needs evidence");
    if(status==="unverified")missing.push({id,field:"taskResult"});
    const assessment=visual?.assessment??"unreviewed";
    need(["self","single","independent","unreviewed"].includes(assessment),"Unknown visual review type");
    let review=null;
    if (assessment!=="unreviewed") {
      need(text(visual.observation),"Supply an observation for "+id);
      review={assessment,observation:visual.observation,hash:await digest(root,visual.evidence)};
    } else missing.push({id,field:"visual"});
    if (cost!=null)need(typeof cost==="object" && !Array.isArray(cost) && Object.entries(cost).every(([k,v])=>
      ["seconds","input","cached","output"].includes(k) && Number.isFinite(v) && v>=0),"Bad cost fields");
    const uptake=[];
    need(Array.isArray(skills),"List skills, including an empty array for a control");
    const named=new Set();
    for (const s of skills) {
      need(text(s.name) && !named.has(s.name) && typeof s.available==="boolean","Invalid skill observation");
      named.add(s.name);
      const read=s.readEvidence ? await digest(root,s.readEvidence) : null;
      const used=s.useEvidence ? await digest(root,s.useEvidence) : null;
      need(!used || text(s.contribution),"Describe the observed contribution");
      need(s.available || !(read||used),"Check which version was actually available");
      uptake.push({name:s.name,available:s.available,readHash:read,useHash:used,
        contribution:used?s.contribution:null});
    }
    for(const [axis,value] of Object.entries(decisions)) {
      if (fixed.includes(axis) || value==null)continue;
      need(text(value),"Empty decision value");
      const key=JSON.stringify([axis,clean(value)]);
      if(!repeated.has(key))repeated.set(key,[]);
      repeated.get(key).push(id);
    }
    byId.set(id,row);
    results.push({id,condition,status,taskEvidence:test,visual:review,cost:cost??null,uptake});
  }
  const comparisons=pairs.map(pair=>{
    need(Array.isArray(pair) && pair.length===2 && pair[0]!==pair[1],"Specify two different entry IDs");
    const [a,b]=pair.map(id=>byId.get(id));
    need(a&&b,"Unknown comparison entry");
    const changed=controls.filter(k=>a[k]!==b[k]);
    return {pair,matched:!changed.length,changed,conditions:[a.condition,b.condition],
      task:[a.taskResult?.status??"unverified",b.taskResult?.status??"unverified"]};
  });
  const reviewChoices=[...repeated].filter(([,group])=>group.length>1).map(([key,ids])=>{
    const [axis,choice]=JSON.parse(key);
    return {axis,choice,ids,tasks:[...new Set(ids.map(id=>byId.get(id).task))]};
  });
  return {entries:results,comparisons,reviewChoices,missing,evidenceFiles:receipt.size};
}

try {
  if (process.argv.length!==3) throw Error("Use node scripts/review.mjs records.json");
  const result=await inspect(process.argv[2]);
  console.log(JSON.stringify(result,null,2));
  process.exitCode=result.missing.length ? 2 : 0;
} catch(error) {
  console.error("Unverified:",error.message);
  process.exitCode=2;
}
