// Convert a north-first, regular metric elevation grid to indexed terrain.
// Local frame is east +X, up +Y, north -Z. Coordinates refer to sample centers.
export function reliefGrid({
  width,
  height,
  elevations,
  cell,
  origin = [0, 0],
  datum = 0,
  vertical = 1,
  noData,
  adjust,
} = {}) {
  if (
    !Number.isSafeInteger(width) ||
    !Number.isSafeInteger(height) ||
    width < 2 ||
    height < 2 ||
    width * height > 4_000_000 ||
    elevations?.length !== width * height ||
    !Array.isArray(origin) ||
    origin.length !== 2 ||
    ![...origin, cell, datum, vertical].every(Number.isFinite) ||
    cell <= 0 ||
    vertical <= 0 ||
    (adjust !== undefined && typeof adjust !== 'function')
  )
    throw Error('Check grid size, sample count, units and transform.');
  const n = width * height,
    p = new Float32Array(3 * n),
    index = new Uint32Array(6 * (width - 1) * (height - 1));
  let min = Infinity,
    max = -Infinity,
    k = 0;
  for (let j = 0; j < height; j++)
    for (let i = 0; i < width; i++) {
      const id = j * width + i,
        z = origin[1] + j * cell,
        x = origin[0] + i * cell,
        raw = elevations[id];
      if (!Number.isFinite(raw) || raw === noData)
        throw Error('Resolve missing elevation at ' + i + ',' + j + ' before meshing.');
      const y = (raw - datum) * vertical;
      const elevation = adjust ? adjust(x, z, y) : y;
      if (!Number.isFinite(elevation)) throw Error('Elevation adjustment must return a finite number');
      p[3 * id] = x;
      p[3 * id + 1] = elevation;
      p[3 * id + 2] = z;
      const v = p[3 * id + 1];
      if (
        !Number.isFinite(v) ||
        !Number.isFinite(p[3 * id]) ||
        !Number.isFinite(p[3 * id + 2]) ||
        (i && p[id * 3] <= p[id * 3 - 3]) ||
        (j && p[id * 3 + 2] <= p[(id - width) * 3 + 2])
      )
        throw Error('Invalid elevation or precision loss. Use a local origin.');
      min = Math.min(min, v);
      max = Math.max(max, v);
      if (!i || !j) continue;
      const a = id - width - 1,
        b = a + 1,
        c = id - 1;
      const short = Math.abs(p[3 * b + 1] - p[3 * c + 1]) <= Math.abs(p[3 * a + 1] - v);
      index[k++] = a;
      index[k++] = c;
      index[k++] = short ? b : id;
      index[k++] = short ? c : a;
      index[k++] = id;
      index[k++] = b;
    }
  return { positions: p, indices: index, min, max, width, height };
}
