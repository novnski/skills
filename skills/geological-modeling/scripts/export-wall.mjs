// Run in Node. OBJ carries only the geometry. Use the module for attributes.
import { readFileSync, openSync, writeSync, closeSync } from 'node:fs';
import { buildWall, sampleWall } from './rock-wall.mjs';

function main() {
  const [input, output, ...extra] = process.argv.slice(2);
  if (!input || !output || extra.length || !/\.obj$/i.test(output)) {
    throw Error('Usage: node export-wall.mjs stations.json NEW.obj');
  }
  const options = JSON.parse(readFileSync(input, 'utf8'));
  const allowed = new Set(['side', 'seed', 'base', 'spacing', 'strength', 'stations', 'dip']);
  for (const key of Object.keys(options)) if (!allowed.has(key)) throw Error('Unknown option ' + key);
  const mesh = buildWall(options);
  const { positions: p, indices, cols, rows, side } = mesh;
  let minY = Infinity,
    maxY = -Infinity,
    maxReturn = 0,
    example = null,
    minimumBank = Infinity;
  for (let i = 0; i < cols; i++) {
    const z = p[3 * i * rows + 2];
    const shore = sampleWall(mesh, z, 0);
    if (!shore) throw Error('Missing datum at station ' + i);
    minimumBank = Math.min(minimumBank, side * shore.x);
    let deepest = side * shore.x,
      lower = 0;
    for (let j = 0; j < rows; j++) {
      const k = 3 * (i * rows + j),
        x = side * p[k],
        y = p[k + 1];
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
      if (y < 0) continue;
      if (x > deepest) {
        deepest = x;
        lower = y;
      }
      if (deepest - x > maxReturn) {
        maxReturn = deepest - x;
        example = { z, lowerY: lower, lipY: y, recessX: side * deepest, lipX: side * x };
      }
    }
  }
  const fd = openSync(output, 'wx');
  try {
    let chunk = '# Y up, metres\no ExposedWall\n';
    for (let j = 0; j < p.length; j += 3) {
      chunk += 'v ' + p[j] + ' ' + p[j + 1] + ' ' + p[j + 2] + '\n';
      if (chunk.length > 65536) {
        writeSync(fd, chunk);
        chunk = '';
      }
    }
    for (let j = 0; j < indices.length; j += 3) {
      chunk += 'f ' + (indices[j] + 1) + ' ' + (indices[j + 1] + 1) + ' ' + (indices[j + 2] + 1) + '\n';
      if (chunk.length > 65536) {
        writeSync(fd, chunk);
        chunk = '';
      }
    }
    if (chunk) writeSync(fd, chunk);
  } finally {
    closeSync(fd);
  }
  console.log(
    JSON.stringify(
      {
        rows,
        cols,
        vertices: p.length / 3,
        triangles: indices.length / 3,
        minY,
        maxY,
        minimumBank,
        maxReturn,
        example,
      },
      null,
      2,
    ),
  );
}
try {
  main();
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
}
