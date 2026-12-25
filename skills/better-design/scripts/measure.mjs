// Validate observations from any UI test. All distances share one coordinate space.
// node measure.mjs observed.json project-rules.json
import { existsSync, readFileSync, realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";

const object = x => x !== null && typeof x === "object" && !Array.isArray(x);
const scalar = x => Number.isFinite(x) || typeof x === "boolean" || typeof x === "string";
function requireValue(ok, why) {
  if (!ok) throw new Error(why);
}
function keys(value, allowed) {
  requireValue(object(value), "Expected an object");
  for (const key of Object.keys(value)) requireValue(allowed.includes(key), "Unknown option: " + key);
}

export function validateProfile(profile) {
  keys(profile, ["unit", "selectors", "checks"]);
  requireValue(["css-px", "pt", "dp", "px", "user"].includes(profile.unit), "Specify the measurement unit");
  requireValue(Array.isArray(profile.checks) && profile.checks.length > 0, "No checks supplied");
  if ("selectors" in profile) {
    requireValue(object(profile.selectors), "Selectors must map IDs to CSS selectors");
    for (const [id, selector] of Object.entries(profile.selectors)) {
      requireValue(id.trim() && typeof selector === "string" && selector.trim(), "Invalid selector for " + id);
    }
  }
}

function check(snapshot, rule, before) {
  const common = ["node", "tolerance"];
  const node = id => {
    requireValue(typeof id === "string" && id.trim() && Object.hasOwn(snapshot.nodes, id),
      "Missing observation for " + id);
    const n = snapshot.nodes[id];
    requireValue(object(n) && !n.unavailable, n?.unavailable || "Invalid observation for " + id);
    return n;
  };
  function box(id) {
    const n = node(id);
    const { x, y, width, height } = n;
    requireValue([x, y, width, height].every(Number.isFinite) && width > 0 && height > 0,
      "Missing or empty bounds for " + id);
    return { ...n, left: x, top: y, right: x + width, bottom: y + height,
      centerX: x + width / 2, centerY: y + height / 2 };
  }
  const tol = rule.tolerance === undefined ? 0 : rule.tolerance;
  requireValue(Number.isFinite(tol) && tol >= 0, "Invalid tolerance");
  const near = (a,b) => Math.abs(a-b) <= tol;
  const result = (pass, actual) => ({ status: pass ? "PASS" : "FAIL", rule, actual });
  if ("steady" in rule) {
    keys(rule, [...common, "steady"]);
    const frames = node(rule.node).frames;
    requireValue(Array.isArray(frames) && frames.length >= 2, "Need a baseline and subsequent frames");
    requireValue(Array.isArray(rule.steady) && rule.steady.length, "Specify fields to track");
    const changes = rule.steady.map(field => {
      requireValue(typeof field === "string" && frames.every(f => Number.isFinite(f?.[field])),
        "Missing frame measurement: " + field);
      const baseline = frames[0][field];
      let worst = 0;
      for (let i = 1; i < frames.length; i++) {
        if (Math.abs(frames[i][field]-baseline) > Math.abs(frames[worst][field]-baseline)) worst = i;
      }
      return {field, baseline, frame:worst, delta:frames[worst][field]-baseline};
    });
    return result(changes.every(c => Math.abs(c.delta) <= tol), changes);
  }
  if ("loading" in rule) {
    keys(rule, ["loading"]);
    const frames = snapshot.loading;
    requireValue(["empty","content"].includes(rule.loading), "Expected empty or content");
    requireValue(Array.isArray(frames) && frames.every(f => object(f) &&
      ["pending","empty","content"].every(k => typeof f[k] === "boolean") &&
      (f.skeleton === null || typeof f.skeleton === "string" || Number.isInteger(f.skeleton))),
      "Missing loading evidence");
    const start = frames.findIndex(f => f.pending);
    const final = frames.at(-1);
    requireValue(start >= 0 && !final.pending, "Capture one load from pending through settlement");
    // Ignore an empty state from the previous view and a legitimate final empty result.
    let end = frames.length;
    if (rule.loading === "empty") {
      while (end > start && !frames[end-1].pending && frames[end-1].empty) end--;
    }
    const emptyDuringLoad = frames.slice(start,end).filter(f=>f.empty).length;
    const skeletonPhases = frames.filter((f,i)=>i>=start && f.skeleton!==null &&
      (i===start || f.skeleton!==frames[i-1].skeleton)).length;
    const settled = final[rule.loading] && final.empty !== final.content && final.skeleton === null;
    return result(settled && !emptyDuringLoad && skeletonPhases <= 1,
      {emptyDuringLoad, skeletonPhases, final});
  }
  if ("isolatedPoints" in rule) {
    keys(rule, ["node","isolatedPoints"]);
    const values = rule.isolatedPoints, seen = node(rule.node).visiblePoints;
    requireValue(Array.isArray(values) && values.every(x=>x===null || Number.isFinite(x)),
      "Use finite numbers with null gaps");
    requireValue(Array.isArray(seen) && seen.every(i=>Number.isInteger(i) && i>=0 && i<values.length),
      "Missing or invalid marker indices");
    const expected = [];
    for (const [i,value] of values.entries()) {
      if (value!==null && values[i-1]==null && values[i+1]==null) expected.push(i);
    }
    requireValue(expected.length, "Fixture has no isolated values");
    const missing = expected.filter(i=>!seen.includes(i));
    return result(!missing.length, {expected,missing});
  }
  if ("stable" in rule || "changed" in rule) {
    const mode = "stable" in rule ? "stable" : "changed";
    keys(rule, [...common, mode]);
    const fields = rule[mode];
    requireValue(before && before.unit === snapshot.unit && object(before.nodes),
      "Supply an earlier snapshot in the same units");
    requireValue(Array.isArray(fields) && fields.length && fields.every(f => typeof f === "string" && f),
      "Supply field names for the transition");
    const prior = "node" in rule ? before.nodes[rule.node] : before;
    const now = "node" in rule ? node(rule.node) : snapshot;
    requireValue(object(prior) && !prior.unavailable, "Missing earlier observation for " + rule.node);
    const transitions = fields.map(field => {
      const a=prior[field], b=now[field];
      requireValue(Object.hasOwn(prior,field) && Object.hasOwn(now,field) && scalar(a) && scalar(b)
        && typeof a === typeof b, "Missing or incompatible observations for " + field);
      const same = Number.isFinite(a) ? near(a,b) : a===b;
      return {field, before:a, after:b, same};
    });
    return result(transitions.every(t => t.same === (mode==="stable")),transitions);
  }
  if ("separate" in rule) {
    keys(rule, [...common,"separate","minGap"]);
    const a=box(rule.node), b=box(rule.separate);
    const minimum = rule.minGap === undefined ? 0 : rule.minGap;
    requireValue(Number.isFinite(minimum) && minimum >= 0 && rule.separate !== rule.node, "Invalid gap or identical nodes");
    const dx = Math.max(b.left-a.right, a.left-b.right);
    const dy = Math.max(b.top-a.bottom, a.top-b.bottom);
    const gap = dx<0 && dy<0 ? Math.max(dx,dy) : Math.hypot(Math.max(0,dx),Math.max(0,dy));
    return result(gap+tol >= minimum, {gap});
  }
  if ("align" in rule) {
    keys(rule, [...common, "align", "with"]);
    requireValue(["left","top","right","bottom","centerX","centerY"].includes(rule.align), "Unknown edge");
    const a = box(rule.node)[rule.align], b = box(rule.with)[rule.align];
    return result(near(a, b), {a, b, delta:a-b});
  }
  if ("inside" in rule) {
    keys(rule, [...common, "inside", "inset", "concentric"]);
    requireValue(rule.inside !== rule.node, "A node cannot contain itself");
    requireValue(!("concentric" in rule) || typeof rule.concentric === "boolean", "Invalid concentric flag");
    const outer = box(rule.inside), inner = box(rule.node);
    const gaps = [inner.left - outer.left, inner.top - outer.top,
      outer.right - inner.right, outer.bottom - inner.bottom];
    const actual = {gaps};
    let ok = gaps.every(g => g >= -tol);
    if ("inset" in rule) {
      requireValue(Number.isFinite(rule.inset) && rule.inset >= 0, "Invalid uniform inset");
      ok &&= gaps.every(g => near(g, rule.inset));
    }
    if (rule.concentric) {
      for (const n of [outer, inner]) {
        requireValue(Number.isFinite(n.radius) && n.radius >= 0 && n.radius <= Math.min(n.width, n.height)/2,
          "Need resolved circular radii in the same units as the bounds");
      }
      // A single circular radius describes all four corners only for a uniform inset.
      actual.radius = inner.radius;
      actual.expectedRadius = Math.max(0, outer.radius - gaps[0]);
      ok &&= Math.max(...gaps) - Math.min(...gaps) <= tol && near(inner.radius, actual.expectedRadius);
    }
    return result(ok, actual);
  }
  keys(rule, [...common, "field", "equals", "min", "max"]);
  const target = "node" in rule ? node(rule.node) : snapshot;
  requireValue(typeof rule.field === "string" && Object.hasOwn(target, rule.field)
    && scalar(target[rule.field]), "Missing scalar measurement: " + rule.field);
  const value = target[rule.field];
  if ("equals" in rule) {
    requireValue(!("min" in rule || "max" in rule) && scalar(rule.equals), "Expected a single scalar");
    requireValue(!tol || Number.isFinite(rule.equals), "Tolerance requires numeric values");
    return result(Number.isFinite(value) && Number.isFinite(rule.equals) ? near(value,rule.equals) : value === rule.equals, value);
  }
  requireValue(Number.isFinite(value) && ("min" in rule || "max" in rule)
    && (!("min" in rule) || Number.isFinite(rule.min)) && (!("max" in rule) || Number.isFinite(rule.max))
    && !(rule.min > rule.max), "Invalid numeric range or observation");
  return result((!("min" in rule) || value >= rule.min - tol) && (!("max" in rule) || value <= rule.max + tol), value);
}

export function review(snapshot, profile, before) {
  validateProfile(profile);
  requireValue(snapshot?.unit === profile.unit && object(snapshot.nodes), "Missing nodes or incompatible measurement units");
  return profile.checks.map(rule => {
    try { return check(snapshot, rule, before); }
    catch (e) { return {status:"UNVERIFIED", rule, reason:e.message}; }
  });
}

if (process.argv[1] && existsSync(process.argv[1]) && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const args=process.argv.slice(2);
    requireValue(args.length===2 || (args.length===4 && args[2]==="--before"),
      "usage: node measure.mjs snapshot.json rules.json [--before earlier.json]");
    const load=p=>JSON.parse(readFileSync(p,"utf8"));
    const snapshot=load(args[0]), profile=load(args[1]);
    const results = review(snapshot, profile, args[3] ? load(args[3]) : undefined);
    console.log(JSON.stringify({unit:snapshot.unit, results}, null, 2));
    process.exitCode = results.some(r=>r.status==="UNVERIFIED") ? 2 : results.some(r=>r.status==="FAIL") ? 1 : 0;
  } catch (e) { console.error("UNVERIFIED: " + e.message); process.exitCode = 2; }
}
