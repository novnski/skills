// Run with Node.js to compare direct light and color transfer through a slot.
import { estimateDaylight } from "./daylight.mjs";

// The wall starts at x=0 and the ground at y=0. The slot opens onto sky.
function courtyard(open, ground) {
  return ([x, y, z], [dx, dy, dz]) => {
    const wall = dx < 0 ? -x / dx : Infinity;
    const floor = dy < 0 ? -y / dy : Infinity;
    if (wall < floor) {
      const h = y + dy * wall, s = z + dz * wall;
      if (open && h > 0.8 && h < 1.8 && Math.abs(s) < 0.7) return null;
      return { point: [0, h, s], normal: [1, 0, 0], albedo: [0.6, 0.6, 0.6] };
    }
    if (floor === Infinity) return null;
    return { point: [x + dx * floor, 0, z + dz * floor], normal: [0, 1, 0], albedo: ground };
  };
}

const ground = [0.1, 0.55, 0.1];
const settings = {
  toSun: [-1, 1, 0], sun: [10, 10, 10], sky: [0.1, 0.1, 0.1],
  samples: 16384, bounces: 2, seed: 42
};
for (const open of [true, false]) {
  const trace = courtyard(open, ground);
  for (const [name, point, normal] of [
    ["patch", [1.3, 0, 0], [0, 1, 0]],
    ["shadow", [0.4, 0, 0], [0, 1, 0]],
    ["wall", [0, 0.45, 0], [1, 0, 0]]
  ]) {
    const layers = estimateDaylight({ ...settings, trace, point, normal });
    console.log(JSON.stringify({ open, name, ...layers }));
  }
}
