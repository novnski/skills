// Opens the built page in a real browser, captures it at three widths, and checks what can only be seen once it
// is rendered. Prints PASS, FAIL or NOTE for each check. Inspect the captures and exercise the actual routes separately.
//
//   node look.mjs <project folder | URL> [--out <folder>] [--motion] [--app] [--probe-bridge] [--json]
//
//   <project folder>   a static site with index.html: it is served locally for the run
//   <URL>              a page that is already being served, e.g. http://localhost:5173/
//   --out              where the captures and report go (default: .interface-design/review in the current folder)
//   --motion           also sample forward and reverse scroll, reduced motion and failed enhancements (see references/motion.md)
//   --motion-block=GLOB  also block matching URLs during the failure sample, e.g. '--motion-block=*/frames/*'. Repeatable.
//   --allow-green       reviewed exception for required color or accurate subject matter
// Historical layout flags are accepted for compatibility. They do not determine composition.
//   --app              review an app workspace. Also enabled by Surface: app in .interface-design/system.md.
//   --probe-bridge     separate reload with a simulated WebMCP registration target. Use only to test that integration.
// Legacy --ui-sdk-ruled-out and --no-agent-bridge with their quoted reasons are accepted and no longer needed.
//
// Structure sketches approximate composition. Review them beside the actual captures.
// Captures: desktop.png, tablet.png, phone.png (first screen) and desktop-full.png, phone-full.png (whole page).
// The exit code is 1 when any line is a FAIL, and 2 when no browser could be started or the in-page checks broke.
// Needs Node 18 or later and any Chromium-based browser: one that Playwright or Puppeteer downloaded, or Chrome,
// Chromium or Edge. Set CHROME=/path/to/browser to choose one. No packages to install.
import { spawn, execFileSync } from "node:child_process";
import { createServer } from "node:http";
import { readFile, writeFile, mkdir, mkdtemp, rm, readdir, realpath, stat } from "node:fs/promises";
import { existsSync } from "node:fs";
import { tmpdir, homedir } from "node:os";
import { join, extname, relative, resolve, sep } from "node:path";
import { measure, greenReview } from "./palette.mjs";
import { structure, svg, cues } from "./structure.mjs";
import { reviewMotion, sendAsset, textKey } from "./motion.mjs";
import { appSurface, reviewApp, probeBridge, navigationEvidence } from "./app.mjs";
import { HABITS, visibleLayer } from "./habits.mjs";

const argv = process.argv.slice(2);
const flag = (name) => argv.includes(name);
const option = (name) => { const i = argv.indexOf(name); return i >= 0 ? argv[i + 1] : null; };
const block = argv.filter(a => a.startsWith("--motion-block=")).map(a => a.slice("--motion-block=".length));
if (block.length && (!flag("--motion") || block.some(pattern => !pattern))) {
  console.error("Use --motion with one or more quoted --motion-block=GLOB arguments.");
  process.exit(2);
}
const target = argv.find((a, i) => !a.startsWith("--") && argv[i - 1] !== "--out" && argv[i - 1] !== "--ui-sdk-ruled-out" && argv[i - 1] !== "--no-agent-bridge");
if (!target) { console.error("usage: node look.mjs <project folder | URL> [--out <folder>] [--motion] [--app] [--probe-bridge] [--json]"); process.exit(2); }
const outDir = resolve(option("--out") || ".interface-design/review");
const APP = await appSurface(target, flag("--app"));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---- find a browser
async function findBrowser() {
  const named = [process.env.CHROME, process.env.CHROME_BIN, process.env.PUPPETEER_EXECUTABLE_PATH].filter(Boolean);
  const fixed = ["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/Applications/Chromium.app/Contents/MacOS/Chromium", "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
    "/usr/bin/google-chrome", "/usr/bin/google-chrome-stable", "/usr/bin/chromium", "/usr/bin/chromium-browser", "/snap/bin/chromium",
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe", "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe"];
  const cached = [];
  for (const base of [join(homedir(), "Library/Caches/ms-playwright"), join(homedir(), ".cache/ms-playwright"), join(homedir(), "AppData/Local/ms-playwright"), join(homedir(), ".cache/puppeteer")]) {
    let dirs = []; try { dirs = (await readdir(base)).sort().reverse(); } catch { continue; }
    for (const d of dirs) for (const rel of ["chrome-headless-shell-mac-arm64/chrome-headless-shell", "chrome-headless-shell-mac-x64/chrome-headless-shell", "chrome-headless-shell-linux64/chrome-headless-shell", "chrome-headless-shell-linux/chrome-headless-shell",
      "chrome-mac/Chromium.app/Contents/MacOS/Chromium", "chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing", "chrome-linux/chrome", "chrome-linux64/chrome", "chrome-win/chrome.exe", "chrome-win64/chrome.exe"])
      cached.push(join(base, d, rel));
  }
  for (const p of [...named, ...cached, ...fixed]) if (p && existsSync(p)) return p;
  for (const name of ["chromium", "google-chrome", "chromium-browser", "chrome"]) { try { const p = execFileSync("which", [name], { encoding: "utf8" }).trim(); if (p) return p; } catch {} }
  return null;
}
const browserPath = await findBrowser();
if (!browserPath) {
  console.log("No Chromium-based browser was found, so the page could not be opened.\nSet CHROME=/path/to/chrome and run this again, or capture the page with any other tool and run\n  node palette.mjs <capture.png>\non the desktop capture. Say at hand-over that the rendered checks did not run.");
  process.exit(2);
}

// ---- serve a folder, or use the URL
let site = target, server = null;
if (!/^https?:\/\//.test(target)) {
  const root = await realpath(target);
  if (!existsSync(join(root, "index.html"))) { console.error(`No index.html in ${root}. Pass the folder that holds the built page, or the URL where it is served.`); process.exit(2); }
  const TYPES = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".mjs": "text/javascript", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp",
    ".avif": "image/avif", ".gif": "image/gif", ".json": "application/json", ".woff2": "font/woff2", ".woff": "font/woff", ".ttf": "font/ttf", ".otf": "font/otf", ".ico": "image/x-icon", ".mp4": "video/mp4", ".webm": "video/webm", ".glb": "model/gltf-binary", ".gltf": "model/gltf+json", ".wasm": "application/wasm", ".ktx2": "image/ktx2", ".hdr": "image/vnd.radiance", ".exr": "image/x-exr", ".wav": "audio/wav", ".mp3": "audio/mpeg", ".m4a": "audio/mp4", ".ogg": "audio/ogg", ".frag": "text/plain", ".vert": "text/plain", ".glsl": "text/plain", ".txt": "text/plain" };
  // Keep private notes, the capture directory and sibling trees off the preview.
  // Check both the path that was requested and the real target of an alias.
  await mkdir(outDir, { recursive: true });
  const reviewRoot = await realpath(outDir);
  if (root === reviewRoot) {
    console.error("Choose a separate review directory so captures stay private.");
    process.exit(2);
  }
  const reviewedInside = reviewRoot.startsWith(root + sep);
  const privatePath = (parts) => parts.some(p => p.startsWith(".") || p === "node_modules");
  server = createServer(async (req, res) => {
    try {
      if (!["GET", "HEAD"].includes(req.method)) return res.writeHead(405).end();
      if (req.headers.host !== "127.0.0.1:" + server.address().port) return res.writeHead(403).end();
      const url = new URL(req.url, "http://localhost");
      let p = decodeURIComponent(url.pathname);
      if (privatePath(p.split(/[\\/]/))) return res.writeHead(403).end();
      if (p.endsWith("/")) p += "index.html";
      const file = await realpath(join(root, p));
      const parts = relative(root, file).split(sep);
      if (!file.startsWith(root + sep) || privatePath(parts) ||
          (reviewedInside && (file === reviewRoot || file.startsWith(reviewRoot + sep)))) {
        return res.writeHead(403).end();
      }
      const info = await stat(file);
      if (info.isDirectory()) {
        const location = "/" + url.pathname.replace(/^\/+/, "") + "/" + url.search;
        return res.writeHead(302, { location }).end();
      }
      if (!info.isFile()) return res.writeHead(404).end();
      await sendAsset(req, res, file, info.size, TYPES[extname(file).toLowerCase()] || "application/octet-stream");
    } catch {
      if (!res.headersSent) res.writeHead(404);
      res.end();
    }
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  site = `http://127.0.0.1:${server.address().port}/`;
}

// ---- drive the browser over the DevTools protocol
const profile = await mkdtemp(join(tmpdir(), "look-"));
const chrome = spawn(browserPath, [/headless[-_]shell/.test(browserPath) ? "--headless" : "--headless=new", "--remote-debugging-pipe", `--user-data-dir=${profile}`, "--hide-scrollbars", "--no-first-run", "--no-default-browser-check", ...(flag("--motion") ? ["--enable-gpu"] : ["--disable-gpu"]), "about:blank"], { stdio: ["ignore", "ignore", "ignore", "pipe", "pipe"] });
const cleanup = async () => { try { chrome.kill(); } catch {} if (server) server.close(); await sleep(300); await rm(profile, { recursive: true, force: true }).catch(() => {}); };
// Chrome's debugging pipe sends UTF-8 JSON followed by NUL. Large full-page PNGs
// can exceed a WebSocket client's message limit. Keep the exact PNG and use pipes.
let sessionId, seq = 0, events = [], closed, buffer = "";
const pending = new Map(), input = chrome.stdio[3], output = chrome.stdio[4];
function finish(id, error, value) {
  const request = pending.get(id);
  if (!request) return;
  pending.delete(id);
  clearTimeout(request.timer);
  if (error) request.reject(error);
  else request.resolve(value);
}
function disconnect(error) {
  closed ||= error;
  for (const id of pending.keys()) finish(id, closed);
}
chrome.on("error", disconnect);
chrome.on("exit", code => disconnect(new Error("browser exited (" + code + ")")));
input.on("error", disconnect);
output.on("error", disconnect);
output.on("end", () => disconnect(new Error("browser pipe closed")));
output.setEncoding("utf8");
output.on("data", chunk => {
  const parts = chunk.split("\0");
  buffer += parts[0];
  for (let i = 1; i < parts.length; i++) {
    let msg;
    try { msg = JSON.parse(buffer); } catch (error) { disconnect(error); return; }
    buffer = parts[i];
    if (msg.id) finish(msg.id, msg.error && new Error(msg.error.message), msg.result);
    else if (sessionId && msg.sessionId === sessionId && msg.method) events.push(msg);
  }
});
function cdp(method, params = {}) {
  if (closed) return Promise.reject(closed);
  return new Promise((resolve, reject) => {
    const id = ++seq;
    const timer = setTimeout(() => finish(id, new Error("timed out: " + method)), sessionId ? 45000 : 20000);
    pending.set(id, { resolve, reject, timer });
    input.write(JSON.stringify({ id, method, params, sessionId }) + "\0", error => {
      if (error) finish(id, error);
    });
  });
}
try {
  const { targetId } = await cdp("Target.createTarget", { url: "about:blank" });
  ({ sessionId } = await cdp("Target.attachToTarget", { targetId, flatten: true }));
} catch (e) {
  console.error(`Could not start ${browserPath}: ${e.message}. Set CHROME to another browser and run this again.`);
  await cleanup();
  process.exit(2);
}
const evaluate = async (expression) => (await cdp("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true })).result.value;
async function preparePage() {
  await mkdir(outDir, { recursive: true });
  await cdp("Page.enable"); await cdp("Runtime.enable"); await cdp("Network.enable"); await cdp("Log.enable");

}

const load = async (settle = 1800) => { events = []; await cdp("Page.navigate", { url: site });
  for (let i = 0; i < 150 && !events.some((e) => e.method === "Page.loadEventFired"); i++) await sleep(100);
  await evaluate("document.fonts.ready.then(() => 1)"); await sleep(settle); };
const shot = async (file, clip) => { const { data } = await cdp("Page.captureScreenshot", { format: "png", captureBeyondViewport: !!clip, ...(clip ? { clip } : {}) }); await writeFile(join(outDir, file), Buffer.from(data, "base64")); };

// ---- checks that run inside the page
const LAYOUT = (width) => `(() => { const de = document.documentElement, vw = ${width};
  const past = [...document.querySelectorAll("body *")].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.right > vw + 1 && getComputedStyle(e).position !== "fixed"; });
  const small = [...document.querySelectorAll("a,button,input:not([type=hidden]),select,summary,[role=button]")].filter(e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 1 && r.height > 1 && s.display !== "inline" && r.height < 24 && !(r.width <= 2 || s.clip !== "auto" || s.clipPath !== "none"); });
  const sizes = [...new Set([...document.querySelectorAll("body *")].filter(e => [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && e.getClientRects().length).map(e => Math.round(parseFloat(getComputedStyle(e).fontSize) * 10) / 10))].sort((a, b) => a - b);
  return { height: de.scrollHeight, overflow: de.scrollWidth > vw + 1, overflowBy: de.scrollWidth - vw, small: small.slice(0, 5).map(e => (e.getAttribute("aria-label") || e.textContent || e.tagName).trim().replace(/\\s+/g, " ").slice(0, 28)), smallCount: small.length, sizes }; })()`;

const READABILITY = `(() => {
  const cv = document.createElement("canvas"); cv.width = cv.height = 1; const cx = cv.getContext("2d", { willReadFrequently: true });
  const rgba = (c) => { cx.clearRect(0, 0, 1, 1); cx.fillStyle = "#000"; cx.fillStyle = c; cx.fillRect(0, 0, 1, 1); const d = cx.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const over = (top, under) => top.slice(0, 3).map((v, i) => v * top[3] + under[i] * (1 - top[3])).concat(1);
  const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  const ratio = (a, b) => { const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };
  const backdrop = (el) => { const layers = []; for (let e = el; e; e = e.parentElement) { const s = getComputedStyle(e); if (s.backgroundImage !== "none") return null; const c = rgba(s.backgroundColor); if (c[3] > 0) { layers.push(c); if (c[3] === 1) break; } }
    return layers.reverse().reduce((under, top) => over(top, under), [255, 255, 255, 1]); };
  let checked = 0, skipped = 0; const low = [], deferred = [], stateDependent = [];
  for (const el of document.querySelectorAll("body *")) {
    if (![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue;
    const s = getComputedStyle(el), r = el.getBoundingClientRect();
    if (r.width <= 1 || r.height <= 1 || s.visibility === "hidden" || el.closest("[disabled],[aria-disabled=true],[hidden]")) continue;
    const bg = backdrop(el); if (!bg) { skipped++; continue; }
    let alpha = 1; for (let e = el; e; e = e.parentElement) alpha *= parseFloat(getComputedStyle(e).opacity);
    if (${flag("--motion")} && alpha === 0) { deferred.push((${textKey})(el)); continue; }
    if (${Boolean(APP)} && alpha === 0) { stateDependent.push((${textKey})(el)); continue; }
    const fg = rgba(s.color); fg[3] *= alpha; const size = parseFloat(s.fontSize), large = size >= 24 || (size >= 18.66 && parseInt(s.fontWeight) >= 700);
    const cr = ratio(over(fg, bg), bg); checked++;
    if (cr < (large ? 3 : 4.5) - 0.01) low.push('"' + el.textContent.trim().replace(/\\s+/g, " ").slice(0, 24) + '" ' + (Math.round(cr * 10) / 10) + ":1");
  }
  const named = (e) => (e.getAttribute("aria-label") || e.title || (e.getAttribute("aria-labelledby") || "").split(/\\s+/).map(id => (document.getElementById(id) || {}).textContent || "").join("")).trim();
  const tag = (e) => e.outerHTML.replace(/\\s+/g, " ").slice(0, 60);
  const buttons = [...document.querySelectorAll("button,a[href],[role=button]")].filter(e => e.getClientRects().length && !e.textContent.trim() && !named(e) && !e.querySelector("img[alt]:not([alt='']),svg title")).map(tag);
  const fields = [...document.querySelectorAll("input:not([type=hidden]):not([type=submit]):not([type=button]),select,textarea")].filter(e => e.getClientRects().length && !named(e) && !(e.labels && e.labels.length)).map(tag);
  return { checked, skipped, ...(stateDependent.length ? { stateDependent } : {}), ...(deferred.length ? { deferred } : {}), low: [...new Set(low)], buttons, fields, broken: [...document.images].filter(i => i.complete && !i.naturalWidth).map(i => i.currentSrc || i.getAttribute("src")) };
})()`;

// The shape of the first screen: where the headline sits, what the main visual is and where, and three habits of
// generated pages around them.
const FIRST_SCREEN = `(() => {
  const vw = innerWidth, vh = innerHeight, area = (r) => Math.max(0, Math.min(r.right, vw) - Math.max(r.left, 0)) * Math.max(0, Math.min(r.bottom, vh) - Math.max(r.top, 0));
  const shown = (e) => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 4 && r.height > 4 && r.top < vh && r.bottom > 0 && s.display !== "none" && (${visibleLayer})(e); };
  const h = [...document.querySelectorAll("h1")].filter(shown).filter(e => e.textContent.trim().length > 3)[0];
  if (!h) return { headline: null };
  const hr = h.getBoundingClientRect(), hs = getComputedStyle(h), text = h.innerText.trim().replace(/\\s+/g, " ");
  const inter = (a, b) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
  const pictures = [];
  for (const e of document.querySelectorAll("body *")) { if (e.contains(h) || h.contains(e)) continue; const r = e.getBoundingClientRect(), a = area(r); if (a < 0.07 * vw * vh || !shown(e)) continue;
    const tag = e.tagName.toLowerCase(), s = getComputedStyle(e);
    if (["img", "video", "canvas", "model-viewer", "spline-viewer", "picture", "svg"].includes(tag) || /url\\(/.test(s.backgroundImage)) pictures.push({ r, a, e }); }
  const v = pictures.sort((x, y) => y.a - x.a)[0] || null, hx = (hr.left + hr.right) / 2;
  let split = false, textOver = false;
  if (v) { const vx = (v.r.left + v.r.right) / 2, overlapY = Math.min(v.r.bottom, hr.bottom) - Math.max(v.r.top, hr.top);
    textOver = inter(v.r, hr) > 0.5 * hr.width * hr.height;
    split = !textOver && overlapY > 0.3 * hr.height && Math.abs(vx - hx) > 0.25 * vw; }
  let label = null;
  for (const e of document.querySelectorAll("body *")) { if (e.contains(h) || !shown(e) || e.children.length > 2 || e.closest("nav,[role=navigation]")) continue; const r = e.getBoundingClientRect(), t = (e.innerText || "").trim();
    if (!t || t.length > 48 || r.bottom > hr.top + 6 || r.bottom < hr.top - 90 || r.right < hr.left || r.left > hr.right) continue; const s = getComputedStyle(e); if (parseFloat(s.fontSize) > 20) continue;
    const upper = s.textTransform === "uppercase" || (t === t.toUpperCase() && /[A-Z]{3}/.test(t)), track = s.letterSpacing === "normal" ? 0 : parseFloat(s.letterSpacing) / parseFloat(s.fontSize);
    if (upper || track >= 0.04) { label = t.replace(/\\s+/g, " ").slice(0, 40); break; } }
  let card = null;
  if (v) for (const e of document.querySelectorAll("body *")) { if (e === v.e || e.contains(v.e) || e.contains(h) || !shown(e)) continue; const r = e.getBoundingClientRect(), a = r.width * r.height, s = getComputedStyle(e), t = (e.innerText || "").trim();
    if (a < 0.004 * vw * vh || a > 0.09 * vw * vh || !t || t.length > 160 || inter(r, v.r) < 0.15 * a) continue;
    if (s.backgroundColor === "rgba(0, 0, 0, 0)" || (s.boxShadow === "none" && s.borderTopWidth === "0px")) continue;
    if (e.closest("nav,header") && !v.e.closest("header")) continue;
    if (["a", "button"].includes(e.tagName.toLowerCase()) && t.length < 32 && !/\\n/.test(t)) continue; // a plain button over a picture is not a card
    card = t.replace(/\\s+/g, " ").slice(0, 40); break; }
  // A work screen (it has a data table) carrying a picture that is not part of the data
  const rowsOfData = Math.max(0, ...[...document.querySelectorAll("table")].map(t => t.querySelectorAll("tbody tr").length));
  const deco = rowsOfData >= 5 ? [...document.querySelectorAll("img")].filter(shown).filter(e => !e.closest("table,a,figure") && area(e.getBoundingClientRect()) > 0.012 * vw * vh)[0] : null;
  return { decorativePicture: deco ? (deco.getAttribute("alt") || deco.getAttribute("src") || "image").slice(0, 50) : null, headline: text.slice(0, 80), px: Math.round(parseFloat(hs.fontSize)), tracking: hs.letterSpacing === "normal" ? 0 : Math.round(1000 * parseFloat(hs.letterSpacing) / parseFloat(hs.fontSize)) / 1000, uppercase: hs.textTransform === "uppercase", split: split ? (hx < (v.r.left + v.r.right) / 2 ? "text on the left, picture on the right" : "picture on the left, text on the right") : null, textOver, picture: !!v, label, card };
})()`;

// The last practical step. Four blind judges named it as what most got in a visitor's way: "call" with no number on the
// page, a slot left empty for the owner to fill (data-workshop-phone="", a practice-email meta tag with no content), a
// sentence addressed to the owner where the visitor reads it. In the page code: 3 of 9 builds and 2 of 3 gallery pages.
const LAST_STEP = `(() => {
  const text = document.body.innerText || "", digits = (s) => (s.match(/\\d/g) || []).length;
  const call = /\\b(?:call|phone|ring)\\s+(?:us|the\\s+(?:work)?shop|the\\s+(?:studio|salon|office|practice|team|front\\s+desk|store|clinic|surgery|restaurant|caf[eé]|bar|venue|box\\s+office))\\b|\\b(?:call|phone|ring)\\s+(?:during|ahead|before|to\\s+(?:book|arrange|check|reserve|order))\\b|\\bgive\\s+us\\s+a\\s+(?:call|ring)\\b|\\bby\\s+(?:tele)?phone\\b|\\b(?:tele)?phone\\s+(?:bookings?|orders?|enquir(?:y|ies))\\b|\\bover\\s+the\\s+phone\\b/gi;
  let said = null;
  for (const m of text.matchAll(call)) { if (/\\b(?:no|not|never|without|don[’']t|doesn[’']t|can[’']t|cannot)\\b[^.!?\\n]*$/i.test(text.slice(Math.max(0, m.index - 28), m.index))) continue;
    said = text.slice(Math.max(0, m.index - 24), m.index + m[0].length + 36).replace(/\\s+/g, " ").trim(); break; }
  const number = [...document.querySelectorAll('a[href^="tel:"]')].some((a) => digits(a.getAttribute("href")) >= 6) || (text.match(/(?:\\+|\\(|\\b0)\\d[\\d ().-]{6,}\\d/g) || []).some((s) => digits(s) >= 9) || /\\b\\d{3}[ .-]\\d{3}[ .-]\\d{4}\\b/.test(text) || /\\b555[ .-]01\\d\\d\\b/.test(text);
  const holes = [];
  for (const e of document.querySelectorAll("*")) for (const a of e.attributes) if (/^data-.*(?:phone|tel|mail|endpoint|recipient)/i.test(a.name) && !a.value.trim()) holes.push(a.name + '=""');
  for (const m of document.querySelectorAll("meta[name]")) if (/phone|tel|mail|endpoint|recipient/i.test(m.getAttribute("name")) && !(m.getAttribute("content") || "").trim()) holes.push("meta " + m.getAttribute("name") + ' content=""');
  for (const a of document.querySelectorAll('a[href^="mailto:"], a[href^="tel:"]')) { const h = a.getAttribute("href"), to = h.replace(/^(?:mailto|tel):/i, "").split("?")[0].trim();
    if (!to && !/share|forward|friend/i.test(a.innerText + " " + (a.getAttribute("aria-label") || "") + " " + (a.getAttribute("title") || ""))) holes.push('href="' + h.slice(0, 28) + '"'); }
  const notes = [];
  for (const re of [/\\blocal preview\\b/i, /\\bexample (?:phone |telephone |workshop |shop |contact )?(?:number|e-?mail(?: address)?|address)\\b/i, /\\bawaiting set-?\\s?up\\b/i, /\\b(?:add|needs?)\\s+the\\s+[\\w-]+[’']s\\s+(?:own\\s+)?(?:e-?mail\\s+)?address\\s+(?:and|before|to)\\s+send/i, /\\bbefore publishing\\b/i]) {
    const m = text.match(re); if (m) notes.push(text.slice(Math.max(0, m.index - 36), m.index + m[0].length + 36).replace(/\\s+/g, " ").trim()); }
  return { said, number, holes: [...new Set(holes)], notes: [...new Set(notes)] };
})()`;

// The space left between two words in a heading, as rendered, as a share of the type size. Negative letter spacing is
// taken off the space as well as the letters, and a display face with a narrow space has little to give: "underthe
// arch", "Booka repair", "Atthe counter" on 3 of 9 builds, each inside the -0.06em letter-spacing limit. A designer who
// judged twelve pages blind called seven too tight: those seven measure 0.147em to 0.168em here, the other five
// 0.199em and up. Measured between two words on the same line.
const WORD_GAPS = `(() => {
  const vis = (e) => { const s = getComputedStyle(e), r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2 && s.visibility !== "hidden" && s.display !== "none" && +s.opacity > 0.05; };
  const boxes = [];
  for (const e of document.querySelectorAll("body *")) { if (!vis(e) || e.closest("[class*=skip]") || boxes.some((b) => b.contains(e))) continue;
    const head = /^H[1-4]$/.test(e.tagName) || e.getAttribute("role") === "heading";
    if (head || (parseFloat(getComputedStyle(e).fontSize) >= 28 && [...e.childNodes].some((n) => n.nodeType === 3 && n.nodeValue.trim().length > 1))) boxes.push(e); }
  const rect = (c) => { const r = document.createRange(); r.setStart(c[0], c[1]); r.setEnd(c[0], c[1] + 1); return r.getBoundingClientRect(); }, out = [];
  for (const box of boxes) { const chars = [], w = document.createTreeWalker(box, NodeFilter.SHOW_TEXT); let last = null;
    for (let n = w.nextNode(); n; n = w.nextNode()) { if (!n.parentElement || !vis(n.parentElement)) continue;
      const first = n.nodeValue.search(/\\S/);   // a line break between two text nodes (a br, a block) ends the word
      if (last && first >= 0) { const a = rect(last), b = rect([n, first]); if (a.width > 0 && b.width > 0 && Math.abs(a.top - b.top) > a.height * 0.5) chars.push([null, 0, "\\n"]); }
      for (let i = 0; i < n.nodeValue.length; i++) { chars.push([n, i, n.nodeValue[i]]); if (/\\S/.test(n.nodeValue[i])) last = [n, i]; } }
    let worst = null;
    for (let k = 1; k < chars.length - 1; k++) { if (!/\\s/.test(chars[k][2]) || /\\s/.test(chars[k - 1][2])) continue;
      let j = k; while (j < chars.length && /\\s/.test(chars[j][2])) j++; if (j >= chars.length) break;
      const a = chars[k - 1], b = chars[j], ra = rect(a), rb = rect(b), fs = parseFloat(getComputedStyle(a[0].parentElement).fontSize);
      if (!(ra.width > 0 && rb.width > 0) || fs < 18 || Math.abs(ra.top - rb.top) > fs * 0.5 || rb.left < ra.left) continue;
      const gap = (rb.left - ra.right) / fs; if (gap > 1) continue;
      let p = k - 1, q = j; while (p > 0 && !/\\s/.test(chars[p - 1][2])) p--; while (q < chars.length - 1 && !/\\s/.test(chars[q + 1][2])) q++;
      if (!worst || gap < worst.gap) worst = { gap, words: chars.slice(p, k).map((c) => c[2]).join("") + " " + chars.slice(j, q + 1).map((c) => c[2]).join(""), px: Math.round(fs) }; }
    if (worst) out.push({ gap: Math.round(worst.gap * 1000) / 1000, words: worst.words.slice(0, 40), px: worst.px, tag: box.tagName.toLowerCase() }); }
  return out.sort((x, y) => x.gap - y.gap).slice(0, 40);
})()`;
const out = { site, captures: outDir, widths: {} }, lines = []; let failed = 0, broken = false;
const say = (kind, name, text) => { if (kind === "FAIL") failed++; lines.push(`${kind}  ${name.padEnd(22)} ${text}`); };
const list = (a, n = 4) => a.slice(0, n).join("; ") + (a.length > n ? `; and ${a.length - n} more` : "");

try {
  await preparePage();
  const VIEWS = [["desktop", 1440, 900, 1, false], ["tablet", 768, 1024, 1, false], ["phone", 390, 844, 2, true]];
  for (const [name, width, height, scale, mobile] of VIEWS) {
    await cdp("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: scale, mobile });
    await cdp("Emulation.setTouchEmulationEnabled", { enabled: mobile });
    await load();
    await shot(`${name}.png`);
    const sketch = async suffix => {
      const view = await evaluate("(" + structure.toString() + ")()");
      if (!view) throw Error("Could not inspect visible structure");
      await writeFile(join(outDir, name + suffix + "-structure.svg"), svg(view));
      return { ...view, cues: cues(view) };
    };
    const shapes = !APP && name !== "tablet" ? { opening: await sketch("") } : null;
    const total = await evaluate(`(async () => { const h = () => document.documentElement.scrollHeight; for (let y = 0; y < h(); y += Math.round(innerHeight * 0.6)) { scrollTo({ top: y, left: 0, behavior: "instant" }); await new Promise(r => setTimeout(r, 120)); } scrollTo({ top: 0, left: 0, behavior: "instant" }); await new Promise(r => setTimeout(r, 400)); return h(); })()`);
    if (name !== "tablet") await shot(`${name}-full.png`, { x: 0, y: 0, width, height: total, scale: Math.min(1, 6000 / (total * scale)) });
    const errors = [...new Set(events.map((e) => e.method === "Runtime.exceptionThrown" ? (e.params.exceptionDetails.exception?.description || e.params.exceptionDetails.text)
      : e.method === "Log.entryAdded" && e.params.entry.level === "error" ? e.params.entry.text + " " + (e.params.entry.url || "")
      : e.method === "Runtime.consoleAPICalled" && e.params.type === "error" ? e.params.args.map((a) => a.value ?? a.description ?? "").join(" ") : null).filter(Boolean).map((t) => t.replace(/\s+/g, " ").slice(0, 140)))];
    if (shapes && total > height + 4) {
      await evaluate("scrollTo({top:Math.round((document.documentElement.scrollHeight-innerHeight)*0.45),behavior:'instant'})");
      await sleep(420);
      await shot(name + "-later.png");
      shapes.later = await sketch("-later");
      await evaluate("scrollTo({top:0,behavior:'instant'})");
      await sleep(300);
    }
    out.widths[name] = { width, ...(shapes ? {structure:shapes} : {}), navigation: await navigationEvidence(cdp, evaluate), ...(await evaluate(LAYOUT(width))), ...(await evaluate(READABILITY)), errors, firstScreen: name === "desktop" ? await evaluate(FIRST_SCREEN) : undefined };
  }
  const D = out.widths.desktop, T = out.widths.tablet, P = out.widths.phone;

  const routes = Object.values(out.widths).map(v => v.navigation);
  if (routes.some(n => n.unnamedLinks)) say("FAIL", "navigation names", "An exposed link lacks an accessible name. Check report.json at each width.");
  if (routes.some(n => n.regions > 1 && n.unnamedRegions)) say("NOTE", "navigation landmarks", "Distinguish separate navigation regions by purpose. Identical regions can share a label.");
  say("NOTE", "navigation journey", "Inspect widths[].navigation and the actual routes at both sizes. Try entry, switching and return with keyboard and touch. No dedicated bar is required.");
  // Rendering
  const errs = [...new Set([...D.errors, ...T.errors, ...P.errors])];
  say(errs.length ? "FAIL" : "PASS", "console errors", errs.length ? `${errs.length}: ${list(errs, 2)}` : "none on load at any width");
  const missingImages = [...new Set([...D.broken, ...T.broken, ...P.broken])];
  if (missingImages.length) say("FAIL", "broken images", list(missingImages));
  const wide = [["phone", P], ["tablet", T], ["desktop", D]].filter(([, v]) => v.overflow);
  say(wide.length ? "FAIL" : "PASS", "fits the screen", wide.length ? wide.map(([n, v]) => `${n} (${v.width}px) scrolls sideways by ${v.overflowBy}px`).join("; ") : "no sideways scroll at 390, 768 or 1440");
  const low = [...new Set([...D.low, ...T.low, ...P.low])];
  const conditional = [D, T, P].reduce((n,v) => n + (v.stateDependent?.length || 0), 0);
  if (conditional) say("NOTE", "state contrast", conditional + " transparent text samples across widths. Inspect widths[].stateDependent on hover, focus, touch or reveal. Check that essential information is reachable.");
  const deferred = (D.deferred?.length || 0) + (P.deferred?.length || 0);
  if (deferred) say("NOTE", "scene contrast", deferred + " initially transparent desktop/phone text samples. Inspect their actual contrast and focus in the later frames marked reviewContrast. Visibility alone does not establish contrast.");
  say(low.length ? "FAIL" : (deferred || conditional) ? "NOTE" : "PASS", "text contrast", low.length ? `${low.length} text${low.length > 1 ? "s" : ""} under 4.5:1 (3:1 for large text): ${list(low)}` : `${D.checked} texts checked` + (D.skipped ? `, ${D.skipped} over an image or gradient not checked` : ""));
  const unnamed = Object.entries(out.widths).flatMap(([name, view]) =>
    [...new Set([...view.buttons, ...view.fields])].map(control => name + " " + control));
  if (!APP) say(unnamed.length ? "FAIL" : "PASS", "names and labels", unnamed.length ? `${unnamed.length} control${unnamed.length > 1 ? "s" : ""} with no accessible name or label: ${list(unnamed, 3)}` : "no unnamed controls found in the sampled views");
  say(P.smallCount ? "NOTE" : "PASS", "touch targets", P.smallCount ? `${P.smallCount} control${P.smallCount > 1 ? "s" : ""} under 24px tall at phone width (aim for 44px): ${list(P.small)}` : "no control under 24px tall at phone width");

  // Keyboard focus
  await cdp("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await cdp("Emulation.setTouchEmulationEnabled", { enabled: false });
  await load(900); await cdp("Page.bringToFront");
  const look = `s.boxShadow + "|" + s.borderColor + "|" + s.backgroundColor + "|" + s.color + "|" + s.textDecorationLine + "|" + (e.parentElement ? (p => p.boxShadow + p.borderColor + p.outlineStyle + p.outlineWidth)(getComputedStyle(e.parentElement)) : "")`;
  await evaluate(`(() => { window.__pre = new Map([...document.querySelectorAll("a[href],button,input,select,textarea,summary,[tabindex]")].map(e => { const s = getComputedStyle(e); return [e, ${look}]; })); window.__seen = new Set(); return 1; })()`);
  const stops = [];
  for (let i = 0; i < 16; i++) {
    for (const type of ["rawKeyDown", "keyUp"]) await cdp("Input.dispatchKeyEvent", { type, key: "Tab", code: "Tab", windowsVirtualKeyCode: 9 });
    await sleep(220);
    const stop = await evaluate(`(() => { const e = document.activeElement; if (!e || e === document.body || window.__seen.has(e)) return null; window.__seen.add(e); const s = getComputedStyle(e);
      return { el: (e.tagName.toLowerCase() + " " + (e.getAttribute("aria-label") || e.textContent || e.placeholder || e.name || "").trim().replace(/\\s+/g, " ").slice(0, 24)).trim(), ring: (s.outlineStyle !== "none" && parseFloat(s.outlineWidth) > 0) || (window.__pre.has(e) && window.__pre.get(e) !== ${look}) }; })()`);
    if (stop) stops.push(stop);
  }
  const invisible = stops.filter((s) => !s.ring).map((s) => s.el);
  if (stops.length) say(invisible.length ? (APP ? "NOTE" : "FAIL") : "PASS", "keyboard focus", invisible.length ? `no visible change on focus for: ${list(invisible)}` : `visible on the first ${stops.length} stops`);
  else say("NOTE", "keyboard focus", "Tab reached nothing; check that the page has focusable controls");

  if (!APP) {
    // Preserve descriptive measurements for comparison tools. There is no preferred shape.
    const H = await evaluate(HABITS); out.habits = H;
    for (const [size, view] of [["desktop", D], ["phone", P]]) {
      const { opposite, edges } = view.structure.opening.cues;
      if (opposite) say("NOTE", size + " opening", "Small elements sit opposite actions at the top. Compare the whole arrangement with your other work. If the whole arrangement recreates the automatic layout on an open brief, set it aside as the control. Compare two other rendered contenders. Keep required structures.");
      if (edges.length > 1) say("NOTE", size + " boundaries", edges.length + " wide horizontal edges in view. Check whether the divisions belong to this material or repeat an inherited arrangement.");
    }
    say("NOTE", "composition", "Inspect the opening and later captures with their structure sketches. Compare against other directions using structure.mjs. A clean report cannot establish originality.");
    try {
      out.wordGaps = await evaluate(WORD_GAPS);
      if (out.wordGaps?.some(g=>g.gap<0.18)) say("NOTE","word spacing","Inspect tight headings at actual size for words that run together.");
    } catch (e) { say("NOTE","word spacing","Inspect the rendered words manually."); }
    try { const S = await evaluate(LAST_STEP); out.lastStep = S;
      const contact = "Use verified contact details when supplied. In a demo, label any reserved example clearly, provide a configurable destination or reviewable draft and disclose what still needs connecting.";
      if (S.said) say(S.number ? "PASS" : "FAIL", "phone with no number", S.number ? "a number is shown; verify the destination" : "The page offers a call without a number. " + contact);
      if (S.holes.length) say("FAIL", "empty contact detail", list(S.holes, 4) + ". " + contact);
      if (S.notes.length) say("NOTE", "contact copy", list(S.notes, 2) + ". Keep visitor-facing limitations clear and move private implementation notes to the handoff.");
    } catch (e) { say("NOTE", "last step", "the contact check could not run: " + e.message); }
    // If the in-page checks did not run, say so loudly: a page must never pass because the script broke.
    if (!H || !H.dots) { broken = true; lines.push("ERROR habit checks           the in-page checks did not run on this page. This is a fault in look.mjs or habits.mjs, not in the page: the result below is incomplete."); }
  }
  // Controls that do nothing: a button outside a form, or a link whose address is "#", empty, missing or a fragment
  // with no target, that has no inline handler and no click, pointer or key listener on it or on any ancestor up to
  // the window. A page whose framework listens at the root passes, because the script cannot tell there.
  let deadButtons = [], inspected = false;
  try {
    const count = await evaluate(`(() => { const nowhere = (a) => { const h = a.getAttribute("href"); if (h === null) return !a.hasAttribute("role"); if (h === "" || h === "#") return true; if (/^javascript:/i.test(h)) return /void|^javascript:;?$/i.test(h);
        if (h.startsWith("#")) { try { const id = decodeURIComponent(h.slice(1)); return !document.getElementById(id) && !document.getElementsByName(id).length; } catch { return false; } } return false; };
      window.__btns = [...document.querySelectorAll("button,[role=button],a")].filter(b => { const r = b.getBoundingClientRect(); if (r.width <= 2 || r.height <= 2 || b.disabled || b.getAttribute("aria-disabled") === "true" || b.closest("[inert],summary,label,dialog:not([open])") || b.hasAttribute("onclick")) return false;
        return b.tagName === "A" ? nowhere(b) : !(b.form && b.type !== "button") && !b.hasAttribute("popovertarget") && !b.hasAttribute("commandfor"); }).slice(0, 120);
      window.__chain = [...new Set(window.__btns.flatMap(b => { const c = []; for (let e = b; e; e = e.parentNode) c.push(e); return c; }))].concat([window]).slice(0, 900); return window.__btns.length; })()`);
    if (count) {
      const chainLength = await evaluate("window.__chain.length"), live = new Set();
      const action = /^(click|mousedown|mouseup|pointerdown|pointerup|touchstart|touchend|keydown|keyup|keypress|dblclick)$/;
      for (let i = 0; i < chainLength; i++) {
        const {result} = await cdp("Runtime.evaluate", {expression: `window.__chain[${i}]`, objectGroup:"look"});
        if (!result.objectId) continue;
        const {listeners} = await cdp("DOMDebugger.getEventListeners", {objectId:result.objectId});
        if (listeners.some(l => action.test(l.type))) live.add(i);
      }
      const chains = await evaluate(`window.__btns.map(b => {
        const idx = [];
        for (let e = b; e; e = e.parentNode) idx.push(window.__chain.indexOf(e));
        idx.push(window.__chain.indexOf(window));
        return {idx, label: (b.getAttribute("aria-label") || b.textContent || b.tagName).trim().slice(0,48)};
      })`);
      deadButtons = chains.filter(c => !c.idx.some(i => live.has(i))).map(c => c.label);
      await cdp("Runtime.releaseObjectGroup", { objectGroup: "look" });
    }
    inspected = true;
  } catch (e) { say("NOTE", "control handlers", "Could not inspect event listeners: " + e.message); }
  if (inspected) say(deadButtons.length ? "FAIL" : "NOTE", "control handlers", deadButtons.length
    ? "No destination or input handler detected: " + list([...new Set(deadButtons)], 5) + ". Exercise these controls."
    : "No obviously inert buttons found. An ancestor listener cannot prove an action works. Exercise the actual controls.");
  const unresolved = await evaluate(`[...new Set([...document.querySelectorAll(":not(:defined)")].map(e=>e.localName).filter(n=>n.includes("-")))]`);
  if (unresolved?.length) say("NOTE", "custom elements", "Unregistered at capture time: " + list(unresolved) + ". Verify intended interactive components.");

  if (APP) {
    out.surface = "app";
    out.app = await reviewApp({ cdp, evaluate, shot, sleep, load, events: () => events, say });
  } else {
    // Color, from the desktop capture
    // Pictures on the first screen, so a photograph in natural color is not mistaken for a tinted interface
    await evaluate('scrollTo({ top: 0, left: 0, behavior: "instant" })'); await sleep(200);
    const pictures = await evaluate(`[...document.querySelectorAll("body *")].filter(e => { const r = e.getBoundingClientRect(); if (r.width < 40 || r.height < 40 || r.top >= innerHeight || r.bottom <= 0 || !(${visibleLayer})(e)) return false; const t = e.tagName.toLowerCase(); return ["img", "video", "canvas", "model-viewer", "spline-viewer", "picture"].includes(t) || /url\\(/.test(getComputedStyle(e).backgroundImage); }).map(e => { const r = e.getBoundingClientRect(); return { x: Math.max(0, r.left), y: Math.max(0, r.top), width: Math.min(innerWidth, r.right) - Math.max(0, r.left), height: Math.min(innerHeight, r.bottom) - Math.max(0, r.top) }; })`);
    out.pictures = pictures || [];
    const m = measure(join(outDir, "desktop.png"), { pictures: pictures || [] });
    out.palette = m;
  }

  if (flag("--motion")) out.motion = await reviewMotion({ views: VIEWS, cdp, evaluate, load, shot, events: () => events, sleep, say, block, widths: out.widths });
  // Check actual art as well as CSS. Use the largest visible share across scenes.
  const frames = new Set(["desktop.png", "phone.png"]);
  if (!APP) for (const size of ["desktop", "phone"]) {
    if (out.widths[size].structure.later) frames.add(size + "-later.png");
  }
  for (const sample of out.motion || []) for (const frame of sample.frames || []) {
    if (frame.file && sample.mode === "normal") frames.add(frame.file);
  }
  out.sceneColors = [...frames].map(file => {
    const palette = measure(join(outDir, file));
    return { file, ...greenReview(palette), families: palette.families };
  });
  const green = out.sceneColors.filter(s => s.review).sort((a,b) => b.share-a.share)[0];
  if (green) {
    const exception = flag("--allow-green");
    // One chapter can contain a real forest or other naturally green subject.
    // Flag that for inspection without forcing an entire scene to be recolored.
    const openingCast = out.sceneColors.some(s => /^(desktop|phone)\.png$/.test(s.file) && s.review);
    say(APP || exception || !openingCast ? "NOTE" : "FAIL", "scene color review",
      green.file + " has " + green.share + "% green or teal, including artwork. " +
      (exception ? "Keep the reason for the reviewed exception in the design record." :
      "Inspect the image. Correct a default cast. For required colors, accurate subjects or a false positive, document the reason and rerun with --allow-green."));
  } else {
    say("NOTE", "scene color review", "Inspect the visible palette across scenes and projects, including artwork. See sceneColors in the report.");
  }
  if (flag("--probe-bridge")) out.bridgeProbe = await probeBridge({ cdp, load, evaluate, say });
  out.findings = lines;
  await writeFile(join(outDir, "report.json"), JSON.stringify(out, null, 1));
  if (flag("--json")) console.log(JSON.stringify(out));
  else {
    console.log(`better-design look: ${target}`);
    if (APP) console.log("Web application review (" + APP + ")");
    else console.log("Website review. Judge the composition in the captures.");
    console.log(lines.join("\n"));
    console.log(`\nCaptures and report.json are in ${outDir}`);
    console.log(`${failed ? failed + " FAIL. Fix these and run it again." : "No FAIL."} Inspect the captures and verify the actual workflow. This script cannot judge whether the page was designed.`);
  }
} catch (error) { console.error(error.message); broken = true; } finally { await cleanup(); }
process.exit(broken ? 2 : failed ? 1 : 0);
