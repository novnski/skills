// End-to-end calibration through a real Cycles render and the two installed tools.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

assert(process.argv.length === 3, "Usage: node light-replay.mjs <fresh project>");
const root = resolve(process.argv[2]);
const here = fileURLToPath(new URL(".", import.meta.url));
const installed = join(root,".agents/skills");
const study = join(installed,"make-3d/scripts/light_study.py");
const {compareViews} = await import(pathToFileURL(join(installed,"real-time-rendering/scripts/view-pair.mjs")));
const hash = file => createHash("sha256").update(readFileSync(file)).digest("hex");
const scene = join(root,"kiln.blend");
assert(existsSync(study) && !existsSync(scene), "Install both skills in a fresh project");

function render(name, args, expected=0) {
  const p = spawnSync(process.env.DCC || "blender", [
    "-b","--factory-startup","--disable-autoexec","-t","2","--python-exit-code","2",...args
  ], {cwd:root, encoding:"utf8", timeout:120000});
  if (p.error) throw p.error;
  const output = p.stdout + p.stderr;
  writeFileSync(join(root,name+".log"),output);
  assert.equal(p.status,expected,name+"\n"+output.slice(-1000));
  console.log(name, "expected exit", expected);
  return output;
}

render("build-room",["--python",join(here,"light-room.py"),"--",root]);
const original = hash(scene);
const capture = run => ["--python",study,"--",join(root,run),"--camera","Entry","--percent","100","--samples","48"];
render("indirect-on",[scene,...capture("indirect-on")]);
render("indirect-off",[scene,"--python-expr","import bpy; bpy.context.scene.cycles.diffuse_bounces=0",...capture("indirect-off")]);
assert.match(render("reuse-output",[scene,...capture("indirect-on")],2),/FileExistsError/);
assert.equal(hash(scene),original);
render("read-light",["--python",join(here,"light-readback.py"),"--",root]);

function observed(run, pass) {
  const dir = join(root,run);
  const m = JSON.parse(readFileSync(join(dir,"study.json"),"utf8"));
  assert.equal(m.sourceSHA256,original);
  for (const [file,digest] of Object.entries(m.files)) assert.equal(hash(join(dir,file)),digest);
  const raw = readFileSync(join(dir,pass+".f32"));
  const pixels = new Float32Array(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength));
  return {
    width:m.size[0], height:m.size[1], pixels, origin:"bottom-left", space:"scene-linear",
    controls:{
      build:original, backend:m.engine+" "+m.version, pass, exposureEV:m.exposureEV,
      eye:m.worldMatrix.slice(0,3).map(row=>row[3]),
      orientation:m.worldMatrix.slice(0,3).flatMap(row=>row.slice(0,3)),
      projection:[m.lensMM,...m.sensorMM,...m.shift,...m.clip], transform:m.transform,
      tick:m.frame, seed:m.seed, samples:m.samples, diffuseBounces:m.diffuseBounces
    }
  };
}

// Interior patches avoid the silhouettes, skylight and edge of the cast shadow.
const options = {vary:"diffuseBounces", regions:{shade:[296,155,16,16], sun:[473,209,12,16]}, tolerance:.001};
const a=observed("indirect-off","full"), b=observed("indirect-on","full");
const full=compareViews(a,b,options);
const direct=compareViews(observed("indirect-off","direct"),observed("indirect-on","direct"),options);
for (const patch of Object.values(direct.measurements)) assert(patch.meanAbsolute < .001);
const [red,green,blue]=full.measurements.shade.meanDeltaRGB;
assert(red > .04 && red > 1.25*Math.max(green,blue), "Expected red spill on neutral wall");
assert.throws(()=>compareViews(a,{...b,controls:{...b.controls,exposureEV:1}},options),/exposureEV/);
writeFileSync(join(root,"light-check.json"),JSON.stringify({full,direct},null,2));
console.log("Measured change on the shaded wall",full.measurements.shade.meanDeltaRGB);
