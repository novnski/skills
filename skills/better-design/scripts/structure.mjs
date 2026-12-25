// Compare rendered studies without relying on their subjects, colors or copy.
// node structure.mjs <review-folder> [more folders ...] --out <private.html>
import { existsSync, realpathSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { basename, dirname, join, resolve, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

// Serialized into the inspected browser. No page mutation or text collection.
export function structure() {
  const width = innerWidth,
    height = innerHeight;
  const boxes = [],
    range = document.createRange();
  function add(kind, x, y, w, h) {
    const l = Math.max(0, x),
      t = Math.max(0, y);
    const r = Math.min(width, x + w),
      b = Math.min(height, y + h);
    if (r <= l || b <= t || boxes.length >= 5000) return;
    boxes.push([
      kind,
      Math.round(l),
      Math.round(t),
      Math.max(1, Math.round(r - l)),
      Math.max(1, Math.round(b - t)),
    ]);
  }
  for (const el of document.body.querySelectorAll("*")) {
    if (el.ownerSVGElement || el.matches("script,style,template,noscript"))
      continue;
    const rect = el.getBoundingClientRect();
    if (
      rect.bottom <= 0 ||
      rect.top >= height ||
      rect.right <= 0 ||
      rect.left >= width
    )
      continue;
    const s = getComputedStyle(el);
    if (
      s.visibility !== "visible" ||
      +s.opacity === 0 ||
      (el.checkVisibility && !el.checkVisibility({ opacityProperty: true }))
    )
      continue;
    const { x, y, width: w, height: h } = rect;
    if (
      el.matches("img,video,svg,canvas,iframe,object") ||
      s.backgroundImage.includes("url(")
    )
      add("media", x, y, w, h);
    if (
      el.matches(
        "input,button,select,textarea,summary,[role=button],[role=slider],a[href]",
      )
    )
      add("action", x, y, w, h);
    if (
      el.matches("hr") ||
      (h <= 3 && w > 32 && s.backgroundColor !== "rgba(0, 0, 0, 0)")
    )
      add("line", x, y, w, Math.min(h, 2));
    for (const side of ["Top", "Bottom"]) {
      const n = parseFloat(s["border" + side + "Width"]);
      if (n && w > 32 && s["border" + side + "Color"] !== "rgba(0, 0, 0, 0)")
        add("line", x, side === "Top" ? y : y + h - n, w, n);
    }
    for (const node of el.childNodes) {
      if (node.nodeType !== 3 || !node.textContent.trim()) continue;
      range.selectNodeContents(node);
      for (const r of range.getClientRects())
        add("ink", r.x, r.y + r.height * 0.16, r.width, r.height * 0.68);
    }
  }
  return {
    width,
    height,
    scroll: Math.round(scrollY),
    boxes,
    truncated: boxes.length === 5000,
  };
}

// Descriptive cues for a human comparison. Never use them as a quality score.
export function cues({ width, height, boxes }) {
  const compact = boxes.filter(
    ([kind, , y, w, h]) =>
      kind !== "line" &&
      y < height * 0.14 &&
      w < width * 0.42 &&
      h < height * 0.11,
  );
  const opposite = compact.some(
    ([, x, y, w, h]) =>
      x < width * 0.35 &&
      compact.some(
        ([kind, x2, y2, w2, h2]) =>
          kind === "action" &&
          x2 + w2 > width * 0.65 &&
          x2 > x + w &&
          Math.abs(y + h / 2 - y2 - h2 / 2) < height * 0.055,
      ),
  );
  const edges = [];
  for (const [kind, , y, w] of boxes) {
    if (
      kind === "line" &&
      w > width * 0.55 &&
      edges.every((other) => Math.abs(other - y) > 4)
    )
      edges.push(y);
  }
  return { opposite, edges: edges.sort((a, b) => a - b) };
}

const paint = {
  media: "#d9dde0",
  action: "#7395ae",
  line: "#b94823",
  ink: "#171c20",
};
export function svg(view) {
  const { width, height, boxes } = view;
  if (![width, height].every((x) => Number.isFinite(x) && x > 0))
    throw Error("Invalid viewport");
  let body = '<rect width="100%" height="100%" fill="white"/>';
  for (const [kind, color] of Object.entries(paint))
    for (const [k, x, y, w, h] of boxes) {
      if (k !== kind || ![x, y, w, h].every(Number.isFinite)) continue;
      body +=
        '<rect x="' +
        x +
        '" y="' +
        y +
        '" width="' +
        w +
        '" height="' +
        (k === "line" ? Math.max(2, h) : h) +
        '" fill="' +
        color +
        '"/>';
    }
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' +
    width +
    " " +
    height +
    '" width="' +
    width +
    '" height="' +
    height +
    '">' +
    body +
    "</svg>"
  );
}

// Occupancy is a clue for comparing studies. Ignore empty space and compare
// each kind separately so a shared full-bleed image cannot swamp the controls.
function footprint(view) {
  if (!view || view.truncated || !(view.width > 0 && view.height > 0)) return;
  const cells = new Map();
  for (const [kind, x, y, w, h] of view.boxes) {
    if (![x, y, w, h].every(Number.isFinite) || w <= 0 || h <= 0) continue;
    const grid = cells.get(kind) ?? new Set();
    cells.set(kind, grid);
    const left = Math.max(0, Math.floor(24 * x / view.width));
    const top = Math.max(0, Math.floor(16 * y / view.height));
    const right = Math.min(24, Math.ceil(24 * (x + w) / view.width));
    const bottom = Math.min(16, Math.ceil(16 * (y + h) / view.height));
    for (let row = top; row < bottom; row++)
      for (let col = left; col < right; col++) grid.add(row * 24 + col);
  }
  return cells.size ? cells : undefined;
}

// Measure the main text and a nearby action. A large, unrelated canvas or
// transparent hit region elsewhere must not drown out this relationship.
function placement(frame) {
  if (!frame || frame.truncated) return null;
  const {width, height, boxes} = frame;
  const mark = ([,x,y,w,h]) => [(x+w/2)/width, (y+h/2)/height, w/width, h/height];
  const largest = (kind, score) => boxes.filter(b=>b[0]===kind).map(mark)
    .sort((a,b)=>score(b)-score(a))[0];
  const text = largest("ink", ([,,w,h])=>w*h);
  if (!text) return null;
  const action = largest("action", ([x,y,w,h]) =>
    w*h / (0.01 + (x-text[0])**2 + (y-text[1])**2));
  return action ? [text,action] : null;
}

function samePlacement(a, b) {
  if (!a || !b) return null;
  // A shorter label can move a button's center without moving the group.
  // Compare both elements against the same anchor, never mix opposite edges.
  return [0, -0.5, 0.5].some(anchor => a.every(([x, y, w, h], i) => {
    const [u, v, r, s] = b[i];
    return Math.abs(x + anchor * w - u - anchor * r) < .035 &&
      Math.abs(y - v) < .04 && Math.min(w, r) > .6 * Math.max(w, r) &&
      Math.min(h, s) > .6 * Math.max(h, s);
  }));
}

// Check CSS layout width, independent of screenshot resolution or device scale.
export function viewportWarning(label, requested, frame) {
  if (!frame || !Number.isFinite(requested) || Math.abs(requested - frame.width) <= 1) return null;
  return label + " requested " + requested + " CSS px but used " + frame.width +
    ". Check the viewport meta tag and responsive layout before comparing this capture.";
}

function comparisons(projects) {
  const rows = [];
  for (const width of ["desktop", "phone"]) {
    for (const stage of ["opening", "later", "ending"]) {
      const frames = projects.flatMap(([dir, report]) => {
        const sample = report.widths?.[width];
        const frame = sample?.structure?.[stage];
        if (viewportWarning(width, sample?.width, frame)) return [];
        const cells = footprint(frame);
        if (!cells) return [];
        const marks = placement(frame);
        const content = frame.boxes.filter(([kind]) => kind === "ink" || kind === "action");
        return [{label: basename(dir), cells, marks, contentCount: content.length}];
      });
      for (let i = 0; i < frames.length; i++) {
        const a = frames[i];
        for (const b of frames.slice(i + 1)) {
          const kinds = new Set([...a.cells.keys(), ...b.cells.keys()]);
          let sum = 0;
          let sharedContent = a.contentCount >= 2 && b.contentCount >= 2;
          for (const k of kinds) {
            const x = a.cells.get(k) ?? new Set();
            const y = b.cells.get(k) ?? new Set();
            let same = 0;
            for (const cell of x) if (y.has(cell)) same++;
            if ((k === "ink" || k === "action") && (same !== x.size || same !== y.size))
              sharedContent = false;
            sum += same / Math.max(1, x.size + y.size - same);
          }
          rows.push({width, stage, a:a.label, b:b.label, samePlacement:samePlacement(a.marks,b.marks),
            sharedContent, overlap:Math.round(100 * sum / kinds.size)});
        }
      }
    }
  }
  return rows.sort((a,b) => b.overlap - a.overlap);
}

async function compare(args) {
  const i = args.indexOf("--out");
  if (i < 1 || i !== args.length - 2)
    throw Error(
      "Usage: node structure.mjs review-folder [more folders] --out private.html",
    );
  const dest = resolve(args[i + 1]);
  if (!/\.html?$/i.test(dest)) throw Error("Choose an HTML output file");
  const esc = (s) =>
    s
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
  const link = (f) =>
    esc(
      relative(dirname(dest), f).split(sep).map(encodeURIComponent).join("/"),
    );
  const projects = await Promise.all(
    args
      .slice(0, i)
      .map(async (d) => [
        resolve(d),
        JSON.parse(await readFile(join(d, "report.json"), "utf8")),
      ]),
  );
  const warnings = new Set();
  for (const [dir, report] of projects) {
    for (const [width, sample] of Object.entries(report.widths ?? {})) {
      for (const frame of Object.values(sample.structure ?? {})) {
        const warning = viewportWarning(basename(dir) + " " + width, sample.width, frame);
        if (warning) warnings.add(warning + " Excluded from measurements.");
      }
    }
  }
  const pairs = comparisons(projects);
  for (const pair of pairs) {
    if (pair.sharedContent && pair.stage === "later") {
      warnings.add(pair.a + " and " + pair.b + " have matching text and control footprints later on " +
        pair.width + ". Check whether the approaches differ before the shared outcome. Inspect canvas content and try the actual inputs.");
    }
  }
  for (const warning of warnings) console.error("REVIEW  " + warning);
  const studies = projects.some(([,r]) => r.study);
  const similar = [...new Set(pairs.filter(p=>p.samePlacement && p.stage==="opening").map(p=>p.width))];
  const examples = pairs.slice(0,12).map(p =>
    `<li>${esc(p.a)} and ${esc(p.b)} · ${p.width} ${p.stage} · ${p.overlap}%${p.samePlacement ? " · similar text and action placement" : ""}</li>`
  );
  const signals = ["desktop", "phone"].map(size=>{
    const samples = projects.flatMap(([, r]) => {
      const sample = r.widths?.[size], frame = sample?.structure?.opening;
      return frame && !frame.truncated && !viewportWarning(size, sample.width, frame) ? [cues(frame)] : [];
    });
    if (!samples.length) return `<li>${size} · No comparable opening captured.</li>`;
    return `<li>${size} · ${samples.filter(c=>c.opposite).length} of ${samples.length} openings put small elements opposite top actions. ${samples.filter(c=>c.edges.length>1).length} have multiple wide edges.</li>`;
  });
  let html = `<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Composition review</title>
<style>
*{box-sizing:border-box}body{font:16px/1.45 system-ui;margin:clamp(16px,2.4vw,40px);color:#192127;background:#f7f6f2}
header{display:flex;justify-content:space-between;gap:.5rem 2rem;align-items:baseline;flex-wrap:wrap}
h1,h2,h3{margin:0}h1{letter-spacing:-.04em;font-size:clamp(1.55rem,3vw,2.25rem)}
h2{font-size:1.1rem}h3{color:#485961;font-size:.9rem;font-weight:500;margin:.18rem 0 .6rem}
details{max-width:74ch;overflow-wrap:anywhere}summary{cursor:pointer;color:#245e74}
main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(380px,100%),1fr));gap:1.5em;border-top:1px solid #bbb;margin-top:1em;padding-top:1.2em}
article{min-width:0;overflow-wrap:anywhere}a{display:block;margin-bottom:1.35rem}
img,svg{width:100%;height:auto;vertical-align:top;outline:1px solid #bbb}
.phone a{max-width:390px;margin-inline:auto}p{max-width:92ch;margin:.65rem 0}
label{display:inline-block;margin-right:1.4em;cursor:pointer}input{width:18px;height:18px;vertical-align:middle;accent-color:#245e74}
#real:checked~main svg,#real:not(:checked)~main img,#phone:checked~main .desktop,#phone:not(:checked)~main .phone{display:none}
#small:checked~main a{max-width:270px;margin-inline:0}#small:checked~main .phone a{max-width:145px}
@media(max-width:510px){label{font-size:14px;margin-right:.5em;line-height:2.5}input{margin:0 3px 0 0;vertical-align:middle}}
@media(max-width:355px){label{font-size:13px;margin-right:.25em}}
</style><header><h1>Composition review</h1>
<details><summary>Outline guide and measurements</summary>
<p>Black marks text, gray media, blue actions and rust horizontal edges. Inspect the images for masks, transparency and detail inside media.</p>
${projects.length>1 ? "<ul>"+signals.join("")+"</ul>" : ""}
${examples.length ? "<p>Closest outlines use approximate overlap on a 24 × 16 grid, averaged across kinds of mark. Empty or partial frames are skipped. Similarity cannot judge quality or originality.</p><ul>"+examples.join("")+"</ul>" : ""}
</details></header>
${warnings.size ? '<ul aria-label="Review before choosing">' + [...warnings].map(w => "<li>" + esc(w) + "</li>").join("") + "</ul>" : ""}
<p>${similar.length ? "<strong>Similar placement on "+similar.join(" and ")+".</strong> The main text and a nearby action align across openings. " : ""}Compare what draws the eye and how the next action changes.</p>
<input type="checkbox" id="real" ${studies?"checked":""}><label for="real">Screenshots</label>
<input type="checkbox" id="phone"><label for="phone">Phone</label>
<input type="checkbox" id="small"><label for="small">Thumbnails</label><main>`;
  for (const [dir, report] of projects) {
    html += "<article><h2>" + esc(basename(dir)) + "</h2>";
    for (const width of ["desktop", "phone"]) {
      const data = report.widths?.[width]?.structure;
      if (!data?.opening)
        throw Error("Run the current look.mjs on " + dir + " first");
      html += '<div class="' + width + '">';
      for (const [name, view] of Object.entries(data)) {
        const src = link(
          join(dir, width + (name === "opening" ? "" : name === "ending" ? "-ending" : "-later") + ".png"),
        );
        html +=
          "<h3>" +
          (name === "opening" ? "Opening" : name === "ending" ? "Ending" : "Later") +
          (view.truncated ? " (partial)" : "") +
          '</h3><a aria-label="Open ' +
          width +
          ' capture" href="' +
          src +
          '">' +
          svg(view) +
          '<img alt="' +
          width +
          ' capture" src="' +
          src +
          '"></a>';
      }
      html += "</div>";
    }
    html += "</article>";
  }
  await mkdir(dirname(dest), { recursive: true });
  await writeFile(dest, html + "</main></html>", { flag: "wx", mode: 0o600 });
  if (projects.length > 1) console.log(JSON.stringify(pairs));
}
if (
  process.argv[1] &&
  existsSync(process.argv[1]) &&
  realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)
)
  compare(process.argv.slice(2)).catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  });
