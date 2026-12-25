// Read plotted SVG circle positions, never the source's numeric value annotation.
// Use with page.evaluate(observeMarks, options) after scales and transitions settle.
export function observeMarks({ root, selector, state, unit, ticks, axis, xTolerance = 2 }) {
  const charts = document.querySelectorAll(root);
  if (charts.length !== 1) throw Error("Identify one visible plot");
  const chart = charts[0];
  const { top, bottom, min, max, kind } = axis;
  if (!state || !unit || ![min,max,top,bottom,xTolerance].every(Number.isFinite) ||
      !(bottom > top && max > min && xTolerance >= 0) || !["linear","log"].includes(kind) ||
      (kind === "log" && min <= 0)) throw Error("Check the calibrated y axis");
  const columns = Object.entries(ticks);
  if (!columns.length || columns.some(([,x]) => !Number.isFinite(x))) throw Error("Calibrate visible x ticks");
  const result = [];
  for (const dot of chart.querySelectorAll(selector)) {
    if (!(dot instanceof SVGCircleElement)) throw Error("Adapt the reader to this primitive");
    const ctm = dot.getScreenCTM();
    const style = getComputedStyle(dot);
    if (!ctm || dot.r.animVal.value <= 0 || style.visibility !== "visible" ||
        !dot.getClientRects().length || (dot.checkVisibility && !dot.checkVisibility({opacityProperty:true}))) continue;
    const { x, y } = new DOMPoint(dot.cx.animVal.value, dot.cy.animVal.value).matrixTransform(ctm);
    const choices = columns.filter(([,cx])=>Math.abs(cx-x)<=xTolerance);
    if (choices.length !== 1) throw Error("A mark misses its tick or matches more than one");
    const entity = dot.getAttribute("data-entity");
    if (!entity) throw Error("Expose stable data-entity IDs on marks");
    const t = (bottom-y)/(bottom-top);
    const value = kind === "log" ? min*Math.pow(max/min,t) : min+t*(max-min);
    const fill = style.fill !== "none" && Number(style.fillOpacity) > 0 &&
      !/rgba\([^)]*,\s*0\s*\)$/.test(style.fill);
    if (!fill) throw Error("Inspect stroke-only or transparent marks with a paint-aware adapter");
    result.push({ state, view: "marks", entity, period: choices[0][0], unit, value,
      scale: kind, domainMin: min, domainMax: max, marker: true, encoding: style.fill });
  }
  return result;
}
