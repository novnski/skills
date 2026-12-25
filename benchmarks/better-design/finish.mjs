// Real browser regression. Run with a new private output folder. No test dependencies.
// Catch a palette swap passed off as an alternative, an incomplete review, compact overflow,
// stale assets, missing evidence, a changed profile and a failed check hidden by an earlier run.
import assert from "node:assert/strict";
import {mkdirSync,writeFileSync,readFileSync,unlinkSync} from "node:fs";
import {spawnSync} from "node:child_process";
import {join,resolve,dirname} from "node:path";
import {fileURLToPath} from "node:url";
const here=dirname(fileURLToPath(import.meta.url));
const skill=resolve(process.env.DESIGN_SKILL||join(here,"../../skills/better-design"));
const out=resolve(process.argv[2]);
mkdirSync(out);
const results=[];
function run(tool,args,expected=0){
  const r=spawnSync(process.execPath,[join(skill,"scripts",tool+".mjs"),...args],{cwd:out,encoding:"utf8",timeout:150000});
  const log=(r.stdout||"")+(r.stderr||"");
  writeFileSync(join(out,results.length+"-"+tool+".txt"),log);
  assert.equal(r.status,expected,tool+" "+args.join(" ")+" "+(r.error||log.slice(-700)));
  results.push({tool,args,exit:r.status});
  writeFileSync(join(out,"results.json"),JSON.stringify(results,null,2));
  return r.stdout;
}
const file=(name,data)=>writeFileSync(join(out,name),data);
const read=name=>JSON.parse(readFileSync(join(out,name)));
const rule=JSON.stringify({unit:"css-px",selectors:{main:"main"},checks:[{node:"main",field:"width",min:100}]});
file("rules.json",rule);
const html=(color,alternate=false)=>`<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Sounds</title>
<style>body{margin:0;padding:4vw;background:${color};color:white;font:18px system-ui}
main{min-height:145vh;${alternate?"text-align:right;padding-top:48vh":""}}
button{font:inherit;padding:12px}button:focus-visible{outline:3px solid white}</style>
<main><h1>Birds at dawn</h1><button type="button" onclick="this.nextElementSibling.hidden=false">Identify call</button>
<p hidden>Blackbird</p></main><footer>Recorded in May</footer></html>`;
for(const [name,color,alternate] of [["A","#005143"],["B","#38125b"],["C","#005143",true]]){
  mkdirSync(join(out,name)); file(name+"/index.html",html(color,alternate));
  run("look",[name,"--study","--out",name+"-study"]);
  assert.equal(read(name+"-study/report.json").study,true);
}
const pairs=JSON.parse(run("structure",["A-study","B-study","C-study","--out","options.html"]));
const match=b=>pairs.find(p=>p.a==="A-study"&&p.b===b&&p.width==="desktop"&&p.stage==="opening");
assert.equal(match("B-study").samePlacement,true);
assert.equal(match("C-study").samePlacement,false);
const build=["A","--out","final","--components","rules.json"];
const verify=[...build,"--verify"];
const attempt=()=>join("final",read("final/finish.json").run);
run("finish",["A","--out","A/review"],2);
run("finish",["A","--out","A-study","--verify"],2);
run("finish",build);
run("finish",verify);
run("finish",[...verify,"--motion"],2);
assert.equal(read(join(attempt(),"report.json")).compact.width,320);
file("rules.json",rule.replace("100","125"));
run("finish",verify,2);
file("rules.json",rule);
file("A/new.js","// later change");run("finish",verify,2);unlinkSync(join(out,"A/new.js"));
run("finish",verify);
unlinkSync(join(out,attempt(),"phone.png"));run("finish",verify,2);
file("A/index.html",html("#005143").replace("</style>","@media(max-width:340px){main{width:420px}}</style>"));
run("finish",build,1);
assert.ok(read(join(attempt(),"report.json")).compact.overflowBy>0);
run("finish",verify,1);
file("A/index.html",html("#005143"));
run("finish",build);
run("finish",verify);
console.log("Verified study comparison, source and browser checks, compact failure, correction and freshness.");
