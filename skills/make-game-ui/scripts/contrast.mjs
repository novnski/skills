#!/usr/bin/env node
// Measure final SDR output under solid glyph interiors. Only use aligned
// captures from one frozen render. See references/measurement.md.
import {readFileSync, statSync} from "node:fs";
import {crc32, inflateSync} from "node:zlib";

const usage = "node scripts/contrast.mjs final.png backing.png mask.png [--regions boxes.json] [--min 4.5]";
function requireThat(ok, reason) {
  if (!ok) throw new Error(reason);
}

function read(file, limit) {
  const info = statSync(file);
  requireThat(info.isFile() && info.size <= limit, "Expected a bounded regular file: "+file);
  return readFileSync(file);
}

function paeth(x,y,z) {
  const a=Math.abs(y-z), b=Math.abs(x-z), c=Math.abs(x+y-2*z);
  return a<=b && a<=c ? x : b<=c ? y : z;
}

// Narrow capture format. Restrict output length before inflation. Reject
// animation, transparency, ambiguous profiles and unsupported colour models.
function png(file, mask=false) {
  const bytes = read(file,64*1024*1024);
  requireThat(bytes.toString("hex",0,8)==="89504e470d0a1a0a","Expected PNG: "+file);
  let width,height,channels,offset=8,ended=false;
  const parts=[];
  while (offset+12 <= bytes.length) {
    const length=bytes.readUInt32BE(offset);
    const tag=bytes.toString("latin1",offset+4,offset+8);
    const end=offset+8+length;
    requireThat(end+4<=bytes.length &&
      crc32(bytes.subarray(offset+4,end))===bytes.readUInt32BE(end),"Damaged PNG chunk in "+file);
    const body=bytes.subarray(offset+8,end);
    if (tag==="IHDR") {
      requireThat(offset===8 && body.length===13,"Invalid PNG header");
      width=body.readUInt32BE(0);
      height=body.readUInt32BE(4);
      channels=body[9]===2 ? 3 : body[9]===6 ? 4 : 0;
      requireThat(width>0 && height>0 && width*height<=10485760 && channels &&
        body[8]===8 && !body[10] && !body[11] && !body[12],
        "Use non-interlaced 8-bit RGB or RGBA up to 10 megapixels: "+file);
    } else {
      requireThat(width,"PNG header must be first");
      if (tag==="IDAT") parts.push(body);
      else if (tag==="IEND") {
        ended=length===0 && end+4===bytes.length;
        break;
      } else if (tag==="gAMA") {
        requireThat(length===4 && body.readUInt32BE(0)===45455,"Export as sRGB");
      } else if (tag==="cHRM") {
        const srgb=[31270,32900,64000,33000,30000,60000,15000,6000];
        requireThat(length===32 && srgb.every((n,i)=>body.readUInt32BE(i*4)===n),"Export as sRGB");
      } else {
        requireThat(/^[a-z]/.test(tag) && !["tRNS","acTL","iCCP","cICP","mDCV","cLLI"].includes(tag),
          "Export an opaque, single-frame sRGB PNG without custom profiles: "+file);
      }
    }
    offset=end+4;
  }
  requireThat(ended && parts.length,"Incomplete PNG: "+file);
  const stride=width*channels, length=(stride+1)*height;
  const data=inflateSync(Buffer.concat(parts),{maxOutputLength:length});
  requireThat(data.length===length,"Unexpected scanline size");
  const pixels=Buffer.alloc(width*height*channels);
  let src=0,dst=0;
  for (let y=0;y<height;y++) {
    const filter=data[src++];
    requireThat(filter<=4,"Unsupported PNG filter");
    for (let j=0;j<stride;j++,dst++) {
      const left=j>=channels ? pixels[dst-channels] : 0;
      const up=y ? pixels[dst-stride] : 0;
      const diag=y && j>=channels ? pixels[dst-stride-channels] : 0;
      const predictor=filter===0 ? 0 : filter===1 ? left : filter===2 ? up :
        filter===3 ? (left+up)>>1 : paeth(left,up,diag);
      pixels[dst]=data[src++]+predictor;
    }
  }
  for (let i=0;i<pixels.length;i+=channels) {
    if (channels===4) requireThat(pixels[i+3]===255,"Composite onto an opaque backing before capture");
    if (mask) requireThat(pixels[i]===pixels[i+1] && pixels[i]===pixels[i+2],"Mask must be white ink on black");
  }
  return {width,height,pixels,channels};
}

const linear=Array.from({length:256},(_,value)=>{
  const v=value/255;
  return v<=0.04045 ? v/12.92 : ((v+0.055)/1.055)**2.4;
});
function luminance({pixels:p,channels}, pixel) {
  const i=pixel*channels;
  return 0.2126*linear[p[i]]+0.7152*linear[p[i+1]]+0.0722*linear[p[i+2]];
}

function main(args) {
  if (args.length===1 && args[0]==="--help") return console.log(usage);
  requireThat(args.length>=3,usage);
  let threshold=4.5, path;
  const flags=new Set();
  for (let i=3;i<args.length;i+=2) {
    const key=args[i],value=args[i+1];
    requireThat(value && !flags.has(key),usage);
    flags.add(key);
    if (key==="--min") threshold=Number(value);
    else if (key==="--regions") path=value;
    else throw new Error(usage);
  }
  requireThat(threshold>=1 && threshold<=21,"Use a minimum ratio between 1 and 21");
  const frame=png(args[0]), base=png(args[1]), mask=png(args[2],true);
  const {width,height}=frame;
  for (const image of [base,mask]) requireThat(image.width===width && image.height===height,
    "All three captures must have identical dimensions");
  const boxes=path ? JSON.parse(read(path,131072).toString("utf8")) : {frame:[0,0,width,height]};
  requireThat(boxes && typeof boxes==="object" && !Array.isArray(boxes),"Use a named region object");
  const regions=Object.entries(boxes);
  requireThat(regions.length>0 && regions.length<=256,"Use 1 to 256 regions");
  const readings=[];
  let cost=0;
  for (const [name,box] of regions) {
    requireThat(name.trim() && Array.isArray(box) && box.length===4 && box.every(Number.isFinite),
      "Expected [x,y,width,height] for "+name);
    const [x,y,w,h]=box;
    requireThat(w>0 && h>0 && x>=0 && y>=0 && x+w<=width+1e-4 && y+h<=height+1e-4,
      "Region outside the frame: "+name);
    const right=Math.min(width,Math.ceil(x+w)), bottom=Math.min(height,Math.ceil(y+h));
    cost+=(right-Math.floor(x))*(bottom-Math.floor(y));
    requireThat(cost<=width*height*4,"Reduce overlap or split the region file");
    let samples=0,below=0,min=null,worst=null;
    for (let row=Math.floor(y);row<bottom;row++) for (let col=Math.floor(x);col<right;col++) {
      const pixel=row*width+col;
      if (mask.pixels[pixel*mask.channels]<250) continue;
      const a=luminance(frame,pixel), b=luminance(base,pixel);
      const ratio=(Math.max(a,b)+0.05)/(Math.min(a,b)+0.05);
      if (min===null || ratio<min) { min=ratio; worst=[col,row]; }
      if (ratio<threshold) below++;
      samples++;
    }
    readings.push({name,samples,below,min,worst});
  }
  const pass=readings.every(r=>r.samples>0 && r.below===0);
  console.log(JSON.stringify({width,height,threshold,maskFloor:250,pass,readings},null,2));
  if (!pass) process.exitCode=1;
}

try { main(process.argv.slice(2)); }
catch (error) { console.error(error.message); process.exitCode=2; }
