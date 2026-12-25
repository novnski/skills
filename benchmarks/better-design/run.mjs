// Exercise installed scripts against rendered components. No unit-test mocks.
// node benchmarks/better-design/run.mjs NEW_OUTPUT_DIRECTORY [--swift] [--java]
import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import assert from "node:assert/strict";
const here = dirname(fileURLToPath(import.meta.url));
const skill = resolve(process.env.DESIGN_SKILL || join(here, "../../skills/better-design"));
const out = resolve(process.argv[2]);
mkdirSync(out);
const save = (path, data) => writeFileSync(join(out, path), typeof data === "string" ? data : JSON.stringify(data, null, 2));
const read = path => JSON.parse(readFileSync(join(out, path), "utf8"));
const results = [];
function run(name, command, args, expected = 0) {
  const result = spawnSync(command, args, {cwd: out, encoding: "utf8", timeout: 120000});
  save(name + ".txt", (result.stdout || "") + (result.stderr || ""));
  assert.equal(result.status, expected, name + " " + (result.error || result.stderr || result.stdout)?.slice(-700));
  results.push({name, exit: result.status});
}
const script = (name, tool, args, exit) => run(name, process.execPath, [join(skill, "scripts", tool + ".mjs"), ...args], exit);
const selectors = {panel: ".panel", image: ".art", title: "h1", note: "p"};
const geometry = [
  {node:"image", inside:"panel", inset:8, concentric:true},
  {node:"title", align:"left", with:"note", tolerance:0.5},
  {node:"image", field:"width", min:48}
];
const checks = [...geometry,
  {node:"panel", field:"paddingLeft", equals:7},
  {node:"panel", field:"borderTop", equals:1},
  {node:"title", field:"color", equals:"rgb(255, 255, 255)"},
  {field:"modals", max:1}, {field:"badges", max:1}, {field:"gradients", max:1}
];
const rules = {unit:"css-px", selectors, checks};
save("web.json", rules);
// Color and expressive decoration are allowed. The broken version changes geometry,
// duplicates a status and opens two simultaneous modal layers. Hidden templates don't count.
for (const broken of [false, true]) {
  const dir = broken ? "broken" : "working";
  mkdirSync(join(out, dir));
  save(dir + "/index.html", `<!doctype html><html lang="en"><meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1"><title>Field recordings</title>
  <style>body{background:#087337;color:white;font:18px system-ui;margin:4vw}
  .panel{border:${broken?2:1}px solid white;border-radius:20px;padding:${broken?8:7}px;width:220px}
  .art{height:100px;background:linear-gradient(65deg,#eca418,#195337);border-radius:${broken?5:12}px}
  h1{font-size:24px}p{margin-left:${broken?5:0}px}main{min-height:170vh}
  header{display:flex;align-items:center;justify-content:space-between}a{color:inherit;padding:12px;display:inline-block}
  a:focus-visible{outline:3px solid white}article{margin-top:59vh;font-size:24px}
  footer{padding:2rem}dialog{top:50%}</style>
  <header id="start">Studio 06<nav><a href="#detail">Notes</a><a href="#credits">Credits</a></nav></header><main>
  <h1>Field recordings</h1><p>Riverbank, morning</p><div class="panel"><div class="art"></div></div>
  <span class="badge">Live</span><span hidden class="badge">Hidden</span>
  ${broken?'<span class="badge" style="background:linear-gradient(red,blue)">Copy</span>':''}
  <dialog>Unused</dialog>${broken?'<dialog id="one">Mix</dialog><dialog id="two">Edit</dialog><script>one.showModal();two.showModal()</script>':''}
  <article id="detail">Minutes before sunrise</article>
  </main><footer id="credits">Recorded at dawn <a href="#start">Return</a></footer></html>`);
  script(dir, "look", [dir, "--components", "web.json", "--out", dir+"-review"], broken ? 1 : 0);
  const report = read(dir + "-review/report.json");
  for (const w of Object.values(report.widths)) {
    const sample = w.components;
    assert.equal(sample.snapshot.modals, broken ? 2 : 0);
    assert.equal(sample.snapshot.badges, broken ? 2 : 1);
    assert.equal(sample.snapshot.gradients, broken ? 2 : 1);
    assert.deepEqual(sample.results.map(r=>r.status), broken ?
      ["FAIL","FAIL","PASS","FAIL","FAIL","PASS","FAIL","FAIL","FAIL"] : checks.map(()=>"PASS"));
  }
  assert.ok(report.widths.desktop.structure.ending);
  assert.ok(report.widths.desktop.structure.opening.boxes.some(b => b[0] === "action"));
  assert.ok(report.widths.phone.structure.ending.boxes.some(b => b[0] === "action"));
  if (!broken) save("observed.json", report.widths.phone.components.snapshot);
}
// Keep geometry while changing color and subject. A different structure should
// overlap less, even though it uses the original subject and browser styles.
const source = readFileSync(join(out, "working/index.html"), "utf8");
for (const [name, html] of [
  ["reskin", source.replaceAll("Field recordings","The observatory").replace("Riverbank, morning","Nightfall, high tide")
    .replace("Minutes before sunrise","Minutes before sunset").replace("Recorded at dawn","Opening at dusk").replace("#087337","#483671")],
  ["reflow", source.replace("</style>", "header{justify-content:center;flex-direction:column}main{padding-top:33vh;text-align:center}.panel{margin:auto}footer{text-align:right}article{margin-top:25vh}</style>")],
]) {
  mkdirSync(join(out, name));
  save(name + "/index.html", html);
  script(name, "look", [name, "--out", name+"-review"]);
}
script("compare", "structure", ["working-review","reskin-review","reflow-review","--out","comparison.html"]);
const pairs = JSON.parse(readFileSync(join(out,"compare.txt"),"utf8"));
const opening = pairs.filter(p => p.width === "desktop" && p.stage === "opening" && p.a === "working-review");
assert.ok(opening.find(p=>p.b === "reskin-review").overlap > opening.find(p=>p.b === "reflow-review").overlap);
assert.ok(pairs.some(p => p.stage === "ending" && p.width === "phone"));
assert.match(readFileSync(join(out,"comparison.html"), "utf8"), /desktop-ending.png/);
script("replay", "measure", ["observed.json", "web.json"]);
script("compact", "audit", ["broken-review"]);
script("explain", "audit", ["broken-review","dialogDepth"]);
assert.match(readFileSync(join(out,"compact.txt"),"utf8"),/dialogDepth/);
assert.match(readFileSync(join(out,"explain.txt"),"utf8"),/modal layers/);
script("bad-id","audit",["working-review","unknownRule"],2);
save("ambiguous.json", {...rules, selectors:{...selectors, title:"h1, p"}});
script("ambiguous", "look", ["working", "--app", "--components", "ambiguous.json", "--out", "ambiguous-review"], 2);
assert.equal(read("ambiguous-review/report.json").widths.desktop.components.results[1].status, "UNVERIFIED");
for (const [name, patch] of Object.entries({
  missing:{checks:[{node:"gone",field:"width",min:1}]}, units:{unit:"pt"},
  unsupported:{checks:[{node:"image",field:"customToken",equals:1}]},
  typo:{checks:[{node:"title",field:"x",min:0,mxa:2}]}, empty:{checks:[]}
})) {
  save(name+".json", {...rules,...patch});
  script(name,"measure",["observed.json",name+".json"],2);
}
for (const target of ["swift","java"]) {
  if (!process.argv.includes("--"+target)) continue;
  const unit = target === "swift" ? "pt" : "user";
  save(target+".json",{unit,checks:geometry});
  if (target === "swift") run("swift-build","swiftc",["-parse-as-library",join(here,"Measure.swift"),"-o","sample"]);
  for (const state of ["normal","drift"]) {
    const id = target+"-"+state;
    if (target === "swift") run(id,"./sample",[id]);
    else run(id,"java",["-Djava.awt.headless=true",join(here,"Measure.java"),id]);
    script(id+"-review","measure",[id+".json",target+".json"],state === "normal" ? 0 : 1);
    script(id+"-audit","audit",[id+".json"]);
    const auto=readFileSync(join(out,id+"-audit.txt"),"utf8");
    if (state === "normal") assert.doesNotMatch(auto,/cornerFit/);
    else assert.match(auto,/cornerFit|nestedFrames/);
    const findings = read(id+"-review.txt").results;
    assert.deepEqual(findings.map(r=>r.status), state === "normal" ? ["PASS","PASS","PASS"] :
      ["FAIL", target === "swift" ? "FAIL" : "PASS", "PASS"]);
    if (state === "drift") {
      assert.equal(findings[0].actual.expectedRadius, 12);
      save(target+"-transition.json",{unit,checks:[
        {node:"image",changed:["radius"]},{node:"title",separate:"image"},
        {node:"note",stable:["x","width"]},{node:"image",stable:["width"]}
      ]});
      script(target+"-transition","measure",[id+".json",target+"-transition.json","--before",target+"-normal.json"],1);
      assert.deepEqual(read(target+"-transition.txt").results.map(r=>r.status),
        target==="swift"?["PASS","PASS","FAIL","PASS"]:["PASS","PASS","PASS","FAIL"]);
    }
  }
}
save("results.json",results);
console.log(JSON.stringify(results));
