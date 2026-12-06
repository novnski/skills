"use strict";
(() => {
  function view(width, height) {
    // On portrait screens rotate the instrument into the long dimension.
    const ratio = width / height,
      angle = ratio < 1 ? 1.43 : 0.302;
    const sx = Math.max(
      Math.abs(Math.cos(angle)) * 4.92 + Math.sin(angle) * 1.62,
      2.55,
    );
    const sy = (Math.sin(angle) * 4.92 + Math.cos(angle) * 1.69) * 0.823 + 0.27;
    const half = Math.max(sx * 1.105, sy * ratio * 1.055);
    return {
      az: [Math.cos(angle), Math.sin(angle)],
      lens: [1 / half, ratio / half, 0, 0],
    };
  }
  function point(x, y, v, height = 0.29) {
    const xx = (2 * x - 1) / v.lens[0],
      yy = ((1 - 2 * y) / v.lens[1] + 0.12 - height * 0.568) / 0.823;
    return [v.az[0] * xx + v.az[1] * yy, -v.az[1] * xx + v.az[0] * yy];
  }
  function renderer(canvas, film) {
    const gl = canvas.getContext("webgl2", {
      alpha: false,
      antialias: true,
      depth: true,
      preserveDrawingBuffer: film,
      powerPreference: "low-power",
      desynchronized: false,
    });
    if (!gl || !gl.getExtension("EXT_color_buffer_float")) return null;
    const linearFloat = gl.getExtension("OES_texture_float_linear");
    const rendererInfo = gl.getExtension("WEBGL_debug_renderer_info");
    const software =
      !film &&
      rendererInfo &&
      /swiftshader|llvmpipe|software/i.test(
        gl.getParameter(rendererInfo.UNMASKED_RENDERER_WEBGL),
      );
    function compile(type, source) {
      const s = gl.createShader(type);
      gl.shaderSource(s, source);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS))
        throw Error(gl.getShaderInfoLog(s));
      return s;
    }
    function program(vs, fs) {
      const p = gl.createProgram();
      gl.attachShader(p, compile(gl.VERTEX_SHADER, vs));
      gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs));
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS))
        throw Error(gl.getProgramInfoLog(p));
      const locations = new Map();
      return {
        use: () => gl.useProgram(p),
        at: (name) => {
          if (!locations.has(name))
            locations.set(name, gl.getUniformLocation(p, name));
          return locations.get(name);
        },
      };
    }
    const s = Silver.shader;
    const field = program(s.quad, s.field),
      floor = program(s.quad, s.floor),
      body = program(s.vertex, s.metal),
      shadow = program(s.vertex, s.solid),
      blur = program(s.quad, s.blur);
    const screen = gl.createVertexArray();
    function texture(w, h, data, format = gl.RGBA8, repeat = false) {
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      const f = format === gl.RGBA32F && !linearFloat ? gl.NEAREST : gl.LINEAR;
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, f);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, f);
      for (const axis of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
        gl.texParameteri(
          gl.TEXTURE_2D,
          axis,
          repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE,
        );
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        format,
        w,
        h,
        0,
        gl.RGBA,
        format === gl.RGBA32F ? gl.FLOAT : gl.UNSIGNED_BYTE,
        data,
      );
      return t;
    }
    function target(w, h, format) {
      const tex = texture(w, h, null, format),
        fb = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(
        gl.FRAMEBUFFER,
        gl.COLOR_ATTACHMENT0,
        gl.TEXTURE_2D,
        tex,
        0,
      );
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE)
        throw Error("Render surface unavailable");
      return { tex, fb, w, h };
    }
    function upload(asset) {
      const t = texture(asset.w, asset.h, asset.a, gl.RGBA8, true);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(
        gl.TEXTURE_2D,
        gl.TEXTURE_MIN_FILTER,
        gl.LINEAR_MIPMAP_LINEAR,
      );
      return t;
    }
    const studio = upload(Silver.studioMap()),
      paper = upload(Silver.substrate());
    function uploadMesh(m, bridge) {
      const vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      [m.pos, m.normal].forEach((data, slot) => {
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
        gl.enableVertexAttribArray(slot);
        gl.vertexAttribPointer(slot, 3, gl.FLOAT, false, 0, 0);
      });
      if (bridge) {
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, bridge(m), gl.STATIC_DRAW);
        gl.enableVertexAttribArray(2);
        gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 0, 0);
      }
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.index, gl.STATIC_DRAW);
      return { vao, count: m.index.length };
    }
    const coarse = software
      ? "live"
      : !film && matchMedia("(pointer:coarse)").matches;
    const meshes = [
      uploadMesh(Silver.makePool(coarse), Silver.bridgeData),
      uploadMesh(Silver.makeDroplets(!!coarse), Silver.dropCenters),
    ];
    const sphere = uploadMesh(Silver.makeSphere());
    gl.vertexAttrib4f(2, -1, 0, 0, 0);
    const offsets = target(
      software ? 150 : 250,
      software ? 82 : 142,
      gl.RGBA32F,
    );
    const bankPixels = new Float32Array(offsets.w * offsets.h * 4);
    const bankMap = texture(offsets.w, offsets.h, bankPixels, gl.RGBA32F);
    let response,
      bankActive = false;
    const necks = new Float32Array(24);
    let maps = [],
      v,
      shadowTime = -20,
      fence = null,
      quietFrame = false;
    function resize() {
      const cssW = canvas.clientWidth,
        cssH = canvas.clientHeight;
      const dpr = film
        ? 1
        : Math.min(
            devicePixelRatio,
            1.65,
            (software ? 890 : 1450) / Math.max(cssW, cssH),
          );
      const width = Math.max(1, Math.round(cssW * dpr)),
        height = Math.max(1, Math.round(cssH * dpr));
      if (canvas.width === width && canvas.height === height && maps.length)
        return;
      canvas.width = width;
      canvas.height = height;
      v = view(width, height);
      for (const m of maps) {
        gl.deleteTexture(m.tex);
        gl.deleteFramebuffer(m.fb);
      }
      const shadowScale = software ? 0.23 : 0.56;
      shadowTime = -20;
      quietFrame = false;
      maps = Array.from({ length: 3 }, () =>
        target(
          Math.max(1, Math.ceil(width * shadowScale)),
          Math.max(1, Math.ceil(height * shadowScale)),
          gl.RGBA8,
        ),
      );
    }
    function setTarget(t) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, t?.fb ?? null);
      gl.viewport(0, 0, t?.w ?? canvas.width, t?.h ?? canvas.height);
    }
    function sampler(p, name, id, texture) {
      gl.activeTexture(gl.TEXTURE0 + id);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.uniform1i(p.at(name), id);
    }
    function panel() {
      gl.bindVertexArray(screen);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    function camera(p) {
      gl.uniform4fv(p.at("lens"), v.lens);
      gl.uniform2fv(p.at("azimuth"), v.az);
    }
    function drawMeshes(p, pass) {
      p.use();
      camera(p);
      gl.uniform1i(p.at("shadowPass"), pass);
      sampler(p, "displacement", 0, offsets.tex);
      if (pass === 0) {
        sampler(p, "studio", 1, studio);
        const rise = [0, 0];
        for (const c of response.crowns) rise[c.side < 0 ? 0 : 1] += c.strength;
        gl.uniform2fv(p.at("bankRise"), rise);
      }
      gl.uniform4fv(p.at("necks[0]"), necks);
      gl.uniform1i(p.at("freeBead"), 0);
      for (const m of meshes) {
        gl.bindVertexArray(m.vao);
        gl.drawElements(gl.TRIANGLES, m.count, gl.UNSIGNED_INT, 0);
      }
      gl.bindVertexArray(sphere.vao);
      gl.uniform1i(p.at("freeBead"), 1);
      for (const orb of response.orbs) {
        if (orb.r < 0.001) continue;
        gl.uniformMatrix3fv(p.at("beadAxes"), false, orb.axes);
        gl.uniform3fv(p.at("beadCenter"), orb.p);
        gl.drawElements(gl.TRIANGLES, sphere.count, gl.UNSIGNED_INT, 0);
      }
    }
    const held = new Float32Array(24),
      rings = new Float32Array(32);
    function draw(time, state, reduced = false) {
      // Keep the event loop available for sound and pointer events while a
      // slower graphics device completes its previous frame.
      if (fence) {
        if (gl.clientWaitSync(fence, 0, 0) === gl.TIMEOUT_EXPIRED) return;
        gl.deleteSync(fence);
        fence = null;
      }
      resize();
      const quiet = reduced && !state.held.length && !state.rings.length;
      if (quiet && quietFrame) return;
      quietFrame = quiet;
      response = Silver.motion(state, reduced);
      for (const orb of response.orbs) orb.axes = Silver.orbAxes(orb);
      response.necks.forEach((n, i) => necks.set(n, 4 * i));
      if (bankActive || response.crowns.length) {
        bankActive = !!response.crowns.length;
        Silver.bankMap(response.crowns, offsets.w, offsets.h, bankPixels);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, bankMap);
        gl.texSubImage2D(
          gl.TEXTURE_2D,
          0,
          0,
          0,
          offsets.w,
          offsets.h,
          gl.RGBA,
          gl.FLOAT,
          bankPixels,
        );
      }
      held.fill(0);
      rings.fill(0);
      for (let i = 0; i < 8; i++) rings[4 * i + 2] = -1;
      state.held
        .slice(-6)
        .forEach((e, i) => held.set([e.x, e.y, e.bend, e.force], 4 * i));
      state.rings
        .slice(-8)
        .forEach((e, i) => rings.set([e.x, e.y, e.age, e.wave], 4 * i));
      gl.disable(gl.DEPTH_TEST);
      gl.disable(gl.BLEND);
      setTarget(offsets);
      field.use();
      gl.uniform1f(field.at("time"), reduced ? 0 : time);
      gl.uniform1f(field.at("amount"), reduced ? 0.34 : 1);
      sampler(field, "bankMotion", 0, bankMap);
      gl.uniform4fv(field.at("held[0]"), held);
      gl.uniform4fv(field.at("rings[0]"), rings);
      panel();
      const shadowInterval =
        state.held.length || state.rings.length ? 0.026 : 0.24;
      if (
        !software ||
        time < shadowTime ||
        time - shadowTime > shadowInterval
      ) {
        shadowTime = time;
        setTarget(maps[0]);
        gl.clearColor(0, 0, 0, 1);
        gl.clear(gl.COLOR_BUFFER_BIT);
        drawMeshes(shadow, 1);
        blur.use();
        for (let i = 1; i <= 2; i++) {
          setTarget(maps[i]);
          sampler(blur, "source", 0, maps[i - 1].tex);
          const radius = 0.0047 / v.lens[0];
          gl.uniform2f(
            blur.at("axis"),
            i === 1 ? radius * v.lens[0] * 0.46 : 0,
            i === 2 ? radius * v.lens[1] * 0.46 : 0,
          );
          panel();
        }
      }
      setTarget(null);
      floor.use();
      camera(floor);
      sampler(floor, "shade", 0, maps[0].tex);
      sampler(floor, "penumbra", 1, maps[2].tex);
      sampler(floor, "tooth", 2, paper);
      panel();
      gl.enable(gl.DEPTH_TEST);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      drawMeshes(body, 0);
      if (!film) {
        fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
      }
    }
    return {
      draw,
      view: () => v || view(canvas.clientWidth, canvas.clientHeight),
      response: () => response,
    };
  }
  Object.assign(Silver, { renderer, view, point });
})();
