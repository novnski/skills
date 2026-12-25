// Optional interaction benchmark with a project's Playwright and Chromium.
// Run: node journey.mjs NEW_OUTPUT_DIRECTORY. Set PLAYWRIGHT_CORE to an absolute
// playwright-core entry path and CHROME to an existing browser when needed.
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const {chromium}=await import(process.env.PLAYWRIGHT_CORE ? pathToFileURL(process.env.PLAYWRIGHT_CORE) : "playwright-core");
const skill=resolve(process.env.DESIGN_SKILL || join(dirname(fileURLToPath(import.meta.url)), "../../skills/better-design"));
const {observe}=await import(pathToFileURL(join(skill,"scripts/observe.mjs")));
const {review}=await import(pathToFileURL(join(skill,"scripts/measure.mjs")));
const out=resolve(process.argv[2]);
mkdirSync(out);
const browser=await chromium.launch({executablePath:process.env.CHROME,headless:true});
try {
  for(const broken of [false,true]){
    const page=await browser.newPage({viewport:{width:410,height:680},reducedMotion:"reduce"});
    const history=[];
    await page.setContent(`<style>body{font:18px system-ui}button,input{padding:12px}dialog{width:250px}
      #next{margin-inline-start:${broken?-4:8}px}#open{width:110px}#open[aria-expanded=true]{width:${broken?155:110}px}</style>
      <button id="open" aria-expanded="false">Edit</button><button id="next">Next</button>
      <dialog aria-label="Edit station"><form><label>Station <input autofocus required></label>
      <button id="save">Save</button><output role="status"></output></form></dialog>
      <script>
      const trigger=document.querySelector('#open'), d=document.querySelector('dialog'), save=document.querySelector('#save');
      trigger.onclick=()=>{d.showModal();trigger.ariaExpanded="true"};
      d.onclose=()=>{trigger.ariaExpanded="false";${broken?"document.querySelector('#next').focus()":""}};
      document.querySelector('form').onsubmit=e=>{
        e.preventDefault();save.disabled=${!broken};save.ariaBusy="true";document.querySelector('output').textContent="Saving";
      };</script>`);
    const base={opener:"#open",neighbor:"#next"};
    const snap=async (selectors=base)=>page.evaluate(observe,selectors);
    const start=await snap();
    await page.getByRole("button",{name:"Edit"}).click();
    await page.getByRole("textbox").fill("Riverbank");
    const fields={...base,editor:"input",save:"#save"};
    const opened=await snap(fields);
    const checks = (label, actual, previous, rules,expected) => {
      const results=review(actual,{unit:"css-px",checks:rules},previous);
      history.push({label, actual, results});
      assert.deepEqual(results.map(r=>r.status),expected,label);
    };
    checks("open",opened,start,[
      {field:"modals",equals:1},{field:"focusInModal",equals:true},
      {node:"opener",field:"expanded",equals:true},{node:"opener",changed:["expanded"]},
      {node:"neighbor",stable:["x","y","width"]},{node:"editor",separate:"save"},
      {node:"editor",field:"focused",equals:true},{node:"editor",field:"clipped",equals:false}
    ],["PASS","PASS","PASS","PASS",broken?"FAIL":"PASS","PASS","PASS","PASS"]);
    await page.keyboard.press("Enter");
    const pending=await snap(fields);
    checks("pending",pending,opened,[
      {node:"save",field:"busy",equals:true},{node:"save",field:"disabled",equals:true},
      {node:"save",stable:["width","height"]},{node:"save",changed:["width"]},
      {node:"save",stable:["unknown"]}
    ],["PASS",broken?"FAIL":"PASS","PASS","FAIL","UNVERIFIED"]);
    await page.screenshot({path:join(out,broken?"drift.png":"pending.png")});
    await page.keyboard.press("Escape");
    await page.waitForSelector("#open[aria-expanded=false]");
    checks("return",await snap(),start,[
      {node:"opener",field:"focused",equals:true},{field:"modals",equals:0},
      {node:"opener",stable:["expanded","width","x"]},{node:"opener",separate:"neighbor",minGap:2}
    ],[broken?"FAIL":"PASS","PASS","PASS",broken?"FAIL":"PASS"]);
    writeFileSync(join(out,broken?"drift.json":"working.json"),JSON.stringify(history,null,2));
    await page.close();
  }
} finally { await browser.close(); }
console.log("Modal, keyboard submit, pending and Escape journeys matched expected outcomes.");
