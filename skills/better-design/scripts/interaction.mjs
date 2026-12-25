// Offline review of a watchFrames trace or an equivalent native adapter.
import { existsSync, readFileSync, realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";

const number = Number.isFinite;
const scalar = x => number(x) || typeof x === "boolean";
function requireValue(ok, why) { if (!ok) throw Error(why); }
function ordered(items) {
  return items.every((s,i)=>number(s.t) && s.t >= 0 && (!i || s.t >= items[i-1].t));
}
function timing(trace) {
  if (trace.interaction.clock === "sequence") return null;
  const frames = trace.interaction.frames.filter(f=>!f.final).slice(1); // first observation is synchronous
  if (frames.length < 4 || frames.some(f=>f.hidden)) return null;
  const dt = frames.slice(1).map((f,i)=>f.t-frames[i].t).sort((a,b)=>a-b);
  if (dt.some(n=>n<=0)) return null;
  return { intervals:dt.length, medianMs:dt[Math.floor(dt.length/2)],
    p95Ms:dt[Math.ceil(.95*dt.length)-1], worstMs:dt.at(-1) };
}

export function reviewInteraction(trace, plan, baseline) {
  const run = trace?.interaction;
  requireValue(run?.scope && run.scope === plan?.scope && trace.unit && trace.unit === plan.unit,
    "Check the requested scope and units");
  const {frames, events} = run;
  requireValue(run.clock === undefined || run.clock==="ms" || run.clock==="sequence", "Use ms or sequence");
  const ordinal = run.clock==="sequence";
  requireValue(Array.isArray(frames) && frames.length >= 2 && ordered(frames) &&
    Array.isArray(events) && ordered(events), "Missing or unordered interaction evidence");
  requireValue(Array.isArray(plan.checks) && plan.checks.length, "Supply checks");
  const results = [];
  for (const rule of plan.checks) {
    try {
      const {node, field, tolerance = 0, check} = rule;
      requireValue(Object.keys(rule).every(k=>["node","field","tolerance","check","order","outcome","equals"].includes(k)),
        "Unknown check option");
      const item = node && Object.hasOwn(trace.nodes ?? {}, node) ? trace.nodes[node] : null;
      if (node !== undefined) requireValue(item && !item.unavailable && item.frames?.length === frames.length,
        item?.unavailable || "Missing control observations");
      const values = item ? item.frames : frames;
      let bad, reason;
      const failAt = (t, message) => { if (bad === undefined) { bad = t; reason = message; } };
      requireValue(number(tolerance) && tolerance >= 0, "Invalid tolerance");
      switch (check) {
        case "gesture": {
          requireValue(item && ["complete","cancel"].includes(rule.outcome), "Supply a node and expected gesture outcome");
          const down = events.find(e=>e.target===node && e.type==="pointerdown");
          requireValue(down && Number.isInteger(down.pointer), "Missing pointer down");
          const ends = events.filter(e=>e.t>=down.t && e.pointer===down.pointer &&
            ["pointerup","pointercancel"].includes(e.type));
          requireValue(ends.length, "Missing pointer release or cancellation");
          const expected = rule.outcome === "complete" ? "pointerup" : "pointercancel";
          if (ends[0].type !== expected) failAt(ends[0].t, ends[0].type);
          break;
        }
        case "events": {
          requireValue(Array.isArray(rule.order) && rule.order.length && rule.order.every(t=>typeof t==="string" && t),
            "Specify the event sequence");
          let i=0;
          for (const e of events) if ((!node || e.target===node) && e.type===rule.order[i]) i++;
          if (i < rule.order.length) failAt(frames.at(-1).t,"Expected " + rule.order[i]);
          break;
        }
        case "focus": {
          requireValue(item && Object.hasOwn(frames.at(-1),"focus"),"Missing final focus observation");
          if (frames.at(-1).focus !== node) failAt(frames.at(-1).t,"Unexpected final focus owner");
          break;
        }
        case "steady":
        case "step":
        case "final":
        case "changed":
        case "always": {
          requireValue(typeof field === "string" && values.every(v=>Object.hasOwn(v,field) && scalar(v[field])),
            "Missing field observation");
          const start = values[0][field];
          const same = (a,b) => number(a) && number(b) ? Math.abs(a-b)<=tolerance : a===b;
          if (check==="step") requireValue(values.every(v=>number(v[field])), "Steps need numeric observations");
          if (check==="final" || check==="always") requireValue(scalar(rule.equals),"Specify an expected value");
          values.forEach((v,i)=>{
            const t = frames[i].t;
            if (check==="steady" && !same(start,v[field])) failAt(t,"Changed from initial value");
            if (check==="step" && i && !same(values[i-1][field],v[field])) failAt(t,"Exceeded step tolerance");
            if ((check==="always" || (check==="final" && i===values.length-1)) && !same(rule.equals,v[field]))
              failAt(t,"Unexpected value");
          });
          if (check==="changed" && same(start,values.at(-1)[field])) failAt(frames.at(-1).t,"No lasting change");
          break;
        }
        default: throw Error("Unknown check");
      }
      const hidden = frames.some(f=>f.hidden);
      results.push({rule,status:bad!==undefined?"FAIL":hidden?"UNVERIFIED":"PASS",
        atMs:bad,reason:reason ?? (hidden ? "Hidden during capture" : undefined)});
    } catch(e) { results.push({rule,status:"UNVERIFIED",reason:e.message}); }
  }
  const summary = {scope:run.scope, results, timing:timing(trace)};
  if (baseline) {
    const other = baseline.interaction;
    const compatible = other?.scope === run.scope && baseline.unit === trace.unit &&
      Array.isArray(other.frames) && ordered(other.frames) && ["width","height"].every(k=>
        number(frames[0][k]) && other.frames.every(f=>f[k]===frames[0][k]) && frames.every(f=>f[k]===frames[0][k]));
    const ref = compatible && timing(baseline);
    summary.baseline = ref && summary.timing ? { ...ref, motion:other.motion,
      p95DeltaMs:summary.timing.p95Ms-ref.p95Ms, cadenceMs:ref.medianMs } :
      {status:"UNVERIFIED",reason:"Missing or incomparable baseline"};
  }
  const failed = results.filter(x=>x.status==="FAIL").sort((a,b)=>a.atMs-b.atMs);
  if (ordinal) {
    summary.firstFailureIndex = failed[0]?.atMs ?? null;
    for (const r of results) {
      if (r.atMs !== undefined) r.atIndex=r.atMs;
      delete r.atMs;
    }
  } else summary.firstFailureMs = failed[0]?.atMs ?? null;
  summary.status = results.some(x=>x.status==="UNVERIFIED") || summary.baseline?.status==="UNVERIFIED" ?
    "UNVERIFIED" : failed.length ? "FAIL" : "PASS";
  return summary;
}

if (process.argv[1] && existsSync(process.argv[1]) && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const args = process.argv.slice(2).map(f=>JSON.parse(readFileSync(f,"utf8")));
    if (args.length < 2 || args.length > 3) throw Error("Use interaction.mjs trace.json plan.json [baseline.json]");
    const result=reviewInteraction(...args);
    console.log(JSON.stringify(result,null,2));
    process.exitCode={PASS:0,FAIL:1,UNVERIFIED:2}[result.status];
  } catch(e) { console.error("Unverified:",e.message);process.exitCode=2; }
}
