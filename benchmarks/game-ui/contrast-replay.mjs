// Exercise the installed command with a six-pixel scanline and a moving
// highlight. The fixtures use unfiltered sRGB triples, independent of Godot.
import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import {mkdtempSync, writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join,resolve} from "node:path";
import {crc32,deflateSync} from "node:zlib";

const skill = resolve(process.argv[2] || "skills/make-game-ui");
const cwd = mkdtempSync(join(tmpdir(),"game-ui-contrast-"));
const word = n => { const bytes = Buffer.alloc(4); bytes.writeUInt32BE(n); return bytes; };
function chunk(name, body){
  const data = Buffer.concat([Buffer.from(name),body]);
  return Buffer.concat([word(body.length),data,word(crc32(data))]);
}
function frame(name, values, depth=8) {
  const ihdr=Buffer.concat([word(values.length),word(1),Buffer.from([depth,2,0,0,0])]);
  const pixels=Buffer.from([0,...values.flatMap(v=>Array.isArray(v)?v:[v,v,v])]);
  const data=Buffer.concat([Buffer.from("89504e470d0a1a0a","hex"),chunk("IHDR",ihdr),
    chunk("IDAT",deflateSync(pixels)),chunk("IEND",Buffer.alloc(0))]);
  writeFileSync(join(cwd,name+".png"),data);
}
frame("final",[20,255,255,255,255,255]);
frame("dark",[20,0,0,0,0,255]);
frame("glint",[20,0,0,141,0,255]);
frame("ink",[0,255,255,255,255,128]);
frame("thin",[0,200,100,127,1,128]);
frame("short",[0,255]);
frame("tinted",[0,255,255,255,[231,0,89],0]);
frame("unsupported",[0,255,255,255,255,128],16);
writeFileSync(join(cwd,"bad.png"),"invalid");
writeFileSync(join(cwd,"crop.json"),JSON.stringify({helm:[1,0,2,1],cost:[3,0,2,1]}));
writeFileSync(join(cwd,"outside.json"),JSON.stringify({tip:[5,0,2,1]}));
function inspect(back,mask,extra,code){
  const args=[join(skill,"scripts/contrast.mjs"),"final.png",back+".png",mask+".png",...extra];
  const result=spawnSync(process.execPath,args,{cwd,encoding:"utf8"});
  if(result.error)throw result.error;
  assert.equal(result.status,code,result.stderr+" "+result.stdout);
  if(code!==2)return JSON.parse(result.stdout);
}
const normal=inspect("dark","ink",[],0);
assert.equal(normal.readings[0].min,21);
assert.equal(normal.readings[0].samples,4);
const glare=inspect("glint","ink",["--regions","crop.json"],1);
assert.equal(glare.readings[0].below,0);
assert.equal(glare.readings[1].below,1);
assert.deepEqual(glare.readings[1].worst,[3,0]);
inspect("glint","ink",["--min","3"],0);
assert.equal(inspect("dark","thin",[],1).readings[0].min,null);
for(const item of ["short","bad","unsupported","tinted"])inspect("dark",item,[],2);
for(const args of [["--min","NaN"],["--min","0"],["--min","22"],["--regions","outside.json"],["--bad"]])
  inspect("dark","ink",args,2);
writeFileSync(join(cwd,"receipt.json"),JSON.stringify({normal,glare},null,2)+"\n");
console.log("Captured the glint at (3, 0) and rejected invalid frames. Receipt in "+cwd);
