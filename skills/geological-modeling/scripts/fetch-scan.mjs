// Node 22+. Inspect a Poly Haven glTF set first. Write only to a new folder.
import { mkdir, writeFile, rm } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { createHash } from "node:crypto";

const [id, tier, out, ...extra] = process.argv.slice(2);
const usage = "node fetch-scan.mjs ASSET_ID 1k|2k|4k [NEW_DIRECTORY]";
const headers = { "User-Agent": "GeologicalModeling/1.0 (github.com/novnski/skills)" };
const limit = 256 * 1024 * 1024;
function check(ok, message) { if (!ok) throw Error(message); }

async function get(url, max) {
  const r = await fetch(url, { headers, redirect: "error", signal: AbortSignal.timeout(90000) });
  check(r.ok, "HTTP " + r.status + " for " + url);
  const chunks = [];
  let bytes = 0;
  for await (const chunk of r.body) {
    bytes += chunk.length;
    check(bytes <= max, "Response exceeded declared size");
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

async function main() {
  if (id === "--help") return console.log(usage);
  check(/^[a-z0-9][a-z0-9_-]{0,99}$/.test(id ?? "") &&
    /^(1|2|4)k$/.test(tier ?? "") && !extra.length && out !== "", usage);
  const api = "https://api.polyhaven.com/files/" + id;
  const catalog = JSON.parse(await get(api, 4 * 1024 * 1024));
  const entry = catalog.gltf?.[tier]?.gltf;
  check(entry, "No glTF at " + tier + ". Listed tiers: " + Object.keys(catalog.gltf ?? {}).join(", "));
  const mainFile = id + "_" + tier + ".gltf";
  const files = [[mainFile, entry], ...Object.entries(entry.include ?? {})];
  check(files.length <= 64, "Too many companion files");
  const names = new Set(["source.json"]);
  let bytes = 0;
  const plan = files.map(([path, {url, size}]) => {
    const u = new URL(url);
    check(u.origin === "https://dl.polyhaven.org" && !u.username && !u.password &&
      u.pathname.startsWith("/file/ph-assets/"), "Check upstream host before fetching");
    check(path.split("/").every(s => /^[A-Za-z0-9_-][A-Za-z0-9._-]*$/.test(s)) &&
      /\.(gltf|bin|jpe?g|png|webp)$/i.test(path) && !names.has(path.toLowerCase()), "Unexpected file name");
    names.add(path.toLowerCase());
    check(Number.isSafeInteger(size) && size > 0 && (bytes += size) <= limit, "Review size manually");
    return {path, url, size};
  });
  const report = {source: "https://polyhaven.com/a/" + id, license: "https://polyhaven.com/license",
    provider: "Poly Haven", api, tier, bytes, files: plan};
  if (!out) return console.log(JSON.stringify(report, null, 2));
  const root = resolve(out);
  await mkdir(root);
  try {
    for (const file of plan) {
      const buf = await get(file.url, file.size);
      check(buf.length === file.size, "Short file: " + file.path);
      if (file.path === mainFile) {
        const doc = JSON.parse(buf);
        check(doc.asset?.version === "2.0" && doc.meshes?.length, "Expected a glTF 2 mesh");
        for (const res of [...(doc.buffers ?? []), ...(doc.images ?? [])]) {
          check((res.uri === undefined && Number.isInteger(res.bufferView)) ||
            plan.slice(1).some(f => f.path === res.uri), "Missing local reference: " + res.uri);
        }
      }
      file.sha256 = createHash("sha256").update(buf).digest("hex");
      const target = resolve(root, file.path);
      await mkdir(dirname(target), {recursive: true});
      await writeFile(target, buf, {flag: "wx"});
    }
    await writeFile(resolve(root, "source.json"), JSON.stringify(report, null, 2) + "\n", {flag: "wx"});
    console.log("Poly Haven:", mainFile, plan.length, "files,", bytes, "bytes. See source.json");
  } catch (error) {
    await rm(root, {recursive:true, force:true});
    throw error;
  }
}
main().catch(error => { console.error(error.message, error.cause?.message ?? ""); process.exitCode = 1; });
