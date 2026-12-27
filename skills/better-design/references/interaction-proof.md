# Verify what happens between states

Choose one consequential relationship. For feedback keep a private note of the target, device, state, exact action or timecode, observed problem, desired result and nearest unaffected neighbor. If a decision needs research, compare the same state on each authorized reference. Distinguish observed behavior from guesses. A still cannot establish timing.

Use the host E2E test. Start a gesture, interrupt early and late, reverse or dismiss while in motion and return. Try dragging both along and across a scrollable parent. Check pointer cancellation, focus, value, parent scroll and whether the next input works. Test an error and retry. Check reduced motion, lost focus, a hidden tab and a short viewport as relevant. Use separate recordings for separate gestures. Retain a still, trace and reproduction command for the first divergence.

## Browser and native traces

In a Playwright test import `watchFrames` from `scripts/behavior.mjs`. Start before the input and stop after the response settles on the same page. The optional `interaction` mode adds a millisecond clock, focus ownership, document scroll, viewport, motion preference, input event kinds and numeric or Boolean control states. No typed strings or key values are recorded. Use non-sensitive case IDs. Choose one stable selector per control, including a nested scroll container when applicable. Keep traces short, under 1,800 frames and 4,096 events.

```js
await page.evaluate(watchFrames, {
  controls: { dial: "#cutoff", list: "#rack" },
  interaction: { scope: "rack-touch-portrait" }
});
try {
  await dragFromCurrentCenter(page, "#cutoff");
  await waitForSettledValue(page);
} finally {
  await saveTrace(await page.evaluate(watchFrames, null));
}
```

The host implements the action, wait and persistence. Verify the actual destination separately. Parent scroll on a drag may be a defect even if the value changes. For an intentional cancellation use `outcome: "cancel"` and assert the rollback. For an interrupted transition, capture a stable neighbor, the animated element and a final focus owner. Compare the positional step to a tolerance justified for the recorded cadence. A reversal can be continuous without being slow.

```json
{
  "scope":"rack-touch-portrait", "unit":"css-px",
  "checks":[
    {"check":"gesture","node":"dial","outcome":"complete"},
    {"check":"steady","field":"y","tolerance":1},
    {"check":"steady","node":"list","field":"scrollY","tolerance":1},
    {"check":"changed","node":"dial","field":"value"},
    {"check":"always","node":"dial","field":"exposed","equals":true}
  ]
}
```

Use `node scripts/interaction.mjs trace.json plan.json [baseline.json]`. A node check uses `nodes[id].frames`. A check without a node uses `interaction.frames`. Additional checks are `focus` with a node, `final` with a field and `equals`, `step` for the largest allowed delta between consecutive samples, and `events` with an ordered list of event kinds in `order`. The event list is a subsequence. Start a new trace for each pointer lifecycle. Zero means declared checks matched, one indicates a mismatch, two means evidence was incomplete. Look at `firstFailureMs` and the frames on both sides.

For native adapters supply the same clock, scope and unit, an ordered `interaction.events` array of `{t,type,target,pointer}` records and a matching `interaction.frames` array with `t` and the facts under test. Each tracked node needs one frame per sample. Use actual platform touch and geometry observations. Keep the SDK, device scale and OS with the evidence. Mark an unobservable fact unavailable. Never infer native behavior from browser emulation. For saved records with known order but no timing, use `interaction.clock` set to `"sequence"` and give each `t` its logical observation index. This reports `firstFailureIndex` and skips cadence measurements. Do not supply a timing baseline for an untimed record.

The `gesture` check expects `pointerdown` on the target, an integer pointer ID and a matching `pointerup` or `pointercancel`. Map only observed pointer events to those names. For keyboard and controller input, use `events` with the actual host event names and check the resulting focus and state. Compare one viewport and coordinate unit per run.

## Motion cost

Record the same input sequence, viewport, device, content and sampling window with and without the effect. Use the same scope for this pair. Compare median and p95 frame intervals to the observed reference cadence. A slow baseline may already be overloaded. Frame sampling adds overhead and cannot measure presentation latency on a physical display. Use a platform trace to locate main-thread work, long paints, overdraw or GPU waits. Treat a renderer rehearsing in software as evidence of behavior only.

## Contrast inside a transition

Inspect hover, focus, disclosure and moving text over changing imagery. Pause at equal timeline positions. Save aligned, flattened sRGB PNG crops showing the rendered label and its exact background with only glyph painting suppressed. Keep dimensions and all other pixels stable. Supply a black mask with opaque white cores for the same glyphs in each frame, excluding antialiasing edges. A mask from intended glyph geometry is necessary to catch a fully vanished label. Check masks visually. Do not reuse a fixed mask for moving letters.

```json
{
  "mode":"contrast","minimum":4.5,
  "frames":[
    {"t":0,"shown":"start.png","ground":"base.png","mask":"letters.png"},
    {"t":78,"shown":"middle.png","ground":"fill.png","mask":"letters.png"},
    {"t":150,"shown":"end.png","ground":"end-fill.png","mask":"letters.png"}
  ]
}
```

Run `node scripts/changes.mjs manifest.json`. Times are milliseconds. Choose the applicable threshold for this text. The helper reports the weakest sampled coordinates and first suspect frame. Empty masks, unsupported formats and unavailable samples must be rechecked. This is an inspection aid for matched captures. Also inspect intermediate frames manually and use the relevant accessibility method for the platform.

## Stop repeating an ineffective repair

Use the same command with a progress manifest for repeated work on one target. Use local relative PNG paths under the manifest directory. Keep the fixture, viewport, density, crop, time, state and unit fixed in the scope. Record only unresolved issue IDs you actually inspected. A reference is optional and useful for a fidelity task with a known target.

```json
{
  "mode":"progress", "scope":"checkout-error-phone", "reference":"approved.png", "threshold":3,
  "attempts":[
    {"id":"first","scope":"checkout-error-phone","capture":"first.png","open":["total-overlap"]},
    {"id":"second","scope":"checkout-error-phone","capture":"second.png","open":["total-overlap"]}
  ]
}
```

The report records hashes, added and resolved issues and persistent items with no observed progress. Inspect the first changed row and changed bands. If all subsequent rows shift, examine the first differing container, loaded font or line box. If only a local state differs, inspect that state. When a defect persists, change the hypothesis or record the unresolved tradeoff. Do not optimize a pixel count against an unrelated reference. The command exits 2 on unavailable evidence. Review flags require judgment.
