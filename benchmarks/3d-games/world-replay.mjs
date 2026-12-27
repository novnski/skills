// Run with a fresh output directory and installed skill packages. No live application connection.
import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import {existsSync, mkdirSync, readFileSync, writeFileSync} from "node:fs";
import {resolve, join} from "node:path";

const [skills, output] = process.argv.slice(2);
assert(skills && output && process.env.DCC, "Set DCC and pass the installed skills root and a new evidence directory");
const folder = resolve(output);
mkdirSync(folder);
const file = name => join(folder, name);
const json = name => JSON.parse(readFileSync(file(name), "utf8"));
function write(name, data) { writeFileSync(file(name), JSON.stringify(data, null, 2)); }
function run(name, script, args, load = null, rejection = null) {
  const command = ["-b", "--factory-startup", "--disable-autoexec", "-t", "2", "--python-exit-code", "2"];
  if (load) command.push(file(load));
  command.push("--python", resolve(skills, script), "--", ...args.map(file));
  const r = spawnSync(process.env.DCC, command, {encoding:"utf8", cwd:folder, timeout:90000});
  if (r.error) throw r.error;
  writeFileSync(file(name+".log"), r.stdout + r.stderr);
  assert.equal(r.status, rejection ? 2 : 0, name+"\n"+(r.stdout+r.stderr).slice(-800));
  if (rejection) {
    assert.match(r.stdout+r.stderr, rejection, "Unexpected failure for "+name);
    assert(!existsSync(file(args.at(-1))), "Rejected input produced a scene");
  }
}
const mapTool = "natural-environments/scripts/local_map.py";
const poseTool = "reconstruct-3d/scripts/cameras.py";
const audit = "make-3d/scripts/scene_report.py";
const feature = (id, type, coordinates, properties={}) => ({
  id, properties, type:"Feature", geometry:{type, coordinates}
});
// At (0°,0°), .001° east is 111.31949 m, .001° north is 110.57428 m.
// Deliberately clockwise ring. Winding must be corrected before capping.
const ring = [[0,0],[0,.001],[.001,.001],[.001,0],[0,0]];
const map = {type:"FeatureCollection", origin:[0,0,0], features:[
  feature("hall","Polygon",[ring],{base_m:3,height_m:8}),
  feature("path","LineString",[[0,0,0],[.001,0,0],[.001,.001,0]]),
  feature("mast","Point",[0,0,12])
]};
write("map.json",map);
run("map",mapTool,["map.json","district.blend"]);
run("read-map",audit,["district.json"],"district.blend");
const district = json("district.json");
const hall = district.objects.find(o=>o.name==="hall");
assert.equal(hall.vertices,8);
assert.equal(hall.triangles,12);
assert.equal(hall.boundaryEdges,0);
assert.equal(hall.nonManifoldEdges,0);
const near=(a,b)=>assert(Math.abs(a-b)<0.002, a+" vs "+b);
[111.31949,110.57428,11].forEach((n,i)=>near(hall.max[i],n));
near(hall.min[2],3);
near(district.objects.find(o=>o.name==="mast").location[2],12);
assert.equal(district.objects.find(o=>o.name==="path").edges,2);
run("loaded-project",mapTool,["map.json","refuse.blend"],"district.blend",/ValueError: Start a fresh background/);
const cases = {
  courtyard: [[feature("void","Polygon",[ring,ring],{base_m:0,height_m:8})],/ValueError: .*interior rings/],
  crossing: [[feature("bow","Polygon",[[ring[0],ring[2],ring[1],ring[3],ring[0]]],{base_m:0,height_m:2})],/ValueError: Self-intersecting/],
  repeated: [[map.features[0],map.features[0]],/ValueError: .*unique feature IDs/],
  far: [[feature("far","Point",[1,0,0])],/ValueError: Split sites beyond/]
};
for (const [name,[features,reason]] of Object.entries(cases)) {
  write(name+".json",{...map,features});
  run(name,mapTool,[name+".json",name+".blend"],null,reason);
}
// OpenCV world-to-camera. The second eye moves right and looks along world +X.
const rig={size:[800,600], metresPerUnit:2, tolerancePx:0.05,
  points:{A:[2,0,4],B:[2,1,4]},
  cameras:[
    {name:"front",f:400,cx:390,cy:310,worldToCamera:[[1,0,0,0],[0,1,0,0],[0,0,1,0]],
      observations:{A:[590,310],B:[590,410]}},
    {name:"side",f:300,cx:400,cy:300,worldToCamera:[[0,0,-1,4],[0,1,0,0],[1,0,0,-0.5]],
      observations:{A:[400,300],B:[400,500]}}
  ]
};
write("rig.json",rig);
run("rig",poseTool,["rig.json","rig.blend"]);
run("read-rig",audit,["rig-report.json"],"rig.blend");
const readback = json("rig-report.json");
const side = readback.objects.find(o=>o.name==="side");
assert.equal(side.type,"CAMERA");
[1,0,8].forEach((n,i)=>near(side.location[i],n));
assert.equal(readback.objects.filter(o=>o.type==="CAMERA").length,2);
const rejectRig = {"bad-pixel":/ValueError: side\/B misses by/, behind:/ValueError: front\/A behind/, reflection:/ValueError: Expected a proper rotation/};
for (const [name,reason] of Object.entries(rejectRig)) {
  const bad=JSON.parse(JSON.stringify(rig));
  if (name==="bad-pixel") bad.cameras[1].observations.B[1]+=5;
  if (name==="behind") bad.points.A[2]=-4;
  if (name==="reflection") bad.cameras[0].worldToCamera[0][0]=-1;
  write(name+".json",bad);
  run(name,poseTool,[name+".json",name+".blend"],null,reason);
}
write("result.json",{version:district.version, map:hall.max, camera:side.location, rejected:8});
console.log(json("result.json"));
