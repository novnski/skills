# Measure a component

Choose a relationship the brief, host or platform requires. Collect evidence from a real action. Keep selectors and expected values separate from the observation. Judge discretionary details by eye. For in-depth state, geometry, native adapters and trace examples, use `component-systems` and its verification guide when installed.

Here `<skill>` is the Better Design directory. Run `node scripts/audit.mjs <review-folder>` to inspect the automatic review. Append a signal ID for locations. Keep a legitimate exception when it helps the person using the product. A project profile is for actual requirements.

## Web

For an initial rendered state, save a project profile such as this one. Replace the selectors and expectations. Here the design specifically calls for matching circular corners and a single blocking layer.

```json
{
  "unit": "css-px",
  "selectors": {"outer": "#preview", "art": "#preview img", "title": "h1", "text": "#intro"},
  "checks": [
    {"node": "art", "inside": "outer", "concentric": true, "tolerance": 0.5},
    {"node": "title", "align": "left", "with": "text", "tolerance": 0.5},
    {"field": "modals", "max": 1}
  ]
}
```

Run `node <skill>/scripts/look.mjs <url-or-folder> --components rules.json --out <private-folder>`. Add `--app` for an application. Each selector used by a check must resolve to one visible element. The same rules run at desktop, tablet and phone sizes. Use a separate state-specific test for responsive differences or actions.

## Changes between states

Capture stable IDs before and after an action. Run `node scripts/measure.mjs after.json rules.json --before before.json`. Use `stable` or `changed` for specific fields, `separate` with `minGap` for adjacent actions. Test focus return and actual success separately. In a browser E2E test import `observe` from `scripts/observe.mjs` and `review` from `scripts/measure.mjs`. Call `page.evaluate(observe, profile.selectors)` and pass the result to `review(snapshot, profile, before)`.

## Checks that need more than a snapshot

During a real action use `watchFrames` from `scripts/behavior.mjs` with named control selectors and, for loading, the pending, empty, content and skeleton selectors. Stop with `page.evaluate(watchFrames, null)` after the result settles. Use `readPoints` for a chart with indexed markers. Save the trace for replay. Use `steady` to measure transient movement, `loading` to detect false empty or repeated loading states, and `isolatedPoints` with source data to find missing marks. These checks need host actions and cannot run during an automatic page scan.

## Native or custom surfaces

Export a snapshot per state from the real build or test host. Use stable IDs, one origin and units throughout. This example shows two shapes in points.

```json
{"unit":"pt","nodes":{"outer":{"x":10,"y":6,"width":100,"height":80,"radius":20},"art":{"x":18,"y":14,"width":84,"height":64,"radius":12}}}
```

Run `node <skill>/scripts/measure.mjs snapshot.json rules.json`. For this example use unit `pt`, omit selectors and keep only the first check above. Supported units are CSS pixels (`css-px`), points (`pt`), density-independent units (`dp`), physical pixels (`px`) and toolkit user units (`user`). Convert at the adapter boundary. Retain the original display scale. Never mix screenshot pixels with logical coordinates.

Use accessibility frames or named test geometry for SwiftUI, coordinates converted to the root on the event thread for Swing, and instrumented bounds for Android. Report only observed properties. An accessibility frame cannot establish painted corner shape.

For a quick native scan use `node <skill>/scripts/audit.mjs snapshot.json`. Supply only observations you can measure. The scan covers a subset of the browser checks. Use a node’s `parent` ID for nesting and overlap, `role` for control semantics, and booleans such as `clipped`, `covered`, `gradient`, `hasLabel` and `hasError` for rendered state. Use `labelKey` or `destinationKey` for local comparisons without collecting sensitive strings. For target checks report `hitWidth`, `hitHeight` and the host’s `minimumHitSize`. Missing observations limit coverage. For mandatory constraints use explicit rules.

## Check vocabulary

- A scalar `field` on a node or the whole snapshot accepts `equals` or numeric `min` and/or `max`. Optional absolute `tolerance` defaults to zero. Export custom scalar facts such as measured hit width or remaining layout shift for additional checks.
- `align` compares `left`, `right`, `top`, `bottom`, `centerX` or `centerY` against `with`. `inside` checks containment. Optional `inset` checks the four border-box gaps. `concentric` expects uniform gaps and an inner radius equal to the outer radius minus the gap, clamped at zero. Use only for compatible circular geometry. Inspect continuous, asymmetric or transformed shapes separately.
- Browser nodes expose bounds, `color`, `backgroundColor`, `gradient`, `fontSize` and, when measurable, `radius`, `paddingLeft`, `borderTop`, `borderTopColor` and equivalent sides. Colors are computed CSS strings. Check composited pixels separately.
- Browser counts cover laid-out, visible light DOM, including offscreen content. `modals` counts modal dialogs and declared ARIA modal dialogs, `badges` counts `.badge` and `[data-badge]`, `gradients` counts elements with gradient backgrounds and `bordered` counts elements with border width. These signals miss custom painting, pseudo-elements, shadow trees and embedded documents. Verify actual focus and blocking behavior separately. Use a scoped adapter for different conventions.
- Exit 0 means the supplied checks passed, 1 means a mismatch and 2 means incomplete evidence or invalid input. Missing measurements never count as success. Inspect `report.json` and replay a saved `*-components.json` with `measure.mjs` to diagnose a browser result.
