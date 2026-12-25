// Linear, synchronous passes. The caller retains source and owns presentation.
export function createChain({ allocate, release, texture, present }) {
  if (![allocate, release, texture, present].every(fn => typeof fn === "function")) {
    throw TypeError("Provide the four renderer adapters");
  }
  let pair = [], width = 0, height = 0, disposed = false;
  function free(targets) {
    for (const target of new Set(targets)) if (target != null) release(target);
  }
  function resize(w, h) {
    if (disposed) throw Error("Chain disposed");
    if (![w, h].every(n => Number.isSafeInteger(n) && n > 0)) throw RangeError("Invalid size");
    if (w === width && h === height) return;
    const next = [];
    try {
      for (let i = 0; i < 2; i++) {
        const target = allocate(w, h);
        if (target == null || pair.includes(target)) throw Error("Allocate fresh targets");
        next.push(target);
      }
      const [a, b] = next.map(item => texture(item));
      if (a == null || b == null || a === b) throw Error("Scratch textures must be distinct");
    } catch (error) {
      free(next);
      throw error;
    }
    const old = pair;
    pair = next;
    width = w;
    height = h;
    free(old);
  }
  function draw(source, passes, frame = {}) {
    if (disposed || !pair.length) throw Error("Resize a live chain before drawing");
    if (source == null || pair.some(target => texture(target) === source)) {
      throw Error("Supply an independent scene texture");
    }
    let input = source, index = 0;
    for (const pass of passes) {
      if (pass.enabled === false) continue;
      const target = pair[index];
      if (texture(target) === input) throw Error("Texture feedback");
      pass.run({ input, target, source, frame, width, height });
      input = texture(target);
      index ^= 1;
    }
    present({ input, source, frame, width, height });
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    free(pair);
    pair = [];
  }
  return { resize, draw, dispose };
}

// The returned one-sided weights include the center. Sample each offset > 0 twice.
export function gaussian(sigma, radius = Math.ceil(3 * sigma)) {
  if (!Number.isFinite(sigma) || sigma <= 0 || !Number.isSafeInteger(radius) || radius < 0) {
    throw RangeError("Invalid Gaussian kernel");
  }
  const taps = new Float32Array(radius + 1);
  let total = 0;
  for (let i = 0; i <= radius; i++) {
    taps[i] = Math.exp(-0.5 * (i / sigma) ** 2);
    total += taps[i] * (i ? 2 : 1);
  }
  return taps.map(value => value / total);
}

// Opaque linear RGB with sRGB primaries. A smooth knee avoids a hard cutoff.
export const highlightGLSL = `
vec3 brightContribution(vec3 rgb, float threshold, float knee) {
  float y = dot(rgb, vec3(0.2126, 0.7152, 0.0722));
  float k = max(0.00001, knee);
  float d = y - threshold;
  float amount = clamp(d + k, 0.0, 2.0 * k);
  float excess = max(d, amount * amount / (4.0 * k));
  return rgb * clamp(excess / max(y, 0.00001), 0.0, 1.0);
}`;
