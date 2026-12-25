// Unit cells. Each cell stores dye at its center and outward velocities on
// its right and bottom faces. The domain walls have zero normal flow.
export function flow(width, height, { iterations = 24, drag = 1.5, fade = 0.8 } = {}) {
  if (![width, height, iterations].every(Number.isSafeInteger) || width < 2 || height < 2 ||
      iterations < 1 || ![drag, fade].every(n => Number.isFinite(n) && n >= 0)) {
    throw RangeError("Invalid grid or solver parameters");
  }
  const w = width, h = height;
  const grid = () => new Float32Array(w * h);
  const dye = grid(), xFlow = grid(), yFlow = grid();
  const nextX = grid(), nextY = grid(), divergence = grid();
  let pressure = grid(), scratch = grid();

  function sample(a, x, y) {
    x = Math.max(0, Math.min(w - 1, x));
    y = Math.max(0, Math.min(h - 1, y));
    const left = Math.floor(x), top = Math.floor(y);
    const i = left + top * w, j = Math.min(w - 1, left + 1) + top * w;
    const row = top < h - 1 ? w : 0;
    const tx = x - left, ty = y - top;
    return (1 - ty) * ((1 - tx) * a[i] + tx * a[j]) +
      ty * ((1 - tx) * a[i + row] + tx * a[j + row]);
  }

  function impulse(u, v, dx, dy, radius, amount = 1) {
    if (![u, v, dx, dy, radius, amount].every(Number.isFinite) || radius <= 0) {
      throw RangeError("Invalid brush");
    }
    if (u < 0 || v < 0 || u > 1 || v > 1) return;
    const cx = u * (w - 1), cy = v * (h - 1), r2 = radius * radius;
    const weight = (x, y) => Math.max(0, 1 - (x * x + y * y) / r2) ** 2;
    const x0 = Math.max(0, Math.floor(cx - radius)), y0 = Math.max(0, Math.floor(cy - radius));
    for (let y = y0; y <= Math.min(h - 1, cy + radius); y++) {
      for (let x = x0; x <= Math.min(w - 1, cx + radius); x++) {
        const i = y * w + x;
        if (x < w - 1) xFlow[i] += dx * weight(x + 0.5 - cx, y - cy);
        if (y < h - 1) yFlow[i] += dy * weight(x - cx, y + 0.5 - cy);
        dye[i] = Math.max(0, Math.min(1, dye[i] + amount * weight(x - cx, y - cy)));
      }
    }
  }

  function project() {
    pressure.fill(0);
    for (let i = 0; i < divergence.length; i++) {
      divergence[i] = nextX[i] - (i % w ? nextX[i - 1] : 0) +
        nextY[i] - (i >= w ? nextY[i - w] : 0);
    }
    // Weighted Jacobi with reflective pressure at the boundary.
    for (let k = 0; k < iterations; k++) {
      for (let i = 0; i < pressure.length; i++) {
        const x = i % w, p = pressure[i];
        const sum = (x ? pressure[i - 1] : p) + (x < w - 1 ? pressure[i + 1] : p) +
          (i >= w ? pressure[i - w] : p) + (i + w < pressure.length ? pressure[i + w] : p);
        scratch[i] = 0.2 * p + 0.2 * (sum - divergence[i]);
      }
      [pressure, scratch] = [scratch, pressure];
    }
    for (let i = 0; i < pressure.length; i++) {
      xFlow[i] = i % w === w - 1 ? 0 : nextX[i] - (pressure[i + 1] - pressure[i]);
      yFlow[i] = i + w >= pressure.length ? 0 : nextY[i] - (pressure[i + w] - pressure[i]);
    }
  }

  function advance(dt) {
    if (!Number.isFinite(dt) || dt <= 0 || dt > 0.05) throw RangeError("Step in (0, 0.05] seconds");
    const friction = Math.exp(-drag * dt), retain = Math.exp(-fade * dt);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = x + w * y;
        const vy = sample(yFlow, x + 0.5, y - 0.5);
        const vx = sample(xFlow, x - 0.5, y + 0.5);
        nextX[i] = x === w - 1 ? 0 : friction * sample(xFlow, x - dt * xFlow[i], y - dt * vy);
        nextY[i] = y === h - 1 ? 0 : friction * sample(yFlow, x - dt * vx, y - dt * yFlow[i]);
      }
    }
    project();
    for (let i = 0; i < dye.length; i++) {
      const x = i % w, y = Math.floor(i / w);
      const vx = 0.5 * (xFlow[i] + (x ? xFlow[i - 1] : 0));
      const vy = 0.5 * (yFlow[i] + (y ? yFlow[i - w] : 0));
      scratch[i] = retain * sample(dye, x - dt * vx, y - dt * vy);
    }
    dye.set(scratch);
  }
  function clear() {
    dye.fill(0);
    xFlow.fill(0);
    yFlow.fill(0);
  }
  return { width, height, dye, xFlow, yFlow, impulse, advance, clear };
}
