import { shoreWaves } from './shore-waves.mjs';
const width = 96,
  height = 52,
  cell = 0.2,
  n = width * height;
const line = 52;
const t0 = 18;
function simulate(block) {
  const depth = Float32Array.from({ length: n }, (_, i) => (block && i % width === line ? 0 : 1));
  const water = shoreWaves({ width, height, depth, cell, drag: 0.54 });
  const dt = 1 / 36;
  function pulse() {
    for (let i = 0; i < n; i++)
      water.level[i] = Math.max(0, 1 - Math.abs((i % width) - t0) / 3) * 0.12 * (depth[i] > 0 ? 1 : 0);
  }
  pulse();
  const total = (a) => a.reduce((x, y) => x + y, 0);
  const initial = total(water.level);
  let transmission = 0,
    residue = 0,
    arrival = -1,
    maxVolumeDrift = 0;
  for (let frame = 0; frame < 432; frame++) {
    water.step(dt);
    maxVolumeDrift = Math.max(maxVolumeDrift, Math.abs(total(water.level) - initial) / initial);
    const amount = Math.abs(water.level[24 * width + 68]);
    if (amount > 0.004 && arrival < 0) arrival = (frame + 1) * dt;
    transmission = Math.max(transmission, amount);
    if (frame >= 411) for (const h of water.level) residue = Math.max(residue, Math.abs(h));
  }
  return { transmission, arrival, residue, maxVolumeDrift };
}
const open = simulate(false),
  wall = simulate(true);
if (
  wall.transmission > 1e-7 ||
  open.transmission < 0.004 ||
  open.arrival <= 0 ||
  Math.max(open.residue, wall.residue) > 0.02 ||
  Math.max(open.maxVolumeDrift, wall.maxVolumeDrift) > 1e-4
)
  throw Error('Propagation, barrier, decay or conservation check failed');
function fade(hz) {
  const state = shoreWaves({ width, height, depth: new Float32Array(n).fill(1), cell, halfLife: 0.5 });
  state.foam.fill(1);
  for (let i = 0; i < hz; i++) state.step(1 / hz);
  return state.foam[0];
}
const slow = fade(36),
  fast = fade(72);
if (Math.abs(slow - 0.25) > 1e-5 || Math.abs(fast - 0.25) > 1e-5)
  throw Error('Decay depends on the frame rate');
console.log(JSON.stringify({ open, wall, slow, fast }, null, 2));
