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
  let html =
    '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Composition review</title><style>body{font:16px/1.45 system-ui;margin:3vw;color:#192127;background:#f3f3f0}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(360px,100%),1fr));gap:1.4em}article{min-width:0;overflow-wrap:anywhere}img,svg{width:100%;height:auto;vertical-align:top;outline:1px solid #bbb}p{max-width:78ch}label{margin-right:2em}#real:checked~main svg,#real:not(:checked)~main img,#phone:checked~main .desktop,#phone:not(:checked)~main .phone{display:none}input{width:20px;height:20px}</style><h1>Composition review</h1><p>Black marks text, gray marks media, blue marks actions and rust marks horizontal edges. Compare where attention goes and how the next view changes. These are approximate element bounds. Check the actual images for overlap, transparency, pseudo-elements and drawing inside media.</p><input type="checkbox" id="real"><label for="real">Show screenshots</label><input type="checkbox" id="phone"><label for="phone">Phone</label><main>';
  if (projects.length > 1) {
    const summaries = ["desktop", "phone"].map((size) => {
      const openings = projects
        .map(([, r]) => r.widths?.[size]?.structure?.opening)
        .filter(Boolean);
      const signals = openings.map(cues);
      const paired = signals.filter((c) => c.opposite).length;
      const divided = signals.filter((c) => c.edges.length > 1).length;
      return (
        size[0].toUpperCase() +
        size.slice(1) +
        " openings with small elements opposite actions at the top " +
        paired +
        "/" +
        signals.length +
        ", with multiple wide horizontal edges " +
        divided +
        "/" +
        signals.length
      );
    });
    html = html.replace(
      '<input type="checkbox" id="real">',
      "<p>" +
        summaries.join(". ") +
        '. Review repeated arrangements visually. Counts are clues, never targets.</p><input type="checkbox" id="real">',
    );
  }
  for (const [dir, report] of projects) {
    html += "<article><h2>" + esc(basename(dir)) + "</h2>";
    for (const width of ["desktop", "phone"]) {
      const data = report.widths?.[width]?.structure;
      if (!data?.opening)
        throw Error("Run the current look.mjs on " + dir + " first");
      html += '<div class="' + width + '">';
      for (const [name, view] of Object.entries(data)) {
        const src = link(
          join(dir, width + (name === "opening" ? "" : "-later") + ".png"),
        );
        html +=
          "<h3>" +
          (name === "opening" ? "Opening" : "Later") +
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
