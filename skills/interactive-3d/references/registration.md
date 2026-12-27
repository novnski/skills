# Keep ownership and picking aligned

Choose a stable subject ID and a landmark on the part someone will operate. Use a visible detail such as a center mark. Locate it independently in a capture at the actual displayed size. Test the point by real input. Do not use the expected projection as the observation. For transformed DOM overlays account for the inverse transform or use the displayed content rectangle after rotation has been resolved.

For portable and native probes see the [C++20 viewer](viewer.md). Save the frame identifier, instance and source node, final world landmark, projection times view matrix, clip convention, logical content rectangle, capture crop, observed position, tolerance and actual hit. An explicit miss is a valid observation. Missing input leaves the probe unverified.

## Browser probes

Copy `scripts/registration.mjs` into the host's test tools. After the camera and object transforms have settled, obtain the actual column-major projection times view matrix, the landmark in world space, and the content rectangle in client CSS pixels. Include viewport offsets and letterboxing. Convert raw image pixels at the capture boundary. A device scale belongs in the conversion only once. Use `depth: "zero-to-one"` for a projection with that clip range.

```js
import { reviewRegistration } from "./registration.mjs";
const rows = reviewRegistration({
  samples: [
    {id: "rotated", viewport, matrix, point: worldTip, actual: observedTip,
     tolerance: allowedError, expectedHit: "tool", hit: selectedId},
    {id: "empty", viewport, actual: blankPoint, expectedHit: null, hit: blankResult}
  ],
  idle: {settledMs, observedUntilMs, graceMs, drawsMs}
});
await save(rows);
if (rows.some(row => row.status !== "PASS")) throw Error("Inspect the recorded probes");
```

Each input location is `[x,y]` and each world point is `[x,y,z]`. The viewport has numeric `left, top, width, height`. Set a tolerance in the same client units from the actual accuracy requirement. Add a probe behind an occluder with the expected visible receiver or null. The helper clips against the frustum. It cannot infer occlusion from projection alone. Record the host's actual hit or explicit null, and inspect an object-ID or depth pass when uncertain.

## Repeat in each target host

Repeat the same probes after resize, crop, zoom, a reversal and an interrupted transfer to orbit controls. Record how long the last motion actually takes to settle. For demand rendering, log draw times from the renderer through an agreed idle interval, including the last observed time. A draw after the permitted grace period merits inspection. Omit the idle check for an intentionally continuous scene and measure frame cost instead. Inspect the first resumed frame for a stale pointer or time jump.
