// Run the existing static and browser checks against a single build. No project code
// is launched outside the browser. Keep each attempt so repairs can be compared.
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { createReadStream } from "node:fs";
import { mkdir, mkdtemp, readFile, readdir, realpath, stat, writeFile } from "node:fs/promises";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { appSurface } from "./app.mjs";

const scripts = dirname(fileURLToPath(import.meta.url));
const usage = "node finish.mjs <built-folder> --out <private-folder> [--app] [--motion] [--motion-block=GLOB] [--components rules.json] [--verify]";
const inside = (base, path) => path === base || path.startsWith(base + sep);

async function digest(file) {
  const hash = createHash("sha256");
  for await (const chunk of createReadStream(file)) hash.update(chunk);
  return hash.digest("hex");
}

async function inventory(root, build = false) {
  const files = Object.create(null);
  async function visit(dir) {
    const entries = await readdir(dir, {withFileTypes:true});
    for (const e of entries.sort((a,b)=>a.name < b.name ? -1 : a.name > b.name ? 1 : 0)) {
      if (build && (e.name.startsWith(".") || e.name === "node_modules")) continue;
      const path = join(dir, e.name);
      if (e.isDirectory()) await visit(path);
      else if (e.isFile()) files[relative(root,path)] = await digest(path);
      else throw Error("Use a self-contained build with regular files: " + path);
    }
  }
  await visit(root);
  return files;
}

function run(tool, args) {
  const p = spawnSync(process.execPath, [join(scripts, tool+".mjs"), ...args], {
    encoding:"utf8", timeout:600000, maxBuffer:8*1024*1024, stdio:["ignore","pipe","pipe"]
  });
  const log = [p.stdout,p.stderr,p.error?.message].filter(Boolean).join("\n");
  const status = p.status === 0 ? 0 : p.status === 1 && /^FAIL\s/m.test(log) ? 1 : 2;
  return {status, log};
}

async function main([target, ...args]) {
  if (target==="--help") { console.log(usage); return 0; }
  if (!target || target.startsWith("-") || /^https?:/i.test(target)) throw Error(usage);
  const root = await realpath(target);
  if (!(await stat(join(root,"index.html"))).isFile()) throw Error(usage);
  let out, profile, app=false, motion=false, verify=false;
  const blocks=[];
  for (let i=0; i<args.length; i++) {
    const arg=args[i];
    if (arg==="--out" && args[i+1] && !out) out=resolve(args[++i]);
    else if (arg==="--components" && args[i+1] && !profile) profile=await realpath(args[++i]);
    else if (arg==="--app") app=true;
    else if (arg==="--motion") motion=true;
    else if (arg==="--verify") verify=true;
    else if (/^--motion-block=.+/.test(arg)) blocks.push(arg);
    else throw Error(usage);
  }
  if (!out || (blocks.length && !motion)) throw Error(usage);
  if (inside(root,out)) throw Error("Keep review files outside the build.");
  if (!verify) await mkdir(out,{recursive:true,mode:0o700});
  out=await realpath(out);
  if (inside(root,out)) throw Error("Keep review files outside the build.");
  const options = async () => ({
    root, app:Boolean(await appSurface(root,app)), motion, blocks,
    rules:profile ? await digest(profile) : null,
    files:await inventory(root,true)
  });
  const basis=await options();
  const receipt=join(out,"finish.json");
  const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  let result;
  if (verify) {
    result=JSON.parse(await readFile(receipt,"utf8"));
    if (!same(result.basis,basis)) throw Error("Build or check settings changed. Run again without --verify.");
    if (!/^run-[A-Za-z0-9]+$/.test(result.run) || !result.evidence) throw Error("No completed review.");
    const folder=await realpath(join(out,result.run));
    if (!inside(out,folder) || !same(result.evidence,await inventory(folder)))
      throw Error("Evidence changed or is missing. Rerun the review.");
  } else {
    const folder=await mkdtemp(join(out,"run-"));
    result={run:relative(out,folder),basis,status:2,started:new Date().toISOString()};
    const save=async()=>writeFile(receipt,JSON.stringify(result,null,2),{mode:0o600});
    await save();
    const common=[root,...(basis.app ? ["--app"] : [])];
    const source=run("check",common);
    const browser=run("look",[...common,"--out",folder,...(motion?["--motion"]:[]),...blocks,
      ...(profile?["--components",profile]:[])]);
    await writeFile(join(folder,"source.txt"),source.log);
    await writeFile(join(folder,"browser.txt"),browser.log);
    result.checks={source:source.status,browser:browser.status};
    const warnings=(source.log+"\n"+browser.log).split("\n").filter(x=>/^(FAIL|ERROR|UNVERIFIED)\s/.test(x));
    for (const line of warnings.slice(0,6)) console.log(line.slice(0,300));
    console.log("Evidence: "+folder);
    if (source.status===2 || browser.status===2) {
      await save();
      throw Error("Incomplete checks. Inspect source.txt and browser.txt.");
    }
    if (!same(basis,await options())) throw Error("Build changed during capture. Rerun on a stable build.");
    const report=JSON.parse(await readFile(join(folder,"report.json"),"utf8"));
    const evidence=await inventory(folder);
    const required=["review.html","desktop.png","tablet.png","phone.png","compact.png","desktop-full.png","phone-full.png"];
    for(const r of report.motion||[]) for(const frame of r.frames) required.push(frame.file);
    if (report.study || !report.compact || required.some(f=>!evidence[f]) ||
        (motion && (!report.motion?.length || report.motion.some(r=>!r.frames.length)))) throw Error("Incomplete final captures.");
    result.evidence=evidence;
    result.status=Math.max(source.status,browser.status);
    result.flagged=report.audit.filter(x=>x.count).map(x=>x.id);
    result.finished=new Date().toISOString();
    await save();
  }
  if (![0,1].includes(result.status)) throw Error("No completed review.");
  console.log((result.status?"FAIL":"Automated checks passed")+" · "+result.flagged.length+
    " design signals. Inspect "+join(out,result.run,"review.html")+" and verify the real task separately.");
  return result.status;
}
try { process.exitCode=await main(process.argv.slice(2)); }
catch(e) { console.error("UNVERIFIED: "+e.message); process.exitCode=2; }
