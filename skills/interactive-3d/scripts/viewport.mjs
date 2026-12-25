// Points are target-relative [x,y,z] triples in camera axes.
export function frameBounds(points, verticalDegrees, aspect, occupancy = 1) {
  if (!points.length || ![verticalDegrees, aspect, occupancy].every(Number.isFinite) ||
      verticalDegrees <= 0 || verticalDegrees >= 180 || aspect <= 0 ||
      occupancy <= 0 || occupancy > 1) throw RangeError("Invalid perspective fit");
  const slope = Math.tan(verticalDegrees * Math.PI / 360) * occupancy;
  let front = -Infinity, back = Infinity, distance = 0, scale = 0;
  for (const [x, y, z] of points) {
    if (![x, y, z].every(Number.isFinite)) throw TypeError("Invalid bound");
    front = Math.max(front, z);
    back = Math.min(back, z);
    scale = Math.max(scale, Math.abs(x), Math.abs(y), Math.abs(z));
    distance = Math.max(distance, z + Math.max(Math.abs(x) / aspect, Math.abs(y)) / slope);
  }
  if (!scale) throw RangeError("Supply a nonzero subject extent");
  const gap = scale * 0.01;
  distance = Math.max(distance, front + gap, gap);
  return { distance, near: (distance - front) * 0.8, far: (distance - back) * 1.2 };
}

export function pointerNDC({ clientX, clientY }, { left, top, width, height }) {
  if (!(width > 0 && height > 0)) return null;
  const u = (clientX - left) / width, v = (clientY - top) / height;
  return u >= 0 && u <= 1 && v >= 0 && v <= 1 ? { x: 2 * u - 1, y: 1 - 2 * v } : null;
}

export function demandLoop(draw) {
  let request = null, previous = null, disposed = false;
  function invalidate() {
    if (!disposed && !document.hidden && request === null) request = requestAnimationFrame(frame);
  }
  function frame(now) {
    request = null;
    const dt = previous === null ? 0 : Math.min(0.05, (now - previous) / 1000);
    previous = now;
    if (draw(dt) === true) invalidate();
    if (request === null) previous = null;
  }
  function reset() {
    if (request !== null) cancelAnimationFrame(request);
    request = previous = null;
    invalidate();
  }
  document.addEventListener("visibilitychange", reset);
  return {
    invalidate,
    dispose() {
      disposed = true;
      document.removeEventListener("visibilitychange", reset);
      reset();
    }
  };
}
