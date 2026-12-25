// The detector lives in principles.mjs. Keep recommendations out of the model's
// normal design context. Only verified implementation defects affect exit status.
const groups = {
  "Reading and typography": {
    italic:"Repeated italic headings. Check which words actually need emphasis.",
    caps:"Repeated uppercase headings. Compare readability at narrow widths.",
    headlineStops:"Repeated headline punctuation. Read the headings together for voice.",
    tracking:"Tight tracking. Inspect actual glyph collisions, accents and word boundaries.",
    mono:"Long monospaced prose. Check reading comfort outside code or tabular data.",
    displayFace:"Several headings use the same face distinct from body text. Check its fit at each scale and verify font loading.",
    tightLeading:"Tight leading. Inspect multiline headings and accents at larger text sizes.",
    centeredProse:"Long centered text. Test how easily the eye locates the next line.",
    clipped:"Overflow is clipped. Check whether important words disappear.",
    shortLastLine:"A final word appears alone. Compare balanced wrapping and ordinary wrapping.",
    clamp:"Text is clamped. Can a reader distinguish similar items and reach the full text?",
    fileExtension:"Truncation may hide the extension. Check similar filenames.",
    underlines:"Link underline has no clearance. Inspect letters with descenders.",
    superscript:"Raised or lowered text can change line spacing. Compare neighboring lines.",
    typeFamilies:"Many font families. Check roles, fallbacks and actual font loading.",
  },
  "Voice, evidence and actions": {
    repeatedHeading:"Identical headings. Can someone navigate by heading alone?",
    redundantCopy:"A heading and its neighbor repeat the same words. Check whether both are useful.",
    genericCopy:"Common promotional phrase. Replace it with a concrete outcome if it adds nothing.",
    claims:"A claim or proof point needs a source. Verify its scope and date.",
    vagueAction:"Generic action label. Check the outcome from the accessible name and nearby context.",
    arrows:"Many arrow treatments. Keep arrows that clarify direction or destination.",
    sameDestination:"Several routes lead to the same place. Check whether distance or context justifies each.",
    duplicateAction:"Repeated command text. Check the target object and accessible name per command.",
    numbering:"Repeated zero-padded labels. Verify that order is meaningful.",
    uppercaseLabel:"Repeated small introductions to headings. Check what information they add.",
    breadcrumb:"Breadcrumb region lacks links. Check orientation and the route back.",
    emptyLink:"Empty or placeholder destination. Exercise activation and verify a real outcome.",
  },
  "Grouping and visual emphasis": {
    chips:"Repeated non-control pills or badges. Check which states deserve emphasis.",
    statusDot:"Repeated small dots. Check whether each communicates a state or repeats its label.",
    leftStripe:"Repeated edge stripes. Verify their meaning without color.",
    roundedTiles:"Repeated rounded containers. Try removing redundant layers before tuning shape.",
    boxedSections:"Many framed sections. Check membership with the decoration removed.",
    nestedFrames:"Nested framed regions. Check which boundaries describe separate objects.",
    repeatedCards:"Repeated sibling structures. Determine whether the content really has the same shape.",
    iconTiles:"Repeated boxed icons. Check whether they help scan the actual content.",
    iconOffset:"An icon sits away from the control center. Check optical weight and baseline.",
    cornerFit:"A uniform inset and circular radii appear inconsistent. Confirm intended concentricity.",
    dividers:"Repeated rules. Try grouping with alignment or spacing and compare.",
    mockup:"Many controls inside a preview. Check whether the central action is still clear.",
    diagram:"Dense SVG. Inspect labels and focus at actual scale.",
    ascii:"Text art detected. Verify its purpose, reflow and screen-reader equivalent.",
  },
  "Color and material": {
    gradients:"Repeated gradients. Compare emphasis and the weakest point for text contrast.",
    shadows:"Repeated shadows. Check whether depth still indicates a meaningful relationship.",
    translucency:"Many translucent fills. Check composited colors over different content.",
    tintVariants:"Many translucent colors. Compare their roles with the design system.",
    texture:"Possible noise or dither layer. Compare legibility and rendering cost with it off.",
    imageText:"Text over a nonuniform background. Check actual pixels at the hardest crop.",
    blur:"Backdrop blur. Verify an opaque fallback and moving content behind it.",
    mask:"Clipping mask. Verify focused children and the last reachable item.",
    blend:"Blend mode. Check subject colors and legibility over supported backgrounds.",
  },
  "Navigation, accessibility and input": {
    smallTarget:"Small control boxes. Verify real hit areas, spacing and associated labels.",
    rowTarget:"A row has a narrow action. Check dead space while preserving secondary controls.",
    nestedControl:"Interactive elements are nested. Test both actions and their accessible roles.",
    clickOnly:"A click handler or control role may lack keyboard access. Operate it without a pointer.",
    tabOrder:"Positive tab index. Compare keyboard order with the reading order.",
    hiddenFocus:"Potential keyboard stop hidden from assistive technology. Inspect focus and the accessibility tree.",
    duplicateID:"Duplicate rendered IDs. Resolve label and control ambiguity.",
    brokenReference:"A control or accessibility reference has no matching element in this state.",
    skipHeading:"Heading levels jump. Check the document outline.",
    placeholder:"A placeholder may be the only visible label. Check after entering text.",
    invalidFeedback:"An invalid field lacks an associated error. Verify correction and announcement.",
    inputPurpose:"Contact or password field lacks an autocomplete hint. Try autofill.",
    mobileInput:"Small mobile field text. Test focus zoom and keyboard occlusion on device.",
    paste:"A paste handler exists. Confirm normal paste works.",
    dialogDepth:"Simultaneous modal layers. Check whether a step can stay in the current dialog.",
    dialogName:"A modal lacks an apparent name. Inspect its accessible title.",
    dialogFocus:"Keyboard focus is outside a visible modal. Verify containment and restoration.",
    coveredTarget:"Another layer covers the control center. Check actual activation.",
    targetOverlap:"Control rectangles intersect. Verify which one receives input at the boundary.",
    zoom:"The viewport requests restricted zoom. Preserve enlargement.",
  },
  "Data, adaptation and motion": {
    tableHeaders:"Data table without apparent headers. Verify associations with actual values.",
    scrollRegion:"Horizontal scrolling region. Verify keyboard access to its last item.",
    chartAlternative:"Canvas has no apparent equivalent. Check the data or interaction alternative.",
    imageSize:"Image has no explicit dimensions or aspect ratio. Verify stability during loading.",
    imageAlt:"Image lacks an alt attribute. Supply an equivalent or mark decoration appropriately.",
    fixedHeight:"Viewport-height element. Check short windows, browser bars and the keyboard.",
    animation:"Repeating animation. Check pause, interruption and offscreen behavior.",
    reducedMotion:"Spatial animation runs under reduced motion. Check whether it is essential.",
    transitionAll:"All properties transition. Test unexpected layout or focus animation.",
    loader:"Multiple loading indicators. Compare with the dimensions and meaning of the final content.",
  },
};
const defects=new Set(["duplicateID","zoom","imageAlt"]);
export function summarize(samples) {
  const rows=[];
  for(const [group,rules] of Object.entries(groups)) {
    for(const [id,advice] of Object.entries(rules)) {
      const row={group,id,advice,tested:0,count:0,examples:[],views:[]};
      for(const [view,data] of Object.entries(samples)){
        const item=data[id];
        if(!item)continue;
        row.tested+=item.tested;
        row.count+=item.count;
        if (item.count) row.views.push(view);
        for(const example of item.examples)row.examples.push({view,...example});
      }
      row.status=row.count?(defects.has(id)?"FAIL":"REVIEW"):row.tested?"CLEAR":"UNSAMPLED";
      rows.push(row);
    }
  }
  return rows;
}

const escape = x => String(x).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
export function reviewHTML(report) {
  const row = r => `<article><b class="${r.status}">${r.status}</b><div>${escape(r.advice)}
    <small>${escape(r.id)} · ${r.count} signals in ${r.tested} samples</small>
    ${r.examples.length?`<details><summary>Inspect ${escape(r.views.join(", "))}</summary>${r.examples.map(x=>
      `<code>${escape(x.view)} · ${escape(x.at)} ${escape(JSON.stringify(x.detail)??"")}</code>`).join("")}</details>`:""}
    </div></article>`;
  const matches=report.audit.filter(r=>r.count);
  const technical=report.findings.filter(s=>/^FAIL|^UNVERIFIED|^ERROR/.test(s));
  const rest=report.audit.filter(r=>!r.count);
  const blocks=Object.keys(groups).map(group=>{
    const list=matches.filter(r=>r.group===group);
    return list.length?`<section><h2>${escape(group)}</h2>${list.map(row).join("")}</section>`:"";
  });
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Design review</title><style>
*{box-sizing:border-box}body{margin:auto;max-width:82rem;padding:clamp(1rem,4vw,4rem);font:16px/1.5 system-ui;color:#222824;background:#faf9f5}
h1{font:normal clamp(2.5rem,5vw,4.8rem)/1.05 Georgia;margin:.35em 0}h2{font-size:1.25rem;margin:1.75em 0 .4em}
main{display:grid;grid-template-columns:minmax(16rem,2fr) minmax(0,3fr);gap:4vw}aside{position:sticky;top:1rem;align-self:start}p{max-width:65ch}
article{display:flex;gap:1rem;padding:.9rem 0;border-top:1px solid #d7d7d0;overflow-wrap:anywhere}b,small,code{font:13px/1.6 ui-monospace,monospace;display:block}b{flex:none;font-weight:bold;color:#805913}
.FAIL{color:#ae2828}.CLEAR,.UNSAMPLED,small{color:#545d59}small{margin-top:.4rem}
details{margin:.5rem 0}summary,a{color:#184e70;cursor:pointer}label{display:inline-block;padding:6px 8px 6px 0}
figure{margin:.6rem 0;overflow:hidden}img{display:block;width:100%;max-height:65vh;object-fit:contain;object-position:left top}
.phone{display:none}#phone:checked~figure .phone{display:block}#phone:checked~figure .desktop{display:none}
#gray:checked~figure img{filter:grayscale(1)}#blur:checked~figure a{filter:blur(5px)}figure a.desktop{display:block}
@media(max-width:760px){main{display:block}aside{position:static}img{max-height:42vh}article{display:block}}
</style><header><a href="report.json">Raw report</a><h1>Design review</h1>
<p>${matches.length} flagged patterns across ${report.audit.length} checks. Repeated matches can refer to the same element at different widths. Review items call for judgment. Counts are not quality scores.</p></header>
<main><aside><h2>Where does your eye go?</h2><input type="checkbox" id="phone"><label for="phone">Phone</label>
<input type="checkbox" id="gray"><label for="gray">Grayscale</label><input type="checkbox" id="blur"><label for="blur">Blur</label>
<figure>${["desktop","phone"].map(size=>`<a class="${size}" href="${size}.png"><img alt="${size} opening" src="${size}.png"></a>`).join("")}</figure>
${["desktop","phone"].map(size=>`<a href="${size}-full.png">${size} full page</a>`).join(" · ")}
<p><a href="compact.png">Inspect 320px width</a></p>
<p>Check emphasis separately from contrast. Compare working states and the ending. Inspect text over images, gradients and moving surfaces directly.</p></aside>
<div><h2>Technical findings</h2>${technical.length?technical.map(s=>`<article>${escape(s)}</article>`).join(""):"No blocking findings in the samples."}
<details><summary>All browser findings</summary>${report.findings.map(s=>`<code>${escape(s)}</code>`).join("")}</details>
${blocks.join("")}
<details><summary>Clear or unsampled checks (${rest.length})</summary>${rest.map(row).join("")}</details>
<h2>Verify in use</h2><p>Try a real decision with the names and artwork covered. Does the structure still serve this material? Verify any claims. Check the first task, a second attempt, rejection and return with the keyboard, larger text and reduced motion. Compare the active state to the actual reference.</p>
<p>Only rendered light DOM was sampled. This cannot prove visual taste, source accuracy, task success or accessibility. See the raw report for sampled contrast, focus and limited coverage.</p></div></main></html>`;
}

// Native and custom adapters can supply observations without emulating a DOM.
// Missing optional evidence stays unsampled. Never infer a role from its label.
export function inspectSnapshot(snapshot) {
  if (!["css-px","pt","dp","px","user"].includes(snapshot?.unit) || !snapshot.nodes ||
      typeof snapshot.nodes!=="object" || Array.isArray(snapshot.nodes)) throw Error("Expected a snapshot with units and nodes");
  const rows={}, nodes=new Map(), repeats=new Map(), families=new Set();
  function check(id, at, match, detail) {
    const row = rows[id] ??= {tested:0,count:0,examples:[]};
    row.tested++;
    if (!match) return;
    row.count++;
    if (row.examples.length<3) row.examples.push({at,detail});
  }
  function repeat(id, at, value, minimum) {
    const key=JSON.stringify([id,value]);
    if(!repeats.has(key))repeats.set(key,{id, at, minimum, n:0});
    repeats.get(key).n++;
  }
  const bounds=n=>n && [n.x,n.y,n.width,n.height].every(Number.isFinite) && n.width>0 && n.height>0;
  const actionable=n=>["button","link","switch","tab","field","checkbox","slider"].includes(n?.role);
  for (const [key,n] of Object.entries(snapshot.nodes)) {
    if (!n || typeof n!=="object" || n.unavailable || n.visible===false) continue;
    nodes.set(key,n);
  }
  const controlBoxes=[];
  for(const [id,n] of nodes) {
    const p=nodes.get(n.parent);
    if (typeof n.clipped==="boolean") check("clipped",id,n.clipped);
    if (typeof n.fontFamily==="string") {
      families.add(n.fontFamily);
      if (n.role === "heading" && typeof snapshot.bodyFontFamily === "string") {
        if (n.fontFamily === snapshot.bodyFontFamily) check("displayFace", id, false);
        else repeat("displayFace", id, n.fontFamily, 3);
      }
    }
    if(n.fontSize>0 && Number.isFinite(n.letterSpacing)) check("tracking",id,n.letterSpacing/n.fontSize < -0.055);
    if(n.fontSize>0 && Number.isFinite(n.lineHeight)) check("tightLeading",id,n.lineHeight<n.fontSize*0.95);
    if(n.role==="heading"){
      if(n.italic)repeat("italic",id,true,3);
      if(n.allCaps)repeat("caps",id,true,3);
      if(n.labelKey)repeat("repeatedHeading",id,n.labelKey,2);
    }
    if (n.role==="field") {
      if (n.hasPlaceholder && typeof n.hasLabel==="boolean") check("placeholder",id,!n.hasLabel);
      if (n.invalid && typeof n.hasError==="boolean") check("invalidFeedback",id,!n.hasError);
    }
    if(actionable(n)) {
      if (n.role==="button" && n.labelKey)repeat("duplicateAction",id,n.labelKey,3);
      if (n.destinationKey)repeat("sameDestination",id,n.destinationKey,3);
      if (p?.role)check("nestedControl",id,actionable(p));
      if (n.focused && typeof n.accessibilityHidden==="boolean")check("hiddenFocus",id,n.accessibilityHidden);
      if (typeof n.covered==="boolean")check("coveredTarget",id,n.covered);
      if (n.minimumHitSize>0 && [n.hitWidth,n.hitHeight].every(Number.isFinite))
        check("smallTarget",id,Math.min(n.hitWidth,n.hitHeight)<n.minimumHitSize);
      if(bounds(n) && n.parent && !n.overlay) {
        const overlap=controlBoxes.find(([,b])=>b.parent===n.parent && n.x<b.x+b.width && b.x<n.x+n.width &&
          n.y<b.y+b.height && b.y<n.y+n.height);
        check("targetOverlap",id,!!overlap,overlap?.[0]);
        if(controlBoxes.length<500)controlBoxes.push([id,n]);
      }
    }
    if(n.role==="badge")repeat("chips",id,true,3);
    if(n.role==="loader")repeat("loader",id,true,2);
    if(n.role==="panel" && n.shapeKey)repeat("repeatedCards",id,n.shapeKey,3);
    if(n.role==="dialog" && typeof n.hasLabel==="boolean")check("dialogName",id,!n.hasLabel);
    if(n.motionRunning && snapshot.reducedMotion===true)check("reducedMotion",id,true);
    if(n.loops===true)check("animation",id,true);
    for(const [field,rule,limit] of [["gradient","gradients",3],["shadow","shadows",4],["leftStripe","leftStripe",3],
      ["translucent","translucency",4],["dot","statusDot",3],["arrow","arrows",3],["bordered","boxedSections",3]])
      if(n[field]===true)repeat(rule,id,true,limit);
    if(n.radius>0)repeat("roundedTiles",id,true,4);
    if(bounds(n) && bounds(p) && p.radius>0 && Number.isFinite(n.radius)) {
      const gaps=[n.x-p.x,n.y-p.y,p.x+p.width-n.x-n.width,p.y+p.height-n.y-n.height];
      check("nestedFrames",id,Math.min(...gaps)>=0,gaps);
      if (Math.min(...gaps)>=0 && Math.max(...gaps)-Math.min(...gaps)<1)
        check("cornerFit",id,Math.abs(n.radius-Math.max(0,p.radius-gaps[0]))>1,{inset:gaps[0],inner:n.radius,outer:p.radius});
    }
  }
  for(const {id,at,minimum,n} of repeats.values())check(id,at,n>=minimum,n);
  if(families.size)check("typeFamilies","screen",families.size>4,families.size);
  if(Number.isInteger(snapshot.modals))check("dialogDepth","screen",snapshot.modals>1,snapshot.modals);
  if(snapshot.modals>0 && typeof snapshot.focusInModal==="boolean")check("dialogFocus","screen",!snapshot.focusInModal);
  if(!Object.keys(rows).length)throw Error("No applicable observations. Supply roles, state or layout facts, or use measure.mjs with explicit rules.");
  return rows;
}

import {existsSync,readFileSync,realpathSync,statSync} from "node:fs";
import {join} from "node:path";
import {fileURLToPath} from "node:url";
if (process.argv[1] && existsSync(process.argv[1]) && realpathSync(process.argv[1])===fileURLToPath(import.meta.url)) {
  try {
    const [path, id]=process.argv.slice(2);
    if(!path || process.argv.length>4)throw Error("usage: node audit.mjs review-folder-or-snapshot.json [rule-id]");
    const data=JSON.parse(readFileSync(statSync(path).isDirectory()?join(path,"report.json"):path,"utf8"));
    const items=Array.isArray(data.audit)?data.audit:summarize({native:inspectSnapshot(data)});
    const matched=items.filter(x=>x.count);
    if(id){
      const item=items.find(r=>r.id===id);
      if(!item)throw Error("No such check: "+id);
      console.log(JSON.stringify(item,null,2));
    } else {
      console.log(matched.length+" flagged · "+items.filter(x=>x.tested).length+" sampled · "+items.length+" available");
      for(const group of Object.keys(groups)){
        const row=matched.filter(r=>r.group===group).map(r=>r.id+(r.status==="FAIL"?"!":""));
        if(row.length)console.log(group+" — "+row.join(", "));
      }
      console.log("Read-only summary. Pass a rule ID for locations. Check technical results separately.");
    }
  } catch(e){console.error("UNVERIFIED: "+e.message);process.exitCode=2;}
}
