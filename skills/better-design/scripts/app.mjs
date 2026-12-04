// Web app review shared by check.mjs and look.mjs. The app author supplies the
// workflow. These checks never activate arbitrary buttons, submit forms or edit data.
import { readFile, stat } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";

export async function appSurface(target, explicit) {
  if (explicit) return "--app";
  if (/^https?:/i.test(target)) return null;
  const root = resolve(target);
  const dir = (await stat(root)).isDirectory() ? root : dirname(root);
  const file = join(dir, ".interface-design", "system.md");
  let record;
  try { record = await readFile(file, "utf8"); }
  catch (error) { if (error.code === "ENOENT") return null; throw error; }
  return /^\s*Surface:\s*app\s*$/im.test(record) ? file : null;
}

export function appStyles({ css, plain, tokens, say }) {
  const values = re => plain.filter(([p]) => re.test(p)).map(([, value]) => value);
  const count = re => new Set(values(re)).size;
  say("NOTE", "app styles", `${tokens.size} custom properties, ${count(/^font-size$/)} font-size declarations by value, ${count(/radius$/)} radius values. Check the rendered hierarchy and density against the product system. Framework output includes unused rules.`);
  const small = values(/^font-size$/).filter(v => /^(?:\d*\.)?\d+px$/i.test(v) && parseFloat(v) < 12);
  if (small.length) say("NOTE", "small text", `${small.length} declarations below 12px. Inspect actual labels and zoom.`);
  const fixed = values(/^position$/).filter(v => /^(fixed|sticky)\b/.test(v)).length;
  if (fixed) say("NOTE", "persistent surfaces", `${fixed} fixed or sticky declarations. Check focused rows, field errors and final actions behind bars, sheets and the keyboard.`);
  if (/backdrop-filter\s*:/.test(css)) say("NOTE", "translucency", "Inspect text over changing content in both appearances. Test an opaque fallback with blur unavailable and transparency reduced.");
  say("NOTE", "source coverage", "CSS and static markup only. Exercise the built app, including component states and responsive transitions. Use native tooling for native targets.");
}

const controls = new Set(["button","link","textbox","searchbox","combobox","checkbox","radio","switch","slider","spinbutton","tab","menuitem","menuitemcheckbox","menuitemradio","listbox","treeitem"]);
async function names(cdp) {
  const { nodes } = await cdp("Accessibility.getFullAXTree");
  const items = nodes.filter(n => !n.ignored && controls.has(n.role?.value));
  const unnamed = items.filter(n => !String(n.name?.value || "").trim()).map(n => ({ role: n.role.value, node: n.backendDOMNodeId }));
  return { count: items.length, unnamed };
}

// Record counts, not the text, values or selected documents in the app.
const state = `(() => {
  const de = document.documentElement;
  const visible = e => e.getClientRects().length && getComputedStyle(e).visibility === "visible";
  const targets = [...document.querySelectorAll('button,input:not([type=hidden]),select,textarea,summary,a[href],[role=button],[role=tab],[role=switch],[role=checkbox]')].filter(visible);
  const small = targets.filter(e => {const r=e.getBoundingClientRect();return r.width < 24 || r.height < 24});
  const scrollRegions = [...document.querySelectorAll('body *')].filter(e => visible(e) && e.scrollWidth > e.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(e).overflowX));
  return {
    width: innerWidth, height: innerHeight, layoutWidth: de.clientWidth, documentWidth: de.scrollWidth,
    overflow: de.scrollWidth > de.clientWidth + 1,
    dark: matchMedia('(prefers-color-scheme: dark)').matches,
    forced: matchMedia('(forced-colors: active)').matches,
    reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
    touch: matchMedia('(pointer: coarse)').matches,
    targets: targets.length, smallBoxes: small.length, horizontalRegions: scrollRegions.length,
    selected: document.querySelectorAll('[aria-selected=true],[aria-current]:not([aria-current=false]),option:checked,input:checked').length,
    dialogs: document.querySelectorAll('dialog[open],[role=dialog]:not([hidden]):not([aria-hidden=true])').length
  };
})()`;

const focusState = `(() => {
  let e = document.activeElement;
  while (e?.shadowRoot?.activeElement) e = e.shadowRoot.activeElement;
  if (!e || e === document.body) return null;
  const r=e.getBoundingClientRect(), s=getComputedStyle(e);
  const x0=Math.max(0,r.left), y0=Math.max(0,r.top), x1=Math.min(innerWidth,r.right), y1=Math.min(innerHeight,r.bottom);
  const outside=x1<=x0 || y1<=y0;
  const points=outside?[]:[[.5,.5],[.1,.1],[.9,.1],[.1,.9],[.9,.9]];
  const hits=points.filter(([u,v])=>{
    const top=e.getRootNode().elementFromPoint(x0+(x1-x0)*u,y0+(y1-y0)*v);
    return e===top || e.contains(top) || top?.contains(e);
  }).length;
  return {tag:e.localName, role:e.getAttribute('role'), outside, hits, outline:s.outlineStyle,
    rect:[r.left,r.top,r.width,r.height].map(Math.round)};
})()`;

export async function reviewApp({ cdp, evaluate, shot, sleep, load, events, say }) {
  const views = [], focus = [];
  const set = async (width,height,touch,features=[]) => {
    await cdp("Emulation.setDeviceMetricsOverride", {width,height,deviceScaleFactor:1,mobile:touch});
    await cdp("Emulation.setTouchEmulationEnabled", {enabled:touch});
    await cdp("Emulation.setEmulatedMedia", {features});
  };
  const capture = async (name, reload) => {
    if (reload) await load(650);
    else await sleep(400);
    const sample = await evaluate(state);
    if (!sample) throw Error("No app layout evidence for " + name);
    const ax = await names(cdp), file = "app-" + name + ".png";
    await shot(file);
    views.push({file,reload,...sample,ax});
    if (sample.overflow) say("FAIL",name,`document scrolls sideways (${sample.documentWidth}px in ${sample.layoutWidth}px). Keep necessary wide data inside its own region.`);
    if (sample.layoutWidth > sample.width + 1) say("NOTE",name,"The layout viewport exceeds the requested width. Check viewport configuration and real text size.");
    if (ax.unnamed.length) say("FAIL",name,`${ax.unnamed.length} exposed controls lack an accessible name (${[...new Set(ax.unnamed.map(n=>n.role))].join(", ")}). Inspect the accessibility tree.`);
    if (sample.smallBoxes) say("NOTE",name,`${sample.smallBoxes} small control boxes. Check actual hit areas, associated labels, spacing and input method.`);
  };
  // One document across the first four captures. An empty launch cannot prove state preservation.
  await set(1280,800,false); await capture("wide",true);
  const start = await evaluate("performance.timeOrigin");
  for (const [name,w,h,touch] of [["split",720,720,false],["short",320,568,true],["return",1280,800,false]]) {
    await set(w,h,touch); await capture(name,false);
  }
  const sameDocument = start === await evaluate("performance.timeOrigin");
  if (!sameDocument) say("NOTE","resize","The document reloaded during resize. Verify restoration of drafts, selection and scroll.");
  const problems = new Set();
  const errors = () => { for (const e of events()) {
    if (e.method === "Runtime.exceptionThrown") problems.add(e.params.exceptionDetails.text);
    if (e.method === "Runtime.consoleAPICalled" && e.params.type === "error") problems.add(e.params.args.map(a => a.description || a.value).join(" ").slice(0,180));
    if (e.method === "Network.responseReceived" && e.params.response.status >= 400) problems.add("HTTP " + e.params.response.status + " " + new URL(e.params.response.url).pathname.slice(-120));
  }};
  errors();
  await set(390,844,true,[{name:"prefers-color-scheme",value:"dark"},{name:"prefers-reduced-motion",value:"reduce"}]);
  await capture("dark-reduced",true); errors();
  await set(1024,700,false,[{name:"forced-colors",value:"active"}]);
  await capture("forced-colors",true); errors();
  await set(390,480,true); await capture("short-height",true); errors();
  await set(1024,650,false); await load(650);
  for (let i=0;i<16;i++) {
    for (const type of ["rawKeyDown","keyUp"]) await cdp("Input.dispatchKeyEvent",{type,key:"Tab",code:"Tab",windowsVirtualKeyCode:9});
    await sleep(90);
    const stop=await evaluate(focusState);
    if (!stop) break;
    if (!stop.hits || !i) {
      stop.file="app-focus-"+(i+1)+".png";
      await shot(stop.file);
    }
    focus.push(stop);
  }
  errors();
  if (problems.size) say("FAIL","app runtime",[...problems].slice(0,3).join(", "));
  const suspect=focus.filter(s=>!s.hits);
  say("NOTE","focus visibility",`${focus.length} Tab stops sampled. ${suspect.length} need inspection for possible clipping or covering. See app-focus captures and report.json. Hit tests can miss custom rings and proxy inputs.`);
  say("NOTE","app review","Inspect app-*.png. Emulation requests preferences and short viewports. It cannot prove theme support, keyboard avoidance, state retention or task success. Replay a real change and recovery with the app's own tools.");
  await cdp("Emulation.setEmulatedMedia",{features:[]});
  return {views,sameDocument,focus,errors:[...problems]};
}

// Explicit integration smoke test in a separate load. Never register tools in a real account.
export async function probeBridge({cdp,load,evaluate,say}) {
  const {identifier}=await cdp("Page.addScriptToEvaluateOnNewDocument",{source:`(() => {
    const tools=new Set();
    Object.defineProperty(window,"__lookRegistrations",{value:tools});
    Object.defineProperty(document,"modelContext",{configurable:true,value:{
      registerTool(tool){if(tool?.name)tools.add(String(tool.name));return Promise.resolve()},
      unregisterTool(name){tools.delete(String(name));return Promise.resolve()}
    }});
  })()`});
  try {
    await load();
    const tools=await evaluate("[...window.__lookRegistrations]");
    if (!tools) throw Error("Could not install the isolated WebMCP registration probe");
    say(tools.length?"NOTE":"FAIL","bridge probe",tools.length?`${tools.length} registration(s) against a stand-in. Check a real snapshot, permitted action and declined action separately.`:"No tool registered against the stand-in during the probe.");
    return {simulated:true,tools};
  } finally { await cdp("Page.removeScriptToEvaluateOnNewDocument",{identifier}); }
}

// Inventory exposed structure without prescribing a landmark, a location or a count.
// The accessibility tree also includes named native links and tabs outside nav.
export async function navigationEvidence(cdp, evaluate) {
  // Geometry makes repeated framing inspectable even when a toolbar is built
  // from plain containers. No route URLs, entered values or item names are saved.
  const layout = await evaluate(`(() => {
    const selector = 'header,nav,aside,[role=banner],[role=navigation],[role=toolbar],[role=tablist],a[href],button,summary,[role=button],[role=tab]';
    const items = [];
    for (const e of document.querySelectorAll(selector)) {
      const r = e.getBoundingClientRect();
      if (r.width < 1 || r.height < 1 || r.bottom <= 0 || r.top >= innerHeight || r.right <= 0 || r.left >= innerWidth) continue;
      if (e.checkVisibility ? !e.checkVisibility({opacityProperty:true, visibilityProperty:true}) : getComputedStyle(e).visibility !== "visible") continue;
      let fixed = false;
      for (let p = e; p; p = p.parentElement) {
        if (["fixed","sticky"].includes(getComputedStyle(p).position)) { fixed = true; break; }
      }
      items.push({tag:e.localName, role:e.getAttribute("role"), box:[r.x,r.y,r.width,r.height].map(Math.round),
        fixedOrSticky:fixed, current:e.hasAttribute("aria-current") && e.getAttribute("aria-current") !== "false"});
      if (items.length === 100) break;
    }
    return items;
  })()`);
  if (!Array.isArray(layout)) throw Error("Could not sample navigation geometry");
  const { nodes } = await cdp("Accessibility.getFullAXTree");
  const exposed = nodes.filter(n => !n.ignored);
  const of = role => exposed.filter(n => n.role?.value === role);
  const regions = of("navigation");
  return {
    firstViewport: layout, regions: regions.length, unnamedRegions: regions.filter(n => !n.name?.value).length,
    links: of("link").length, unnamedLinks: of("link").filter(n => !n.name?.value).length,
    tabs: of("tab").length, toolbars: of("toolbar").length
  };
}
