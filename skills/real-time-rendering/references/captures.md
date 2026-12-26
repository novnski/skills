# Reproduce a visual report in motion

Save a bookmark with eye position, orientation, projection and clipping, units and axes, simulation tick, variant, room or cell, light and door states and bake revision. Record the starting side, look direction, speed and input history that bring the defect into view. First reproduce it in motion. Then freeze animation, adaptation, grain, jitter and motion blur as appropriate. Match history resets and warm-up counts between captures. Repeat an unchanged frame to measure the noise floor.

| Observation | Discriminating test | Return check |
| --- | --- | --- |
| Bright rectangle missing from a wet floor | Check object ID, depth and overlapping floor layers. Hide one suspected coplanar surface. Inspect the reflection target and clip plane separately. | Move sideways past the original spot and inspect it from a third angle. |
| Flash at a door | Hold orientation and capture positions just either side of the visibility boundary. Use a separation that survives coordinate precision without significant parallax. Compare a nearby pair on the same side. | Repeat both pairs facing back. Inspect visible sets for the player, mirror and shadow cameras, volume segment lengths and temporal history. Then walk through normally in both directions. |
| Light passes through a wall | Examine direct light, bounced light, occlusion, probe interpolation and fog separately. Move the light past an opaque partition in a newly added room. | Turn away, extinguish it and revisit both rooms. Check stale light and shadow caches. |
| Shade became brighter | Lock exposure and isolate only the indirect term. Preserve direct sun and sky. Inspect an unlit receiver and a directly lit edge, then interrupt the suspected bounce path. | Inspect color transfer, shadow footprint and the direct-only buffer. Restore adaptation and walk from bright to dark and back. |

Compare the earliest divergent buffer, including unlit pigment, roughness, normals, depth, direct and indirect light, reflection, linear HDR and presented color as available. Preserve the observed failure, the smallest repair and the same path afterward. An isolated toggle can explain one effect without validating the whole game.

### Optional paired-buffer measurement

Use `scripts/view-pair.mjs` inside a browser or Node capture harness. The host supplies two independent snapshots of the same opaque, tightly packed RGBA target before it is reused. Read current values from the renderer. The helper neither captures frames nor toggles settings.

```js
import { compareViews } from "./scripts/view-pair.mjs";
// Each capture includes width, height, origin, space, pixels and controls.
const result = compareViews(off, on, {
  vary: "bounce",
  regions: { shadedWall: [120, 80, 40, 32], sunPatch: [40, 160, 56, 24] },
  tolerance: 2 / 255
});
```

Use `Uint8Array` or `Uint8ClampedArray` for RGBA8, or `Float32Array` for RGBA32F. Specify `origin` as `top-left` or `bottom-left` and name the color `space`. Each region is an integer top-left pixel rectangle `[x,y,width,height]` in that buffer. Adapt the example to real, preselected patches. Use scene-linear samples for light transport. Display bytes measure displayed differences. Keep both files and observed controls.

The flat `controls` record requires strings `build`, `backend` and `pass`, numeric arrays `eye` (three coordinates), `orientation` and `projection`, and finite `exposureEV`, `tick` and `seed`. Add relevant state such as `bounce`, `bake`, `toneMap`, `quality` and the internal size. Use strings, booleans, finite numbers or numeric arrays. Only the named control may differ. Omit `vary` for repeats, use `eye` for a fixed-orientation crossing and compare each direction separately. Mismatched controls or invalid data throw an error. Missing facts must remain unverified.

Results give signed RGB change (second minus first), mean absolute channel change, worst channel difference and its top-left location, and the fraction of pixels with any channel change above the supplied tolerance. Bytes are divided by 255. Floats retain their original range. Choose tolerance from observed noise. Inspect both pictures for clipping, blank controls, expected motion and small local defects. The helper cannot detect omitted state, decide what caused a change or judge realism.
