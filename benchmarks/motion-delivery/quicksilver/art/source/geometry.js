"use strict";
window.Silver = {};
(() => {
  // Six capillary bridges share one implicit surface with both reservoirs.
  // Cross sections are elliptical. Surface nets follow their common isosurface.
  const { sin, cos, exp, sqrt, min, max, abs, pow } = Math;
  const lanes = [-0.74, -0.47, -0.17, 0.12, 0.42, 0.73];
  function center(x, i) {
    const left = exp(-0.62 * (x + 2.8) ** 2),
      right = exp(-0.68 * (x - 2.8) ** 2);
    return (
      lanes[i] * (1 + 0.37 * left + 0.21 * right) +
      0.16 * sin(0.92 * x + 0.6) +
      (0.057 + 0.025 * sin(i * 1.1)) * cos(x * 1.26 + i * 0.78) -
      0.1 * left +
      0.14 * right
    );
  }
  function union(a, b, k) {
    const h = max(0, k - abs(a - b));
    return max(a, b) + (h * h) / (4 * k);
  }
  // x, y, major and minor radii, rotation, upper meniscus height.
  const pads = [
    [-3.08, -0.08, 1.36, 1.15, -0.32, 0.56],
    [-3.63, -0.62, 1.11, 0.72, -0.16, 0.47],
    [-3.23, 0.76, 0.88, 0.97, -0.57, 0.48],
    [-2.61, -0.94, 1.08, 0.6, 0.52, 0.42],
    [-2.09, 0.51, 1.31, 0.51, -0.39, 0.4],
    [-2.43, -0.28, 1.06, 0.73, 0.27, 0.43],
    [3.08, 0.11, 1.32, 0.99, 0.21, 0.5],
    [3.55, 0.74, 1.17, 0.78, 0.48, 0.48],
    [3.63, -0.41, 1.05, 0.61, 0.2, 0.39],
    [2.6, -0.69, 1.16, 0.53, -0.23, 0.43],
    [2.39, 0.61, 0.99, 0.57, 0.32, 0.36],
  ].map(([x, y, a, b, r, h]) => ({ x, y, a, b, c: cos(r), s: sin(r), h }));
  function reservoir(x, y) {
    let v = -50;
    for (const p of pads) {
      const dx = x - p.x,
        dy = y - p.y;
      const u = (dx * p.c + dy * p.s) / p.a,
        w = (-dx * p.s + dy * p.c) / p.b;
      const d = u * u + w * w;
      if (d < 3) v = union(v, p.h * p.h * (1 - pow(d, 1.5)), 0.118);
    }
    return v;
  }
  function makePool(coarse = false) {
    const fast = coarse === "live";
    const nx = fast ? 112 : coarse ? 140 : 243,
      ny = fast ? 135 : coarse ? 143 : 223,
      nz = fast ? 29 : coarse ? 34 : 53;
    const ox = -4.91,
      oy = -2.06,
      oz = -0.085;
    const dx = 9.922 / (nx - 1),
      dy = 4.107 / (ny - 1),
      dz = 1.04 / (nz - 1);
    const stride = nx * ny,
      size = stride * nz;
    const field = new Float32Array(size);
    for (let i = 0; i < nx; i++) {
      const x = ox + i * dx,
        waist = exp(-0.23 * x * x);
      const sections = lanes.map((_, j) => {
        const left = exp(-0.57 * (x + 2.91 - 0.21 * sin(1.8 * j)) ** 2);
        const right = exp(-0.49 * (x - 3.05 - 0.18 * cos(1.7 * j)) ** 2);
        const ry = 0.029 + 0.013 * cos(j * 1.51) + 0.49 * left + 0.43 * right;
        const rz = 0.043 + 0.015 * cos(j * 1.21) + 0.25 * left + 0.26 * right;
        return [center(x, j), ry, rz];
      });
      for (let j = 0; j < ny; j++) {
        const y = oy + dy * j;
        let h = reservoir(x, y);
        if (abs(x) < 4.45)
          for (const [cy, ry, rz] of sections) {
            const d = (y - cy) / ry;
            h = union(
              h,
              rz * rz * (1 - d * d) - max(0, abs(x) - 2.92) ** 2 * 0.55,
              0.00028 + 0.048 * (1 - waist) ** 3,
            );
          }
        const mid =
          0.17 +
          0.083 * waist +
          0.038 * sin(0.91 * x + 1.55 * y) +
          0.025 * sin(x * 2 - 0.74 * y);
        const bottom = max(0.37, min(1, 0.158 / sqrt(max(0.001, h))));
        for (let k = 0, idx = i + nx * j; k < nz; k++, idx += stride) {
          const z = oz + dz * k - mid;
          field[idx] = h - (z < 0 ? (z * z) / (bottom * bottom) : z * z);
        }
      }
    }
    const verts = [],
      tris = [],
      gradients = [],
      cells = new Int32Array(size);
    const corners = [
        0,
        1,
        nx,
        nx + 1,
        stride,
        stride + 1,
        stride + nx,
        stride + nx + 1,
      ],
      step = [1, nx, stride];
    for (let k = 0; k < nz - 1; k++)
      for (let j = 0; j < ny - 1; j++)
        for (let i = 0; i < nx - 1; i++) {
          const start = i + nx * j + stride * k,
            sign = field[start] > 0;
          let mixed = false;
          for (let a = 1; a < 8; a++)
            if (field[start + corners[a]] > 0 !== sign) {
              mixed = true;
              break;
            }
          if (!mixed) continue;
          let sx = 0,
            sy = 0,
            sz = 0,
            count = 0;
          for (let a = 0; a < 8; a++)
            for (let axis = 0; axis < 3; axis++) {
              if (a & (1 << axis)) continue;
              const v = field[start + corners[a]],
                w = field[start + corners[a] + step[axis]];
              if (v > 0 === w > 0) continue;
              const t = v / (v - w);
              sx += (a & 1) + (axis === 0 ? t : 0);
              sy += ((a >> 1) & 1) + (axis === 1 ? t : 0);
              sz += ((a >> 2) & 1) + (axis === 2 ? t : 0);
              count++;
            }
          const id = verts.length / 3;
          verts.push(
            ox + (i + sx / count) * dx,
            oy + (j + sy / count) * dy,
            oz + (k + sz / count) * dz,
          );
          // Trilinearly interpolate the gradient of the implicit volume. This
          // avoids the grid imprint of area-weighted triangle normals in chrome.
          const fx = sx / count,
            fy = sy / count,
            fz = sz / count;
          let gx = 0,
            gy = 0,
            gz = 0;
          for (let a = 0; a < 8; a++) {
            const idx = start + corners[a];
            const weight =
              (a & 1 ? fx : 1 - fx) *
              (a & 2 ? fy : 1 - fy) *
              (a & 4 ? fz : 1 - fz);
            gx += (weight * (field[idx - 1] - field[idx + 1])) / dx;
            gy += (weight * (field[idx - nx] - field[idx + nx])) / dy;
            gz += (weight * (field[idx - stride] - field[idx + stride])) / dz;
          }
          const l = Math.hypot(gx, gy, gz) || 1;
          gradients.push(gx / l, gy / l, gz / l);
          cells[start] = id;
          for (let axis = 0; axis < 3; axis++) {
            if (field[start + step[axis]] > 0 === sign) continue;
            const b = step[(axis + 1) % 3],
              c = step[(axis + 2) % 3];
            if (
              (axis !== 0 && i === 0) ||
              (axis !== 1 && j === 0) ||
              (axis !== 2 && k === 0)
            )
              continue;
            const ib = cells[start - b],
              ic = cells[start - c],
              ibc = cells[start - b - c];
            if (sign) tris.push(id, ib, ibc, id, ibc, ic);
            else tris.push(id, ibc, ib, id, ic, ibc);
          }
        }
    return {
      pos: new Float32Array(verts),
      normal: new Float32Array(gradients),
      index: new Uint32Array(tris),
    };
  }
  function mesh(verts, tris) {
    const pos = new Float32Array(verts),
      normal = new Float32Array(pos.length);
    for (let i = 0; i < tris.length; i += 3) {
      const a = 3 * tris[i],
        b = 3 * tris[i + 1],
        c = 3 * tris[i + 2];
      const dx = pos[b] - pos[a],
        dy = pos[b + 1] - pos[a + 1],
        dz = pos[b + 2] - pos[a + 2];
      const ex = pos[c] - pos[a],
        ey = pos[c + 1] - pos[a + 1],
        ez = pos[c + 2] - pos[a + 2];
      const n = [dy * ez - dz * ey, dz * ex - dx * ez, dx * ey - dy * ex];
      for (const k of [a, b, c])
        for (let t = 0; t < 3; t++) normal[k + t] += n[t];
    }
    for (let i = 0; i < normal.length; i += 3) {
      const l = Math.hypot(normal[i], normal[i + 1], normal[i + 2]) || 1;
      for (let t = 0; t < 3; t++) normal[i + t] /= l;
    }
    return { pos, normal, index: new Uint32Array(tris) };
  }
  const drops = [
    [-4.36, 1.47, 0.18],
    [-4.81, 1.68, 0.065],
    [-4.72, 1.19, 0.029],
    [-1.75, 1.81, 0.26],
    [-1.17, 1.96, 0.11],
    [-0.93, 2.02, 0.05],
    [-4.12, -1.52, 0.125],
    [-3.69, -1.85, 0.067],
    [-1.51, -1.75, 0.18],
    [-1.16, -1.64, 0.069],
    [1.03, -1.4, 0.052],
    [1.54, -1.75, 0.142],
    [1.87, -1.67, 0.07],
    [3.91, -1.26, 0.205],
    [4.39, -1.11, 0.088],
    [4.65, -0.91, 0.048],
    [1.84, 1.55, 0.104],
    [2.14, 1.77, 0.06],
    [4.64, 1.65, 0.12],
  ];
  function makeDroplets(coarse = false) {
    const v = [],
      t = [];
    drops.forEach(([x, y, r], j) => {
      const start = v.length / 3,
        lat = coarse ? 10 : 16,
        lon = coarse ? 17 : 28;
      for (let a = 0; a <= lat; a++)
        for (let b = 0; b <= lon; b++) {
          const theta = (Math.PI * a) / lat,
            phi = (2 * Math.PI * b) / lon;
          const d = 1 + 0.045 * cos(3 * phi + j) * sin(theta) ** 2,
            rad = r * sin(theta) * d;
          v.push(
            x + rad * cos(phi) * (1.13 + 0.15 * sin(j)),
            y + rad * sin(phi),
            0.025 + r * 0.61 * (1 + cos(theta)),
          );
        }
      for (let a = 0; a < lat; a++)
        for (let b = 0; b < lon; b++) {
          const q = start + a * (lon + 1) + b;
          t.push(q, q + lon + 1, q + 1, q + 1, q + lon + 1, q + lon + 2);
        }
    });
    return mesh(v, t);
  }
  // The bridge center line is carried with the mesh. It lets a strand neck
  // to a vanishing section while its neighbours keep their own thickness.
  function bridgeData(m) {
    const data = new Float32Array((m.pos.length / 3) * 4);
    for (let i = 0; i < m.pos.length; i += 3) {
      const x = m.pos[i],
        y = m.pos[i + 1],
        j = (i / 3) * 4;
      if (abs(x) > 2.23) {
        data[j] = -1;
        continue;
      }
      let lane = 0,
        cy = center(x, 0);
      for (let k = 1; k < 6; k++) {
        const test = center(x, k);
        if (abs(y - test) < abs(y - cy)) {
          lane = k;
          cy = test;
        }
      }
      data[j] = lane;
      data[j + 1] = cy;
      data[j + 2] = Silver.middle(x, cy);
      data[j + 3] = (center(x + 0.005, lane) - center(x - 0.005, lane)) / 0.01;
    }
    return data;
  }
  function makeSphere() {
    const pos = [],
      index = [],
      lat = 16,
      lon = 24;
    for (let i = 0; i <= lat; i++)
      for (let j = 0; j <= lon; j++) {
        const a = (Math.PI * i) / lat,
          b = (2 * Math.PI * j) / lon;
        pos.push(sin(a) * cos(b), sin(a) * sin(b), cos(a));
        if (i < lat && j < lon) {
          const k = i * (lon + 1) + j;
          index.push(k, k + lon + 1, k + 1, k + 1, k + lon + 1, k + lon + 2);
        }
      }
    return {
      pos: new Float32Array(pos),
      normal: new Float32Array(pos),
      index: new Uint32Array(index),
    };
  }
  function dropCenters(m) {
    const data = new Float32Array((m.pos.length / 3) * 4),
      perDrop = m.pos.length / 3 / drops.length;
    for (let i = 0; i < m.pos.length / 3; i++) {
      const [x, y, r] = drops[Math.floor(i / perDrop)];
      data.set([-2, x, y, r], 4 * i);
    }
    return data;
  }
  function orbAxes(orb) {
    const { axis, stretch, r } = orb,
      l = Math.hypot(...axis) || 1;
    const a = axis.map((n) => n / l),
      d = Math.hypot(a[0], a[1]) || 1;
    const b = [-a[1] / d, a[0] / d, 0],
      c = [-a[2] * b[1], a[2] * b[0], d];
    const narrow = r / sqrt(stretch);
    return [
      ...a.map((n) => n * r * stretch),
      ...b.map((n) => n * narrow),
      ...c.map((n) => n * narrow),
    ];
  }
  const bankSurface = (x, y) =>
    Silver.middle(x, y) + sqrt(max(0, reservoir(x, y)));
  Object.assign(Silver, {
    center,
    lanes,
    drops,
    makePool,
    makeDroplets,
    bridgeData,
    dropCenters,
    makeSphere,
    orbAxes,
    bankSurface,
  });
})();
