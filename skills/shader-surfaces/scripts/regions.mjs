// Inspect already captured RGBA8 buffers in logical top-left regions.
// No hidden framebuffer read, transfer function inference or automatic correction.
const linear = v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
function percentile(histogram, count, fraction) {
  const wanted = fraction*count;
  let sum=0;
  for (let i=0;i<histogram.length;i++) {
    sum += histogram[i];
    if (sum >= wanted) return i/(histogram.length-1);
  }
  return null;
}

export function measureRegions(data, width, height, regions, {
  origin="top-left", alpha="straight", space="srgb"
}={}) {
  if (!(data instanceof Uint8Array || data instanceof Uint8ClampedArray) ||
      ![width,height].every(n=>Number.isSafeInteger(n)&&n>0) || data.length!==width*height*4 ||
      !["top-left","bottom-left"].includes(origin) || !["straight","premultiplied"].includes(alpha) ||
      !["srgb","linear"].includes(space) || !Object.keys(regions).length) {
    throw Error("Supply an RGBA8 buffer, explicit conventions and named regions");
  }
  const stats = Object.create(null);
  for (const [name,rect] of Object.entries(regions)) {
    if (!name || !Array.isArray(rect) || rect.length!==4 || !rect.every(Number.isFinite)) {
      throw Error("Invalid region");
    }
    const [x,y,w,h]=rect;
    if (x<0 || y<0 || w<=0 || h<=0 || x+w>1+1e-12 || y+h>1+1e-12) throw Error("Region outside frame");
    const x0=Math.floor(x*width),x1=Math.min(width,Math.ceil((x+w)*width));
    const y0=Math.floor(y*height),y1=Math.min(height,Math.ceil((y+h)*height));
    let weight=0, count=0, total=0, black=0, white=0;
    const histogram=new Uint32Array(1024);
    for (let row=y0;row<y1;row++) {
      const py=origin==="bottom-left"?height-1-row:row;
      for (let col=x0;col<x1;col++) {
        const i=(py*width+col)*4, a=data[i+3];
        if (!a) continue;
        const divisor=alpha==="premultiplied"?a:255;
        let r=Math.min(1,data[i]/divisor), g=Math.min(1,data[i+1]/divisor), b=Math.min(1,data[i+2]/divisor);
        if (r===0 && g===0 && b===0)black++;
        if (r===1 && g===1 && b===1)white++;
        if (space==="srgb"){r=linear(r);g=linear(g);b=linear(b);}
        const luma=0.2126*r+0.7152*g+0.0722*b;
        histogram[Math.round(luma*1023)]++;
        count++;
        weight+=a;
        total+=a*luma;
      }
    }
    stats[name]={rect:[...rect],count,coverage:weight/(255*(x1-x0)*(y1-y0)),
      mean:count?total/weight:null,p05:count?percentile(histogram,count,.05):null,
      p95:count?percentile(histogram,count,.95):null,black,white};
  }
  return {width,height,space,alpha,stats};
}

export function compareRegions(a,b) {
  if (a.space!==b.space || a.alpha!==b.alpha || a.width!==b.width || a.height!==b.height) {
    throw Error("Capture size or color conventions differ");
  }
  return [...new Set([...Object.keys(a.stats),...Object.keys(b.stats)])].map(name=>{
    const x=a.stats[name],y=b.stats[name];
    if (!x?.count || !y?.count || JSON.stringify(x.rect)!==JSON.stringify(y.rect)) {
      return {name,status:"UNVERIFIED"};
    }
    const delta=Object.fromEntries(["mean","p05","p95","coverage","white","black"].map(k=>[k,y[k]-x[k]]));
    return {name,status:"MEASURED",delta};
  });
}
