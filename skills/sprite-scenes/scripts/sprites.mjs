export function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

// Centered sprite with a trailing shutter and extra filter radius, in logical pixels.
export function trailBounds(x, y, radius, vx, vy, shutter, padding = 0) {
  const r = radius + padding, dx = vx * shutter, dy = vy * shutter;
  return {
    x: x - Math.max(0, dx) - r, y: y - Math.max(0, dy) - r,
    width: Math.abs(dx) + 2 * r, height: Math.abs(dy) + 2 * r
  };
}

// Use callbacks for host updates only. Emit between visits or advances.
export function spritePool(capacity) {
  if (!Number.isSafeInteger(capacity) || capacity < 1) throw RangeError("Invalid capacity");
  const order = new Uint32Array(capacity), free = new Uint32Array(capacity);
  const buffer = () => new Float64Array(capacity);
  const x = buffer(), y = buffer(), vx = buffer(), vy = buffer(), age = buffer(), life = buffer();
  for (let i = 0; i < capacity; i++) free[i] = capacity - i - 1;
  let count = 0, available = capacity;
  return {
    get size() { return count; },
    emit(px, py, dx, dy, duration) {
      if (![px, py, dx, dy, duration].every(Number.isFinite) || duration <= 0) {
        throw RangeError("Expected finite motion and positive lifetime");
      }
      if (!available) return -1;
      const id = free[--available];
      order[count++] = id;
      x[id] = px;
      y[id] = py;
      vx[id] = dx;
      vy[id] = dy;
      age[id] = 0;
      life[id] = duration;
      return id;
    },
    advance(dt, ax = 0, ay = 0, retire) {
      if (![dt, ax, ay].every(Number.isFinite) || dt < 0) throw RangeError("Invalid step");
      let kept = 0;
      for (let i = 0; i < count; i++) {
        const id = order[i];
        age[id] += dt;
        if (age[id] >= life[id]) {
          free[available++] = id;
          retire?.(id);
          continue;
        }
        x[id] += (vx[id] + 0.5 * ax * dt) * dt;
        y[id] += (vy[id] + 0.5 * ay * dt) * dt;
        vx[id] += ax * dt;
        vy[id] += ay * dt;
        order[kept++] = id;
      }
      count = kept;
    },
    visit(draw) {
      for (let i = 0; i < count; i++) {
        const id = order[i];
        draw(id, x[id], y[id], age[id] / life[id], vx[id], vy[id]);
      }
    }
  };
}
