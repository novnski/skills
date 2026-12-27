// Original kinetic indicator. Both the GLB and the compact numeric sidecar
// are derived from this one description, quantized at the same boundary.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createHash } from "node:crypto";

const dir = process.argv[2];
if (!dir) throw new Error("Provide a fresh directory for mobile.glb and mobile.json");
mkdirSync(dir, { recursive: true });
const write = (name, bytes) => writeFileSync(join(dir, name), bytes, { flag:"wx" });
const gltf = {
  asset: { version:"2.0", generator:"Kinetic indicator compatibility fixture" },
  extensionsUsed:["KHR_materials_unlit"], scene:0, scenes:[{ nodes:[6] }],
  nodes:[], meshes:[], materials:[], bufferViews:[], accessors:[],
  animations:[{ name:"Signal", channels:[], samplers:[] }]
};
const parts = [];
let offset = 0;
function accessor(data, fields, kind = 5126, target = undefined) {
  const array = kind === 5126 ? Float32Array.from(data) : Uint16Array.from(data);
  const view = gltf.bufferViews.push({buffer:0, byteOffset:offset, byteLength:array.byteLength, target})-1;
  const chunk = Buffer.alloc((array.byteLength+3)&~3);
  array.forEach((v,i)=>kind===5126 ? chunk.writeFloatLE(v,i*4) : chunk.writeUInt16LE(v,i*2));
  parts.push(chunk);
  offset += chunk.length;
  const entry = {bufferView:view,componentType:kind,count:array.length/fields,type:["","SCALAR","VEC2","VEC3","VEC4"][fields]};
  if (target===34962 || fields===1 && kind===5126) {
    const axis = Array.from({length:fields},(_,i)=>array.filter((_,j)=>j%fields===i));
    entry.min = axis.map(row=>Math.min(...row));
    entry.max = axis.map(row=>Math.max(...row));
  }
  return gltf.accessors.push(entry)-1;
}

const palette = ["2a4655","49767e","75c1b2","f3bc5a","e16b47","f5e6c6","182f3d"];
for (const hex of palette) {
  const color = hex.match(/../g).map(pair=>parseInt(pair,16)/255)
    .map(c=>c<=0.04045?c/12.92:Math.pow((c+0.055)/1.055,2.4));
  gltf.materials.push({
    name:"Enamel_"+hex,extensions:{KHR_materials_unlit:{}},
    pbrMetallicRoughness:{baseColorFactor:[...color,1],roughnessFactor:1,metallicFactor:0}
  });
}

function mesh(build) {
  const groups = new Map();
  // Extrude a convex counter-clockwise outline towards the eye.
  function prism(m, z, d, points) {
    if(!groups.has(m)) groups.set(m,{v:[],i:[]});
    const {v,i}=groups.get(m), start=v.length/3, n=points.length;
    for (const dz of [-d/2,d/2]) for(const [x,y] of points) v.push(x,y,z+dz);
    for(let j=1;j<n-1;j++) {
      i.push(start,start+j+1,start+j, start+n,start+n+j,start+n+j+1);
    }
    for(let j=0;j<n;j++){
      const a=start+j,b=start+(j+1)%n;
      i.push(a,b,b+n,a,b+n,a+n);
    }
  }
  function disc(m,x,y,z,r,d) {
    prism(m,z,d,Array.from({length:48},(_,i)=>{
      const a=i*Math.PI/24;
      return [x+r*Math.cos(a),y+r*Math.sin(a)];
    }));
  }
  function bar(m,x,y,z,w,h,d,b=Math.min(.045,w*.15,h*.15)){
    const l=x-w/2,r=x+w/2,t=y+h/2,s=y-h/2;
    prism(m,z,d,[[l+b,s],[r-b,s],[r,s+b],[r,t-b],[r-b,t],[l+b,t],[l,t-b],[l,s+b]]);
  }
  build({bar,disc,prism});
  const primitives=[];
  for(const [material,{v,i}] of groups){
    primitives.push({material,attributes:{POSITION:accessor(v,3,5126,34962)},indices:accessor(i,1,5123,34963)});
  }
  return gltf.meshes.push({primitives})-1;
}
const round = values=>values.map(Math.fround);
const rot = degrees=>[0,0,Math.sin(degrees*Math.PI/360),Math.cos(degrees*Math.PI/360)];
const names=[], parents=[], rest=[];
function node(name,parent,t,build,s=[1,1,1]){
  names.push(name); parents.push(parent);
  const translation=round(t),rotation=rot(0),scale=round(s);
  rest.push(...translation,...rotation,...scale);
  gltf.nodes.push({name,translation,rotation,scale,...build?{mesh:mesh(build)}:{}});
}
// Deliberately non-topological order, with a meshless locator under a moving rotor.
node("Tip",1,[.62,0,.19]);
node("Rotor",4,[1.31,0,.17],({prism,disc})=>{
  disc(0,0,0,0,.36,.12);
  for(let k=0;k<5;k++){
    const a=k*Math.PI*2/5,c=Math.cos(a),s=Math.sin(a);
    prism(k===0?3:2,.08,.08,[[.09,-.045],[.58,-.19],[.72,-.12],[.67,.07],[.18,.115]]
      .map(([x,y])=>[x*c-y*s,x*s+y*c]));
  }
  disc(5,0,0,.18,.155,.09);
  disc(6,0,0,.25,.065,.06);
});
node("Mast",6,[0,0,-.21],({prism,bar})=>{
  prism(1,0,.18,[[-.52,.21],[.52,.21],[.13,1.87],[-.13,1.87]]);
  prism(0,.11,.01,[[-.29,.32],[.29,.32],[0,1.55]]);
  bar(3,0,.42,.14,.39,.055,.03);
});
node("Counterweight",4,[-1.18,0,.17],({bar,disc})=>{
  bar(4,0,0,.04,.56,.57,.2,.09); bar(3,0,0,.18,.14,.57,.04);
  disc(5,0,0,.23,.094,.04);
});
node("Boom",6,[0,1.84,0],({bar,disc})=>{
  bar(1,0,0,0,2.86,.235,.18);bar(2,0,.065,.1,2.69,.048,.018);
  for(let j=-2;j<=2;j++) disc(6,j*.32,0,.111,.038,.017);
},[1,.94,1]);
node("Gauge",3,[0,-.55,0],({bar,disc})=>{
  bar(3,0,.28,.025,.054,.65,.06);
  disc(6,0,0,.1,.189,.1);disc(4,0,0,.185,.143,.077);
  disc(5,0,0,.25,.054,.055);
});
node("Stand",-1,[.1,0,0],({bar,disc})=>{
  bar(0,0,.16,0,2.05,.24,.74,.1);bar(1,0,.22,.381,1.82,.096,.014);
  bar(6,-.66,.044,0,.35,.088,.59);bar(6,.66,.044,0,.35,.088,.59);
  disc(3,-.74,.17,.41,.041,.022); disc(3,.74,.17,.41,.041,.022);
});
node("Hub",6,[0,1.84,.28],({disc,bar})=>{
  disc(0,0,0,0,.23,.14);disc(3,0,0,.12,.17,.11);
  disc(6,0,0,.21,.082,.095);bar(5,0,0,.27,.1,.023,.02);
});
parents.forEach((parent,i)=>{ if(parent!==-1) (gltf.nodes[parent].children??=[]).push(i); });
const tracks=[],times=[],values=[];
function track(node,channel,kind,schedule,data){
  const keys=round(schedule), samples=round(data.flat());
  tracks.push(node,channel,kind,keys.length); times.push(...keys); values.push(...samples);
  const animation=gltf.animations[0];
  const sampler=animation.samplers.push({input:accessor(keys,1),
    output:accessor(samples,channel===1?4:3),interpolation:["STEP","LINEAR","CUBICSPLINE"][kind]})-1;
  animation.channels.push({sampler,target:{node,path:["translation","rotation","scale"][channel]}});
}
track(4,1,1,[0,.625,1.375,2],[rot(-14),rot(21).map(x=>-x),rot(-11),rot(15)]);
track(1,1,1,[0,.5,1,1.5,2],[0,85,170,255,340].map(rot));
track(3,2,0,[0,1,2],[[1,1,1],[1.25,.82,1],[.85,1.15,1]]);
track(5,0,2,[0,.75,2],[
  [0,0,0],[0,-.52,0],[.24,-.8,0],
  [0,-.03,0],[.13,-.89,0],[-.34,0,0],
  [.12,.4,0],[0,-.54,0],[0,0,0]
]);
const binary=Buffer.concat(parts);
gltf.buffers=[{byteLength:binary.length}];
const raw=Buffer.from(JSON.stringify(gltf));
const doc=Buffer.alloc((raw.length+3)&~3,0x20);raw.copy(doc);
function words(...values) {
  const b=Buffer.alloc(values.length*4);
  values.forEach((v,i)=>b.writeUInt32LE(v,4*i));
  return b;
}
const glb=Buffer.concat([words(0x46546c67,2,28+doc.length+binary.length,doc.length,0x4e4f534a),
  doc,words(binary.length,0x004e4942),binary]);
const samples=Array.from({length:121},(_,i)=>({seconds:i/60,loop:false}));
for (const seconds of [-.02,.625,.75,1-1e-8,1,1+1e-8,1.375,2,2.75,.124])
  samples.push({seconds,loop:false});
for (const seconds of [-2.125,-2,-.125,0,2,4.5,1.8,.1,1,.1])
  samples.push({seconds,loop:true});
const info={version:1,sha256:createHash("sha256").update(glb).digest("hex"),
  names,parents,rest,tracks,times,values,samples,captureIndices:[0,30,60,90,120]};
write("mobile.glb",glb);
write("mobile.json",JSON.stringify(info,null,2)+"\n");
console.log(info.sha256,names.length,"nodes",samples.length,"samples");
