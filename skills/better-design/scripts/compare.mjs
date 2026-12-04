// Private visual comparison. Opens no browser and copies no artwork.
// node compare.mjs reference.png build.png --out /private/path/review.html [--widths 390,390]
import { realpath, stat, writeFile, mkdir } from "node:fs/promises";
import { dirname, extname, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const usage = "node compare.mjs <reference image> <build image> --out <new local .html file> [--widths <reference logical width>,<build logical width>]";
async function image(file) {
  const path = await realpath(file);
  if (!(await stat(path)).isFile() || !/^\.(png|jpe?g|webp|avif|gif)$/i.test(extname(path)))
    throw Error("Expected a local raster image: " + file);
  return pathToFileURL(path).href;
}
async function run() {
  const [left, right, flag, destination, option, sizes, ...extra] = process.argv.slice(2);
  if (!left || !right || flag !== "--out" || !destination || !/\.html?$/i.test(destination) ||
      (option !== undefined && (option !== "--widths" || !sizes)) || extra.length) throw Error(usage);
  const widths = sizes?.split(",").map(Number) || [];
  if (sizes && (widths.length !== 2 || widths.some(n => !Number.isInteger(n) || n < 1 || n > 32768)))
    throw Error("Supply two positive logical widths up to 32768, or omit --widths.");
  const sources = await Promise.all([image(left), image(right)]);
  const out = resolve(destination);
  const html = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src file:; style-src 'unsafe-inline'; script-src 'unsafe-inline'">
<title>Compare working views</title><style>
*{box-sizing:border-box}body{margin:0;background:#171819;color:#fafafa;font:15px/1.4 system-ui;display:flex;flex-direction:column;height:100dvh}
header{display:flex;align-items:center;gap:8px 18px;flex-wrap:wrap;padding:10px 16px}label{display:flex;align-items:center;gap:7px;min-height:36px}
select,button{font:inherit;min-height:38px}main{display:grid;grid-template-columns:1fr 1fr;gap:2px;flex:1;min-height:0}
section{display:flex;flex-direction:column;min-width:0;min-height:0}h2{font-size:15px;padding:0 16px;margin:4px 0 8px}
.pane{overflow:auto;flex:1;background:#303235;overscroll-behavior:contain}img{display:block;margin:auto;height:auto}
:focus-visible{outline:3px solid #80baff;outline-offset:-3px}body.stack main{grid-template-columns:1fr;grid-template-rows:1fr 1fr}
</style><body><header><label>Scale <select id="scale"><option value="fit">Fit widths</option><option value="0.5">50%</option><option value="1">100%</option><option value="2">200%</option></select></label>
<label><input id="sync" type="checkbox" checked>Scroll together</label><label><input id="stack" type="checkbox">Stack views</label>
<span id="status" role="status">Loading local images…</span></header><main>
${["Reference","Build"].map((name,i)=>'<section><h2>'+name+'</h2><div class="pane" role="region" tabindex="0" aria-label="'+name+' view"><img alt="'+name+' screen" src="'+sources[i]+'"></div></section>').join("")}
</main><script>
const widths=${JSON.stringify(widths)},panes=[...document.querySelectorAll('.pane')],images=[...document.images];
const scale=document.querySelector('#scale'),stack=document.querySelector('#stack'),sync=document.querySelector('#sync'),statusLine=document.querySelector('#status');
function update(){
  document.body.classList.toggle('stack',stack.checked);
  images.forEach((im,i)=>im.style.width=scale.value==='fit'?'100%':((widths[i]||im.naturalWidth)*Number(scale.value))+'px');
  statusLine.textContent=scale.value==='fit'?'Each image fits independently. Use a percentage for a common scale.':widths.length?'Scaled from supplied logical widths.':'Scaled from image pixels. Device scale unknown.';
}
stack.checked=matchMedia('(max-width:720px)').matches;
scale.onchange=stack.onchange=update;
panes.forEach((pane,i)=>pane.onscroll=()=>{
  if(!sync.checked)return;
  const other=panes[1-i];
  // Do not bounce a clamped scroll back into the larger image.
  if(pane._mirror && pane.scrollTop===pane._mirror[0] && pane.scrollLeft===pane._mirror[1])return;
  pane._mirror=null;
  other.scrollTo(pane.scrollLeft,pane.scrollTop);
  other._mirror=[other.scrollTop,other.scrollLeft];
});
Promise.all(images.map(im=>im.decode())).then(()=>{scale.value=widths.length?'1':'fit';update()}).catch(()=>{statusLine.textContent='A local image could not be opened. Check the original paths.';scale.onchange=stack.onchange=null});
</script></body></html>`;
  await mkdir(dirname(out), { recursive:true });
  await writeFile(out, html, {flag:"wx", mode:0o600});
  console.log("Open this private file locally. It references both original images and contains their paths. Keep it out of the shipped project.\n" + out);
}
run().catch(error => { console.error(error.message); process.exitCode = 2; });
