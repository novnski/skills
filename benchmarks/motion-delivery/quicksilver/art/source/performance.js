"use strict";
(() => {
  const clamp = (v, l, h) => Math.max(l, Math.min(h, v));
  const smooth = (t) => {
    t = clamp(t, 0, 1);
    return t * t * (3 - 2 * t);
  };
  const pitches = [36, 39, 41, 43, 46, 48];
  const tune = (lane, x) => pitches[lane] + (x > 2.1 ? 7 : x < -2.1 ? -5 : 0);

  // Each take contains a finger path in pool coordinates. The final sideways
  // velocity survives release. Travel along the wire steers the falling metal.
  const gestures = [
    [0.07, 0.31, -0.72, 0, -0.25, 0.08, 0.55, "lean"],
    [0.45, 0.6, 0.61, 3, 0.2, -0.08, 0.46, "flick"],
    [0.78, 1.14, -0.21, 1, -0.67, 0.14, 0.74, "lean"],
    [1.34, 1.55, 1.58, 4, 0.37, 0.18, 0.58, "flick"],
    [1.64, 2.28, 0.21, 3, 1.49, 0.53, 0.86, "flick"],
    [3.24, 3.41, 1.12, 5, 0.28, -0.13, 0.53, "lean"],
    [3.57, 3.72, -0.8, 2, -0.43, 0.12, 0.58, "flick"],
    [3.88, 4.54, -1.02, 0, -1.51, -0.38, 0.82, "lean"],
    [4.97, 5.13, 1.44, 4, 0.25, 0.04, 0.48, "flick"],
    [5.24, 5.4, 0.52, 2, -0.36, 0.13, 0.62, "flick"],
    [5.56, 5.75, -0.15, 0, -0.49, -0.12, 0.64, "lean"],
    [5.95, 6.94, -0.33, 1, -2.02, -0.46, 1, "draw"],
    [6.38, 7.15, 0.46, 4, 1.74, 0.73, 0.94, "flick"],
    [8.11, 8.3, 1.62, 4, 0.3, 0.05, 0.46, "lean"],
    [8.53, 8.84, -2.52, 0, -0.63, 0.1, 0.83, "lean"],
  ];
  function finger(e, t) {
    const u = clamp((t - e.down) / (e.up - e.down), 0, 1);
    const bendShape =
      e.path === "flick"
        ? 0.16 * smooth(u / 0.5) + 0.84 * u ** 3
        : e.path === "draw"
          ? 0.68 * smooth(u / 0.67) + 0.32 * smooth((u - 0.76) / 0.24)
          : smooth(u);
    const x = e.startX + e.sweep * (0.25 * u + 0.75 * smooth(u));
    return {
      x,
      y: Silver.center(x, e.lane),
      lane: e.lane,
      bend: e.bend * bendShape,
      force: e.force,
      travel: x - e.startX,
      down: e.down,
      seed: e.seed,
    };
  }
  function strike(h, velocity) {
    const bend = Math.abs(h.bend),
      speed = clamp(Math.abs(velocity) / 7, 0, 1);
    const power =
      smooth((bend - 0.6) / 1.34) * (0.76 + 0.14 * h.force + 0.18 * speed);
    const side =
      Math.abs(h.travel) > 0.26
        ? Math.sign(h.travel)
        : Math.sign(h.x + 0.28 * Math.sign(h.bend)) || 1;
    const cut = clamp(h.x, -0.99, 1.04);
    const flight =
      0.35 + 0.105 * Math.abs(3.1 * side - cut) + 0.052 * power - 0.038 * speed;
    const bankY = clamp(h.y * 0.67 + h.bend * 0.105, -0.65, 0.69);
    const wave = (Math.sign(h.bend) || 1) * Math.max(0.135, bend);
    return {
      ...h,
      velocity,
      side,
      cut,
      flight,
      bankY,
      power,
      wave,
      strength: clamp(
        0.24 + 0.38 * bend + 0.15 * h.force + 0.13 * speed,
        0.25,
        1.22,
      ),
    };
  }
  const score = gestures.map(
    ([down, up, startX, lane, bend, sweep, force, path], i) => {
      const e = {
        down,
        up,
        startX,
        lane,
        bend,
        sweep,
        force,
        path,
        seed: 101 + i,
      };
      const last = finger(e, up);
      e.hit = strike(last, (last.bend - finger(e, up - 0.025).bend) / 0.025);
      return e;
    },
  );
  function frame(t) {
    const held = [],
      rings = [];
    for (const e of score) {
      if (t < e.down) continue;
      if (t < e.up) held.push(finger(e, t));
      else if (t - e.up < 2.75) rings.push({ ...e.hit, age: t - e.up });
    }
    return { held, rings: rings.slice(-8) };
  }
  Object.assign(Silver, { clamp, smooth, tune, strike, score, finger, frame });
})();
