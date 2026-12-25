// Pure host helpers. Call inspectField on a CPU or read-back GPU sample.
// Run the same authored input at two resolutions only when requested.
import { flow } from "./flow.mjs";

const finite = Number.isFinite;
const positive = n=>finite(n) && n>0;
const vec = (v,n)=>Array.isArray(v) && v.length===n && v.every(finite);
function requireInput(ok,why) { if (!ok) throw Error(why); }

export function inspectField({width:w,height:h,dye,xFlow,yFlow},domain) {
  requireInput(vec(domain,2) && domain.every(positive) &&
    [w,h].every(n=>Number.isSafeInteger(n) && n>=2) &&
    [dye,xFlow,yFlow].every(a=>a?.length===w*h),"Expected matching unit-cell fields");
  const [sx,sy]=[domain[0]/w,domain[1]/h];
  let total=0, cx=0, cy=0, energy=0, wall=0, peak=0, opposite=0;
  for(let i=0;i<w*h;i++){
    const x=i%w,y=Math.floor(i/w),mass=dye[i];
    const u=xFlow[i]*sx, v=yFlow[i]*sy;
    if (!finite(mass) || !finite(u) || !finite(v) || mass<0) throw Error("Invalid field sample");
    total+=mass;
    cx+=mass*(x+.5)*sx;
    cy+=mass*(y+.5)*sy;
    energy+=u*u+v*v;
    peak=Math.max(peak,mass);
    if(x===w-1)wall=Math.max(wall,Math.abs(u));
    if(y===h-1)wall=Math.max(wall,Math.abs(v));
    if(x>=Math.floor(w*.9))opposite=Math.max(opposite,mass);
  }
  return {amount:total*sx*sy, center:total>0?[cx/total,cy/total]:null, peak,
    rmsSpeed:Math.sqrt(energy/(w*h)), maxOutflow:wall, rightEdge:opposite};
}

export function replayStrokes(spec, grid) {
  const {domain, dt, ticks, strokes, checkpoints, solver={}}=spec;
  requireInput(vec(grid,2) && grid.every(n=>Number.isSafeInteger(n) && n>=2) &&
    vec(domain,2) && domain.every(positive) && positive(dt) && dt<=.05 &&
    Number.isInteger(ticks) && ticks>0 && Array.isArray(strokes),"Invalid replay");
  const [w,h]=grid, dx=domain[0]/w, dy=domain[1]/h;
  requireInput(Math.abs(dx/dy-1)<.01,"Use square physical cells");
  requireInput(Array.isArray(checkpoints) && checkpoints.length &&
    checkpoints.every((n,i)=>Number.isInteger(n) && n>=0 && n<=ticks && (!i || checkpoints[i-1]<n)),
    "Supply increasing checkpoint ticks");
  const impulses=new Map();
  for (const s of strokes) {
    requireInput(Number.isInteger(s.tick) && s.tick>=0 && s.tick<ticks &&
      vec(s.xy,2) && s.xy.every((n,i)=>n>=0 && n<=domain[i]) && vec(s.velocity,2) &&
      positive(s.radius) && finite(s.dye) && s.dye>=0,"Invalid stroke");
    if (!impulses.has(s.tick))impulses.set(s.tick,[]);
    impulses.get(s.tick).push(s);
  }
  const field=flow(w,h,solver), samples=[];
  const wanted=new Set(checkpoints);
  for(let tick=0;tick<=ticks;tick++){
    if(wanted.has(tick))samples.push({tick,...inspectField(field,domain)});
    if(tick===ticks)break;
    for(const s of impulses.get(tick)??[]) {
      // The solver maps [0,1] onto the first and last cell centers.
      const coordinate=(x,size,n)=>Math.max(0,Math.min(1,(x/size-.5)/(n-1)));
      field.impulse(coordinate(s.xy[0],dx,w),coordinate(s.xy[1],dy,h),
        s.velocity[0]/dx,s.velocity[1]/dy,s.radius/dx,s.dye);
    }
    field.advance(dt);
  }
  return {domain,dt,grid,samples};
}

// Compare independent observations with declared physical tolerances.
export function compareFields(a,b,{distance,speed}) {
  requireInput(vec(a.domain,2) && vec(b.domain,2) && a.domain.every((n,i)=>positive(n)&&n===b.domain[i]) &&
    positive(a.dt) && a.dt===b.dt && [distance,speed].every(v=>finite(v)&&v>=0) &&
    a.samples?.length>0 && a.samples.length===b.samples?.length,"Incomparable replay settings");
  return a.samples.map((x,i)=>{
    const y=b.samples[i];
    requireInput(x.tick===y.tick && Number.isInteger(x.tick) && x.tick>=0 &&
      (!i || x.tick>a.samples[i-1].tick) && [x,y].every(s=>finite(s.rmsSpeed) && s.rmsSpeed>=0 &&
        finite(s.amount) && s.amount>=0 && (s.amount===0 ? s.center===null : vec(s.center,2))),
      "Incomplete or mismatched checkpoint");
    const drift=x.center && y.center ? Math.hypot(x.center[0]-y.center[0],x.center[1]-y.center[1]) : null;
    const speedDelta=Math.abs(x.rmsSpeed-y.rmsSpeed);
    const missing=!!x.center !== !!y.center;
    return {tick:x.tick,drift,speedDelta,missing,status:missing || (drift!==null && drift>distance) ||
      speedDelta>speed ? "FAIL":"PASS"};
  });
}

export function reviewWake({samples}, {axis, start, end, settled, maxWall, maxOpposite, maxRest, maxFraction}) {
  requireInput((axis==="x"||axis==="y") && Array.isArray(samples) &&
    [maxWall,maxOpposite,maxRest,maxFraction].every(n=>finite(n)&&n>=0) && maxFraction<=1 &&
    [start,end,settled].every(Number.isInteger) && 0<start && start<end && end<settled,"Invalid wake limits");
  const get=t=>samples.find(s=>s.tick===t);
  const rest=get(0), first=get(start), last=get(end), tail=get(settled);
  requireInput(rest && first && last && tail && vec(first.center,2) && vec(last.center,2) && first.peak>0 &&
    samples.every(s=>[s.maxOutflow,s.rightEdge,s.rmsSpeed,s.amount,s.peak].every(n=>finite(n)&&n>=0)),
    "Missing rest, wake or tail observations");
  const k=axis==="x"?0:1;
  return {
    rest:rest.rmsSpeed<=maxRest && rest.amount===0,
    closed:samples.every(s=>s.maxOutflow<=maxWall),
    noWrap:samples.every(s=>s.rightEdge<=maxOpposite),
    forward:last.center[k]>first.center[k],
    decayed:tail.peak<=first.peak*maxFraction
  };
}
