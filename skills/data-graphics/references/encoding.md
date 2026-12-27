# Give the comparison a visible form

Write the claim in plain language. Decide whether direction, size, position, part of a whole, distribution or coincidence matters. Distinguish observed, estimated and projected values. Ask whether variation could be explained by missing observations, a denominator shift or a changed sampling window. Retain method notes where a reader can find them.

## Select marks by task

- To rank or compare magnitudes, try aligned position or length. Bars encode distance from their base. Show the relevant baseline and explain any truncation. Show exact values in a table when lookup matters more than a pattern.
- For a series, preserve the actual time intervals. A missing observation is a gap. A single non-null observation surrounded by gaps needs a visible mark. Distinguish zero from unavailable. Name any smoothing and show the source series when it changes interpretation.
- For spread or uncertainty, show the population, sample size and interval definition. Check whether overplotting hides coincident records. For maps choose a measure appropriate to the denominator and coverage. For nonlinear axes label the transformation and check its domain.
- For small multiples, share scales when the reader compares magnitudes. Label an independent scale where local change matters. Use stable entity IDs for repeated color, shape, labels and annotations in every view. Reordering one view must not silently switch meanings elsewhere.

## Direct the read

Highlight the evidence for the claim without erasing context. Inspect the result at publication width with real type, line weights and long labels. Test dark and light backgrounds, enlarged text, grayscale and available color-vision simulations. Check actual marks together at intended opacity. Add direct labels, pattern, shape, line styles or an explicit zero line where color alone carries meaning. Keep any simulated view separate from the delivered figure.

For interactive charts expose the scope and active filters. Make exploration, selection and dismissal reachable without hover. Preserve focus, selected identity, query and units on return. Include an accessible summary of the comparison, a table or equivalent detail and a way to obtain underlying data within the user's permissions. Do not read a thousand marks as an unlabeled list.

For publication, export the requested vector or raster format, inspect fonts, crop, contrast, transparency and the legend at the destination. Verify the exported rows and caption use the same exclusions and rounding as the graphic. Coordinate axes, scales and symbols across article, app and presentation versions.

## Bind related views

Supply ordered period IDs, entity definitions with stable IDs and semantic encodings, and a single already calculated value per observed entity and period. The host decides how to place and draw the marks. Preserve correct time spacing and do not assume equal intervals.

When a plot follows a scene, keep a stable sample key across the scene selection, plot, accessible table and export. Include the source revision, entity ID and simulation tick. Keep sample time in seconds separate from frame number and display refresh. Carry units and the coordinate frame with each spatial series. Use a known origin and axis for a height or distance. Preserve the original observations when reducing a dense series for display. A user selecting a reduced mark should be able to inspect the covered range and the exact source values.

For a dot or line chart in JavaScript use `prepareSeries` from `scripts/series.mjs` when no existing host adapter fits.

```js
import { prepareSeries } from "./series.mjs";
const { series, table } = prepareSeries({
  unit: "visits", periods: ["Mon", "Tue", "Wed", "Thu"],
  entities: [{ id: "hall", label: "Hall", symbol: "dot" }],
  rows: [
    { entity: "hall", period: "Mon", value: 0 },
    { entity: "hall", period: "Tue", value: null },
    { entity: "hall", period: "Wed", value: 6 },
    { entity: "hall", period: "Thu", value: 8 }
  ]
});
```

Draw each series' `segments` separately. Give every `isolated` point its own visible marker. In this example Monday is a real zero, Tuesday is unknown and the only connecting segment runs from Wednesday to Thursday. Each returned row distinguishes an absent record with `missing` from an explicitly null value. Use the optional `include` list to restrict entities without remapping them by position. Keep the shared point objects immutable when sorting and formatting the table. Verify the result using separately collected observations as described in `evidence.md`.
