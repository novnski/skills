// Fixed-bed, linear shallow water on a closed square-cell grid. SI units.
// Face arrays at i point from cell i to i+1 (x) and i+width (z).
export function shoreWaves({
  width,
  height,
  cell,
  depth,
  drag = 0.3,
  halfLife = 0.85,
  breaking = 0.28,
} = {}) {
  const n = width * height;
  if (
    !Number.isSafeInteger(width) ||
    !Number.isSafeInteger(height) ||
    width < 2 ||
    height < 2 ||
    n > 4e6 ||
    depth?.length !== n ||
    ![cell, drag, halfLife, breaking].every(Number.isFinite) ||
    cell <= 0 ||
    drag < 0 ||
    halfLife <= 0 ||
    breaking <= 0
  )
    throw Error('Check grid dimensions, metres, drag, foam half-life and breaking threshold');
  const field = () => new Float32Array(n);
  const h = field(),
    dx = field(),
    dz = field(),
    level = field(),
    u = field(),
    v = field(),
    foam = field(),
    source = field(),
    next = field();
  let max = 0;
  for (let i = 0; i < n; i++) {
    const a = depth[i];
    if (!Number.isFinite(a) || a < 0 || !Number.isFinite(Math.fround(a)))
      throw Error('Use positive depths and zero for solid cells');
    h[i] = a;
    max = Math.max(max, h[i]);
  }
  if (!max) throw Error('Grid is dry');
  for (let i = 0; i < n; i++) {
    if (i % width < width - 1) dx[i] = Math.min(h[i], h[i + 1]);
    if (i + width < n) dz[i] = Math.min(h[i], h[i + width]);
  }
  const safeStep = (0.6 * cell) / Math.sqrt(9.81 * max);
  function reset() {
    for (const a of [level, u, v, foam, source, next]) a.fill(0);
  }
  function step(dt) {
    if (!(dt > 0 && dt <= safeStep)) throw Error('Use a positive timestep no larger than safeStep');
    const r = dt / cell,
      damp = Math.exp(-dt * drag),
      fade = 2 ** (-dt / halfLife);
    for (let i = 0; i < n; i++) {
      u[i] = dx[i] ? damp * (u[i] - 9.81 * r * (level[i + 1] - level[i])) : 0;
      v[i] = dz[i] ? damp * (v[i] - 9.81 * r * (level[i + width] - level[i])) : 0;
    }
    for (let i = 0; i < n; i++) {
      if (!h[i]) {
        level[i] = 0;
        source[i] = 0;
        next[i] = 0;
        continue;
      }
      const L = i % width ? i - 1 : -1,
        T = i - width;
      const l = L >= 0 ? u[L] : 0,
        t = T >= 0 ? v[T] : 0;
      const change =
        r * ((L >= 0 ? dx[L] * l : 0) + (T >= 0 ? dz[T] * t : 0) - dx[i] * u[i] - dz[i] * v[i]);
      level[i] += change;
      const slope = Math.max(0, level[i] / h[i] - breaking);
      const squeeze = Math.max(0, (l - u[i] + t - v[i]) / cell);
      const birth = 1 - Math.exp(-dt * 9 * slope * squeeze);
      source[i] = birth;
      // Upwind backtrace as a convex mixture, never through a blocked face.
      const fx = Math.max(0, l),
        bx = Math.max(0, -u[i]),
        fz = Math.max(0, t),
        bz = Math.max(0, -v[i]);
      const total = fx + bx + fz + bz;
      const scale = total > 0 ? Math.min(r, 0.98 / total) : 0;
      const advected =
        (1 - scale * total) * foam[i] +
        scale *
          ((fx ? fx * foam[L] : 0) +
            (bx ? bx * foam[i + 1] : 0) +
            (fz ? fz * foam[T] : 0) +
            (bz ? bz * foam[i + width] : 0));
      next[i] = 1 - (1 - advected * fade) * (1 - birth);
      if (!Number.isFinite(level[i]) || !Number.isFinite(next[i]))
        throw Error('Non-finite water state. Check the input or reduce the drive.');
    }
    foam.set(next);
  }
  return { level, u, v, foam, source, step, safeStep, reset };
}
