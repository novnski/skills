# Prove a component in its actual parent

Start with the behavior the component promises. Write down how it could fail before implementing the check. Select the smallest real journey that exposes the failure, including the way back. Use an independent expectation from the design, platform or data fixture. Keep selectors, input data and units separate from the assertion.

## Decide by eye first

- **Boundaries.** Cover the border or shadow. Can someone still tell which surface receives the click, scrolls or blocks interaction? Two separate objects can have independent corner shapes. For a continuous circular inset measure from outer edge to inner edge, including the border. Subtract that distance from the outer radius and clamp at zero. For continuous or asymmetric curves inspect the rendered contour at each corner.
- **Alignment.** Check whether an icon and a label feel like one action. Compare optical weight, cap height, baseline and hit region. An asymmetric glyph can need an intentional offset. Measure the edge or baseline that should remain stable when translated or selected.
- **Emphasis.** Hide a badge, a stripe or a secondary border. Check if the state or exception is still recognizable. A gradient behind text needs contrast at its weakest point through hover, focus and motion. Preserve meaningful distinctions with color removed.
- **Interruption.** Switch the selection twice while loading. Close a dialog while a request is pending. A late result must affect the right record, focus must land somewhere useful and the next action must remain available.

## Capture state

Use the project's E2E runner. For example, this reusable check takes locators and a product-specific tolerance in CSS pixels. Call it with a selected tab and its neighbor, then repeat with keyboard input using the same geometry check.

```js
async function verifySwitch({ trigger, panel, neighbor, activate, expect, tolerance }) {
  await expect(neighbor).toBeVisible();
  const before = await neighbor.boundingBox();
  await activate(trigger);
  await expect(trigger).toHaveAttribute("aria-selected", "true");
  await expect(panel).toBeVisible();
  const after = await neighbor.boundingBox();
  if (!before || !after) throw Error("Missing reference bounds");
  expect(Math.abs(after.x - before.x)).toBeLessThanOrEqual(tolerance);
}
```

Wait for fonts and application readiness before the journey. Check settled animation in the host when final bounds matter. For transient motion, record the intermediate frames. Keep a failing example in a disposable fixture, then repeat on the real screen. Save the observation, state, screenshot and replay command privately.

## Native adapters

Use the application's own assertions on the device or emulator. Convert to a single named origin and unit. Keep paint inputs and hit bounds separate.

- **SwiftUI.** Use accessibility identifiers and XCUITest frames for exposed elements. For hidden layout details, collect `GeometryReader` frames in one named coordinate space with a test-only background or preference key. Record the resolved shape input alongside the frame where available. A position in an accessibility tree cannot tell you the corner radius.
- **Java.** In Swing, inspect laid-out components on the event dispatch thread. Use `SwingUtilities.convertRectangle(view.getParent(), view.getBounds(), root)` and report user units. For JavaFX use `localToScene(getBoundsInLocal())` on its application thread. For Android use instrumented bounds and the actual display density.
- **Godot and other game interfaces.** Use the host control and theme for focus, input, layout and symbols. When a scene exposes a selected part, bind both the inspector and the overlay to the same stable part ID. Keep transient focus local. Record bounds in one viewport's logical units and preserve its scale. Select through the scene, change selection through the inspector, resize, dismiss the overlay and return by keyboard or controller. Verify the highlight, glyph and focus in the running build. Check that one activation produces one change after reloading the scene.
- **Other stacks.** Use the host's layout inspector, semantics or test-only renderer hooks. For custom drawing, keep paint inputs separate from sampled pixels. If all you have is a screenshot, use calibrated image measurements where justified and leave semantic or behavioral claims unverified.

## Inventory state coverage

Run `node scripts/inventory.mjs current.json [previous.json]` from the Component Systems directory. Export instances from the host's fixture or rendered views. Keep the same scope, including platform, fixture, density, theme and state coverage, across revisions. Use stable IDs for each component within a parent. Observe computed values independently from the expected contract. Avoid raw labels or user input.

```json
{
  "scope":"mail-wide-default","unit":"css-px","revision":"candidate",
  "instances":[
    {"component":"tab","parent":"inbox","id":"inbox-tab","state":"active","variant":"plain","props":{"weight":600,"role":"tab"}},
    {"component":"tab","parent":"search","id":"results-tab","state":"active","variant":"plain","props":{"weight":600,"role":"tab"}}
  ],
  "contracts":[{"component":"tab","variant":"plain","states":["active"],"parents":["inbox","search"],"shared":["weight","role"]}]
}
```

Add rest, focus, pending, error and disabled where required. Declare only properties that must agree. A different theme may resolve the same semantic token to a different color. Compare like appearances or record the token identity. Read the previous snapshot only from the intended scope. If the baseline is missing or incompatible, changes remain unverified. Added and removed instances deserve review. A supplied shared-property violation exits 1, missing evidence exits 2. Without contracts the tool inventories observed usage only.

For a control with transitions, drive pointer cancellation, rapid reversal, focus return and a late data update through the same component in both parents. At the first wrong frame save the intended value, visible state, input owner and nearest scroll offset. In a browser use the optional frame trace in Better Design's `references/interaction-proof.md` when installed. On native platforms use equivalent test events and a matched coordinate space.

## Optional integration with Better Design

The following examples use the separate `better-design` package. Resolve `<skill>` to its directory. Use its `references/component-checks.md` for the profile shape, units, command flags and exit codes. Without that package use the host's own assertions and frame recorder for the same journeys.

In a Playwright test, load these modules from the Better Design directory. Navigate to the real fixture and wait for its data and fonts before calling the helper.

```js
import { observe } from "<skill>/scripts/observe.mjs";
import { review } from "<skill>/scripts/measure.mjs";

async function verifyState(page, profile, save, before) {
  const snapshot = await page.evaluate(observe, profile.selectors);
  const results = review(snapshot, profile, before);
  await save({snapshot, results});
  const issues = results.filter(r => r.status !== "PASS");
  if (issues.length) throw Error(JSON.stringify(issues));
  return snapshot;
}
```

Use the project's actions and assertions around this helper. Wait for observable state changes, including settled motion. Preserve the observation even on failure. For durable CI without the skill installed, use the project's assertion API and port only the relationships it needs.

## Changes between states

Capture before and after an actual action with the same IDs. Run `node <skill>/scripts/measure.mjs after.json rules.json --before before.json`. In code pass the earlier observation as the third argument of `review`. Each field in `stable` must stay the same, each in `changed` must differ. Use a separate profile for each transition.

- After switching tabs, try `{"node":"neighbor","stable":["x","width"],"tolerance":0.5}` and verify the new selection.
- For adjacent actions test `{"node":"save","separate":"remove","minGap":4}` with the project's actual clearance and hit bounds. For loading, verify progress, handling of repeat submissions and preserved focus. A disabled appearance cannot establish duplicate prevention.
- For modal open, submit and Escape, verify `modals`, `focusInModal`, `focused` on the opener afterward, and retained edits where appropriate. Test Back, resize and rejected requests separately. The browser adapter also reports `clipped`, `disabled`, `busy`, scroll offsets and declared ARIA states such as `expanded`, `pressed`, `checked` and `selected`. Add host assertions for real outcomes, including keyboard alternatives, persistence and recovery.

## Checks that need more than a snapshot

Use the host E2E test to drive these checks. A static page scan cannot tell what happened between frames or which data points were expected. Import `watchFrames` and `readPoints` from `<skill>/scripts/behavior.mjs` and `review` from `<skill>/scripts/measure.mjs`.

```js
await page.evaluate(watchFrames, {
  controls: { next: "#next" },
  loading: {pending: "#results[aria-busy=true]", empty: "#empty",
            content: "#rows", skeleton: "#results .placeholder-group"}
});
await page.click("#refresh");
await page.waitForSelector("#results[aria-busy=false]");
await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done(true)))));
const trace = await page.evaluate(watchFrames, null);
trace.nodes.chart = await page.evaluate(readPoints, {
  chart: "#trend", markers: "circle[data-index]", index: "data-index"
});
const rules = {unit: "css-px", checks: [
  {loading: "content"},
  {node: "next", steady: ["x", "y"], tolerance: 0.5},
  {node: "chart", isolatedPoints: [2, 4, null, 0, null, 7]}
]};
const results = review(trace, rules);
```

Adapt selectors and data to the fixture. Save the trace and rules, then assert every required result passed. Replay with `node <skill>/scripts/measure.mjs trace.json rules.json`. These rules require recorded evidence and do not run automatically in `look.mjs`.

- **Loading.** Record one deliberately delayed request through its settled result. Use `"empty"` for a genuinely empty response. Scope selectors to one region and track its stable placeholder wrapper, not each row. A replacement or a second appearance counts as another phase. A missing pending or settled state is unverified.
- **Movement.** Watch the neighboring control through hover and leave, selection and return, or loading. Omit `loading` when irrelevant. Compare the largest departure from the first frame, even if the control returns. Keep scroll and viewport fixed. Stop on the same page within 1,800 frames. Only track fields that must remain steady.
- **Charts.** Supply one ordered series from the source fixture. Use finite values and null gaps. Numbers refer to values, marker attributes to zero-based source positions. The example needs marks at indices 3 and 5. Test a single value separately. Inspect clipping and occlusion visually. For canvas or native charts, use independent render observations.

Native adapters can supply the same trace. Put geometry samples in `nodes.next.frames`, observed marker indices in `nodes.chart.visiblePoints` and a frame array in `loading`. Each loading frame records booleans `pending`, `empty`, `content` and a `skeleton` group ID or null.
