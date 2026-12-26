// Compare two observed RGBA buffers. No renderer calls, PNG decoding or inferred color transforms.
// Use named top-left pixel rectangles and vary exactly one recorded control, or none for repeat noise.
function check(ok, message) {
  if (!ok) throw new Error("Unverified view pair: " + message);
}

const named = x => typeof x === "string" && x.trim().length > 0;
const vector = x => Array.isArray(x) && x.length > 0 && Array.from(x).every(Number.isFinite);
const valid = x => named(x) || Number.isFinite(x) || typeof x === "boolean" || vector(x);

function inspect({width, height, origin, space, pixels, controls}) {
  check([width,height].every(n => Number.isSafeInteger(n) && n > 0), "invalid dimensions");
  check(["top-left","bottom-left"].includes(origin) && named(space), "declare origin and color space");
  const bytes = pixels instanceof Uint8Array || pixels instanceof Uint8ClampedArray;
  check((bytes || pixels instanceof Float32Array) && pixels.length === width*height*4, "expected RGBA8 or RGBA32F");
  check(controls && ["build","backend","pass"].every(k => named(controls[k]))
    && ["eye","orientation","projection"].every(k => vector(controls[k]))
    && controls.eye.length === 3 && ["exposureEV","tick","seed"].every(k => Number.isFinite(controls[k])),
    "missing build, backend, pass, pose, projection, exposure, tick or seed");
  check(Object.entries(controls).every(([k,v]) => named(k) && valid(v)), "invalid capture controls");
  return bytes ? 255 : 1;
}

export function compareViews(a, b, {vary = null, regions, tolerance = 0} = {}) {
  const scale = inspect(a);
  check(inspect(b) === scale && ["width","height","space","origin"].every(k => a[k] === b[k]),
    "format, dimensions, color space or origin changed");
  if (a.pixels.buffer === b.pixels.buffer) {
    check(Math.abs(a.pixels.byteOffset-b.pixels.byteOffset) >= a.pixels.byteLength,
      "overlapping buffers, snapshot each frame before reuse");
  }
  check(Number.isFinite(tolerance) && tolerance >= 0, "invalid tolerance");
  check(vary === null || named(vary), "name one changed control or use null");
  const keys = new Set([...Object.keys(a.controls), ...Object.keys(b.controls)]);
  check(vary === null || keys.has(vary), "unknown control " + vary);
  for (const key of keys) {
    check(Object.hasOwn(a.controls,key) && Object.hasOwn(b.controls,key), "missing control " + key);
    const x = a.controls[key], y = b.controls[key];
    check(typeof x === typeof y && (!Array.isArray(x) || x.length === y.length), "different control format for " + key);
    const equal = Array.isArray(x) ? x.every((v,i) => v === y[i]) : x === y;
    check(key === vary ? !equal : equal, (equal ? "unchanged " : "unexpected change to ") + key);
  }

  check(regions && !Array.isArray(regions) && Object.keys(regions).length > 0, "name a region");
  const measurements = Object.create(null);
  for (const [name,rect] of Object.entries(regions)) {
    check(named(name) && vector(rect) && rect.length === 4 && rect.every(Number.isSafeInteger), "invalid rectangle");
    const [x,y,w,h] = rect;
    check(x>=0 && y>=0 && w>0 && h>0 && x+w<=a.width && y+h<=a.height, "out of bounds " + name);
    const delta = [0,0,0];
    let total = 0, peak = 0, peakAt = null, changed = 0;
    for (let row=y;row<y+h;row++) {
      const py = a.origin === "bottom-left" ? a.height-1-row : row;
      for (let col=x;col<x+w;col++) {
        const i = (py*a.width+col)*4;
        check(a.pixels[i+3] === scale && b.pixels[i+3] === scale, "composite transparent pixels first");
        let max = 0;
        for (let c=0;c<3;c++) {
          const d = (b.pixels[i+c]-a.pixels[i+c])/scale;
          check(Number.isFinite(d), "non-finite pixel");
          delta[c] += d;
          total += Math.abs(d);
          max = Math.max(max, Math.abs(d));
        }
        if (max > tolerance) changed++;
        if (max > peak) { peak = max; peakAt = [col,row]; }
      }
    }
    measurements[name] = {
      rect, meanDeltaRGB:delta.map(n => n/(w*h)), meanAbsolute:total/(3*w*h),
      peak, peakAt, changedFraction:changed/(w*h)
    };
  }
  return {vary, tolerance, size:[a.width,a.height], space:a.space, measurements};
}
