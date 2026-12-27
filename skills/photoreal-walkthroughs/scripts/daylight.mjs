// Reference diffuse transport for a point on an opaque surface. See references/daylight.md.
// Each result is linear RGB irradiance / pi, before applying the receiver's albedo.

const dot = (a, b) => a[0]*b[0] + a[1]*b[1] + a[2]*b[2];
const cross = (a, b) => [
  a[1]*b[2] - a[2]*b[1], a[2]*b[0] - a[0]*b[2], a[0]*b[1] - a[1]*b[0]
];
function vector(v, name, min = -Infinity, max = Infinity) {
  if (!Array.isArray(v) || v.length !== 3) throw new TypeError(name + " must be an RGB or XYZ triple");
  for (const x of v) {
    if (!Number.isFinite(x) || x < min || x > max) throw new RangeError("Invalid " + name);
  }
  return v;
}
function unit(v, name) {
  const length = Math.hypot(...vector(v, name));
  if (!Number.isFinite(length) || !length) throw new RangeError("Invalid " + name);
  return v.map(x => x / length);
}
function frame(point, normal, epsilon) {
  const n = unit(normal, "normal");
  const tangent = unit(cross(Math.abs(n[1]) < 0.9 ? [0,1,0] : [1,0,0], n), "tangent");
  const origin = vector(point, "point").map((x, i) => x + n[i] * epsilon);
  return {origin, n, tangent, bitangent: cross(n, tangent)};
}
function cosineDirection({n, tangent, bitangent}, random) {
  const r2 = random(), angle = 2 * Math.PI * random();
  const x = Math.sqrt(r2) * Math.cos(angle), y = Math.sqrt(r2) * Math.sin(angle);
  const z = Math.sqrt(1 - r2);
  return n.map((c, i) => x * tangent[i] + y * bitangent[i] + z * c);
}

// Seed paths separately so changing the bounce cap keeps the first directions fixed.
function pathSampler(seed, index) {
  let state = (seed + Math.imul(index + 1, 0x9e3779b9)) >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function estimateDaylight({
  point, normal, trace, toSun, sun, sky, samples = 256, bounces = 2, seed = 1, epsilon = 1e-5
}) {
  if (typeof trace !== "function") throw new TypeError("Expected trace(origin, direction)");
  for (const [label, value, min] of [["samples", samples, 1], ["bounces", bounces, 0], ["seed", seed, 0]]) {
    if (!Number.isInteger(value) || value < min || value > 0xffffffff) throw new RangeError("Invalid " + label);
  }
  if (!Number.isFinite(epsilon) || epsilon <= 0) throw new RangeError("Invalid epsilon");
  const receiver = frame(point, normal, epsilon);
  const light = unit(toSun, "toSun");
  vector(sun, "sun irradiance", 0);
  if (typeof sky !== "function") vector(sky, "sky radiance", 0);

  function hit(origin, direction) {
    const h = trace(origin, direction);
    if (h === null) return null;
    if (!h || typeof h !== "object") throw new TypeError("Expected a hit or null");
    const p = vector(h.point, "hit point");
    if (dot(p.map((x, i) => x - origin[i]), direction) <= 0) throw new Error("Hit must be ahead of ray");
    if (dot(vector(h.normal, "hit normal"), direction) >= 0) throw new Error("Hit normal must face the incident ray");
    vector(h.albedo, "diffuse albedo", 0, 1);
    return h;
  }
  function sunFactor({origin, n}) {
    const cosine = dot(n, light);
    return cosine > 0 && hit(origin, light) === null ? cosine / Math.PI : 0;
  }

  const direct = sunFactor(receiver);
  const directSun = sun.map(x => x * direct);
  const directSky = [0,0,0], indirect = [0,0,0];
  for (let i = 0; i < samples; i++) {
    const random = pathSampler(seed, i);
    const weight = [1,1,1];
    let surface = receiver;
    for (let depth = 0; ; depth++) {
      const direction = cosineDirection(surface, random);
      const h = hit(surface.origin, direction);
      if (h === null) {
        const L = typeof sky === "function" ? vector(sky(direction), "sky radiance", 0) : sky;
        const out = depth === 0 ? directSky : indirect;
        for (let c = 0; c < 3; c++) out[c] += weight[c] * L[c];
        break;
      }
      if (depth === bounces) break;
      surface = frame(h.point, h.normal, epsilon);
      const factor = sunFactor(surface);
      // Cosine-weighted sampling cancels the Lambertian cosine / pi in the integral.
      for (let c = 0; c < 3; c++) {
        weight[c] *= h.albedo[c];
        indirect[c] += weight[c] * sun[c] * factor;
      }
    }
  }
  for (const rgb of [directSky, indirect]) {
    for (let c = 0; c < 3; c++) rgb[c] /= samples;
    vector(rgb, "lighting result", 0);
  }
  return {directSun, directSky, indirect};
}
