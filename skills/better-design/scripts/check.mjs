// Check web source. App work and website composition use different reviews.
//
//   node check.mjs <project folder or file> [<more files or folders> ...] [--app] [--brand-font "Family Name"]
// --letters is a compatibility utility for reproducing archived experiments. No design depends on it.
// It reads .css files, <style> blocks and style attributes in .html, .htm, .vue, .svelte and .astro files, and the
// text of headings in HTML. It skips node_modules and folders whose name starts with a dot. For a project that
// styles with utility classes (Tailwind and similar), point it at the compiled stylesheet as well.
// The exit code is 1 when any line is a FAIL. A NOTE calls for inspection.
// No dependencies beyond Node 18 or later.
import { appSurface, appStyles } from "./app.mjs";
import { readFile, readdir, stat } from "node:fs/promises";
import { join, extname, resolve, relative } from "node:path";
// Keep archived --letters commands reproducible. Neither checker uses this result.
function dealLetters(sentence) {
  const s = sentence.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  const rnd = () => { h = (h + 0x6d2b79f5) >>> 0; let t = h; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const pool = [..."ABCDEFGHIKLMNOPRST"]; for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  return pool.slice(0, 5).sort();
}
{ const i = process.argv.indexOf("--letters");
  if (i >= 0) { const s = process.argv[i + 1] || ""; if (!/[A-Za-z0-9]/.test(s)) { console.error('usage: node check.mjs --letters "<the first sentence of the request>"'); process.exit(2); } console.log(dealLetters(s).join(" ")); process.exit(0); } }
const argv = process.argv.slice(2), args = [];
for (let i = 0; i < argv.length; i++) {
  if (argv[i] === "--brand-font") i++; // Historical invocations supply this option and a family.
  else if (argv[i] !== "--app") args.push(argv[i]);
}
if (!args.length) { console.error('usage: node check.mjs <project folder or file> [...] [--app] [--brand-font "Family Name"]'); process.exit(2); }
const STYLE_EXT = [".css"], MARKUP_EXT = [".html", ".htm", ".vue", ".svelte", ".astro"];

async function walk(p) {
  const s = await stat(p);
  if (s.isFile()) return [p];
  const out = [];
  for (const e of await readdir(p, { withFileTypes: true })) {
    if (e.name === "node_modules" || e.name.startsWith(".")) continue;
    const child = join(p, e.name);
    if (e.isDirectory()) out.push(...(await walk(child)));
    else if ([...STYLE_EXT, ...MARKUP_EXT].includes(extname(e.name).toLowerCase())) out.push(child);
  }
  return out;
}

const root = resolve(args[0]);
const APP = await appSurface(args[0], argv.includes("--app"));
const files = [...new Set((await Promise.all(args.map((a) => walk(resolve(a))))).flat())];
let css = "", html = "", staticSite = true;
try { await stat(join((await stat(root)).isDirectory() ? root : resolve(root, ".."), "package.json")); staticSite = false; } catch {}
for (const f of files) {
  if (![...STYLE_EXT, ...MARKUP_EXT].includes(extname(f).toLowerCase())) continue;
  const text = await readFile(f, "utf8");
  if (STYLE_EXT.includes(extname(f).toLowerCase())) { css += "\n" + text; continue; }
  html += "\n" + text;
  for (const m of text.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)) css += "\n" + m[1];
  for (const m of text.matchAll(/\sstyle\s*=\s*"([^"]*)"/gi)) css += `\n.inline-style{${m[1]}}`;
}
css = css.replace(/\/\*[\s\S]*?\*\//g, "");
if (!css.trim()) { console.log("No CSS found in " + files.length + " files. Pass the web stylesheets or compiled CSS. Native apps need platform builds and runtime review. See references/app-review.md."); process.exit(2); }

// ---- declarations and tokens
// A face definition makes an asset available. Only declarations that apply it
// are typography choices. Keep the original CSS for the separate loading check.
const styleRules = css.replace(/@font-face\s*\{[^{}]*\}/gi, "");
const decls = [...styleRules.matchAll(/(?:^|[;{}\s])(-{0,2}[a-zA-Z][\w-]*)\s*:\s*([^;{}]+)(?=[;}])/g)].map((m) => [m[1].toLowerCase(), m[2].trim()]);
const tokens = new Map();
for (const [p, v] of decls) if (p.startsWith("--") && !tokens.has(p)) tokens.set(p, v);
const resolveVars = (v, depth = 0) => depth > 6 ? v : v.replace(/var\(\s*(--[\w-]+)\s*(?:,\s*([^()]*(?:\([^()]*\))?[^()]*))?\)/g,
  (_, n, fb) => tokens.has(n) ? resolveVars(tokens.get(n), depth + 1) : (fb ? resolveVars(fb.trim(), depth + 1) : `var(${n})`));
const plain = decls.filter(([p]) => !p.startsWith("--"));
const uniq = (a) => [...new Set(a)];
// Split on a separator only outside parentheses and quotes, so clamp(1rem, 2vw, 2rem) stays one value.
const splitTop = (v, sep) => { const out = []; let depth = 0, quote = "", cur = "";
  for (const ch of v) { if (quote) { cur += ch; if (ch === quote) quote = ""; continue; } if (ch === '"' || ch === "'") { quote = ch; cur += ch; continue; }
    if (ch === "(") depth++; if (ch === ")") depth--; if (!depth && sep.test(ch)) { if (cur) out.push(cur); cur = ""; continue; } cur += ch; }
  if (cur) out.push(cur); return out; };
// The font shorthand: [style] [weight] size[/line-height] family. Returns the size and the family list.
const parseFont = (v) => { const parts = splitTop(v, /\s/), i = parts.findIndex((t) => /^(\d*\.?\d+(px|rem|em|%|vw)|clamp\(|calc\(|min\(|max\(|var\()/.test(t)); if (i < 0) return null;
  let rest = parts.slice(i + 1); if (rest[0] === "/") rest = rest.slice(2); else if (rest[0] && rest[0].startsWith("/")) rest = rest.slice(1);
  return { size: splitTop(parts[i], /\//)[0], family: rest.join(" ") }; };
const toPx = (v) => { const c = v.match(/^clamp\(\s*([^,]+),/); if (c) return toPx(c[1].trim()); const m = v.match(/^(-?\d*\.?\d+)(px|rem)$/); return m ? Math.round(parseFloat(m[1]) * (m[2] === "rem" ? 16 : 1) * 100) / 100 : null; };

const lines = []; let failed = 0;
const say = (kind, name, text) => { if (kind === "FAIL") failed++; lines.push(`${kind}  ${name.padEnd(24)} ${text}`); };
const list = (a, n = 6) => a.slice(0, n).join(", ") + (a.length > n ? `, and ${a.length - n} more` : "");

if (APP) {
  console.log("Web application source (" + APP + ")");
  appStyles({ css, plain, tokens, say });
} else {
  // ---- type
  const sizeDecls = plain.filter(([p]) => p === "font-size").map(([, v]) => v);
  const shorthands = plain.filter(([p]) => p === "font").map(([, v]) => parseFont(resolveVars(v))).filter(Boolean);
  const shorthandSizes = shorthands.map((f) => f.size);
  const sizes = uniq([...sizeDecls.map((v) => resolveVars(v)), ...shorthandSizes]).filter((v) => !/^(inherit|1em|100%)$/.test(v));
  const px = sizes.map(toPx).filter((n) => n !== null).sort((a, b) => a - b);
  if (px.length && px[0]<12) say("NOTE","small text","Check readability and enlargement at the actual rendered size.");
  const SYSTEM = /^(system-ui|ui-sans-serif|ui-serif|ui-monospace|ui-rounded|-apple-system|blinkmacsystemfont|segoe ui|helvetica neue|helvetica|arial|georgia|times new roman|times|courier new|courier|menlo|monaco|consolas|sfmono-regular|sf mono|liberation mono|sans-serif|serif|monospace|cursive|inherit|initial)$/i;
  const stacks = [...plain.filter(([p]) => p === "font-family").map(([, v]) => resolveVars(v)),
    ...shorthands.map((f) => f.family).filter(Boolean)];
  const firsts = uniq(stacks.map((v) => v.split(",")[0].replace(/["']/g, "").trim()).filter((v) => v && !/^(inherit|initial|unset)$/.test(v)));
  const loaded = [...css.matchAll(/@font-face\s*{[^}]*font-family\s*:\s*["']?([^;"'}]+)/gi)].map((m) => m[1].trim().toLowerCase())
    .concat([...(css + html).matchAll(/family=([^&"')\s:;]+)/g)].map((m) => decodeURIComponent(m[1]).replace(/\+/g, " ").toLowerCase()))
    .concat([...(css + html).matchAll(/f\[\]=([a-z0-9-]+)@/gi)].map((m) => m[1].replace(/-/g, " ").toLowerCase()));
  const hostedElsewhere = /use\.typekit\.net|fonts\.adobe\.com|next\/font|@fontsource/i.test(css + html);
  const notLoaded = firsts.filter((f) => !SYSTEM.test(f) && !loaded.includes(f.toLowerCase()));
  if (notLoaded.length) say(staticSite && !hostedElsewhere ? "FAIL" : "NOTE", "fonts not loaded", `${list(notLoaded)} ${notLoaded.length > 1 ? "are" : "is"} first in a stack, and no @font-face rule or font link loads ${notLoaded.length > 1 ? "them" : "it"}`);
  else say("PASS", "fonts not loaded", "every named font is loaded or is a system font");
}

// ---- motion and focus
const transitionAll = (css.match(/transition(-property)?\s*:\s*all\b/g) || []).length;
say(transitionAll ? (APP ? "NOTE" : "FAIL") : "PASS", "transition: all", `${transitionAll} (name the properties that change)`);
const hasMotion = /\b(transition|animation)(-[a-z]+)?\s*:/.test(css) || /@keyframes/.test(css);
if (hasMotion) say(/prefers-reduced-motion/.test(css) ? "PASS" : APP ? "NOTE" : "FAIL", "reduced motion", /prefers-reduced-motion/.test(css) ? "a prefers-reduced-motion rule exists" : "the page has transitions or animations and no prefers-reduced-motion rule");
const outlineOff = (css.match(/outline\s*:\s*(none|0)\b/g) || []).length;
if (outlineOff) say(/:focus-visible/.test(css) ? "NOTE" : "FAIL", "focus outline", `outline is removed ${outlineOff} time${outlineOff > 1 ? "s" : ""}` + (/:focus-visible/.test(css) ? "; confirm each of those elements gets a visible :focus-visible style" : " and no :focus-visible rule replaces it"));

// ---- markup
if (html.trim()) {
  const text = (s) => s.replace(/<br\s*\/?>/gi, " ").replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
  const imgs = [...html.matchAll(/<img\b[^>]*>/gi)].map((m) => m[0]);
  const noAlt = imgs.filter((i) => !/\salt\s*=/.test(i)).length, noSize = imgs.filter((i) => !/\swidth\s*=/.test(i) || !/\sheight\s*=/.test(i)).length;
  if (imgs.length) { say(noAlt ? "FAIL" : "PASS", "image alt text", `${noAlt} of ${imgs.length} images have no alt attribute`); if (noSize) say("NOTE", "image dimensions", `${noSize} of ${imgs.length} images have no width and height, so the page may shift as they load`); }
  if (/user-scalable\s*=\s*no|maximum-scale\s*=\s*1(\.0)?\b/.test(html)) say("FAIL", "zoom", "the viewport meta tag stops people zooming");
  if (!APP && /<html\b/i.test(html)) {
    const missing = [[/<html\b[^>]*\slang\s*=/i, "lang on <html>"], [/<title>[^<]+<\/title>/i, "a title"], [/<meta[^>]+name=["']description["']/i, "a meta description"], [/<meta[^>]+name=["']viewport["']/i, "a viewport meta tag"],
      [/<link[^>]+rel=["'][^"']*icon/i, "an icon"], [/<meta[^>]+property=["']og:image["']/i, "a social preview image"]].filter(([re]) => !re.test(html)).map(([, name]) => name);
    say(missing.length ? "NOTE" : "PASS", "page basics", missing.length ? "missing " + list(missing, 8) : "lang, title, description, viewport, icon and social preview are present");
  }
  const filler = uniq((text(html).match(/lorem ipsum|john doe|jane doe|acme (inc|corp|co)\b|your (company|name|logo) here|placeholder text/gi) || []).map((s) => s.toLowerCase()));
  if (filler.length) say("FAIL", "placeholder content", list(filler));
}

console.log(`better-design check: ${relative(process.cwd(), root) || "."}  (${files.length} file${files.length === 1 ? "" : "s"} read, ${tokens.size} tokens)\n`);
console.log(lines.join("\n"));
console.log(`\n${failed ? failed + " FAIL. Fix these, then run the check again." : "No FAIL."} A NOTE calls for inspection. This script counts; it cannot tell whether the page was designed. Run the appropriate browser review and exercise the real task.`);
process.exit(failed ? 1 : 0);
