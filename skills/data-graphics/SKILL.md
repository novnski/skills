---
name: data-graphics
description: "Design or audit charts, data illustrations, scientific figures and interactive visualizations, including plots linked to a 3D scene or simulation. Use to check source-to-mark identity, units, scale, aggregation, denominators, gaps, filtering and parity with accessible tables, details and exports."
license: MIT
metadata:
  author: novnski
  version: "0.2.0"
---

# Data Graphics

Start with the comparison a reader needs to make. Identify the source, intended audience, units, population, denominator, time window, uncertainty and the decision this graphic should inform. Recover the user's real data when available. Label an illustration or example as such. Keep a stable key for each entity through sorting, filtering, selection, detail and export.

## Build the comparison

Read `references/encoding.md` to choose marks, layout, annotation, interaction, accessible alternatives and export. Pick the simplest representation that reveals the relevant relationship. Check the hardest comparison at the actual display or print size. Preserve distinctions in monochrome and without hover. Keep the editable source and data mapping together. For a JavaScript host, `scripts/series.mjs` can prepare stable keys, line segments, isolated points and table rows.

## Prove the values

Use `references/evidence.md` to map project data into the verifier, including a sample shared by a scene, plot and export. From this skill directory run `python3 scripts/verify.py plan.json source.csv readings.json` with Python 3.9+. The helper recomputes sums, means or ratios and compares each required observation by state, view, entity and period. Supply observations from the actual deliverable. For calibrated SVG circle plots, `scripts/marks.mjs` reads positions in a host browser test. For other shapes, native charts and canvas, use the host renderer or a calibrated capture. Check real mark visibility separately from data bindings.

Trace a normal record, an extreme and a missing or isolated point. Reorder, filter, restore and enter the same detail via keyboard or touch. Compare the mark, label, accessible table and exported values. Verify units and effective scale again after a size or theme change. Report the intended reading, evidence and any unverified view. Never claim that a numeric match proves the visual tells the right story.

For a numeric axis in a JavaScript host, reuse the installed chart scale or add [d3-scale](https://d3js.org/d3-scale/linear) with its package manager. Build scaleLinear with an explicit domain and pixel range. Check invert(scale(value)) on a source row, reversed ranges, a zero and a missing value before drawing or animating. Use an explicit affine transform if no library is needed.
