// Metres, Y up. An open rock face sampled along its strike (Z) and height.
// The visible side faces -X for side=1. A changing offset can make a real roof.
const clamp = (t) => Math.max(0, Math.min(1, t));
const mix = (a, b, t) => a + (b - a) * t;
function fade(a, b, v) {
  const f = clamp((v - a) / (b - a));
  return f * f * (3 - 2 * f);
}
function hash(i, j, seed) {
  let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ seed;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function value(x, y, seed) {
  const i = Math.floor(x),
    j = Math.floor(y);
  const u = fade(0, 1, x - i),
    v = fade(0, 1, y - j);
  return (
    mix(
      mix(hash(i, j, seed), hash(i + 1, j, seed), u),
      mix(hash(i, j + 1, seed), hash(i + 1, j + 1, seed), u),
      v,
    ) *
      2 -
    1
  );
}

// Piecewise planar offsets. A small patch can end at a joint or at a step.
// Long cuts cross several weaker beds, shorter cuts end at a local boundary.
function split(s, y, width, height, seed) {
  const u = s / width,
    v = y / height;
  const col = Math.floor(u),
    row = Math.floor(v);
  const a = u - col,
    b = v - row;
  const w = hash(col, row, seed);
  const edge = Math.min(a, 1 - a, 1.35 * b, 1.35 * (1 - b));
  const cut = 1 - fade(0, 0.055 + 0.085 * w, edge);
  const plane = (a - 0.5) * (hash(row, col, seed + 7) - 0.5) + (b - 0.5) * (0.43 - w);
  return (0.48 - w) * 0.88 + plane * 0.68 + cut * (0.17 + 0.24 * w);
}

// Locate two nearby fracture centers. Facets are planar within the cell.
// The distance to the shared boundary controls the worn gap.
function facet(s, y, seed) {
  const i = Math.floor(s),
    j = Math.floor(y);
  let a = Infinity,
    b = Infinity,
    plane = 0;
  for (let u = i - 1; u <= i + 1; u++)
    for (let v = j - 1; v <= j + 1; v++) {
      const x = s - u - 0.15 - 0.7 * hash(u, v, seed);
      const z = y - v - 0.15 - 0.7 * hash(u, v, seed + 13);
      const d = x * x + z * z + 0.26 * Math.abs(x * z);
      if (d < a) {
        b = a;
        a = d;
        plane =
          hash(u, v, seed + 31) -
          0.5 +
          0.46 * x * (hash(u, v, seed + 3) - 0.5) +
          0.38 * z * (hash(u, v, seed + 55) - 0.5);
      } else b = Math.min(b, d);
    }
  return plane + 0.24 * (1 - fade(0.0, 0.16, b - a));
}

// Build independently of any renderer. Length and rise are local metres.
// Keep the projected (Z,Y) grid regular in order, even where the X profile
// doubles back. For thicker rock or a through opening use additional faces.
export function buildWall({
  stations,
  side = 1,
  seed = 47,
  spacing = 0.15,
  base = -4,
  dip = 0.074,
  strength = 1,
  detail,
} = {}) {
  // Each row contains [station, bank distance, crest, apron rise, apron run, wall setback].
  if (
    !Array.isArray(stations) ||
    stations.length < 2 ||
    ![1, -1].includes(side) ||
    ![spacing, base, dip, strength].every(Number.isFinite) ||
    spacing <= 0 ||
    base > 0 ||
    strength < 0 ||
    Math.max(Math.abs(dip), strength, -base) > 1e6 ||
    !Number.isSafeInteger(seed) ||
    (detail !== undefined && typeof detail !== 'function')
  )
    throw Error('Check station list, side, seed, base, spacing, dip, strength and detail');
  let top = base;
  for (let i = 0; i < stations.length; i++) {
    const r = stations[i];
    if (
      !Array.isArray(r) ||
      r.length !== 6 ||
      !r.every((x) => Number.isFinite(x) && Math.abs(x) <= 1e6) ||
      r[1] <= 0 ||
      r[2] <= r[3] ||
      r[3] <= 0 ||
      r[4] < 0 ||
      r[5] < 0 ||
      (i && stations[i - 1][0] >= r[0])
    )
      throw Error('Invalid station ' + i);
    top = Math.max(top, r[2]);
  }
  const start = stations[0][0],
    end = stations.at(-1)[0];
  const cols = Math.ceil((end - start) / spacing) + 1,
    rows = Math.ceil((top - base) / spacing) + 1;
  if (!Number.isSafeInteger(cols * rows) || cols * rows > 4000000 || cols < 2 || rows < 2)
    throw Error('Check units and spacing or split the reach');
  const positions = new Float32Array(cols * rows * 3),
    indices = new Uint32Array((cols - 1) * (rows - 1) * 6);
  const fields = new Float32Array(positions.length);
  const noise = (x, y, key) => value(x, y, seed + key);
  let cursor = 0,
    k = 0;
  for (let i = 0; i < cols; i++) {
    const s = mix(start, end, i / (cols - 1));
    while (cursor + 2 < stations.length && s > stations[cursor + 1][0]) cursor++;
    const lo = stations[cursor],
      hi = stations[cursor + 1];
    const t = (s - lo[0]) / (hi[0] - lo[0]);
    const sample = (n) => mix(lo[n], hi[n], mix(t, fade(0, 1, t), 0.54));
    const width = sample(1),
      topLine = sample(2),
      rise = sample(3),
      run = sample(4),
      back = sample(5);
    const strike = noise(s * 0.061, 0, 10) * 1.5 + noise(s * 0.27, 0, 8) * 0.56;
    const crown =
      1.38 * noise(s * 0.14, 0, 80) +
      0.51 * noise(s * 0.31, 0, 81) +
      0.28 * noise(s * 0.82, 0, 79) +
      0.085 * noise(s * 2.6, 0, 65);
    const crest =
      topLine +
      strength * (crown + 0.12 * noise(s * 3.35, 0, 71) + 0.43 * facet(s * 0.44, 0.35, seed + 603));
    const apron =
      rise *
      mix(1, 0.95 + 0.25 * noise(s * 0.099, 0, 82) + 0.05 * noise(s * 0.38, 0, 93), clamp(strength));
    if (crest <= apron) throw Error('Crest intersects apron. Reduce strength or raise the crest.');
    for (let j = 0; j < rows; j++) {
      const y = mix(base, crest, j / (rows - 1)),
        v = (i * rows + j) * 3;
      const h = clamp((y - apron) / (crest - apron));
      const hard = fade(0.59, 1.11, y / apron);
      const up = fade(0.69, 1, h);
      const joint =
        s + 0.078 * y + 0.44 * noise(s * 0.17, y * 0.063, 3) + 0.08 * noise(0.36 * s, 0.19 * y, 75);
      const q = joint + 0.039 * noise(s * 0.93, y * 0.76, 7);
      const fault =
        0.48 * Math.tanh(8 * noise(joint * 0.124, y * 0.022, 321)) +
        0.21 * noise(s * 0.36, y * 0.32, 55);
      const bedding = y + dip * s + 0.23 * strike + 0.12 * noise(s * 0.45, y * 0.2, 76);
      const bed = bedding + fault + 0.83 * noise(0.145 * s, bedding * 0.16, 49);
      const j1 = split(q + 0.61 * noise(q * 0.13, bed * 0.08, 84), bed, 3.89, 7.32, seed + 124);
      const j2 = split(s - 0.32 * y + noise(s * 0.43, y * 0.27, 74) * 0.22, bed, 1.14, 2.8, seed + 804);
      const j3 = split(
        q + 0.32 * noise(s * 0.4, y * 0.32, 65),
        bed * 0.68 + 0.32 * bedding,
        1.78,
        0.82,
        seed + 271,
      );
      const seam = 1 - fade(0.012, 0.24, Math.abs(noise(q * 0.088, y * 0.04, 183)));
      const gully = 1 - fade(0.01, 0.35, Math.abs(noise((q - 0.32 * y) * 0.054, y * 0.023, 771)));
      const slip = Math.tanh(9 * noise(joint * 0.24, y * 0.039, 817));
      const chips = Math.tanh(
        5 * noise((s - 0.18 * y + 0.11 * noise(s * 0.81, y * 0.34, 984)) * 0.58, bed * 0.28, 12),
      );
      const arm = noise(q * 0.135, bed * 0.14, 54);
      const worn = noise(q * 0.32, bedding * 0.43, 129);
      const ledge = Math.tanh(4.6 * noise(s * 0.052, bed * 0.53, 817)) * (0.14 + 0.12 * arm);
      const intact = fade(-0.41, 0.45, noise(s * 0.14, y * 0.098, 1191));
      const grain = noise(q * 1.56, bed * 2.1, 31) * 0.034 + noise(q * 3.3, bed * 4.8, 71) * 0.024;
      const large = facet((q + 0.15 * fault) * 0.35, (bed - 0.18 * q) * 0.18, seed + 37);
      const chip = facet((q - 0.27 * y) * 1.36, bedding * 1.37, seed + 52);
      const body =
        0.49 * arm +
        0.11 * worn +
        seam * (0.79 + 0.45 * noise(s * 0.26, y * 0.27, 107)) +
        1.62 * gully +
        0.81 * slip +
        0.09 * chips +
        0.72 * large +
        0.12 * chip +
        j1 * (0.68 + 0.31 * worn) +
        j2 * 0.29 +
        j3 * (0.088 + 0.09 * arm) +
        ledge;
      const column = split(
        s - 0.061 * y + 0.22 * noise(s * 0.29, y * 0.21, 912) + 0.19 * noise(s * 0.16, y * 0.11, 331),
        bed * 0.83 + 0.17 * bedding,
        3.12,
        9.9,
        seed + 274,
      );
      const slips = split(s + 0.18 * y + fault * 0.53, bedding + 0.29 * fault, 1.64, 1.17, seed + 55);
      const plane = column * 1.23 + 0.33 * slips + ledge + 0.42 * large + 0.26 * slip + gully * 1.36;
      const surface = detail ? detail(s, y, hard, side) : 0;
      if (!Number.isFinite(surface))
        throw Error('The detail sampler must return a finite offset in metres.');
      const wedge =
        1 - fade(0.025, 0.18, Math.abs(noise((s + 0.15 * y + 0.17 * fault) * 0.42, bed * 0.087, 233)));
      const crownBreak = 0.24 * noise(s * 0.32, y * 0.07, 324) + 0.42 * noise(s * 0.11, y * 0.13, 973);
      const cross =
        width +
        run * clamp(y / apron) +
        back * (0.87 * h + 0.13 * up) +
        Math.min(0, y) * 0.96 +
        strength *
          (strike * (0.4 + 0.49 * hard) +
            mix(0.21, 1, hard) * mix(body, plane, 0.28 + 0.68 * intact) +
            grain +
            0.105 * worn +
            surface +
            0.065 * noise(s * 0.61, y * 0.81, 116) +
            hard * (crownBreak + 0.28 * wedge));
      positions[v] = side * cross;
      positions[v + 1] = y;
      positions[v + 2] = s;
      if (
        !Number.isFinite(positions[v]) ||
        !Number.isFinite(positions[v + 1]) ||
        !Number.isFinite(positions[v + 2]) ||
        (j && positions[v + 1] <= positions[v - 2]) ||
        (i && positions[v + 2] <= positions[v + 2 - rows * 3])
      )
        throw Error('Non-finite or collapsed section. Check scale and the detail sampler.');
      fields[v] = hard;
      fields[v + 1] = seam;
      if (i && j) {
        const d = i * rows + j,
          b = d - 1,
          c = d - rows,
          a = c - 1;
        const ac =
          Math.abs(positions[a * 3] - positions[d * 3]) < Math.abs(positions[b * 3] - positions[c * 3]);
        const v0 = ac ? a : b,
          v1 = ac ? b : d,
          v2 = ac ? d : c,
          v3 = ac ? c : a;
        indices[k++] = v0;
        indices[k++] = side > 0 ? v1 : v3;
        indices[k++] = v2;
        indices[k++] = v0;
        indices[k++] = v2;
        indices[k++] = side > 0 ? v3 : v1;
      }
    }
  }
  // Estimate local shelter on the actual wall, including its underside.
  // For each of eight directions, keep the steepest positive horizon.
  const offsets = [1, 3, 7, 16, 32, 64];
  for (let i = 0; i < cols; i++)
    for (let j = 0; j < rows; j++) {
      const v = 3 * (i * rows + j);
      const l = 3 * (Math.max(0, i - 1) * rows + j),
        r = 3 * (Math.min(cols - 1, i + 1) * rows + j);
      const a = j === 0 ? v : v - 3,
        b = j === rows - 1 ? v : v + 3;
      const dy = (positions[b] - positions[a]) / (positions[b + 1] - positions[a + 1]);
      const dz =
        (positions[r] - positions[l] - dy * (positions[r + 1] - positions[l + 1])) /
        (positions[r + 2] - positions[l + 2]);
      const inv = side / Math.sqrt(1 + dy * dy + dz * dz);
      let sum = 0;
      for (let di = -1; di <= 1; di++)
        for (let dj = -1; dj <= 1; dj++) {
          if (!di && !dj) continue;
          let horizon = 0;
          for (const length of offsets) {
            const ci = i + di * length,
              cj = j + dj * length;
            if (ci < 0 || ci >= cols || cj < 0 || cj >= rows) break;
            const w = 3 * (ci * rows + cj);
            const x = positions[w] - positions[v],
              y = positions[w + 1] - positions[v + 1],
              z = positions[w + 2] - positions[v + 2];
            const height = (dy * y + dz * z - x) * inv;
            if (height > 0) horizon = Math.max(horizon, height / Math.sqrt(x * x + y * y + z * z));
          }
          sum += horizon;
        }
      fields[v + 2] = clamp(1 - sum / 8);
    }
  return { positions, indices, fields, rows, cols, side };
}

// Intersect the actual indexed face at station Z and elevation Y before
// transforming to world space. Returns null outside the projected wall.
// The result includes barycentric weights for transferring any vertex field.
export function sampleWall({ positions: p, indices, rows, cols }, z, y) {
  if (![z, y].every(Number.isFinite)) throw Error('Expected finite Z and Y in metres');
  const station = (i) => p[3 * i * rows + 2];
  if (z < station(0) || z > station(cols - 1)) return null;
  let lo = 0,
    hi = cols - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (station(mid) <= z) lo = mid;
    else hi = mid;
  }
  const i = lo,
    t = (z - station(lo)) / (station(hi) - station(lo));
  const elevation = (j) => mix(p[3 * (i * rows + j) + 1], p[3 * ((i + 1) * rows + j) + 1], t);
  if (y < elevation(0) || y > elevation(rows - 1)) return null;
  lo = 0;
  hi = rows - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (elevation(mid) <= y) lo = mid;
    else hi = mid;
  }
  const start = 6 * (i * (rows - 1) + lo);
  for (const k of [start, start + 3]) {
    const vertices = Array.from(indices.subarray(k, k + 3));
    const [a, b, c] = vertices.map((v) => 3 * v);
    const y1 = p[b + 1] - p[a + 1],
      y2 = p[c + 1] - p[a + 1];
    const z1 = p[b + 2] - p[a + 2],
      z2 = p[c + 2] - p[a + 2];
    const dz = z - p[a + 2],
      dy = y - p[a + 1],
      det = y1 * z2 - y2 * z1;
    const v = (dy * z2 - y2 * dz) / det,
      w = (y1 * dz - dy * z1) / det,
      u = 1 - v - w;
    if (Math.min(u, v, w) >= -1e-7)
      return {
        x: p[a] * u + p[b] * v + p[c] * w,
        y,
        z,
        triangle: k / 3,
        vertices,
        weights: [u, v, w],
      };
  }
  throw Error('Inconsistent topology. Use the original buildWall result.');
}
