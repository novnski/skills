// Consolidate actual rendered passes. Run on a fresh Soundings output folder
// after --replay DIRECTORY --measure. The report never contains game images.
import {spawnSync} from "node:child_process";
import {readFileSync,readdirSync,writeFileSync} from "node:fs";
import {resolve,join} from "node:path";
import {fileURLToPath} from "node:url";
import {createHash} from "node:crypto";
import assert from "node:assert/strict";

const [root,output,skill] = process.argv.slice(2);
if (!output) throw Error("Usage: node inspect.mjs OUTPUT_ROOT NEW_REPORT.json [INSTALLED_SKILL]");
const reader=skill ? resolve(skill,"scripts/contrast.mjs") :
  fileURLToPath(new URL("../../skills/make-game-ui/scripts/contrast.mjs",import.meta.url));
const digest = file=>createHash("sha256").update(readFileSync(file)).digest("hex");
const names = readdirSync(root).filter(n=>/^\d+x\d+$/.test(n)).sort();
assert(names.length,"Expected a resolution folder such as 960x600");
const report={threshold:4.5,tool:digest(reader),views:{}};
let failed=false;
for (const name of names) {
  const folder=join(root,name);
  const receipt=JSON.parse(readFileSync(join(folder,"receipt.json"),"utf8"));
  assert.equal(receipt.size.join("x"),name,"Viewport differs from target");
  assert.deepEqual(receipt.failures,[]);
  assert(receipt.checks.length && receipt.checks.every(c=>c.pass));
  assert.equal(new Set(receipt.frames.map(f=>f.frame)).size,17,"Expected complete replay with --measure");
  const view=report.views[name]={engine:receipt.engine,checks:receipt.checks.length,frames:[]};
  const regions=new Set();
  let worst=null, weak=0, empty=0, samples=0, labels=0;
  for (const state of receipt.frames) {
    const id=state.frame;
    assert(/^[a-z0-9-]+$/.test(id));
    const args=[reader,id+".png",id+".backing.png",id+".mask.png","--regions",id+".regions.json",
      "--min",String(report.threshold)];
    const run=spawnSync(process.execPath,args,{cwd:folder,encoding:"utf8",timeout:30000});
    if(run.error)throw run.error;
    assert([0,1].includes(run.status),id+" "+run.stderr);
    const r=JSON.parse(run.stdout);
    assert.equal(r.width+"x"+r.height,name);
    assert.deepEqual(r.readings.map(x=>x.name).sort(),Object.keys(state.text).sort());
    if(id==="01-chart")assert.equal(state.text.heading?.[0],"Bell Head");
    if(id==="02-radio")assert.equal(state.text.title?.[0],"Distress calls");
    if(!r.pass)failed=true;
    for (const entry of r.readings) {
      labels++;
      regions.add(entry.name);
      samples+=entry.samples;
      weak+=entry.below;
      if (!entry.samples) empty++;
      else if (!worst || entry.min<worst.min) worst={frame:id,...entry};
    }
    view.frames.push({frame:id,sha256:digest(join(folder,id+".png")),readings:r.readings});
  }
  view.summary={frames:view.frames.length,labels,distinctNames:regions.size,samples,weak,empty,worst};
  console.log(name,JSON.stringify(view.summary));
}
writeFileSync(output,JSON.stringify(report,null,2)+"\n",{flag:"wx"});
if(failed)process.exitCode=1;
