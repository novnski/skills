// Call with page.evaluate(inspectControls, cases) in the project's browser E2E suite.
// Record only case IDs and geometry. Use an accessibility locator to verify actual names.
export function inspectControls(cases) {
  if (!Array.isArray(cases) || !cases.length) throw Error("Supply icon cases");
  function rect(el) {
    const { x, y, width, height } = el.getBoundingClientRect();
    return { x, y, width, height };
  }
  function paint(el) {
    const style = getComputedStyle(el);
    return style.display !== "none" && style.visibility === "visible" &&
      (!el.checkVisibility || el.checkVisibility({ opacityProperty: true, visibilityProperty: true }));
  }
  const seen = new Set();
  return cases.map(({ id, control, glyph, minHit, decorative }) => {
    if (typeof id !== "string" || !id || seen.has(id) || !control || !glyph) {
      throw Error("Supply distinct IDs and two selectors per case");
    }
    seen.add(id);
    const controls = [...document.querySelectorAll(control)].filter(paint);
    const symbols = controls.length === 1 ? [...controls[0].querySelectorAll(glyph)].filter(paint) : [];
    if (controls.length !== 1 || symbols.length !== 1) {
      return { id, status: "UNVERIFIED", controls: controls.length, glyphs: symbols.length };
    }
    const host = controls[0], icon = symbols[0], r = rect(host), g = rect(icon);
    if (Math.min(g.width,g.height,r.width,r.height) <= 0) return { id, status: "UNVERIFIED" };
    const issues = [], review = [];
    const dx = g.x + g.width / 2 - r.x - r.width / 2;
    const dy = g.y + g.height / 2 - r.y - r.height / 2;
    if (minHit !== undefined) {
      if (!Number.isFinite(minHit) || minHit <= 0) throw Error("Use positive logical hit dimensions");
      if (Math.min(r.width,r.height) < minHit) issues.push("Host box smaller than specified");
    }
    const exposed = [[.5,.5],[.15,.5],[.85,.5],[.5,.15],[.5,.85]].map(([u,v]) =>
      host.contains(document.elementFromPoint(r.x+u*r.width,r.y+v*r.height)));
    if (exposed.includes(false)) review.push("Check obstruction, scrolling, disabled state or nonrectangular hit area");
    if (decorative && !icon.closest('[aria-hidden="true"]') &&
        !(icon.localName === "img" && icon.getAttribute("alt") === "")) {
      review.push("Check for repeated announcements");
    }
    for (let parent = icon.parentElement; parent; parent = parent.parentElement) {
      const box = rect(parent), s = getComputedStyle(parent);
      if ((s.overflowX !== "visible" && (g.x < box.x || g.x+g.width > box.x+box.width)) ||
          (s.overflowY !== "visible" && (g.y < box.y || g.y+g.height > box.y+box.height))) {
        review.push("Glyph box crosses a clipping ancestor");
        break;
      }
    }
    return { id, status: issues.length ? "FAIL" : review.length ? "REVIEW" : "OBSERVED",
      host: r, glyph: g, offset: [dx,dy], exposed, issues, review };
  });
}
