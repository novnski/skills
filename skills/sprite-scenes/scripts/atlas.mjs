// Work in the actual atlas pixel grid. This module does not load or render images.
const positive = n => Number.isFinite(n) && n > 0;
const point = p => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite);
const requireInput = (ok,why) => { if (!ok) throw Error(why); };

// Pivot is in original, untrimmed pixels. Offset is the trimmed quad's top left
// relative to the pivot. A pivot outside the new crop can be intentional.
export function trimmedOffset(pivot, trim, scale = 1) {
  requireInput(point(pivot) && point(trim) && positive(scale), "Invalid trim or scale");
  return [(trim[0]-pivot[0])*scale, (trim[1]-pivot[1])*scale];
}

export function inspectAtlas({width,height,frames,padding,tolerance=0}, rgba) {
  requireInput([width,height,padding].every(Number.isSafeInteger) && width>0 && height>0 &&
    padding>=0 && Array.isArray(frames) && frames.length && Number.isFinite(tolerance) &&
    tolerance>=0,"Invalid atlas specification");
  if(rgba!==undefined) requireInput((rgba instanceof Uint8Array || rgba instanceof Uint8ClampedArray) &&
    rgba.length===width*height*4,"Expected decoded RGBA8 in top-left order");
  const seen = new Map(), rows = [];
  for(const f of frames){
    requireInput(typeof f.id==="string" && f.id && !seen.has(f.id),"Give each frame a unique ID");
    requireInput(!f.rotated && Array.isArray(f.rect) && f.rect.length===4 && f.rect.every(Number.isInteger) &&
      point(f.source) && point(f.trim) && f.trim.every(Number.isInteger) && f.source.every(Number.isInteger) &&
      point(f.pivot),"Supply unrotated frames with pixel geometry");
    const [x,y,w,h]=f.rect, problems=[], missing=[];
    requireInput(w>0 && h>0,"Expected positive frame size");
    if(f.trim[0]<0 || f.trim[1]<0 || f.trim[0]+w>f.source[0] || f.trim[1]+h>f.source[1])problems.push("Invalid source trim");
    const l=x-padding, t=y-padding, r=x+w+padding, b=y+h+padding;
    if(l<0 || t<0 || r>width || b>height)problems.push("Missing atlas clearance");
    for(const [other,box] of seen){
      if(l<box.r && r>box.l && t<box.b && b>box.t)problems.push("Overlapping padded frame " + other);
    }
    seen.set(f.id,{l,t,r,b});
    if(!Array.isArray(f.placements) || !f.placements.length)missing.push("No observed pivots");
    else for(const p of f.placements){
      const offset=trimmedOffset(f.pivot,f.trim,p.scale);
      requireInput(positive(p.scale) && point(p.anchor) && point(p.origin),"Expected observed pivot and quad origin");
      const delta=Math.hypot(...offset.map((v,i)=>p.origin[i]-p.anchor[i]-v));
      if(delta>tolerance)problems.push("Pivot drift at scale " + p.scale);
    }
    let bleed=null;
    if(!padding)missing.push("No padding requested");
    else if(!rgba)missing.push("No edge pixels");
    else if(l>=0 && t>=0 && r<=width && b<=height) {
      bleed=0;
      for(let row=t;row<b;row++)for(let col=l;col<r;col++){
        if(row>=y && row<y+h && col>=x && col<x+w)continue;
        const u=Math.min(x+w-1,Math.max(x,col)),v=Math.min(y+h-1,Math.max(y,row));
        const a=(row*width+col)*4, edge=(v*width+u)*4;
        for(let c=0;c<4;c++) if(rgba[a+c]!==rgba[edge+c]){bleed++;break;}
      }
      if(bleed)problems.push("Extrusion differs from edge");
    }
    rows.push({id:f.id,bleed,problems,missing,status:problems.length?"FAIL":missing.length?"UNVERIFIED":"PASS"});
  }
  return rows;
}

// Supply logical birth records independently of the draw list.
// Projection scale changes the measured outline but must preserve identity and order.
export function inspectReplay({capacity,births,frames}) {
  requireInput(Number.isSafeInteger(capacity) && capacity>0 && Array.isArray(births) && births.length &&
    Array.isArray(frames) && frames.length,"Incomplete replay");
  const ids=new Set();
  for(const b of births) {
    requireInput(typeof b.id==="string" && b.id && !ids.has(b.id) && Number.isFinite(b.at) && positive(b.life),
      "Invalid birth ID, time or lifetime");
    ids.add(b.id);
  }
  return frames.map(frame=>{
    const {t,drawn}=frame;
    requireInput(Number.isFinite(t) && Array.isArray(drawn),"Invalid sampled frame");
    const expected=births.filter(b=>t>=b.at && t<b.at+b.life).sort((a,b)=>a.at-b.at).map(b=>b.id);
    const problems=[];
    if(drawn.length>capacity || expected.length>capacity) problems.push("Capacity exceeded");
    if(drawn.length!==expected.length || drawn.some((s,i)=>s.id!==expected[i]))problems.push("Unexpected lifetime or draw order");
    const slots=new Set();
    for(const d of drawn){
      if(!Number.isInteger(d.slot) || d.slot<0 || d.slot>=capacity || slots.has(d.slot))problems.push("Invalid or reused live slot");
      slots.add(d.slot);
    }
    return {t,expected,problems,status:problems.length?"FAIL":"PASS"};
  });
}
