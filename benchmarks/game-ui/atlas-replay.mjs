// Exercise the installed search CLI. Media remains external and is never fetched.
import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import {mkdtempSync, mkdirSync, copyFileSync, readFileSync, writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join, resolve} from "node:path";

const folder=resolve(process.argv[2] ?? "skills/make-game-ui");
const scratch=mkdtempSync(join(tmpdir(),"atlas-replay-"));
function run(args, status=0, root=folder){
  const result=spawnSync(process.execPath,[join(root,"scripts/atlas.mjs"),...args,"--json"],{cwd:scratch,encoding:"utf8"});
  if(result.error)throw result.error;
  assert.equal(result.status,status,JSON.stringify({args,error:result.stderr}));
  return status===2?result.stderr:JSON.parse(result.stdout);
}
const summary=run(["--list"]);
assert.equal(summary.frames,172);
assert.equal(summary.games,162);
assert.equal(Object.keys(summary.topics).length,39);
assert.equal(Object.values(summary.topics).reduce((a,b)=>a+b),summary.frames);
for(const [task,count]of Object.entries(summary.topics)){
  const pages=run(["--task",task,"--limit","12"]);
  assert.equal(pages.length,Math.min(12,count));
  assert(pages.every(row=>row.task===task&&row.observation&&row.exercise&&new URL(row.frame).protocol==="https:"));
}
assert.equal(run(["okami"])[0].game,"Ōkami HD");
assert.equal(run(["The Last of Us"])[0].game,"The Last of Us");
assert.equal(run(["Red Dead Redemption 2"])[0].task,"save");
assert.equal(run(["--task","map","field","survey"])[0].game,"Far Cry 2");
assert.deepEqual(run(["notarealinterfacecase"],1),[]);
for (const args of [["--task"],["--limit","0"],["--limit","13"],["--task","everything"],["--unknown"]])run(args,2);
mkdirSync(join(scratch,"scripts"));
mkdirSync(join(scratch,"references"));
copyFileSync(join(folder,"scripts/atlas.mjs"),join(scratch,"scripts/atlas.mjs"));
run(["--list"],2,scratch);
const atlas=readFileSync(join(folder,"references/atlas.md"),"utf8");
const line=atlas.split("\n").find(row=>row.startsWith("| ["));
writeFileSync(join(scratch,"references/atlas.md"),atlas+"\n"+line+"\n");
assert.match(run(["--list"],2,scratch),/Repeated frame/);
writeFileSync(join(scratch,"receipt.json"),JSON.stringify(summary,null,2)+"\n");
console.log(summary.games+" games, "+summary.frames+" frames, all topics checked. Receipt in "+scratch);
