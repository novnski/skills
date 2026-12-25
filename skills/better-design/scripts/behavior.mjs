// Run in the project's browser E2E test. These functions only observe the page.
// Start before an action and stop after its visible result has settled.
export function watchFrames(options) {
  const key = Symbol.for("better-design.frame-watch");
  if (options === null) {
    const session = window[key];
    if (!session) throw Error("No frame watch on this page");
    cancelAnimationFrame(session.id);
    delete window[key];
    if (session.error) throw Error(session.error);
    return session.trace;
  }
  if (window[key]) throw Error("Stop the previous frame watch first");
  const { controls = {}, loading } = options;
  const nodes = Object.create(null);
  const trace = { unit: "css-px", nodes };
  const entries = Object.entries(controls);
  if (!entries.length && !loading) throw Error("Supply controls or a loading region");
  if (loading) {
    for (const name of ["pending", "empty", "content", "skeleton"]) {
      if (!loading[name]) throw Error("Missing loading selector: " + name);
    }
    trace.loading = [];
  }
  for (const [id] of entries) nodes[id] = { frames: [] };
  const visible = selector => [...document.querySelectorAll(selector)].filter(el => {
    const box = el.getBoundingClientRect();
    if (!box.width || !box.height || getComputedStyle(el).visibility !== "visible") return false;
    for (let p = el; p; p = p.parentElement) if (+getComputedStyle(p).opacity === 0) return false;
    return true;
  });
  const session = {trace};
  const placeholders = new WeakMap();
  let counter = 0, frames = 0;
  function sample() {
    try {
      if (++frames > 1800) throw Error("Frame limit reached. Record a shorter interaction.");
      for (const [id, selector] of entries) {
        const matches = visible(selector);
        if (matches.length !== 1) {
          nodes[id].unavailable = id + " matched " + matches.length + " visible controls at frame " + frames;
          continue;
        }
        const {x,y,width,height} = matches[0].getBoundingClientRect();
        nodes[id].frames.push({x,y,width,height});
      }
      if (loading) {
        const skeletons = visible(loading.skeleton);
        if (skeletons.length > 1) throw Error("Scope the skeleton selector to a single placeholder group");
        const el = skeletons[0];
        if (el && !placeholders.has(el)) placeholders.set(el, ++counter);
        trace.loading.push({
          pending: visible(loading.pending).length > 0,
          empty: visible(loading.empty).length > 0,
          content: visible(loading.content).length > 0,
          skeleton: el ? placeholders.get(el) : null
        });
      }
      session.id = requestAnimationFrame(sample);
    } catch (e) { session.error = e.message; }
  }
  window[key] = session;
  sample();
}

// Read a single rendered series. Indices refer to the original data, including gaps.
export function readPoints({chart, markers, index}) {
  const visible = el => {
    const r = el.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0 || getComputedStyle(el).visibility !== "visible") return false;
    for (let p=el; p; p=p.parentElement) if (+getComputedStyle(p).opacity === 0) return false;
    return true;
  };
  const roots = [...document.querySelectorAll(chart)].filter(visible);
  if (roots.length !== 1) return {unavailable:"Expected one visible chart series"};
  const root = roots[0], bounds = root.getBoundingClientRect();
  const visiblePoints = [];
  for (const mark of root.querySelectorAll(markers)) {
    if (!visible(mark)) continue;
    const r = mark.getBoundingClientRect();
    if (r.right <= bounds.left || r.left >= bounds.right || r.bottom <= bounds.top || r.top >= bounds.bottom) continue;
    if (mark instanceof SVGGeometryElement) {
      const s=getComputedStyle(mark);
      const paint = c => c !== "none" && c !== "transparent" && c !== "rgba(0, 0, 0, 0)";
      if (!(paint(s.fill) && +s.fillOpacity > 0) &&
          !(paint(s.stroke) && +s.strokeOpacity > 0 && parseFloat(s.strokeWidth)>0)) continue;
    }
    const raw = mark.getAttribute(index);
    if (!/^\d+$/.test(raw)) return {unavailable:"Expected a source index on each chart marker"};
    visiblePoints.push(Number(raw));
  }
  return {visiblePoints};
}
