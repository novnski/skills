// Compare the actual host readbacks for the specific kinetic indicator fixture.
// Optional image and telemetry review requires the two real, rendered hosts.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const [input, native, godot, wasm, out] = process.argv.slice(2);
if (!out) throw new Error("Usage: node compare.mjs FIXTURE NATIVE GODOT WASM NEW_DIRECTORY");
const read = (dir,name="result.json")=>JSON.parse(readFileSync(join(dir,name),"utf8"));
const digest = path=>createHash("sha256").update(readFileSync(path)).digest("hex");
const scene=read(input,"mobile.json");
const {names, samples, captureIndices}=scene;
const outputs={native:read(native),godot:read(godot),wasm:read(wasm)};
assert.equal(scene.version,1);
assert.deepEqual(names,["Tip","Rotor","Mast","Counterweight","Boom","Gauge","Stand","Hub"]);
assert.equal(samples.length,141);
assert.deepEqual(captureIndices,[0,30,60,90,120]);
assert.equal(scene.sha256,digest(join(input,"mobile.glb")));
const sidecar=digest(join(input,"mobile.json"));
const tolerance=2e-5;
const summary={glb:scene.sha256,sidecar,nodes:names.length,samples:samples.length,tolerance,poses:{},frames:[]};

// Independent endpoint witnesses, without using the exported matrices as an oracle.
function expectedTip(t) {
  const angle = t<=.625 ? -14+35*t/.625
    : t<=1.375 ? 21-32*(t-.625)/.75 : -11+26*(t-1.375)/.625;
  const boom=angle*Math.PI/180, rotor=t*170*Math.PI/180;
  const x=1.31+.62*Math.cos(rotor), y=.94*.62*Math.sin(rotor);
  return [.1+x*Math.cos(boom)-y*Math.sin(boom),1.84+x*Math.sin(boom)+y*Math.cos(boom),.36];
}
for(const [label,report] of Object.entries(outputs)){
  assert.equal(report.sha256??report.sourceSha256,scene.sha256,label+" asset");
  assert.equal(report.sidecarSha256,sidecar,label+" schedule and input");
  assert.equal(report.samples.length,samples.length);
  const result=summary.poses[label]={local:0,world:0,tipMetres:0,worst:null};
  for (const [i,request] of samples.entries()) {
    const sample=report.samples[i];
    for (const channel of ["local","world"]) {
      const values=sample[channel];
      assert.equal(values.length,names.length*16);
      for(const [j,x] of values.entries()){
        const error=Math.abs(x-outputs.native.samples[i][channel][j]);
        assert(Number.isFinite(x) && error<=tolerance,label+" "+channel+" "+i+"/"+j);
        if (error>Math.max(result.local,result.world))
          result.worst={i,node:names[Math.floor(j/16)],channel,element:j%16};
        result[channel]=Math.max(result[channel],error);
      }
    }
    const t=request.loop ? ((request.seconds%2)+2)%2 : Math.max(0,Math.min(2,request.seconds));
    const tip=expectedTip(t), distance=Math.hypot(...tip.map((x,j)=>sample.world[12+j]-x));
    assert(distance<=tolerance,label+" misplaced marker at "+i);
    result.tipMetres=Math.max(result.tipMetres,distance);
    assert(Math.abs(sample.local[3*16]-(t<1?1:t<2?1.25:.85))<=tolerance,label+" STEP at "+i);
    if(t===.75)assert(Math.abs(sample.local[5*16+13]+.89)<=tolerance,label+" cubic key");
  }
  const render=report.render;
  if (render) {
    const a=render.intervalsUsec;
    assert.equal(render.count,120);
    assert.equal(a.length,render.count);
    assert(a.every(n=>Number.isFinite(n)&&n>0));
    const sorted=a.slice().sort((a,b)=>a-b);
    assert.equal(render.totalUsec,a.reduce((a,b)=>a+b));
    assert.equal(render.p95Usec,sorted[113]);
    result.frameIntervals={count:a.length,p95Ms:render.p95Usec/1000,maxMs:sorted.at(-1)/1000};
  }
}
assert.equal(outputs.native.abi,65536);
assert(outputs.wasm.mixerError<=tolerance && outputs.wasm.samplerError<=tolerance);
summary.mixerError=outputs.wasm.mixerError;
assert(outputs.godot.frames===0 || outputs.godot.frames===captureIndices.length);
const pairs=[];
if (outputs.godot.frames) {
  assert(outputs.godot.render && outputs.wasm.render,"Missing actual intervals");
  const {chromium}=await import(process.env.PLAYWRIGHT ?
    pathToFileURL(resolve(process.env.PLAYWRIGHT)).href : "playwright");
  const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM||undefined});
  try {
    const page=await browser.newPage();
    for (let i=0;i<=captureIndices.length;i++){
      const small=i===captureIndices.length;
      const file=small?"narrow.png":"frame-"+i+".png";
      const images=[godot,wasm].map(dir=>"data:image/png;base64,"+readFileSync(join(dir,file)).toString("base64"));
      const size=small?[360,480]:[960,600];
      const seconds=samples[captureIndices[small?1:i]].seconds;
      const values=await page.evaluate(async ({images,size})=>{
        const [width,height]=size;
        const buffers=await Promise.all(images.map(async url=>{
          const img=new Image();img.src=url;await img.decode();
          if (img.width!==width || img.height!==height)throw Error("Wrong frame size");
          const canvas=document.createElement("canvas");canvas.width=width;canvas.height=height;
          const context=canvas.getContext("2d");context.drawImage(img,0,0);
          return context.getImageData(0,0,width,height).data;
        }));
        const [a,b]=buffers;
        const fg=(data,k)=>Math.max(Math.abs(data[k]-16),Math.abs(data[k+1]-24),Math.abs(data[k+2]-32))>15;
        let union=0, common=0, delta=0;
        for(let k=0;k<a.length;k+=4){
          const x=fg(a,k),y=fg(b,k);
          if(!(x||y))continue;
          ++union;
          if(x&&y)++common;
          for(let c=0;c<3;++c)delta+=Math.abs(a[k+c]-b[k+c]);
        }
        return {coverage:union/(width*height),overlap:common/union,meanRgb:delta/(3*union)};
      },{images,size});
      assert(values.coverage>0.01 && values.coverage<0.65,file+" empty or flooded");
      assert(values.overlap>=0.98 && values.meanRgb<=4,file+" mismatch "+JSON.stringify(values));
      summary.frames.push({file,seconds,size,...values});
      pairs.push({images,seconds,size,...values});
    }
    for(const h of [0,1])assert(new Set(pairs.slice(0,5).map(p=>p.images[h])).size===5,"Frozen render");
  } finally {await browser.close();}
}
mkdirSync(out);
if (pairs.length) {
  const template=readFileSync(new URL("./inspection.html",import.meta.url),"utf8");
  // Only serialized finite numbers and locally encoded image data enter the HTML.
  writeFileSync(join(out,"inspection.html"),template.replace("/*PAIRS*/[]",()=>JSON.stringify(pairs)));
}
writeFileSync(join(out,"comparison.json"),JSON.stringify(summary,null,2)+"\n");
console.log(JSON.stringify({samples:summary.samples,nodes:names.length,poses:summary.poses,
  frames:pairs.length,...pairs.length?{worstOverlap:Math.min(...pairs.map(p=>p.overlap)),
  worstMeanRgb:Math.max(...pairs.map(p=>p.meanRgb))}:{}}));
