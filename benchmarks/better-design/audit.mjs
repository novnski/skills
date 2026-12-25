// E2E. Render known failure modes together, then render the same tasks with repairs.
// Run with node benchmarks/better-design/audit.mjs NEW_OUTPUT_DIRECTORY
import { strict as assert } from "node:assert";
import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const skill=resolve(process.env.DESIGN_SKILL || join(dirname(fileURLToPath(import.meta.url)), "../../skills/better-design"));
const out=resolve(process.argv[2]);
mkdirSync(out);
const cases = ["italic","caps","headlineStops","tracking","mono","displayFace","tightLeading","centeredProse",
  "clipped","shortLastLine","clamp","fileExtension","underlines","superscript","uppercaseLabel",
  "repeatedHeading","redundantCopy","genericCopy","claims","vagueAction","arrows","sameDestination","numbering",
  "chips","statusDot","leftStripe","roundedTiles","gradients","shadows","boxedSections","nestedFrames","repeatedCards",
  "translucency","dividers","texture","ascii","diagram","mockup","breadcrumb","iconTiles","iconOffset","cornerFit",
  "smallTarget","rowTarget","nestedControl","clickOnly","tabOrder","hiddenFocus","duplicateID","brokenReference",
  "skipHeading","placeholder","invalidFeedback","inputPurpose","paste","dialogDepth","dialogName","imageSize",
  "imageAlt","imageText","blend","mask","emptyLink","tableHeaders","scrollRegion","chartAlternative","animation",
  "reducedMotion","transitionAll","blur","loader","zoom","fixedHeight","duplicateAction","targetOverlap","coveredTarget","typeFamilies","tintVariants","dialogFocus","mobileInput"];
const rows=Array.from({length:4},(_,i)=>`
  <section class="card"><span class="label">0${i+1} / FEATURE</span>
  <h3>AMAZING PRODUCT.</h3><p>AMAZING PRODUCT.</p>
  <div class="icon"><svg width="16" height="16"><circle cx="8" cy="8" r="6"/></svg></div>
  <a href="#more">Learn more →</a><span class="badge"><b></b>Ready</span>
  <hr></section>`).join("");
const busy=`<style>
  .card{background:linear-gradient(white,#fafafa);box-shadow:0 1px 10px #0002;
    border:1px solid gray;border-left:5px solid tomato;border-radius:18px;padding:14px}
  h3{font:italic 24px/.82 "Instrument Serif",serif;letter-spacing:-2px}
  .badge,.label{font:11px monospace}.label{text-transform:uppercase}
  .badge{padding:3px 10px;border-radius:90px;background:rgba(0,130,255,.2)}
  .badge b{display:inline-block;background:blue;width:6px;height:6px;border-radius:50%}
  .icon{border-radius:12px;width:36px;height:36px;background:#ddd}
  .crop,.file{display:block;overflow:hidden;width:63px;white-space:nowrap}
  .file{text-overflow:ellipsis}.article{text-align:center;max-width:260px;font:15px monospace}
  .glow{backdrop-filter:blur(6px);mix-blend-mode:multiply;mask-image:linear-gradient(black,transparent);background:#1112}
  .cut{display:-webkit-box;-webkit-line-clamp:1;-webkit-box-orient:vertical;overflow:hidden;width:100px}
  .late{animation:pulse 2s infinite;transition:all .2s} @keyframes pulse{to{transform:translateX(3px)}}
  .hit{display:inline-block;width:40px;height:40px}.other{margin-left:-32px}
  .list{width:260px;padding:12px}.list a{display:inline-block;width:16px;height:16px}
  .scroller{width:110px;overflow:auto}.wide{width:340px}
  .box,.inside{background:white;border:1px solid black;border-radius:18px}.box{padding:7px;width:200px}.inside{height:64px}
  </style>
  <h1>Unlock the power of seamless productivity</h1><p>Trusted by 10,000+ customers</p>
  <nav aria-label="Breadcrumb">~/home / tools</nav>
  <a class="hit" href="#more">One</a><a class="hit other" href="#more">Two</a>
  <main>${rows}</main>
  ${Array.from({length:9},(_,i)=>'<span style="background:rgba(100,70,40,.'+(i+1)+');font-family:family'+i+',serif">Tone</span>').join("")}
  <div class="box"><div class="inside"></div></div>
  <p class="article">${"Make your workflow feel more effortless and powerful. ".repeat(5)}</p>
  <p>Many long words in a paragraph with <a href="#more" style="text-underline-offset:0px">a link</a> and more words<br>alone</p>
  <p class="crop">A cropped piece of content</p><span class="file">Final-report-2026.pdf</span>
  <p class="cut">A card that cuts off key information on the last line.</p>
  <p>These values<sup style="line-height:50px">1</sup> are useful.</p>
  <div class="glow">Surface</div><div class="noise">Textured surface</div>
  <div style="background:linear-gradient(black,white)">Title over an image</div>
  <pre>+++----++++====*****####@@@@#####=====++++----++++</pre>
  <svg width="100" height="100">${'<path d="M2 2L8 12"/>'.repeat(55)}</svg>
  <canvas width="200" height="80"></canvas>
  <img src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='90' height='40'%3E%3C/svg%3E">
  <div class="mockup">${'<button>OK</button>'.repeat(8)}</div>
  <div class="list" role="listitem"><a href="#more">+</a>Riverbank</div>

  <div role="button" tabindex="3"><button>Inner</button></div>
  <div onclick="return false">Click this</div>
  <a href="#" aria-hidden="true">Placeholder</a>
  <button aria-controls="absent"><svg width="14" height="12" style="transform:translateY(9px)"></svg>Submit</button>
  <input style="font-size:12px" placeholder="Phone" id="dup" type="tel" aria-invalid="true" onpaste="return false">
  <input id="dup" aria-label="Other">
  <div role="dialog" aria-modal="true">One</div><div role="dialog" aria-modal="true">Two</div>
  <table><tr><td>Unit</td><td>Count</td></tr></table>
  <div class="scroller"><div class="wide">Overflow</div></div>
  <div class="late" role="progressbar">Loading</div><div class="skeleton" style="height:20px">Loading</div>
  <div id="more" style="height:100vh">More</div>`;
const clean=`<style>input,button{font:inherit;padding:8px}</style><h1>Field notes</h1><p>River levels in three districts</p>
  <form><label for="phone">Phone</label><input id="phone" type="tel" autocomplete="tel">
  <button type="submit">Save number</button></form>
  <table><tr><th>Station</th><th>Level</th></tr><tr><td>North</td><td>2 m</td></tr></table>`;
for(const [name, src] of [["problems",busy],["clean",clean]]){
  const root=join(out,name);
  mkdirSync(root);
  writeFileSync(join(root,"index.html"),`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1${name==="problems"?",user-scalable=no":""}"><title>Audit</title><style>body{font:16px system-ui}a:focus-visible{outline:3px solid black}</style>${src}</html>`);
  const result=spawnSync(process.execPath,[join(skill,"scripts/look.mjs"),name,"--out",name+"-review",...(name==="problems"?["--app"]:[])],{cwd:out,encoding:"utf8",timeout:120000});
  writeFileSync(join(out,name+".txt"),result.stdout+result.stderr);
  assert.equal(result.status,name==="problems"?1:0,result.stderr+result.stdout.slice(-500));
}
const summary = {};
for(const name of ["problems","clean"]){
  const report=JSON.parse(readFileSync(join(out,name+"-review","report.json")));
  const html=readFileSync(join(out,name+"-review","review.html"),"utf8");
  const matches=report.audit.filter(r=>r.count).map(r=>r.id);
  assert.ok(report.audit.length>=cases.length && html.includes("grayscale") && html.includes("phone.png"));
  summary[name]={total:report.audit.length,matches,missed:cases.filter(k=>!matches.includes(k))};
  for (const item of report.audit.filter(r=>r.count)) assert.ok(item.examples.length && item.advice);
}
writeFileSync(join(out,"coverage.json"),JSON.stringify(summary,null,2));
console.log(summary.problems.matches.length,"signals, missing", summary.problems.missed, "clean flags",summary.clean.matches);
assert.deepEqual(summary.problems.missed,[]);
assert.deepEqual(summary.clean.matches,[]);
