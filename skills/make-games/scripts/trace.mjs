// Compare a recorded route to separately specified checkpoints and optional budgets.
import { readFileSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";

function requireData(valid, reason) {
  if (!valid) throw new Error(reason);
}
function fields(data, required, optional = []) {
  const names = [...required, ...optional];
  requireData(data && typeof data === "object" && !Array.isArray(data)
    && required.every(key => Object.hasOwn(data, key))
    && Object.keys(data).every(key => names.includes(key)), "Expected fields " + names.join(", "));
}
const label = value => typeof value === "string" && value.trim().length > 0;
const limit = value => Number.isFinite(value) && value >= 0;

function compare(plan, trace) {
  fields(plan, ["route","events"], ["timing","plants"]);
  fields(trace, ["route","events"], ["frameMs","plants"]);
  requireData(label(plan.route) && trace.route === plan.route, "Missing or mismatched route");
  for (const {events} of [plan, trace]) {
    requireData(Array.isArray(events) && events.length && events.every(label), "Expected named checkpoints");
  }
  const failures = [];
  if (!isDeepStrictEqual(plan.events, trace.events)) {
    const index = plan.events.findIndex((event,i) => trace.events[i] !== event);
    failures.push("Unexpected event sequence at checkpoint " + (index < 0 ? plan.events.length + 1 : index + 1));
  }
  let timing = null;
  if ("timing" in plan || "frameMs" in trace) {
    const {minFrames, maxP95Ms, maxFrameMs} = plan.timing ?? {};
    fields(plan.timing, ["minFrames","maxP95Ms","maxFrameMs"]);
    requireData(Number.isSafeInteger(minFrames) && minFrames > 0 && limit(maxP95Ms)
      && limit(maxFrameMs) && maxFrameMs >= maxP95Ms && maxP95Ms > 0, "Invalid timing budget");
    const values = trace.frameMs;
    requireData(Array.isArray(values) && values.length >= minFrames
      && values.every(ms => Number.isFinite(ms) && ms > 0), "Insufficient or invalid frame times");
    const sorted = [...values].sort((a,b) => a-b);
    const rank = p => sorted[Math.ceil(p*sorted.length)-1];
    const worstMs = sorted.at(-1);
    timing = {frames:values.length, p50Ms:rank(.50), p95Ms:rank(.95), p99Ms:rank(.99),
      worstMs, worstIndex:values.indexOf(worstMs), overP95Limit:values.filter(v => v > maxP95Ms).length};
    if (timing.p95Ms > maxP95Ms) failures.push("P95 over budget");
    if (worstMs > maxFrameMs) failures.push("Worst frame over budget");
  }
  let plants = null;
  if ("plants" in plan || "plants" in trace) {
    requireData(Array.isArray(plan.plants) && plan.plants.length, "Expected plant windows");
    const ids = plan.plants.map(window => window.id);
    requireData(ids.every(label) && new Set(ids).size === ids.length, "Invalid or duplicate plant ID");
    fields(trace.plants, ids);
    plants = plan.plants.map(window => {
      fields(window, ["id","start","end","maxSlipM","maxGapM"]);
      const {id,start,end,maxSlipM,maxGapM} = window;
      requireData(Number.isSafeInteger(start) && Number.isSafeInteger(end) && end > start
        && limit(maxSlipM) && limit(maxGapM), "Invalid plant window " + id);
      const samples = trace.plants[id];
      requireData(Array.isArray(samples) && samples.length === end-start+1, "Incomplete window " + id);
      let slipM = 0, gapM = 0, slipTick = start, gapTick = start;
      for (const [index,row] of samples.entries()) {
        requireData(Array.isArray(row) && row.length === 4 && row.every(Number.isFinite)
          && row[0] === start+index, "Invalid sample in " + id);
        const [tick,u,v,gap] = row;
        const slip = Math.hypot(u-samples[0][1], v-samples[0][2]);
        requireData(Number.isFinite(slip), "Invalid distance in " + id);
        if (slip > slipM) { slipM = slip; slipTick = tick; }
        if (Math.abs(gap) > Math.abs(gapM)) { gapM = gap; gapTick = tick; }
      }
      if (slipM > maxSlipM) failures.push(id + " slipped");
      if (Math.abs(gapM) > maxGapM) failures.push(id + " lost contact or penetrated");
      return {id, slipM, slipTick, gapM, gapTick};
    });
  }
  return {route:plan.route, pass:!failures.length, failures, timing, plants};
}

try {
  const args = process.argv.slice(2);
  requireData(args.length === 2, "Usage: node trace.mjs plan.json run.json");
  const report = compare(...args.map(path => JSON.parse(readFileSync(path,"utf8"))));
  console.log(JSON.stringify(report,null,2));
  if (!report.pass) process.exitCode = 1;
} catch (error) {
  console.error("Unverified:",error.message);
  process.exitCode = 2;
}
