// Optional evidence for look.mjs. A change in pixels alone cannot tell whether a scene worked.
import { createReadStream } from "node:fs";
import { pipeline } from "node:stream/promises";

// A browser seeking into a local film should see the same bytes as on a range-capable host.
// Ignore unsupported multipart ranges and send the whole representation.
export async function sendAsset(req, res, file, size, type) {
  const headers = { "Content-Type": type, "Accept-Ranges": "bytes", "Content-Length": size };
  const range = req.method === "GET" && /^bytes=(\d*)-(\d*)$/i.exec(req.headers.range || "");
  let start = 0, end = size - 1, status = 200;
  if (range && (range[1] || range[2])) {
    start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
    if (range[1] && range[2]) end = Math.min(end, Number(range[2]));
    if (start > end) return res.writeHead(416, { "Content-Range": `bytes */${size}` }).end();
    status = 206;
    headers["Content-Range"] = `bytes ${start}-${end}/${size}`;
    headers["Content-Length"] = end - start + 1;
  }
  res.writeHead(status, headers);
  if (req.method === "HEAD" || !size) return res.end();
  // Seeking often cancels an earlier read. Close its stream without terminating the review.
  await pipeline(createReadStream(file, { start, end }), res).catch(() => res.destroy());
}

const noGL = `(() => {
  for (const proto of [HTMLCanvasElement.prototype, globalThis.OffscreenCanvas?.prototype]) {
    if (!proto) continue;
    const get = proto.getContext;
    proto.getContext = function(kind, ...args) {
      return /^(experimental-)?webgl2?$/i.test(kind) ? null : get.call(this, kind, ...args);
    };
  }
})()`;

// Match the same text in a fresh normal load, even if another scene has the same heading.
export const textKey = `el => {
  const path = [];
  for (let e = el; e && e !== document.body; e = e.parentElement) {
    let n = 1;
    for (let p = e.previousElementSibling; p; p = p.previousElementSibling)
      if (p.localName === e.localName) n++;
    path.push(e.localName + ":nth-of-type(" + n + ")");
  }
  return path.reverse().join(">") + " | " + el.textContent.trim().slice(0, 100);
}`;

const visibleText = `(() => [...document.querySelectorAll("body *")].filter(el => {
  if (![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) return false;
  const r = el.getBoundingClientRect();
  if (!r.width || !r.height || r.bottom <= 0 || r.right <= 0 || r.top >= innerHeight || r.left >= innerWidth) return false;
  if (getComputedStyle(el).visibility !== "visible") return false;
  let alpha = 1;
  for (let e = el; e; e = e.parentElement) alpha *= Number(getComputedStyle(e).opacity);
  return alpha >= 0.99;
}).map(${textKey}))()`;

const frameState = `(() => ({
  y: scrollY, height: document.documentElement.scrollHeight,
  overflow: document.documentElement.scrollWidth > innerWidth + 1,
  runningAnimations: document.getAnimations().filter(a => a.playState === "running").length,
  videos: [...document.querySelectorAll("video")].map(v => ({
    time: +v.currentTime.toFixed(3), ready: v.readyState, paused: v.paused, error: v.error?.code || null,
    decoded: v.getVideoPlaybackQuality?.().totalVideoFrames, dropped: v.getVideoPlaybackQuality?.().droppedVideoFrames
  })),
  canvases: [...document.querySelectorAll("canvas")].map(c => ({
    pixels: [c.width, c.height], css: [c.clientWidth, c.clientHeight]
  }))
}))()`;

function observations(events) {
  const files = new Map(), errors = new Set(), blocked = new Set(), failures = new Set();
  let bytes = 0;
  const completed = [];
  for (const { method, params: p } of events) {
    if (method === "Network.requestWillBeSent") {
      const u = new URL(p.request.url);
      files.set(p.requestId, u.protocol.startsWith("http") ? u.pathname.slice(-160) : u.protocol);
    }
    if (method === "Network.loadingFinished") {
      bytes += p.encodedDataLength || 0;
      completed.push({ path: files.get(p.requestId), bytes: p.encodedDataLength || 0 });
    }
    if (method === "Network.loadingFailed" && !p.canceled) {
      (p.blockedReason === "inspector" ? blocked : failures).add(files.get(p.requestId) || p.errorText);
    }
    if (method === "Network.responseReceived" && p.response.status >= 400)
      failures.add(p.response.status + " " + files.get(p.requestId));
    if (method === "Runtime.exceptionThrown")
      errors.add((p.exceptionDetails.exception?.description || p.exceptionDetails.text).slice(0, 240));
    if (method === "Runtime.consoleAPICalled" && p.type === "error")
      errors.add(p.args.map(a => a.value ?? a.description ?? "").join(" ").slice(0, 240));
  }
  return { bytes, largestRequests: completed.sort((a, b) => b.bytes - a.bytes).slice(0, 5), blocked: [...blocked], failures: [...failures], errors: [...errors] };
}

export async function reviewMotion({ views, cdp, evaluate, load, shot, events, sleep, say, block, widths }) {
  const runs = [];
  await cdp("Network.setCacheDisabled", { cacheDisabled: true });
  await cdp("Network.setBypassServiceWorker", { bypass: true });
  const samples = [...views.filter(([name]) => name !== "tablet"), ["short", 320, 568, 1, true]];
  for (const [viewport, width, height, scale, mobile] of samples) {
    await cdp("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: scale, mobile });
    await cdp("Emulation.setTouchEmulationEnabled", { enabled: mobile });
    for (const mode of viewport === "short" ? ["normal"] : ["normal", "reduced", "fallback"]) {
      const fallback = mode === "fallback", label = viewport + " " + mode;
      await cdp("Emulation.setEmulatedMedia", { features: [
        { name: "prefers-reduced-motion", value: mode === "reduced" ? "reduce" : "no-preference" }
      ] });
      let injection;
      if (fallback) {
        injection = await cdp("Page.addScriptToEvaluateOnNewDocument", { source: noGL });
        await cdp("Network.setBlockedURLs", { urls: ["*.mp4*", "*.webm*", "*.mov*", "*.glb*", "*.gltf*", ...block] });
      }
      await load();
      const reduced = await evaluate('matchMedia("(prefers-reduced-motion: reduce)").matches');
      if (reduced !== (mode === "reduced")) throw Error("Could not emulate motion preference for " + label);
      const entryBytes = observations(events()).bytes;
      const frames = [], pending = new Set(mode === "normal" ? widths[viewport]?.deferred : []);
      const stops = viewport === "short" ? [0, 0.12, 0.2, 0.33, 0.46, 0.57, 0.67, 0.83, 1, 0] : mode === "normal" ? [0, 0.25, 0.5, 0.75, 1, 0.5, 0] : [0, 0.5, 1, 0];
      for (const progress of stops) {
        await evaluate(`scrollTo({top: Math.round((document.documentElement.scrollHeight - innerHeight) * ${progress}), behavior: "instant"})`);
        await sleep(450);
        const file = `motion-${viewport}-${mode}-${frames.length}.png`;
        const state = await evaluate(frameState);
        if (!state) throw Error("Missing browser state for " + label);
        if (pending.size) {
          const visible = await evaluate(visibleText);
          state.reviewContrast = visible.filter(key => pending.delete(key));
        }
        await shot(file);
        frames.push({ file, progress, ...state });
      }
      if (pending.size) say("FAIL", label, pending.size + " initially transparent text(s) never found opaque in view. Check the reveal and reading order: " + [...pending][0].slice(-100));
      const webgl2 = await evaluate('(() => { const gl = document.createElement("canvas").getContext("webgl2"); gl?.getExtension("WEBGL_lose_context")?.loseContext(); return !!gl; })()');
      const run = { viewport, width, height, mode, reduced, webgl2, entryBytes, frames, ...observations(events()) };
      if (fallback) run.additionalPatterns = block;
      runs.push(run);
      if (fallback) {
        await cdp("Page.removeScriptToEvaluateOnNewDocument", { identifier: injection.identifier });
        await cdp("Network.setBlockedURLs", { urls: [] });
        if (webgl2 !== false) throw Error("Could not simulate unavailable WebGL for " + label);
      }
      if (frames.some(f => f.overflow)) say("FAIL", label, "horizontal overflow during the sampled journey");
      if (run.errors.length) say(fallback ? "NOTE" : "FAIL", label, run.errors[0]);
      if (run.failures.length) say("NOTE", label, "inspect failed requests in report.json: " + run.failures.slice(0, 3).join(", "));
      say("NOTE", label, `${frames.length} captures, ${run.bytes} encoded bytes on completed requests, WebGL2 available: ${webgl2}` +
        (fallback ? `, ${run.blocked.length} distinct blocked paths. Check that the fallback was exercised.` : ""));
    }
  }
  say("NOTE", "motion review", "Inspect motion-*.png and report.json. Test actual controls, timing, readability, reduced motion and the failed asset path. Scroll samples alone cannot establish these.");
  return runs;
}
