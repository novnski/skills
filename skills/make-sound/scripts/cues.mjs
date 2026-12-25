// Compare cue intentions with a captured performance. Times are relative milliseconds.
// node cues.mjs sheet.json trace.json
import { existsSync, readFileSync, realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";

const number = Number.isFinite;
const validId = id => typeof id === "string" && id.trim().length > 0;
function requireInput(ok, detail) {
  if (!ok) throw Error(detail);
}
function nonnegative(n) { return number(n) && n >= 0; }

// Untimed host observations can establish trigger coverage without asserting latency.
export function reviewSignals(sheet, trace) {
  const {cues, minPeak, maxPeak} = sheet;
  requireInput(Array.isArray(cues) && cues.length && number(minPeak) && minPeak>0 &&
    (maxPeak===undefined || (number(maxPeak) && maxPeak>=minPeak)) &&
    Array.isArray(trace.signals), "Supply expected cues, a signal floor and observations");
  const ids = new Set();
  const rows = cues.map(cue=>{
    const {id, hz, cents=5}=cue;
    requireInput(validId(id) && !ids.has(id) && number(hz) && hz>0 && nonnegative(cents), "Invalid expected note");
    ids.add(id);
    const observed=trace.signals.filter(s=>s.id===id);
    if (!observed.length) return {id,status:"UNVERIFIED",reason:"No observation"};
    if (observed.length>1) return {id,status:"FAIL",reason:"Duplicate observation"};
    const {tones,peak,pressed}=observed[0];
    if (!nonnegative(peak) || typeof pressed!=="boolean" ||
        !Array.isArray(tones) || !tones.every(t=>number(t)&&t>0)) {
      return {id,status:"UNVERIFIED",reason:"Missing tone, peak or pressed state"};
    }
    const issues=[];
    if (!tones.some(t=>Math.abs(1200*Math.log2(t/hz))<=cents)) issues.push("Missing pitch");
    if (peak<minPeak || (maxPeak!==undefined && peak>maxPeak))issues.push("Signal outside range");
    if (!pressed) issues.push("No visible press");
    return {id,status:issues.length?"FAIL":"PASS",issues};
  });
  for (const signal of trace.signals) {
    requireInput(validId(signal.id),"Invalid signal ID");
    if (!ids.has(signal.id))rows.push({id:signal.id,status:"FAIL",reason:"Unexpected signal"});
  }
  return rows;
}

export function reviewCues(sheet, trace) {
  if (sheet.mode==="signals") return reviewSignals(sheet,trace);
  requireInput(sheet.mode===undefined || sheet.mode==="timed","Unknown scoring mode");
  const { cues = [], quiet = [], maxGapMs, minPeak, maxPeak } = sheet;
  requireInput(Array.isArray(cues) && Array.isArray(quiet) && (cues.length || quiet.length), "Provide cues or a silence window");
  requireInput(number(maxGapMs) && maxGapMs > 0, "Supply the largest acceptable gap in observed levels");
  requireInput((!cues.length || (number(minPeak) && minPeak > 0)) &&
    (maxPeak == null || (nonnegative(maxPeak) && (!cues.length || maxPeak >= minPeak))), "Invalid peak settings");
  const { events, levels } = trace;
  requireInput(Array.isArray(events) && Array.isArray(levels), "Missing events or levels");
  const observations = new Map(), names = new Set(), rows = [];
  const record = (id, status, reason, extra = {}) => rows.push({ id, status, reason, ...extra });
  let last = -Infinity;
  for (const event of events) {
    requireInput(validId(event.id) && nonnegative(event.t) && event.t >= last &&
      ["input","on","visual","off","end"].includes(event.kind), "Bad event or unordered clock");
    last = event.t;
    if (!observations.has(event.id)) observations.set(event.id, []);
    observations.get(event.id).push(event);
  }
  last = -Infinity;
  for (const level of levels) {
    requireInput(nonnegative(level.t) && level.t >= last &&
      (nonnegative(level.peak) || (typeof level.state === "string" && level.state !== "running")), "Invalid meter sample");
    last = level.t;
  }
  const live = levels.filter(l => number(l.peak));
  function range(from, to) {
    const data = live.filter(s => s.t >= from && s.t <= to);
    let prev = from;
    for (const s of data) {
      if (s.t - prev > maxGapMs) return null;
      prev = s.t;
    }
    if (!data.length || to - prev > maxGapMs || levels.some(l => !number(l.peak) && l.t >= from && l.t <= to)) return null;
    return data;
  }
  for (const cue of cues) {
    const { id, hz, cents = 5, atMs, lagMs, leadMs = 0, visualMs, tailMs } = cue;
    requireInput(validId(id) && !names.has(id) && nonnegative(leadMs) && number(lagMs) && lagMs > 0 &&
      nonnegative(cents) && [atMs, visualMs, tailMs].every(n => n === undefined || nonnegative(n)) &&
      (hz === undefined || (number(hz) && hz > 0)), "Invalid or duplicate cue");
    names.add(id);
    const group = observations.get(id) ?? [];
    const at = k => group.find(e => e.kind === k);
    const input = at("input"), on = at("on"), visual = at("visual"), off = at("off"), end = at("end");
    const origin = atMs ?? input?.t;
    if (new Set(group.map(e => e.kind)).size !== group.length) {
      record(id, "FAIL", "Duplicate cue event");
      continue;
    }
    if (!number(origin)) { record(id, "UNVERIFIED", "Missing input time"); continue; }
    const from = Math.max(0, origin - leadMs), to = origin + lagMs;
    const samples = range(from, to);
    const heard = samples?.find(s => s.t >= (on?.t ?? from) && s.peak >= minPeak);
    if (!on) { record(id, "FAIL", "Missing voice start"); continue; }
    const issues = [], unknown = [];
    if (on.t < from || on.t > to) issues.push("Voice outside cue window");
    if (hz !== undefined) {
      if (!number(on.hz) || on.hz <= 0) unknown.push("No pitch observation");
      else if (Math.abs(1200 * Math.log2(on.hz / hz)) > cents) issues.push("Wrong pitch");
    }
    if (!samples) unknown.push("Incomplete level coverage");
    else if (!heard) issues.push("No audible signal in window");
    else if (samples.some(s=>s.t<on.t && s.peak>=minPeak)) unknown.push("Existing signal masks onset");
    if (visualMs !== undefined) {
      if (!visual) unknown.push("Missing visual event");
      else if (heard && Math.abs(heard.t - visual.t) > visualMs) issues.push("Visual and signal diverged");
    }
    if (off && off.t < on.t || end && end.t < (off ?? on).t) issues.push("Voice events out of order");
    if (tailMs !== undefined) {
      if (!off) issues.push("Voice not released");
      else if (!end) {
        if (last >= off.t + tailMs) issues.push("Voice still open after release");
        else unknown.push("Recording stopped before tail");
      } else if (end.t - off.t > tailMs) issues.push("Voice tail exceeded");
    }
    record(id, issues.length ? "FAIL" : unknown.length ? "UNVERIFIED" : "PASS",
      [...issues,...unknown].join(", ") || "Cue matched", {
        onMs: on.t - origin, signalMs: heard ? heard.t - origin : null,
        visualMs: visual ? visual.t - origin : null, pitchHz: on.hz ?? null
      });
  }
  for (const id of observations.keys()) if (!names.has(id)) record(id,"FAIL","Unexpected cue");
  for (const q of quiet) {
    requireInput(validId(q.id) && !names.has(q.id) && nonnegative(q.fromMs) &&
      number(q.toMs) && q.toMs > q.fromMs && nonnegative(q.maxPeak), "Invalid silence window");
    names.add(q.id);
    const data = range(q.fromMs,q.toMs);
    const loud = data?.find(s=>s.peak > q.maxPeak);
    if (!data) record(q.id,"UNVERIFIED","Missing silence coverage");
    else if (loud) record(q.id,"FAIL","Unexpected signal",{atMs:loud.t,peak:loud.peak});
    else record(q.id,"PASS","Silence window matched");
  }
  if (maxPeak != null) {
    if (!live.length) record("bus","UNVERIFIED","No live signal samples");
    const loud = live.find(l=>l.peak > maxPeak);
    if (loud) record("bus","FAIL","Peak limit exceeded",{atMs:loud.t,peak:loud.peak});
  }
  return rows;
}

if (process.argv[1] && existsSync(process.argv[1]) && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const [sheet, trace] = process.argv.slice(2).map(p=>JSON.parse(readFileSync(p,"utf8")));
    const rows = reviewCues(sheet, trace);
    console.log(JSON.stringify(rows,null,2));
    process.exitCode = rows.some(r=>r.status==="UNVERIFIED") ? 2 : Number(rows.some(r=>r.status==="FAIL"));
  } catch (e) { console.error(e.message); process.exitCode = 2; }
}
