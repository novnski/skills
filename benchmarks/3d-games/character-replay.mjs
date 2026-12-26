// Run the installed Blender helpers in separate background processes.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

assert(process.argv.length===3, "Usage: node character-replay.mjs <fresh project>");
const src=fileURLToPath(new URL(".",import.meta.url));
const dest=resolve(process.argv[2],"character-checks");
const installed=resolve(process.argv[2],".agents/skills");
const skin=join(installed,"make-characters/scripts/check_skin.py");
const contact=join(installed,"character-motion/scripts/contact_track.py");
const path=name=>join(dest,name);
const read=name=>JSON.parse(readFileSync(path(name+".json"),"utf8"));
assert(existsSync(skin) && existsSync(contact),"Install both character skills first");
mkdirSync(dest);
function run(name, args, expected=0) {
  const p=spawnSync(process.env.DCC || "blender", [
    "-b","--factory-startup","--disable-autoexec","-t","2","--python-exit-code","2",...args
  ],{cwd:dest,encoding:"utf8",timeout:60000});
  if(p.error)throw p.error;
  const output=p.stdout+p.stderr;
  writeFileSync(path(name+".log"),output);
  assert.equal(p.status,expected,name+"\n"+output.slice(-1200));
  console.log(name,"expected exit",expected);
  return output;
}
function audit(label, file, script, plan, expected=0, setup=[]) {
  const spec=path(label+"-plan.json");
  writeFileSync(spec,JSON.stringify(plan,null,2));
  return run(label,[path(file),...setup,"--python",script,"--",spec,path(label+".json")],expected);
}

const rig=join(src,"rig.py");
run("author",["--python",rig,"--","build",dest]);
run("import",["--python",rig,"--","reopen",dest]);
const plan={armature:"Armature",root:"Root",bones:["Forearm"],meshes:["Sleeve"],maxInfluences:4,
  weightTolerance:.001,morphs:[{mesh:"Eye",key:"Blink",tolerance:.01,samples:[[0,0],[6,1],[12,0]]}]};
for (const [label,source] of [["bind","motion.blend"],["retained","reimport.blend"]]) {
  audit(label,source,skin,plan);
  const report=read(label);
  assert(report.pass && report.skins.Sleeve.peakInfluences===1);
  const heights=report.tracks[0].samples.map(s=>s.boundsM[2][1]-s.boundsM[2][0]);
  assert(heights.length===3 && heights.every((v,i)=>Math.abs(v-[.08,.005,.08][i])<.0001));
}
audit("orphan","motion.blend",skin,plan,2,["--python-expr",
  "import bpy; bpy.data.objects['Sleeve'].vertex_groups['Forearm'].remove([0])"]);
assert.equal(read("orphan").skins.Sleeve.issues.unweighted,1);
audit("frozen","motion.blend",skin,plan,2,["--python-expr",
  "import bpy; keys=bpy.data.objects['Eye'].data.shape_keys; keys.animation_data_clear(); keys.key_blocks['Blink'].value=0"]);
assert.deepEqual(read("frozen").tracks[0].samples.filter(s=>!s.matches).map(s=>s.frame),[6]);
audit("muted","motion.blend",skin,plan,2,["--python-expr",
  "import bpy; bpy.data.objects['Eye'].data.shape_keys.key_blocks['Blink'].mute=True"]);
assert(read("muted").tracks[0].samples.every(s=>s.muted && !s.matches));
assert.match(audit("viewport-only","motion.blend",skin,plan,2,["--python-expr",
  "import bpy; next(m for m in bpy.data.objects['Sleeve'].modifiers if m.type=='ARMATURE').show_render=False"]),
  /in viewport and render/);
assert(!existsSync(path("viewport-only.json")));
audit("root","motion.blend",skin,{...plan,root:"Other"},2);
assert.deepEqual(read("root").issues,["Root hierarchy mismatch"]);

run("handles",["--python",join(src,"grip.py"),"--",dest]);
const windows=kind=>[32,48].map(size=>({id:"pad"+size,marker:kind+size,target:"Seat"+size,
  start:4,end:10,maxSlipM:.003,maxOffsetM:.005,maxGapM:.002}));
audit("seated","grip.blend",contact,{windows:windows("Pad")});
const good=read("seated");
assert(good.pass && Object.keys(good.contacts).length===2);
for (const record of Object.values(good.contacts)) {
  assert.equal(record.samples.length,7);
  assert(record.samples.flatMap(row=>row.slice(1)).every(v=>Math.abs(v)<1e-6));
}
for(const [kind,quantity,frame,metres] of [["Drift","slip",7,.008],["Offset","offset",null,.006],["Sink","gap",8,-.004]]){
  audit(kind,"grip.blend",contact,{windows:windows(kind)},2);
  for(const c of Object.values(read(kind).contacts)) {
    const peak=c.peaks[quantity];
    assert(!peak.pass && Math.abs(peak.metres-metres)<1e-6);
    if(frame)assert.equal(peak.frame,frame);
    if(kind==="Offset")assert(c.peaks.slip.pass);
  }
}
const missing=windows("Missing");
assert.match(audit("missing","grip.blend",contact,{windows:missing},2),/different marker and target/);
assert(!existsSync(path("missing.json")));
for(const [label,edit,message] of [
  ["degenerate","bpy.data.objects['Seat32'].scale.z=0",/target axes/],
  ["sheared","bpy.data.objects['Rail32'].scale.x=2; bpy.data.objects['Seat32'].rotation_euler.z=.5",/target axes/],
  ["unitless","bpy.context.scene.unit_settings.system='NONE'",/Confirm units/]
]){
  assert.match(audit(label,"grip.blend",contact,{windows:windows("Pad")},2,
    ["--python-expr","import bpy; "+edit]),message);
  assert(!existsSync(path(label+".json")));
}
