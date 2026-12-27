// Use two 5.3 application executables, an installed skills root and an unused folder.
import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import {mkdirSync, readFileSync, writeFileSync} from "node:fs";
import {resolve} from "node:path";
import {fileURLToPath} from "node:url";

const [skills, out] = process.argv.slice(2);
const {ANGELO, BLENDER} = process.env;
assert(skills && out && ANGELO && BLENDER, "Set ANGELO and BLENDER and supply skills and output folders");
mkdirSync(out);
const path = name => resolve(out, name);
const builder = fileURLToPath(new URL("./node-handoff.py",import.meta.url));
const audit = resolve(skills, "make-3d/scripts/scene_report.py");
function call(host, name, load, tool, params) {
  const p = spawnSync(host, ["-b","--factory-startup","--disable-autoexec","-t","2","--python-exit-code","2",
    ...(load ? [path(load)] : []),"--python",tool,"--",...params], {cwd:out,encoding:"utf8",timeout:60000});
  if (p.error) throw p.error;
  writeFileSync(path(name+".log"), p.stdout+p.stderr);
  assert.equal(p.status,0,(p.stdout+p.stderr).slice(-800));
}
for (const [label, a, b] of [["angelo-first",ANGELO,BLENDER],["blender-first",BLENDER,ANGELO]]) {
  const src = label+".blend", dst = label+"-edit.blend";
  call(a,label,null,builder,["create",path(src)]);
  call(b,label+"-edit",src,builder,["edit",path(dst)]);
  call(a,label+"-audit",dst,audit,[path(label+".json")]);
  const report = JSON.parse(readFileSync(path(label+".json"),"utf8"));
  const panel = report.objects.find(item=>item.name==="Panel");
  assert.equal(panel.triangles,12);
  assert.deepEqual(panel.max.map((v,i)=>v-panel.min[i]),[3.5,0.25,1]);
  console.log(label,"width 2 -> 3.5, independent reopening passed");
}
