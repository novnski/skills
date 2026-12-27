import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFile, mkdir, mkdtemp, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";

const args = process.argv.slice(2);
if (args.length < 4 || args.length > 5) {
  throw new Error("Usage: node run.mjs INPUT OUTPUT PORTABLE_3D PACKAGE_ROOT [CHROMIUM]");
}
const [input, output, skill, packages, executablePath] = args.map(arg => resolve(arg));
const sidecar = await readFile(join(input, "mobile.json"));
const fixture = JSON.parse(sidecar);
const digest = createHash("sha256").update(await readFile(join(input, "mobile.glb"))).digest("hex");
if (digest !== fixture.sha256) throw new Error("The GLB and sidecar do not match");
const require = createRequire(join(packages, "package.json"));
const { chromium } = require("playwright");
const { build } = require("esbuild");
await mkdir(output, { recursive: true });
const cwd = await mkdtemp(join(output, "build-"));
const local = file => join(cwd, file);
await symlink(join(packages, "node_modules"), local("node_modules"), "junction");
await copyFile(new URL("./replay.ts", import.meta.url), local("replay.ts"));
await copyFile(join(skill, "scripts", "pose.ts"), local("pose.ts"));
const options = { cwd, stdio: "inherit" };
execFileSync(process.execPath, [require.resolve("typescript/bin/tsc"), "--noEmit", "--strict",
  "--target", "ES2022", "--module", "ESNext", "--moduleResolution", "bundler",
  "--skipLibCheck", "replay.ts"], options);
const exports = ["_malloc", "_free", "_p3_version", "_p3_asset_create", "_p3_asset_destroy",
  "_p3_player_create", "_p3_player_destroy", "_p3_sample", "_p3_reset", "_p3_node_count",
  "_p3_local", "_p3_world"];
execFileSync("em++", [join(skill, "scripts", "pose.cpp"), "-std=c++20", "-O2", "-fexceptions",
  "--no-entry", "-sENVIRONMENT=web", "-sMODULARIZE=1", "-sEXPORT_ES6=1",
  "-sALLOW_MEMORY_GROWTH=1", "-sABORTING_MALLOC=0", "-sEXPORTED_RUNTIME_METHODS=HEAPU8",
  "-sEXPORTED_FUNCTIONS=" + exports.join(","), "-o", "core.mjs"], options);
await build({ absWorkingDir: cwd, entryPoints: ["replay.ts"], outfile: "app.js", bundle: true,
  format: "esm", platform: "browser", target: "es2022" });

const origin = "http://localhost/";
const files = new Map([
  ["app.js", [local("app.js"), "text/javascript"]],
  ["core.mjs", [local("core.mjs"), "text/javascript"]],
  ["core.wasm", [local("core.wasm"), "application/wasm"]],
  ["mobile.glb", [join(input, "mobile.glb"), "model/gltf-binary"]],
  ["mobile.json", [join(input, "mobile.json"), "application/json"]],
]);
const browser = await chromium.launch({ executablePath, headless: true, args: ["--use-angle=swiftshader"] });
let watchdog;
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 600 } });
  await page.route("**/*", route => {
    const url = route.request().url();
    if (url === origin) return route.fulfill({ contentType: "text/html", body: "<!doctype html>" });
    const match = url.startsWith(origin) && files.get(url.slice(origin.length));
    if (!match) return route.abort();
    const [path, contentType] = match;
    return route.fulfill({ path, contentType });
  });
  page.on("console", msg => { if (msg.type() === "error") console.error(msg.text()); });
  await page.goto(origin);
  const { frames, result } = await Promise.race([
    page.evaluate(async () => (await import("./app.js")).run()),
    new Promise((_, reject) => {
      watchdog = setTimeout(() => reject(new Error("Browser replay stalled after 45 s")), 45000);
    }),
  ]);
  for (const [name, png] of Object.entries(frames)) {
    if (!/^(frame-[0-4]|narrow)\.png$/.test(name) || !png.startsWith("data:image/png;base64,")) {
      throw new Error("Invalid frame");
    }
    await writeFile(join(output, name), Buffer.from(png.split(",")[1], "base64"), {flag:"wx"});
  }
  result.browser = browser.version();
  result.sha256 = digest;
  result.sidecarSha256 = createHash("sha256").update(sidecar).digest("hex");
  await writeFile(join(output, "result.json"), JSON.stringify(result) + "\n", {flag:"wx"});
  const { intervalsUsec, ...render } = result.render;
  console.log({ ...result, samples: result.samples.length, render });
} finally {
  clearTimeout(watchdog);
  await browser.close();
}
await rm(cwd, { recursive: true });
