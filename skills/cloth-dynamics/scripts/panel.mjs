// Small fixed-step cloth proxy for offline baking or browser previews. SI units and world positions.
// Distance links approximate warp, weft, shear and bending. No self-collision or aerodynamic lift.
const finite = (v) => typeof v === "number" && Number.isFinite(v);
function check(ok, why) {
  if (!ok) throw new Error("Panel: " + why);
}
function triple(v) {
  return v?.length === 3 && [...v].every(finite);
}
function distance(x, a, b) {
  return Math.hypot(x[a] - x[b], x[a + 1] - x[b + 1], x[a + 2] - x[b + 2]);
}

// Return barycentric weights for the point nearest the sphere center.
// Test the face interior first. On the boundary or a collapsed face, use the nearest edge.
function nearest(x, a, b, c, center) {
  const u = [],
    v = [],
    q = [];
  for (let k = 0; k < 3; k++) {
    u.push(x[b + k] - x[a + k]);
    v.push(x[c + k] - x[a + k]);
    q.push(center[k] - x[a + k]);
  }
  const dot = (p, r) => p[0] * r[0] + p[1] * r[1] + p[2] * r[2];
  const uu = dot(u, u),
    uv = dot(u, v),
    vv = dot(v, v),
    uq = dot(u, q),
    vq = dot(v, q);
  const det = uu * vv - uv * uv;
  if (det > 1e-12 * uu * vv) {
    const s = (vv * uq - uv * vq) / det,
      t = (uu * vq - uv * uq) / det;
    if (s >= 0 && t >= 0 && s + t <= 1) return [1 - s - t, s, t];
  }
  const weights = [0, 0, 0],
    ids = [a, b, c];
  let best = Infinity;
  for (let i = 0; i < 3; i++) {
    const j = (i + 1) % 3,
      p = ids[i],
      r = ids[j];
    let d = 0,
      h = 0;
    for (let k = 0; k < 3; k++) {
      const delta = x[r + k] - x[p + k];
      d += delta * delta;
      h += delta * (center[k] - x[p + k]);
    }
    const t = d ? Math.min(1, Math.max(0, h / d)) : 0;
    let err = 0;
    for (let k = 0; k < 3; k++) err += ((1 - t) * x[p + k] + t * x[r + k] - center[k]) ** 2;
    if (err < best) {
      best = err;
      weights.fill(0);
      weights[i] = 1 - t;
      weights[j] = t;
    }
  }
  return weights;
}

function separate(x, w, faces, { center, radius }) {
  for (let f = 0; f < faces.length; f += 3) {
    const i = faces[f],
      j = faces[f + 1],
      k = faces[f + 2];
    const a = i * 3,
      b = j * 3,
      c = k * 3;
    let outside = false;
    for (let axis = 0; axis < 3; axis++) {
      const lo = Math.min(x[a + axis], x[b + axis], x[c + axis]);
      const hi = Math.max(x[a + axis], x[b + axis], x[c + axis]);
      if (lo > center[axis] + radius || hi < center[axis] - radius) {
        outside = true;
        break;
      }
    }
    if (outside) continue;
    const [p, q, r] = nearest(x, a, b, c, center);
    const delta = (axis) => p * x[a + axis] + q * x[b + axis] + r * x[c + axis] - center[axis];
    const dx = delta(0),
      dy = delta(1),
      dz = delta(2);
    const len = Math.hypot(dx, dy, dz);
    if (len >= radius - 1e-10) continue;
    const weight = p * p * w[i] + q * q * w[j] + r * r * w[k];
    check(weight > 0 && len > 1e-12, "infeasible contact, check pins, fit and step size");
    const scale = (radius - len) / (len * weight);
    for (let axis = 0; axis < 3; axis++) {
      const amount = scale * (axis === 0 ? dx : axis === 1 ? dy : dz);
      x[a + axis] += p * w[i] * amount;
      x[b + axis] += q * w[j] * amount;
      x[c + axis] += r * w[k] * amount;
    }
  }
}

export function createPanel({
  positions,
  triangles,
  links,
  pins = [],
  gsm,
  dt = 1 / 120,
  iterations = 10,
  damping = 2,
  airDensity = 1.2,
  drag = 1,
}) {
  check(
    finite(gsm) && gsm > 0 && finite(dt) && dt > 0 && Number.isSafeInteger(iterations) && iterations > 0,
    "invalid mass, step or iterations",
  );
  check(
    [damping, airDensity, drag].every((v) => finite(v) && v >= 0),
    "invalid damping or air",
  );
  const n = positions.length / 3;
  check(Number.isInteger(n) && n >= 3 && positions.every(finite), "expected flat XYZ triples");
  const rest = Float64Array.from(positions);
  const x = rest.slice(),
    prev = rest.slice(),
    vel = new Float64Array(x.length);
  const mass = new Float64Array(n);
  const valid = (i) => Number.isSafeInteger(i) && i >= 0 && i < n;
  const fixed = new Set(pins);
  check([...fixed].every(valid), "invalid pin");
  check(triangles.length && triangles.length % 3 === 0 && triangles.every(valid), "invalid triangles");
  const faces = Uint32Array.from(triangles);
  const areaVector = new Float64Array(3);
  function measure(a, b, c) {
    const ux = x[b] - x[a],
      uy = x[b + 1] - x[a + 1],
      uz = x[b + 2] - x[a + 2];
    const vx = x[c] - x[a],
      vy = x[c + 1] - x[a + 1],
      vz = x[c + 2] - x[a + 2];
    areaVector[0] = (uy * vz - uz * vy) * 0.5;
    areaVector[1] = (uz * vx - ux * vz) * 0.5;
    areaVector[2] = (ux * vy - uy * vx) * 0.5;
    return Math.hypot(...areaVector);
  }
  for (let f = 0; f < faces.length; f += 3) {
    const a = faces[f],
      b = faces[f + 1],
      c = faces[f + 2];
    const share = (measure(a * 3, b * 3, c * 3) * gsm) / 3000;
    check(finite(share) && share > 0, "zero or invalid area in rest mesh");
    mass[a] += share;
    mass[b] += share;
    mass[c] += share;
  }
  check(
    mass.every((v) => v > 0 && finite(v)),
    "unused vertex or invalid mass",
  );
  const w = mass.map((m, i) => (fixed.has(i) ? 0 : 1 / m));
  // Each link is [vertex, vertex, compliance in metres/newton, optional rest length].
  const edges = links.map(([a, b, compliance, length]) => {
    check(valid(a) && valid(b) && a !== b && finite(compliance) && compliance >= 0, "invalid link");
    const goal = length ?? distance(rest, 3 * a, 3 * b);
    check(finite(goal) && goal > 0, "use welded vertices for zero-length seams");
    return { a: 3 * a, b: 3 * b, wa: w[a], wb: w[b], goal, alpha: compliance / (dt * dt), lambda: 0 };
  });
  check(edges.length > 0, "missing constraints");
  const decay = Math.exp(-damping * dt);
  let tick = 0;
  function step({ wind = [0, 0, 0], gravity = [0, -9.81, 0], targets = new Map(), spheres = [] } = {}) {
    check(triple(wind) && triple(gravity), "wind and gravity must be vectors");
    for (const [i, p] of targets) check(fixed.has(i) && triple(p), "invalid pin target");
    for (const s of spheres)
      check(triple(s.center) && finite(s.radius) && s.radius > 0, "invalid sphere");
    prev.set(x);
    for (const i of fixed) {
      const a = i * 3,
        p = targets.get(i);
      for (let k = 0; k < 3; k++) {
        const y = p ? p[k] : rest[a + k];
        vel[a + k] = (y - x[a + k]) / dt;
        x[a + k] = y;
      }
    }
    const load = [0, 0, 0];
    const impulse = new Float64Array(x.length);
    for (let f = 0; f < faces.length; f += 3) {
      const a = faces[f] * 3,
        b = faces[f + 1] * 3,
        c = faces[f + 2] * 3;
      const area = measure(a, b, c);
      if (area < 1e-12) continue;
      let speed = 0;
      for (let k = 0; k < 3; k++)
        speed += (areaVector[k] * (wind[k] - (vel[a + k] + vel[b + k] + vel[c + k]) / 3)) / area;
      const pressure = 0.5 * airDensity * drag * speed * Math.abs(speed);
      for (let k = 0; k < 3; k++) {
        const force = pressure * areaVector[k];
        load[k] += force;
        const dv = (force * dt) / 3;
        impulse[a + k] += dv;
        impulse[b + k] += dv;
        impulse[c + k] += dv;
      }
    }
    for (let i = 0; i < n; i++)
      if (w[i])
        for (let k = 0; k < 3; k++) {
          const a = i * 3 + k;
          x[a] += dt * (vel[a] * decay + dt * gravity[k] + impulse[a] * w[i]);
        }
    for (const e of edges) e.lambda = 0;
    for (let pass = 0; pass < iterations; pass++) {
      for (let j = 0; j < edges.length; j++) {
        const e = edges[pass % 2 ? edges.length - 1 - j : j];
        const { a, b, wa, wb, alpha, goal } = e;
        if (wa + wb === 0) continue;
        const len = distance(x, a, b);
        if (len < 1e-12) continue;
        const dl = (goal - len - alpha * e.lambda) / (wa + wb + alpha);
        e.lambda += dl;
        for (let k = 0; k < 3; k++) {
          const delta = (dl * (x[a + k] - x[b + k])) / len;
          x[a + k] += wa * delta;
          x[b + k] -= wb * delta;
        }
      }
      for (const collider of spheres) separate(x, w, faces, collider);
    }
    // Contacts solved late in the sweep can disturb an adjacent face.
    for (let pass = 0; pass < 3 && spheres.length; pass++)
      for (const collider of spheres) separate(x, w, faces, collider);
    for (let i = 0; i < x.length; i++) vel[i] = (x[i] - prev[i]) / dt;
    check(
      x.every(finite) && vel.every(finite) && load.every(finite),
      "unstable step, restart with smaller dt",
    );
    tick++;
    return { time: tick * dt, pressureForceN: load };
  }
  function reset() {
    x.set(rest);
    prev.set(rest);
    vel.fill(0);
    tick = 0;
  }
  return { step, reset, positions: x, dt, massKg: mass.reduce((sum, m) => sum + m, 0) };
}
