"use strict";
(() => {
  const { sin, cos, exp, abs, min, max, PI, hypot } = Math;
  const { clamp, smooth } = Silver;
  function middle(x, y) {
    return (
      0.17 +
      0.083 * exp(-0.23 * x * x) +
      0.038 * sin(0.91 * x + 1.55 * y) +
      0.025 * sin(2 * x - 0.74 * y)
    );
  }
  const beadRadii = [0.157, 0.1, 0.072, 0.047, 0.034, 0.025];
  function beadCount(h) {
    return Math.min(beadRadii.length, 1 + Math.floor(4.8 * h.power));
  }
  function arrival(h, j) {
    return h.flight + j * (0.036 + 0.013 * (1 - h.power));
  }
  function farArrival(h) {
    return 0.11 + abs(h.x + h.side * 2.72) * 0.064;
  }
  function throat(h) {
    const x = clamp(h.x, -0.99, 1.04),
      y = Silver.center(x, h.lane);
    const dx = x - h.x,
      dy = y - h.y;
    const contact = exp(-0.83 * dx * dx - 2.2 * dy * dy);
    return [
      x,
      y +
        h.bend *
          exp(-0.26 * dx * dx - 0.72 * dy * dy) *
          (0.45 + 0.55 * exp(-9 * dy * dy)),
      middle(x, y) +
        contact * (0.24 * abs(h.bend) - 0.095 * h.force) +
        0.056 *
          h.force *
          cos(9 * hypot(dx, dy)) *
          exp(-1.4 * (dx * dx + dy * dy)),
    ];
  }
  function beadPath(h, j, u) {
    const origin = throat(h),
      fan = j === 0 ? 0 : sin(j * 2.4 + 0.47 * h.lane);
    const destX = h.side * (3.02 + 0.16 * cos(h.lane) + 0.38 * fan);
    const destY = h.bankY + 0.39 * fan;
    const arc = 4 * u * (1 - u),
      travel = u * (1.18 - 0.18 * u);
    return [
      origin[0] +
        (destX - origin[0]) * travel +
        clamp(h.travel, -1, 1) * 0.57 * arc,
      origin[1] + (destY - origin[1]) * u + arc * (-h.bend * 0.45 + fan * 0.29),
      origin[2] * (1 - u) +
        0.5 * u +
        arc * (0.45 + 0.91 * h.power + 0.25 * fan),
    ];
  }
  function crown(h, side, at, amplitude) {
    if (at <= 0 || at > 1.38 || amplitude < 0.01) return null;
    const near = side === h.side;
    const spread = smooth(at / 0.48);
    const envelope = (1 - exp(-at * 21)) * exp(-max(0, at - 0.115) * 4.15);
    const shape = side * (h.lane * 0.39 + h.travel * 0.91) + h.bend * 0.72;
    return {
      x: side * (3.02 + 0.16 * cos(h.lane)),
      y: near ? h.bankY * 0.74 : -h.bankY * 0.27,
      at,
      side,
      phase: shape + 0.38 * spread * (Math.sign(h.bend) || 1),
      radius: 0.61 + 0.48 * spread,
      count: 5 + Math.round(clamp(h.lane * 0.38 + abs(h.bend) * 0.84, 0, 4)),
      bias: h.bend * 0.78 + side * 1.22,
      strength: amplitude * envelope,
      height:
        (side < 0 ? 1.93 : 1.13) *
        (0.92 + 0.13 * clamp(abs(h.velocity) / 7, 0, 1)),
      lean: clamp(h.travel * 0.55, -0.52, 0.52),
      spread,
      near,
    };
  }
  // A ring of liquid unfolds from the impact. The travelling phase shifts the
  // tall fingers outwards; the trough behind it becomes the returning meniscus.
  function bankAt(c, x, y, result) {
    const dx = (x - c.x) * 0.92,
      dy = (y - c.y) * 1.11;
    const rr = dx * dx + dy * dy;
    if (rr > 3.75) return;
    const radius = Math.sqrt(rr),
      theta = Math.atan2(dy, dx);
    const d = radius - c.radius;
    const phi =
      theta * c.count +
      c.phase +
      0.59 * sin(2 * theta + 0.75 * c.phase) -
      1.1 * d;
    const petals = (0.5 + 0.5 * cos(phi)) ** 2.4;
    const asym =
      0.79 + 0.26 * cos(theta - c.bias) + 0.14 * sin(3 * theta + 0.8 * c.phase);
    const rim = exp(-d * d * (6.2 + 2 * petals));
    const lip = rim * (0.23 + petals * asym);
    const height = c.strength * c.height * (lip - 0.21 * exp(-3.8 * rr));
    const stretch =
      c.strength * rim * (0.2 + 0.37 * petals) * (0.55 + 0.88 * c.spread);
    result[0] += stretch * dx + height * (0.14 * dx + c.lean * 0.29);
    result[1] +=
      stretch * dy + height * (0.19 * dy - 0.26 + 0.11 * sin(c.bias));
    result[2] += height;
  }
  const tipCount = (h) =>
    h.power > 0.43 ? Math.min(4, 1 + Math.floor(h.power * 3.4)) : 0;
  const tipLift = (j) => 0.1 + 0.024 * j;
  const tipFlight = (h, j) => 0.35 + 0.12 * h.power + 0.04 * j;
  function tipSurface(c, j, spread = 0) {
    const index = c.side < 0 ? j * 2 : j * 2 + 1;
    let theta = (2 * PI * index - c.phase) / c.count;
    for (let i = 0; i < 3; i++)
      theta =
        (2 * PI * index - c.phase - 0.59 * sin(2 * theta + 0.75 * c.phase)) /
        c.count;
    const r = c.radius + spread;
    const x = c.x + (r * cos(theta)) / 0.92,
      y = c.y + (r * sin(theta)) / 1.11;
    const z = Silver.bankSurface(x, y),
      d = [0, 0, 0];
    bankAt(c, x, y, d);
    return [
      x + d[0],
      y + d[1],
      z + d[2] * (0.16 + 0.84 * smooth((z - 0.075) / 0.435)),
    ];
  }
  function crestBeads(h, at, factor, orbs) {
    for (let j = 0; j < tipCount(h); j++) {
      const lift = tipLift(j),
        flight = tipFlight(h, j);
      if (at < 0.025 || at >= lift + flight) continue;
      const c = crown(h, h.side, Math.min(at, lift), 1.57 * h.power * factor);
      const p = tipSurface(c, j);
      const u = clamp((at - lift) / flight, 0, 1);
      const end = crown(h, h.side, lift + flight, 1.57 * h.power * factor);
      const target = tipSurface(end, j, -0.1 + 0.05 * j);
      const arc = 4 * u * (1 - u);
      p[0] += (target[0] - p[0]) * u + arc * (p[0] - c.x) * 0.18;
      p[1] += (target[1] - p[1]) * u + arc * ((p[1] - c.y) * 0.15 - 0.12);
      p[2] +=
        (target[2] - p[2]) * u + arc * (c.side < 0 ? 0.66 : 0.39) * factor;
      const r =
        (0.086 + 0.035 * cos(j * 2.5)) *
        h.power *
        factor *
        smooth((at - 0.025) / (0.055 + j * 0.011)) *
        (1 - smooth((u - 0.86) / 0.14));
      orbs.push({
        p,
        r,
        stretch: 1 + 0.25 * (1 - u),
        axis: [0.15 * (p[0] - c.x), 0.1 * (p[1] - c.y), 1],
      });
    }
  }
  function motion(state, reduced = false) {
    const necks = Array.from({ length: 6 }, () => [0, 0, 0, 0]);
    const orbs = [],
      crowns = [];
    const factor = reduced ? 0.32 : 1;
    function neck(lane, x, opening, thin, pinch) {
      if (thin + opening >= necks[lane][1] + necks[lane][2])
        necks[lane] = [x, opening, thin, pinch];
    }
    for (const h of state.held) {
      const load = smooth((abs(h.bend) - 0.52) / 1.32) * factor;
      if (!load) continue;
      const p = throat(h);
      if (reduced) {
        p[1] =
          Silver.center(p[0], h.lane) +
          (p[1] - Silver.center(p[0], h.lane)) * factor;
        p[2] = 0.28 + (p[2] - 0.28) * factor;
      }
      neck(h.lane, p[0], 0, load * 0.74, 0);
      orbs.push({
        p,
        r: (0.048 + 0.12 * smooth((abs(h.bend) - 0.52) / 1.32)) * load,
        stretch: 1.54,
        axis: [1, 0.27 * h.bend, 0.12],
      });
    }
    for (const h of state.rings) {
      const t = h.age,
        power = h.power * factor;
      if (power < 0.009) continue;
      const gap =
        smooth(t / 0.081) *
        (1 - smooth((t - h.flight * 0.53) / (0.34 + h.power * 0.11)));
      neck(
        h.lane,
        h.cut,
        (0.16 + 0.92 * h.power) * gap * factor,
        power * (0.73 * (1 - smooth(t / 0.92))),
        smooth(h.power / 0.35) *
          smooth(t / 0.035) *
          (1 - smooth((t - h.flight * 0.57) / 0.36)) *
          factor,
      );
      const count = beadCount(h);
      for (let j = 0; j < count; j++) {
        const delay = j * 0.018,
          duration = arrival(h, j) - delay,
          u = clamp((t - delay) / duration, 0, 1);
        if (t >= arrival(h, j) + 0.035) continue;
        const p = beadPath(h, j, u);
        const next = beadPath(h, j, min(1, u + 0.008)),
          prev = beadPath(h, j, max(0, u - 0.008));
        const base = beadRadii[j];
        const r =
          base *
          h.power *
          (j ? smooth((t - delay) / 0.045) : 1) *
          (1 - smooth((t - arrival(h, j) + 0.032) / 0.064)) *
          factor;
        if (reduced) {
          p[0] = h.cut + (p[0] - h.cut) * factor;
          p[1] = h.y + (p[1] - h.y) * factor;
          p[2] = 0.28 + (p[2] - 0.28) * factor;
        }
        orbs.push({
          p,
          r,
          stretch:
            1 +
            (0.5 + 0.24 * j) * sin(PI * u) ** 2 +
            0.32 * (1 - smooth(u / 0.2)),
          axis: next.map((v, i) => v - prev[i]),
        });
      }
      const near = crown(h, h.side, t - h.flight, power * 1.57);
      const far = crown(h, -h.side, t - farArrival(h), power * 0.68);
      if (near) crowns.push(near);
      if (far) crowns.push(far);
      if (!reduced) crestBeads(h, t - h.flight, factor, orbs);
    }
    return { necks, orbs, crowns };
  }
  function bankMap(crowns, w, h, data) {
    data.fill(0);
    const d = [0, 0, 0];
    for (const c of crowns) {
      const left = max(0, Math.floor(((c.x - 2.15) / 11 + 0.5) * w));
      const right = min(w - 1, Math.ceil(((c.x + 2.15) / 11 + 0.5) * w));
      const top = max(0, Math.floor(((c.y - 1.79) / 5.4 + 0.5) * h));
      const bottom = min(h - 1, Math.ceil(((c.y + 1.79) / 5.4 + 0.5) * h));
      for (let j = top; j <= bottom; j++)
        for (let i = left; i <= right; i++) {
          d[0] = d[1] = d[2] = 0;
          bankAt(c, ((i + 0.5) / w - 0.5) * 11, ((j + 0.5) / h - 0.5) * 5.4, d);
          const k = 4 * (j * w + i);
          data[k] += d[0];
          data[k + 1] += d[1];
          data[k + 2] += d[2];
        }
    }
  }
  Object.assign(Silver, {
    motion,
    bankMap,
    bankAt,
    middle,
    arrival,
    farArrival,
    beadCount,
    tipCount,
    tipLift,
    tipFlight,
  });
})();
