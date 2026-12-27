// Deterministic area sampling. Candidate identities do not depend on which
// earlier candidates are eligible. Preserve triangle order across density LODs.
function hash(i, seed) {
  let v = (i ^ seed) >>> 0;
  v = Math.imul(v ^ (v >>> 16), 0x7feb352d);
  v = Math.imul(v ^ (v >>> 15), 0x846ca68b);
  return ((v ^ (v >>> 16)) >>> 0) / 4294967296;
}
export function* rootSites({ positions: p, indices, density, seed = 1, suitability = () => 1 } = {}) {
  if (
    !Number.isSafeInteger(seed) ||
    !Number.isFinite(density) ||
    density < 0 ||
    !p?.length ||
    p.length % 3 ||
    !indices?.length ||
    indices.length % 3 ||
    typeof suitability !== 'function'
  )
    throw Error(
      'Expected indexed XYZ triangles, an integer seed and non-negative sites per square metre.',
    );
  for (let k = 0; k < indices.length; k += 3) {
    const face = k / 3;
    const a = 3 * indices[k],
      b = 3 * indices[k + 1],
      c = 3 * indices[k + 2];
    if (
      !Number.isInteger(indices[k]) ||
      !Number.isInteger(indices[k + 1]) ||
      !Number.isInteger(indices[k + 2]) ||
      Math.min(a, b, c) < 0 ||
      Math.max(a, b, c) >= p.length
    )
      throw Error('Invalid index at face ' + face);
    const ax = p[a],
      ay = p[a + 1],
      az = p[a + 2];
    const bx = p[b] - ax,
      by = p[b + 1] - ay,
      bz = p[b + 2] - az;
    const cx = p[c] - ax,
      cy = p[c + 1] - ay,
      cz = p[c + 2] - az;
    const x = by * cz - bz * cy,
      y = bz * cx - bx * cz,
      z = bx * cy - by * cx;
    const twice = Math.sqrt(x * x + y * y + z * z);
    const expected = 0.5 * twice * density;
    if (!Number.isFinite(expected) || expected > 1e6)
      throw Error('Check units, finite coordinates and density at face ' + face);
    const count = Math.floor(expected + hash(face, seed));
    for (let slot = 0; slot < count; slot++) {
      const key = Math.imul(face + 1, 0x9e3779b1) ^ Math.imul(slot + 1, 0x5bd1e995) ^ seed;
      const r = Math.sqrt(hash(key, 201)),
        w = r * hash(key, 818),
        v = r - w;
      const site = {
        face,
        slot,
        x: ax + bx * v + cx * w,
        y: ay + by * v + cy * w,
        z: az + bz * v + cz * w,
        weights: [1 - r, v, w],
        normal: [x / twice, y / twice, z / twice],
        variation: hash(key, 70),
        yaw: hash(key, 710) * Math.PI * 2,
      };
      const probability = suitability(site);
      if (!Number.isFinite(probability) || probability < 0 || probability > 1)
        throw Error('Expected suitability in [0,1].');
      if (hash(key, 2347) < probability) yield site;
    }
  }
}

// Normalized bend, from the root (0) to tip (1). For blade meshes use one
// parent position per clump and one continuous world clock for every pass.
export function bendAt(x, z, tip, time, gain = 1) {
  const wave =
    Math.sin(0.63 * x + 0.83 * z + 2.15 * time) + 0.37 * Math.sin(1.03 * x - 0.95 * z + 3.86 * time);
  return gain * tip * tip * (0.54 + 0.31 * wave);
}
