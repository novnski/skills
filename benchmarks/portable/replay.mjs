// Build directories come from this folder's CMake project. See README.md.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const [nativeArg, report, wasmArg, mode] = process.argv.slice(2);
if (!report || (mode && mode !== "--browser") || mode === "--browser" && !wasmArg)
  throw new Error("Usage: node replay.mjs NATIVE_BUILD NEW_RESULT.json [WASM_BUILD [--browser]]");
const native = resolve(nativeArg);
const wasm = wasmArg && resolve(wasmArg);
const scenarios = folder => readFileSync(join(folder, "journeys.txt"), "utf8").trim().split(/\s+/);
const cases = scenarios(native);
assert(cases.length && cases.every(name=>/^[a-z_0-9]+$/.test(name)) && new Set(cases).size===cases.length);
if (wasm) assert.deepEqual(scenarios(wasm), cases, "Different builds");
const digest = file => createHash("sha256").update(readFileSync(file)).digest("hex");
const validate = (id, text) => {
  const r=JSON.parse(text);
  assert(r && typeof r==="object" && !Array.isArray(r) && Object.keys(r).length, id);
  assert(Object.values(r).every(Number.isFinite), id+" produced invalid observations");
  return r;
};
function compare(label, reference, result) {
  assert.deepEqual(Object.keys(result).sort(),Object.keys(reference).sort(),label);
  let maxAbs=0, worst=null;
  for(const [name, expected] of Object.entries(reference)){
    const delta=Math.abs(result[name]-expected);
    if (delta>maxAbs) { maxAbs=delta; worst=name; }
    assert(delta <= 1e-8 + 1e-8*Math.abs(expected), label+" "+name+" mismatch: "+expected+" vs "+result[name]);
  }
  return {maxAbs, worst};
}
async function runBrowser(browser, js) {
  const page = await browser.newPage();
  try {
    await page.evaluate(()=>{
      window.lines=[];
      window.problems=[];
      window.Module={
        print:x=>window.lines.push(x),
        printErr:x=>window.problems.push(x),
        onAbort:x=>{ window.problems.push(String(x)); window.statusCode=1; },
        onExit:code=>{ window.statusCode=code; }
      };
    });
    await page.addScriptTag({path:js});
    await page.waitForFunction(()=>window.statusCode!==undefined,null,{timeout:30000});
    const {status,lines,problems}=await page.evaluate(()=>({
      status:window.statusCode, lines:window.lines, problems:window.problems
    }));
    assert.equal(status,0,problems.join("\n")||js);
    assert.equal(problems.length,0,problems.join("\n"));
    return validate(js,lines.join("\n"));
  } finally { await page.close(); }
}

let browser;
const results = {};
try {
  if (mode==="--browser") {
    const module = process.env.PLAYWRIGHT;
    const { chromium } = await import(module ? pathToFileURL(resolve(module)).href : "playwright");
    browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM || undefined});
  }
  for(const name of cases){
    const exe = join(native,"bin",name+(process.platform==="win32"?".exe":""));
    const read = (tool,args=[])=>validate(name,execFileSync(tool,args,{encoding:"utf8",timeout:60000}));
    const baseline = read(exe);
    assert.deepEqual(read(exe),baseline,name+" changed on repeat");
    const entry=results[name]={native:baseline,executable:digest(exe)};
    if(wasm){
      const js=join(wasm,"bin",name+".js");
      entry.module=digest(js);
      entry.wasm=read(process.execPath,[js]);
      entry.nodeComparison=compare(name+" Wasm",baseline,entry.wasm);
      if(browser){
        entry.browser=await runBrowser(browser,js);
        entry.browserComparison=compare(name+" browser",baseline,entry.browser);
      }
    }
  }
  const summary={
    host:process.platform+"-"+process.arch, node:process.version,
    ...(browser ? {chromium:browser.version()} : {}),
    journeys:cases.length, observations:cases.reduce((n,id)=>n+Object.keys(results[id].native).length,0),
    comparisons:browser?["native-repeat","node-wasm","browser-wasm"]:wasm?["native-repeat","node-wasm"]:["native-repeat"]
  };
  writeFileSync(report,JSON.stringify({summary,results},null,2)+"\n",{flag:"wx"});
  console.log(JSON.stringify(summary));
} finally { if (browser) await browser.close(); }
