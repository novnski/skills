// Optional browser E2E. Use the same PLAYWRIGHT_CORE and CHROME as journey.mjs.
// Regressions: a one-frame empty flash, swapped placeholders, brief neighbor
// drift that returns to baseline, and a chart losing isolated zero/end points.
// Controls: genuine empty result, one skeleton with rows, intentional font changes,
// connected series, and missing evidence (never a silent pass).
import assert from "node:assert/strict";
import {mkdirSync,writeFileSync} from "node:fs";
import {resolve,join} from "node:path";
import {pathToFileURL} from "node:url";
import {spawnSync} from "node:child_process";
const {chromium}=await import(process.env.PLAYWRIGHT_CORE ? pathToFileURL(process.env.PLAYWRIGHT_CORE) : "playwright-core");
const scripts=process.env.DESIGN_SKILL
  ? pathToFileURL(resolve(process.env.DESIGN_SKILL,"scripts")+"/")
  : new URL("../../skills/better-design/scripts/",import.meta.url);
const {watchFrames,readPoints}=await import(new URL("behavior.mjs",scripts));
const {review}=await import(new URL("measure.mjs",scripts));
const out=resolve(process.argv[2]);
mkdirSync(out);
const save=(name,value)=>writeFileSync(join(out,name+".json"),JSON.stringify(value,null,2));
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME});
const results=[];
try{
 for (const [width,broken] of [[1000,true],[390,false]]) {
  const page=await browser.newPage({viewport:{width,height:680}});
  await page.setContent(`<!doctype html><style>
    button{font:16px system-ui;width:100px;padding:8px}
    #tab:hover,#tab[aria-pressed=true]{font-weight:bold;${broken?"width:120px":""}}
    #box[aria-busy=true] #refresh{width:${broken?160:100}px}
    #panel{height:50px}svg{width:260px;height:60px}
    </style>
    <div id="box"><button id="tab" aria-pressed="false">Details</button><button id="refresh">Refresh</button><button id="next">Next</button>
    <div id="panel"><div id="a" hidden><i>...</i><i>...</i></div><div id="b" hidden>Loading</div>
    <div id="none" hidden>No results</div><div id="rows">Readings</div></div></div>
    <svg id="chart" viewBox="0 0 260 60"><path d="M10 25 L40 15" stroke="black"/>
    <circle data-i="3" cx="120" cy="54" r="4" opacity="${broken?0:1}"/>
    <circle data-i="5" cx="218" cy="24" r="4"/></svg>
    <svg id="single"><circle data-i="0" cx="90" cy="30" r="${broken?0:5}"/></svg>
    <script>
    const el=id=>document.getElementById(id);
    el('tab').onclick=e=>e.target.setAttribute('aria-pressed',e.target.getAttribute('aria-pressed')==='false');
    let count=0;
    el('refresh').onclick=()=>{
      const empty=++count===2;
      el('box').setAttribute('aria-busy','true');
      el('rows').hidden=true; el('none').hidden=true; el('a').hidden=false;
      requestAnimationFrame(()=>requestAnimationFrame(()=>{
        if (${broken}) {el('none').hidden=false;el('a').hidden=true;el('b').hidden=false}
        requestAnimationFrame(()=>{
          el('none').hidden=true;
          requestAnimationFrame(()=>{
            el('box').setAttribute('aria-busy','false');
            el('a').hidden=el('b').hidden=true; el(empty?'none':'rows').hidden=false;
          });
        });
      }));
    };
    </script>`);
  const config={controls:{next:'#next'},loading:{pending:'[aria-busy=true]',empty:'#none',content:'#rows',skeleton:'#a,#b'}};
  const stable={node:"next",steady:["x","y","width","height"],tolerance:0.5};
  const sample=async name=>{
    await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true)))));
    return page.evaluate(watchFrames,null);
  };
  const inspect=(name,trace,checks,expected)=>{
    const profile={unit:"css-px",checks};
    const evidence=review(trace,profile);
    const tag=width+"-"+name;
    save(tag,trace);save(tag+"-rules",profile);save(tag+"-results",evidence);
    assert.deepEqual(evidence.map(x=>x.status),expected,tag);
    const cli=spawnSync(process.execPath,[new URL("measure.mjs",scripts).pathname,tag+".json",tag+"-rules.json"],{cwd:out,encoding:"utf8"});
    assert.equal(cli.status,expected.includes("UNVERIFIED")?2:expected.includes("FAIL")?1:0,cli.stderr);
    results.push({tag,status:expected});
  };
  const expected=broken?"FAIL":"PASS";
  for(const kind of ["hover","select"]){
    await page.mouse.move(0,0);
    await page.evaluate(watchFrames,{controls:config.controls});
    if(kind==="hover") await page.hover("#tab");
    else {await page.focus("#tab");await page.keyboard.press("Space")}
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>r(true))));
    await page.mouse.move(0,0);
    if(kind==="select")await page.keyboard.press("Space");
    inspect(kind,await sample(kind),[stable],[expected]);
  }
  for (const outcome of ["content","empty"]) {
    await page.evaluate(watchFrames,config);
    await page.click("#refresh");
    await page.waitForSelector('[aria-busy=false]');
    const trace=await sample(outcome);
    inspect(outcome,trace,[{loading:outcome},stable],[expected,expected]);
    if (broken) {
      const {emptyDuringLoad,skeletonPhases}=review(trace,{unit:trace.unit,checks:[{loading:outcome}]})[0].actual;
      assert.ok(emptyDuringLoad>0 && skeletonPhases===2);
    }
  }
  const points=chart=>page.evaluate(readPoints,{chart,markers:"circle[data-i]",index:"data-i"});
  const charts={unit:"css-px",nodes:{series:await points("#chart"),single:await points("#single")}};
  inspect("points",charts,[{node:"series",isolatedPoints:[2,4,null,0,null,7]},{node:"single",isolatedPoints:[0]}],[expected,expected]);
  inspect("missing",charts,[{loading:"content"},{node:"series",steady:["x"]},{node:"single",isolatedPoints:[1,2]}],["UNVERIFIED","UNVERIFIED","UNVERIFIED"]);
  await page.screenshot({path:join(out,width+".png")});
  await page.close();
 }
}finally{await browser.close()}
save("results",results);console.log(results.length,"browser scenarios matched expected outcomes");
