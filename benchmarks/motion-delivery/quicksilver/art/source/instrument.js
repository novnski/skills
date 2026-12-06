"use strict";
(() => {
  let canvas = document.querySelector("canvas");
  const capture = location.hash === "#capture";
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let painter = Silver.renderer(canvas, capture);
  if (!painter) {
    const replacement = canvas.cloneNode(false);
    canvas.replaceWith(replacement);
    canvas = replacement;
    painter = Silver.canvasRenderer(canvas);
  }
  const { clamp } = Silver;
  const held = new Map(),
    rings = [];
  const origin = performance.now(),
    now = () => (performance.now() - origin) / 1000;
  let sequence = 0,
    take = null,
    raf = 0,
    active = true,
    lastHit = null;
  let preview = location.hash === "#replay";
  const keyNames = ["KeyA", "KeyS", "KeyD", "KeyF", "KeyG", "KeyH"];
  function liveState(t) {
    return {
      held: [...held.values()],
      rings: rings.map((h) => ({ ...h, age: t - h.time })),
    };
  }
  function reset() {
    held.clear();
    rings.length = 0;
    lastHit = null;
    take = null;
    preview = false;
    Silver.audio.quiet();
    Silver.audio.stopTake();
  }
  function playScore() {
    reset();
    Silver.audio.unlock();
    take = Silver.audio.playTake();
  }
  function nearest(x, y) {
    let best = 0;
    for (let i = 1; i < 6; i++)
      if (
        Math.abs(Silver.center(x, i) - y) < Math.abs(Silver.center(x, best) - y)
      )
        best = i;
    return best;
  }
  function start(id, x, lane, force) {
    if (take !== null || preview) reset();
    Silver.audio.unlock();
    const down = now();
    const h = {
      x,
      y: Silver.center(x, lane),
      lane,
      force,
      baseX: x,
      bend: 0,
      travel: 0,
      velocity: 0,
      last: down,
      down,
      seed: ++sequence,
    };
    held.set(id, h);
    Silver.audio.touch(h);
    return h;
  }
  function steer(h, x, bend, t) {
    const dt = Math.max(0.003, t - h.last);
    const old = h.bend;
    h.x = clamp(x, -4.3, 4.3);
    h.y = Silver.center(h.x, h.lane);
    h.travel = h.x - h.baseX;
    h.bend = clamp(bend, -2.09, 2.09);
    const mix = 1 - Math.exp(-dt * 46);
    h.velocity =
      h.velocity * (1 - mix) + mix * clamp((h.bend - old) / dt, -16, 16);
    h.last = t;
    Silver.audio.tension(h);
  }
  function keyPull(h, t) {
    const u = t - h.down,
      sign = h.lane % 2 ? 1 : -1;
    steer(
      h,
      h.baseX + sign * 0.38 * Silver.smooth(u / 0.85),
      sign * (0.18 + 1.86 * (1 - Math.exp(-1.8 * u))),
      t,
    );
  }
  function finish(id) {
    const h = held.get(id);
    if (!h) return;
    const t = now();
    if (h.keyboard) keyPull(h, t);
    held.delete(id);
    lastHit = Silver.strike(
      h,
      h.velocity * Math.exp(-Math.max(0, t - h.last - 0.016) * 14),
    );
    rings.push({ ...lastHit, time: t });
    if (rings.length > 8) rings.shift();
    Silver.audio.release(lastHit);
  }
  function cancel(id) {
    const h = held.get(id);
    if (h) {
      Silver.audio.muteTouch(h);
      held.delete(id);
    }
  }
  function position(e) {
    const r = canvas.getBoundingClientRect();
    return Silver.point(
      (e.clientX - r.left) / r.width,
      (e.clientY - r.top) / r.height,
      painter.view(),
    );
  }
  function move(e) {
    const h = held.get(e.pointerId);
    if (!h) return;
    const [x, y] = position(e),
      nextX = h.baseX + (x - h.origin[0]) * 0.84,
      bend = y - h.origin[1];
    if (
      Math.abs(clamp(bend, -2.09, 2.09) - h.bend) +
        Math.abs(clamp(nextX, -4.3, 4.3) - h.x) <
      0.0002
    )
      return;
    if (e.pressure > 0) h.force = clamp(0.5 + 0.5 * e.pressure, 0.5, 1);
    steer(h, nextX, bend, now());
  }
  canvas.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    canvas.focus({ preventScroll: true });
    canvas.setPointerCapture(e.pointerId);
    if (preview) {
      playScore();
      return;
    }
    const [px, py] = position(e),
      x = clamp(px, -4.25, 4.25);
    const h = start(
      e.pointerId,
      x,
      nearest(x, py),
      clamp(0.5 + 0.5 * e.pressure, 0.5, 1),
    );
    h.origin = [px, py];
  });
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerup", (e) => {
    move(e);
    finish(e.pointerId);
  });
  canvas.addEventListener("pointercancel", (e) => cancel(e.pointerId));
  canvas.addEventListener("lostpointercapture", (e) => cancel(e.pointerId));
  canvas.addEventListener("contextmenu", (e) => e.preventDefault());
  window.addEventListener("keydown", (e) => {
    if (e.altKey || e.metaKey || e.ctrlKey) return;
    if (e.code === "Escape") {
      reset();
      return;
    }
    if (e.code === "KeyR" || (preview && ["Space", "Enter"].includes(e.code))) {
      e.preventDefault();
      if (e.repeat) return;
      playScore();
      return;
    }
    let lane = keyNames.indexOf(e.code);
    if (e.code === "Space") lane = 0;
    if (lane < 0) return;
    e.preventDefault();
    if (e.repeat || held.has(e.code)) return;
    const x = e.shiftKey ? 2.5 : (lane - 2.5) * 0.21;
    const h = start(e.code, x, lane, 0.8);
    h.keyboard = true;
  });
  window.addEventListener("keyup", (e) => finish(e.code));
  function tick() {
    raf = 0;
    if (!active) return;
    const t = now();
    while (rings.length && t - rings[0].time > 2.75) rings.shift();
    for (const h of held.values()) if (h.keyboard) keyPull(h, t);
    if (take !== null) {
      const at = Math.max(0, Silver.audio.clock() - take);
      if (at >= 10) take = null;
      else painter.draw(at, Silver.frame(at), reduced.matches);
    }
    if (preview) painter.draw(t % 10, Silver.frame(t % 10), reduced.matches);
    else if (take === null) painter.draw(t, liveState(t), reduced.matches);
    if (!capture) raf = requestAnimationFrame(tick);
  }
  function suspend() {
    active = false;
    cancelAnimationFrame(raf);
    raf = 0;
    reset();
  }
  function wake() {
    active = true;
    if (!raf && !capture) raf = requestAnimationFrame(tick);
  }
  window.addEventListener("blur", () => {
    if (!capture) reset();
  });
  document.addEventListener("visibilitychange", () =>
    document.hidden ? suspend() : wake(),
  );
  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    suspend();
  });
  canvas.addEventListener("webglcontextrestored", () => {
    painter = Silver.renderer(canvas, capture);
    wake();
  });
  tick();
  Silver.captureFrame = (f) => painter.draw(f / 60, Silver.frame(f / 60));
  Silver.status = () => ({
    audio: Silver.audio.state(),
    held: held.size,
    rings: rings.length,
    lastHit: lastHit && {
      side: lastHit.side,
      power: lastHit.power,
      velocity: lastHit.velocity,
      lane: lastHit.lane,
      bend: lastHit.bend,
      wave: lastHit.wave,
    },
    surface: {
      beads: painter.response()?.orbs.length || 0,
      crowns: painter.response()?.crowns.length || 0,
      opening: Math.max(
        0,
        ...(painter.response()?.necks || []).map((n) => n[1] * n[3]),
      ),
    },
    take: take !== null,
    view: painter.view(),
    width: canvas.clientWidth,
    height: canvas.clientHeight,
  });
})();
