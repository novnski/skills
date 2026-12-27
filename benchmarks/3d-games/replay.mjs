// Exercise installed packages against fresh source, exported files and keyboard input.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const [dir, mode] = process.argv.slice(2);
assert(dir && ["game", "art"].includes(mode), "replay.mjs <fresh project> art|game");
const here = fileURLToPath(new URL(".", import.meta.url));
const installed = resolve(dir, ".agents/skills");
const path = name => join(resolve(dir), name);
assert(existsSync(installed) && !existsSync(path(mode === "art" ? "before.blend" : "wide-1.png")),
  "Use a fresh install directory for each replay");
const write = (name, data) => writeFileSync(path(name), JSON.stringify(data, null, 2));
const read = name => JSON.parse(readFileSync(path(name), "utf8"));
function run(name, executable, args, status) {
  const p = spawnSync(executable, args, { encoding: "utf8", cwd: resolve(dir), timeout: 90000 });
  if (p.error) throw p.error;
  writeFileSync(path(name + ".log"), p.stdout + p.stderr);
  assert.equal(p.status, status, name + "\n" + (p.stdout + p.stderr).slice(-1200));
  console.log(name, "expected exit", status);
  return p.stdout;
}

if (mode === "art") {
  const dcc = process.env.DCC || "blender";
  const start = ["-b", "--factory-startup", "--disable-autoexec", "-t", "2", "--python-exit-code", "2"];
  const prop = join(here, "prop.py");
  const probe = join(installed, "make-3d/scripts/contact.py");
  const spec = { marker: "Rim", surface: "Pad", frames: [1,12,24], maxGapM: 0.001 };
  run("build", dcc, [...start, "--python", prop, "--", "build", resolve(dir)], 0);
  for (const name of ["before", "after", "missing"]) {
    write(name + "-spec.json", name === "missing" ? {...spec, marker:"Absent"} : spec);
    run(name, dcc, [...start, path(name === "before" ? "before.blend" : "after.blend"),
      "--python", probe, "--", path(name+"-spec.json"), path(name+".json")], name === "after" ? 0 : 2);
  }
  const before = read("before.json"), after = read("after.json");
  assert(!existsSync(path("missing.json")));
  assert.match(readFileSync(path("missing.log"),"utf8"), /Name a marker and a distinct mesh/);
  assert(readFileSync(path("before.png")).length && readFileSync(path("after.png")).length);
  assert.equal(before.pass, false);
  assert.deepEqual(before.samples.filter(s => s.gapM > spec.maxGapM).map(s => s.frame), [12]);
  assert(Math.abs(before.samples[1].gapM - 0.032) < 1e-5);
  assert(after.pass && after.samples.length === 3 && after.samples.every(s => s.gapM < 1e-5 && s.triangles > 188));
  run("roundtrip", dcc, [...start, "--python", prop, "--", "readback", resolve(dir)], 0);
  console.log("Reimport", read("readback.json"));
  for (const mode of ["build", "readback"]) {
    run("motion-" + mode, dcc, [...start, "--python", join(here, "rig.py"), "--", mode, resolve(dir)], 0);
    console.log(mode, "eye height (m)", read("motion-" + mode + ".json").map(s => s.eyeHeightM));
  }
} else {
  const audit = join(installed, "make-games/scripts/trace.mjs");
  function check(name, plan, trace, status) {
    write(name+"-plan.json", plan);
    write(name+"-trace.json", trace);
    const result = run(name, process.execPath, [audit, path(name+"-plan.json"), path(name+"-trace.json")], status);
    if (status !== 2) {
      const report = JSON.parse(result);
      write(name+".json", report);
      assert.equal(report.pass, status === 0);
      return report;
    }
  }
  const plan = { route: "east", events: ["Deep water","Gate locked","Light collected","Across!","Find the light"] };
  const { chromium } = await import(process.env.PLAYWRIGHT || "playwright");
  const browser = await chromium.launch({headless:true, executablePath:process.env.CHROMIUM || undefined});
  try {
    for (const [name, width] of [["wide",960],["narrow",340],["broken",960]]) {
      const page = await browser.newPage({viewport:{width,height:600}});
      await page.goto(new URL("crossing.html"+(name==="broken"?"#broken":""), import.meta.url).href);
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.documentElement.scrollHeight <= innerHeight));
      const events = [], positions = [];
      for (const keys of [["Down"],["Right","Right","Right","Right"],["Left","Up"],["Down","Right","Right"],["r"]]) {
        for (const k of keys) await page.keyboard.press(k==="r"?k:"Arrow"+k);
        events.push(await page.locator("output").innerText());
        positions.push(await page.locator("#player").getAttribute("transform"));
        await page.screenshot({path:path(name+"-"+events.length+".png")});
      }
      assert.equal(await page.locator("#player").getAttribute("transform"), "translate(40 120)");
      assert(await page.locator("#lamp").isVisible() && await page.locator("#gate").isVisible());
      const report = check(name, plan, {route:"east",events}, name==="broken"?1:0);
      assert.equal(report.timing, null);
      if (name === "broken") {
        assert.equal(events[1],"Across!");
        assert.equal(positions[1],"translate(360 120)");
      } else {
        assert.deepEqual(positions, ["translate(40 120)","translate(280 120)","translate(200 40)",
          "translate(360 120)","translate(40 120)"]);
        for (const key of ["ArrowRight","ArrowUp","ArrowRight","ArrowDown","ArrowRight","ArrowRight"]) {
          await page.keyboard.press(key);
        }
        assert.equal(await page.locator("output").innerText(), "Across!");
      }
      await page.close();
    }
  } finally { await browser.close(); }

  // Synthetic data tests the arithmetic, separately from browser behavior.
  const limits = { ...plan, timing:{minFrames:40, maxP95Ms:17, maxFrameMs:34},
    plants:[{id:"left", start:4, end:6, maxSlipM:0.02, maxGapM:0.01}] };
  const frames = [...Array(39).fill(16), 30];
  const data = { ...plan, frameMs:frames, plants:{left:[[4,0,0,0],[5,0.005,0,0.001],[6,0,0,0]]} };
  const baseline = check("synthetic", limits, data, 0);
  assert.equal(baseline.timing.p95Ms,16);
  assert.equal(baseline.timing.worstMs,30);
  const hitch = check("hitch", limits, {...data,frameMs:[...frames.slice(0,-1),68]}, 1);
  assert.equal(hitch.timing.p95Ms,16);
  check("slide", limits, {...data,plants:{left:[[4,0,0,0],[5,0.03,0,0],[6,0,0,0]]}}, 1);
  check("sink", limits, {...data,plants:{left:[[4,0,0,0],[5,0,0,-0.02],[6,0,0,0]]}}, 1);
  check("truncated", limits, {...data,plants:{left:[[4,0,0,0],[6,0,0,0]]}}, 2);
  check("empty", limits, {...data,frameMs:[]}, 2);
  check("wrong-route", limits, {...data,route:"west"}, 2);
  check("invalid", limits, {...data,frameMs:[...frames,null]}, 2);
}
