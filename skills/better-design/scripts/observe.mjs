// Self-contained so an existing browser E2E test can call page.evaluate(observe, selectors).
// No interaction, page text, URLs, screenshots or persistent attributes.
export function observe(selectors = {}) {
  const nodes = Object.create(null);
  const sample = {unit:"css-px", nodes, modals:0, badges:0, gradients:0, bordered:0};
  const shown = el => {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height || getComputedStyle(el).visibility !== "visible") return false;
    if (el.checkVisibility) return el.checkVisibility({opacityProperty:true, checkOpacity:true});
    for (let p=el; p; p=p.parentElement) if (+getComputedStyle(p).opacity === 0) return false;
    return true;
  };
  const sides = ["Top","Right","Bottom","Left"];
  for (const el of document.querySelectorAll("body *")) {
    if (!shown(el)) continue;
    const css = getComputedStyle(el);
    if (el.matches('dialog:modal,[aria-modal="true"]:is([role="dialog"],[role="alertdialog"],dialog)')) sample.modals++;
    if (el.matches(".badge,[data-badge]")) sample.badges++;
    if (css.backgroundImage.includes("gradient(")) sample.gradients++;
    if (sides.some(s=>parseFloat(css["border"+s+"Width"])>0)) sample.bordered++;
  }

  const active = document.activeElement;
  sample.focusInModal = !!active?.closest('dialog:modal,[aria-modal="true"]:is([role="dialog"],[role="alertdialog"],dialog)');
  sample.reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  sample.viewportWidth = innerWidth;
  sample.viewportHeight = innerHeight;
  for (const [key, selector] of Object.entries(selectors)) {
    try {
      const matches = [...document.querySelectorAll(selector)].filter(shown);
      if (matches.length !== 1) {
        nodes[key] = {unavailable: selector + " matched " + matches.length + " visible elements"};
        continue;
      }
      const el = matches[0], css = getComputedStyle(el);
      const {x,y,width,height} = el.getBoundingClientRect();
      const n = nodes[key] = {x,y,width,height, color:css.color, backgroundColor:css.backgroundColor,
        gradient:css.backgroundImage.includes("gradient("), fontSize:parseFloat(css.fontSize)};
      n.focused = el===active;
      n.disabled = el.matches(':disabled,[aria-disabled=true]') || !!el.closest("[inert]");
      n.busy = el.getAttribute("aria-busy")==="true";
      n.clipped = (el.scrollWidth>el.clientWidth+1 && /hidden|clip/.test(css.overflowX))
        || (el.scrollHeight>el.clientHeight+1 && /hidden|clip/.test(css.overflowY));
      n.fontWeight = css.fontWeight;
      n.scrollTop = el.scrollTop;
      n.scrollLeft = el.scrollLeft;
      for (const state of ["expanded","pressed","selected","checked","invalid","current"]) {
        const v = el.getAttribute("aria-"+state);
        if (v !== null) n[state] = v==="true" ? true : v==="false" ? false : v;
      }
      if (el.matches("input[type=checkbox],input[type=radio]")) n.checked = el.indeterminate ? "mixed" : el.checked;
      if (el.matches("option")) n.selected=el.selected;
      if (el.matches("details")) n.expanded=el.open;
      // Computed CSS lengths and transformed visual bounds do not share a scale.
      let local = true;
      for (let p = el; p; p = p.parentElement) {
        const s = getComputedStyle(p);
        if (s.transform !== "none" || s.scale && s.scale !== "none" || s.rotate && s.rotate !== "none"
            || s.zoom && +s.zoom !== 1) { local = false; break; }
      }
      if (!local) continue;
      for (const side of sides) {
        n["padding"+side] = parseFloat(css["padding"+side]);
        n["border"+side] = parseFloat(css["border"+side+"Width"]);
        n["border"+side+"Color"] = css["border"+side+"Color"];
      }
      const corners = ["TopLeft","TopRight","BottomLeft","BottomRight"].map(c => css["border"+c+"Radius"]);
      if (new Set(corners).size === 1 && /^\d*\.?\d+px$/.test(corners[0])) {
        n.radius = Math.min(parseFloat(corners[0]), width/2, height/2);
      }
    } catch (e) { nodes[key] = {unavailable:e.message}; }
  }
  return sample;
}
