import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

const [input, output, skill] = process.argv.slice(2);
const { CC = "cc", CXX = "c++", CGLTF_DIR } = process.env;
if (!input || !output || !skill || !CGLTF_DIR)
  throw Error("Usage: CGLTF_DIR=... node run.mjs INPUT OUTPUT SKILL_DIR");

const source = import.meta.dirname;
const scripts = resolve(skill, "scripts");
const fixture = resolve(input, "mobile.glb");
const bytes = readFileSync(fixture);
const sidecar = readFileSync(resolve(input, "mobile.json"));
const data = JSON.parse(sidecar);
assert(!existsSync(resolve(output, "result.json")), "Use a fresh output directory");
const digest = createHash("sha256").update(bytes).digest("hex");
assert.equal(digest, data.sha256, "stale GLB or sidecar");
assert.equal(data.version, 1);
assert.equal(new Set(data.names).size, data.names.length);
assert.ok(data.names.length > 1 && data.samples.length > 0);
for (const { seconds, loop } of data.samples)
  assert.ok(Number.isFinite(seconds) && typeof loop === "boolean");

// Send only expectations and the host clock. Pose input is decoded from GLB.
function schedule({ names, parents, rest, tracks, times, values, samples }) {
  const arrays = [parents, rest.map(Math.fround), tracks, times.map(Math.fround), values.map(Math.fround)];
  return [
    names.length, ...names.map((name) => JSON.stringify(name)),
    ...arrays.map((a) => [a.length, ...a].join(" ")),
    samples.length, ...samples.map(({ seconds, loop }) => [seconds, Number(loop)].join(" ")), ""
  ].join("\n");
}

mkdirSync(output, { recursive: true });
const build = mkdtempSync(resolve(output, ".native-"));
try {
  const exe = join(build, "inspect");
  const cObject = join(build, "replay.o");
  const flags = ["-O3", "-DNDEBUG", "-Wall", "-Wextra", "-Wpedantic", "-I", scripts];
  execFileSync(CC, ["-std=c11", ...flags, "-c", join(source, "replay.c"), "-o", cObject],
    { stdio: "inherit" });
  execFileSync(CXX, ["-std=c++20", ...flags, "-isystem", resolve(CGLTF_DIR), join(source, "inspect.cpp"),
    join(scripts, "pose.cpp"), cObject, "-o", exe], { stdio: "inherit" });

  function run(path, expected) {
    const result = spawnSync(exe, [path], {
      input: schedule(expected), encoding: "utf8", maxBuffer: 64 * 1024 * 1024, timeout: 60000
    });
    if (result.error) throw result.error;
    return result;
  }
  function reject(path, expected, reason) {
    const result = run(path, expected);
    assert.equal(result.status, 1, result.stderr);
    assert.match(result.stderr, reason);
    assert.equal(result.stdout, "", "a failed load emitted partial results");
  }
  const truncated = join(build, "truncated.glb");
  writeFileSync(truncated, bytes.subarray(0, 12));
  reject(truncated, data, /GLB/);
  reject(fixture, { ...data, names: data.names.with(0, data.names[1]) }, /node name/);
  const root = data.parents.indexOf(-1);
  assert.ok(root >= 0);
  reject(fixture, { ...data, parents: data.parents.with(root, root) }, /parents/);

  const result = run(fixture, data);
  assert.equal(result.status, 0, result.stderr);
  const report = JSON.parse(result.stdout);
  assert.equal(report.samples.length, data.samples.length);
  for (const { local, world } of report.samples) {
    for (const matrices of [local, world]) {
      assert.equal(matrices.length, data.names.length * 16);
      assert.ok(matrices.every(Number.isFinite));
    }
  }
  assert.ok(report.samples.some(({ world }) => world.some((v, i) => v !== report.samples[0].world[i])));
  report.sourceSha256 = digest;
  report.sidecarSha256 = createHash("sha256").update(sidecar).digest("hex");
  const staged = join(build, "result.json");
  writeFileSync(staged, JSON.stringify(report) + "\n");
  renameSync(staged, resolve(output, "result.json"));
  console.log("Native replay passed", report.samples.length, "poses", report.telemetry);
} finally {
  rmSync(build, { recursive: true, force: true });
}
