"use strict";
(() => {
  // Software relief renderer for devices with WebGL disabled. The two paths
  // share the surface, strip lights, score, input coordinates and instrument.
  function canvasRenderer(canvas) {
    const { sin, cos, exp, min, max, hypot, sqrt, floor, ceil } = Math;
    const ctx = canvas.getContext("2d", { alpha: false }),
      studio = Silver.studioMap();
    const meshes = [Silver.makePool(true), Silver.makeDroplets()].map(
      (m, i) => ({
        ...m,
        bridge: i ? Silver.dropCenters(m) : Silver.bridgeData(m),
        projected: new Float32Array(m.pos.length * 2),
      }),
    );
    const sphere = Silver.makeSphere();
    sphere.projected = new Float32Array(sphere.pos.length * 2);
    const fw = 122,
      fh = 72,
      field = new Float32Array(fw * fh * 4),
      banksMap = new Float32Array(field.length);
    let response;
    const rise = [0, 0];
    let width = 0,
      height = 0,
      v,
      img,
      background,
      depth,
      shadow,
      scratch,
      stamp = -10;
    function resize() {
      const w = canvas.clientWidth,
        h = canvas.clientHeight,
        ratio = min(1, 660 / max(w, h));
      const nx = max(1, Math.round(w * ratio)),
        ny = max(1, Math.round(h * ratio));
      if (nx === width && ny === height) return false;
      width = canvas.width = nx;
      height = canvas.height = ny;
      v = Silver.view(nx, ny);
      img = ctx.createImageData(nx, ny);
      background = new Uint8ClampedArray(img.data.length);
      depth = new Float32Array(nx * ny);
      shadow = new Float32Array(nx * ny);
      scratch = new Float32Array(nx * ny);
      let seed = 191929;
      for (let y = 0; y < ny; y++)
        for (let x = 0; x < nx; x++) {
          const [px, py] = Silver.point(
            (x + 0.5) / width,
            (y + 0.5) / height,
            v,
            0,
          );
          const light = exp(
            -((px + 2.5) ** 2 * 0.01 + (py - 2.5) ** 2 * 0.0144),
          );
          let roll = Silver.clamp((px - py * 0.8 + 7) / 13, 0, 1);
          roll = roll * roll * (3 - 2 * roll) * 0.78;
          seed = (1664525 * seed + 1013904223) >>> 0;
          const grit = 4 * (seed / 4294967296 - 0.5),
            i = 4 * (x + width * y);
          background.set(
            [
              179 - 83 * roll + 27 * light + grit,
              77 - 52 * roll + 18 * light + grit,
              49 - 29 * roll + 14 * light + grit,
              255,
            ],
            i,
          );
        }
      return true;
    }
    function buildField(t, state, amount) {
      const pulls = state.held.map((h) => [h.x, h.y, h.bend, h.force]);
      const rings = state.rings.map((h) => [h.x, h.y, h.age, h.wave]);
      Silver.bankMap(response.crowns, fw, fh, banksMap);
      for (let j = 0; j < fh; j++)
        for (let i = 0; i < fw; i++) {
          const x = ((i + 0.5) / fw - 0.5) * 11,
            y = ((j + 0.5) / fh - 0.5) * 5.4;
          const banks = Silver.clamp((Math.abs(x) - 0.9) / 2, 0, 1),
            drift = t * 0.54;
          let z =
              banks *
              (0.036 *
                sin(
                  2.1 * x + 2.7 * y + 0.85 * sin(1.17 * x - 1.5 * y) + drift,
                ) +
                0.028 * cos(6 * y - 1.4 * x - 0.66 * drift)),
            w = 0.027 * sin(1.5 * x + 1.3 * y + drift);
          for (const h of pulls) {
            const dx = x - h[0],
              dy = y - h[1],
              r = dx * dx + dy * dy;
            w +=
              amount *
              h[2] *
              exp(-0.26 * dx * dx - 0.72 * dy * dy) *
              (0.45 + 0.55 * exp(-9 * dy * dy));
            z +=
              amount *
                exp(-0.83 * dx * dx - 2.2 * dy * dy) *
                (0.24 * Math.abs(h[2]) - 0.095 * h[3]) +
              amount * 0.056 * h[3] * cos(9 * sqrt(r)) * exp(-1.4 * r);
          }
          for (const r of rings) {
            const dx = x - r[0],
              dy = y - r[1],
              at = r[2],
              s = r[3] * amount;
            const front = hypot(0.78 * dx, dy) - 4.1 * at,
              packet = exp(-front * front * 1.26 - 0.85 * at);
            w +=
              s *
              exp(-0.27 * dx * dx - 0.85 * dy * dy - 4.1 * at) *
              (0.45 + 0.55 * exp(-9 * dy * dy)) *
              cos(23 * at);
            w +=
              s *
              0.25 *
              packet *
              sin(4.7 * front) *
              exp(-0.61 * Math.abs(dy)) *
              (1 - 0.7 * banks) *
              min(1, at * 8);
            z +=
              s * 0.128 * packet * sin(5.4 * front) * min(1, at * 13) +
              Math.abs(s) *
                0.205 *
                exp(-0.27 * dx * dx - 0.85 * dy * dy) *
                cos(18 * at) *
                exp(-4.4 * at);
          }
          const k = 4 * (j * fw + i);
          field[k] = banksMap[k];
          field[k + 1] = w + banksMap[k + 1];
          field[k + 2] = z;
          field[k + 3] = banksMap[k + 2];
        }
    }
    function section(x, n) {
      const d = Math.abs(x - n[0]),
        edge = d - n[1];
      const cap =
        sqrt(Silver.smooth((edge + 0.025) / 0.145)) *
        (1 + 0.95 * exp(-105 * (edge - 0.12) ** 2));
      return (1 - n[2] * exp(-5 * d * d)) * (1 + (cap - 1) * n[3]);
    }
    function lookup(x, y, z) {
      const u = Math.atan2(y, x) / (2 * Math.PI) + 0.5,
        v =
          Math.asin(Silver.clamp(z / (hypot(x, y, z) || 1), -1, 1)) / Math.PI +
          0.5;
      return (
        4 *
        (min(studio.w - 1, floor(u * studio.w)) +
          studio.w * min(studio.h - 1, floor(v * studio.h)))
      );
    }
    function project(m, orb) {
      const az = v.az,
        scale = width * v.lens[0] * 0.5;
      const ex = -az[1] * 0.568,
        ey = -az[0] * 0.568,
        ez = 0.823;
      const axes = orb ? Silver.orbAxes(orb) : null;
      const lengthSquared = orb
        ? [0, 3, 6].map(
            (i) => axes[i] ** 2 + axes[i + 1] ** 2 + axes[i + 2] ** 2,
          )
        : null;
      const d = new Float32Array(4),
        dx = new Float32Array(4),
        dy = new Float32Array(4);
      for (let i = 0; i < m.pos.length; i += 3) {
        const px = m.pos[i],
          y = m.pos[i + 1],
          z = m.pos[i + 2];
        let x = px,
          py = y,
          pz = z,
          nx = m.normal[i],
          ny = m.normal[i + 1],
          nz = m.normal[i + 2];
        if (orb) {
          x = orb.p[0] + axes[0] * px + axes[3] * y + axes[6] * z;
          py = orb.p[1] + axes[1] * px + axes[4] * y + axes[7] * z;
          pz = orb.p[2] + axes[2] * px + axes[5] * y + axes[8] * z;
          const a = px / lengthSquared[0],
            b = y / lengthSquared[1],
            c = z / lengthSquared[2];
          nx = axes[0] * a + axes[3] * b + axes[6] * c;
          ny = axes[1] * a + axes[4] * b + axes[7] * c;
          nz = axes[2] * a + axes[5] * b + axes[8] * c;
        } else {
          const bridge = (i / 3) * 4,
            lane = m.bridge[bridge];
          const lock =
            lane < 0 ? 0 : 1 - Silver.smooth((Math.abs(x) - 1.02) / 0.82);
          const sampleY =
            lane === -2
              ? m.bridge[bridge + 2]
              : y + lock * (m.bridge[bridge + 1] - y);
          const sampleX = lane === -2 ? m.bridge[bridge + 1] : x;
          const fx = Silver.clamp(
              (sampleX / 11 + 0.5) * fw - 0.5,
              0,
              fw - 1.001,
            ),
            fy = Silver.clamp((sampleY / 5.4 + 0.5) * fh - 0.5, 0, fh - 1.001);
          const ix = floor(fx),
            iy = floor(fy),
            u = fx - ix,
            b = fy - iy;
          const k = 4 * (ix + iy * fw),
            next = k + 4 * fw;
          for (let j = 0; j < 4; j++) {
            const low = field[k + j] * (1 - u) + field[k + 4 + j] * u;
            const high = field[next + j] * (1 - u) + field[next + 4 + j] * u;
            d[j] = low * (1 - b) + high * b;
            dy[j] = ((high - low) * fh) / 5.4;
            dx[j] =
              (((field[k + 4 + j] - field[k + j]) * (1 - b) +
                (field[next + 4 + j] - field[next + j]) * b) *
                fw) /
              11;
            dx[j] += dy[j] * lock * m.bridge[bridge + 3];
            dy[j] *= 1 - lock;
          }
          if (lane === -2) {
            x += d[0] * 0.45;
            py += d[1] * 0.52;
            pz += max(-0.012, d[2] * 0.54 + d[3] * 0.22);
          } else {
            const skin = 0.16 + 0.84 * Silver.smooth((z - 0.075) / 0.435),
              q = Silver.clamp((z - 0.075) / 0.435, 0, 1);
            let xY = dx[1],
              xZ = dx[2] + dx[3] * skin,
              yY = 1 + dy[1],
              zZ = 1 + (d[3] * 6 * q * (1 - q) * 0.84) / 0.435;
            const n = lane >= 0 ? response.necks[lane] : null;
            if (n && n[2] + n[3] > 0.0001) {
              const k = section(x, n),
                dk = (section(x + 0.008, n) - section(x - 0.008, n)) / 0.016;
              const ry = y - m.bridge[bridge + 1],
                rz = z - m.bridge[bridge + 2];
              py += (k - 1) * ry;
              pz += (k - 1) * rz;
              yY += k - 1;
              zZ += k - 1;
              xY += dk * ry + (1 - k) * m.bridge[bridge + 3];
              xZ += dk * rz + (1 - k) * 0.04;
            }
            const xX = 1 + dx[0],
              yX = dy[0],
              yZ = dy[2] + dy[3] * skin;
            const nX = nx * yY * zZ - ny * xY * zZ + nz * (xY * yZ - xZ * yY);
            const nY = -nx * yX * zZ + ny * xX * zZ + nz * (xZ * yX - xX * yZ);
            nz *= xX * yY - xY * yX;
            nx = nX;
            ny = nY;
            x += d[0];
            py += d[1];
            pz = max(0.009, pz + d[2] + d[3] * skin);
          }
        }
        const dot =
          (2 * (ex * nx + ey * ny + ez * nz)) /
          (nx * nx + ny * ny + nz * nz || 1);
        const rx = dot * nx - ex + 0.053 * x,
          ry = dot * ny - ey + 0.053 * py,
          rz = dot * nz - ez + 0.021 * pz;
        const idx = lookup(rx, ry, rz),
          bank = rise[x < 0 ? 0 : 1];
        let other = idx,
          mix = 0;
        if (bank > 0.001 && rz < 0) {
          const len = hypot(nx, ny, nz) || 1;
          other = lookup(
            rx + (0.24 * ny) / len,
            ry + (0.24 * nx) / len,
            -rz * 0.9 - 0.1,
          );
          mix =
            Silver.smooth((Math.abs(x) - 1.55) / 0.95) *
            Silver.smooth(-rz / 0.46) *
            min(1, bank * 2) *
            0.83;
        }
        const xx = az[0] * x - az[1] * py,
          yy = az[1] * x + az[0] * py;
        const q = i * 2,
          a = m.projected;
        a[q] = width * 0.5 + xx * scale;
        a[q + 1] = height * 0.5 - (yy * 0.823 + pz * 0.568 - 0.12) * scale;
        a[q + 2] = pz * 0.823 - yy * 0.568;
        const occ = 0.83 + 0.17 * min(1, pz / 0.45);
        for (let c = 0; c < 3; c++)
          a[q + 3 + c] =
            (studio.a[idx + c] * (1 - mix) + studio.a[other + c] * 0.87 * mix) *
            occ;
      }
    }
    function raster(m) {
      const idx = m.index,
        a = m.projected,
        data = img.data;
      for (let i = 0; i < idx.length; i += 3) {
        const j = 6 * idx[i],
          k = 6 * idx[i + 1],
          l = 6 * idx[i + 2];
        const x = a[j],
          y = a[j + 1],
          bx = a[k] - x,
          by = a[k + 1] - y,
          cx = a[l] - x,
          cy = a[l + 1] - y,
          det = bx * cy - cx * by;
        if (det >= -0.0001) continue;
        const x0 = max(0, ceil(x + min(0, bx, cx))),
          x1 = min(width - 1, floor(x + max(0, bx, cx)));
        const y0 = max(0, ceil(y + min(0, by, cy))),
          y1 = min(height - 1, floor(y + max(0, by, cy)));
        for (let py = y0; py <= y1; py++)
          for (let px = x0; px <= x1; px++) {
            const u = ((px - x) * cy - (py - y) * cx) / det,
              v = (bx * (py - y) - by * (px - x)) / det,
              w = 1 - u - v;
            if (min(u, v, w) < 0) continue;
            const s = py * width + px,
              z = w * a[j + 2] + u * a[k + 2] + v * a[l + 2];
            if (z < depth[s]) continue;
            depth[s] = z;
            for (let c = 0; c < 3; c++)
              data[4 * s + c] =
                w * a[j + 3 + c] + u * a[k + 3 + c] + v * a[l + 3 + c];
          }
      }
    }
    function draw(t, state, reduced) {
      if (!resize() && t >= stamp && t - stamp < 0.038) return;
      stamp = t;
      response = Silver.motion(state, reduced);
      rise.fill(0);
      for (const c of response.crowns) rise[c.side < 0 ? 0 : 1] += c.strength;
      buildField(reduced ? 0 : t, state, reduced ? 0.34 : 1);
      img.data.set(background);
      depth.fill(-1e6);
      for (const m of meshes) {
        project(m);
        raster(m);
      }
      for (const orb of response.orbs)
        if (orb.r > 0.001) {
          project(sphere, orb);
          raster(sphere);
        }
      // Reproject the visible surface onto the receiver, using its true depth.
      shadow.fill(0);
      const scale = width * v.lens[0] * 0.5,
        az = v.az;
      for (let y = 0; y < height; y++)
        for (let x = 0; x < width; x++) {
          const idx = y * width + x;
          if (depth[idx] < -1e5) continue;
          const z =
            0.568 * ((height * 0.5 - y) / scale + 0.12) + 0.823 * depth[idx];
          const sx = Math.round(x + (0.51 * az[0] + 0.59 * az[1]) * scale * z);
          const sy = Math.round(
            y + (0.568 - 0.823 * (0.51 * az[1] - 0.59 * az[0])) * scale * z,
          );
          if (sx >= 0 && sx < width && sy >= 0 && sy < height)
            shadow[sy * width + sx] = 1;
        }
      const radius = max(1, Math.round(width * 0.0035)),
        inv = 1 / (2 * radius + 1);
      for (let y = 0; y < height; y++) {
        const row = y * width;
        let sum = 0;
        for (let x = -radius; x < width; x++) {
          if (x + radius < width) sum += shadow[row + x + radius];
          if (x - radius - 1 >= 0) sum -= shadow[row + x - radius - 1];
          if (x >= 0) scratch[row + x] = sum * inv;
        }
      }
      for (let x = 0; x < width; x++) {
        let sum = 0;
        for (let y = -radius; y < height; y++) {
          if (y + radius < height) sum += scratch[(y + radius) * width + x];
          if (y - radius - 1 >= 0) sum -= scratch[(y - radius - 1) * width + x];
          const idx = y * width + x;
          if (y < 0 || depth[idx] > -1e5) continue;
          const shade = 1 - 0.58 * sum * inv;
          for (let c = 0; c < 3; c++) img.data[4 * idx + c] *= shade;
        }
      }
      ctx.putImageData(img, 0, 0);
    }
    return {
      draw,
      view: () => v || Silver.view(canvas.clientWidth, canvas.clientHeight),
      response: () => response,
    };
  }
  Silver.canvasRenderer = canvasRenderer;
})();
