# Diagnose an image chain

For multipass work, record each pass's input, output, resolution, color space, alpha convention and history. Clear or reproject temporal buffers after cuts and discontinuities. Inspect silhouettes on disocclusion for ghosting. Disable passes one at a time to locate flicker. Profile the expensive pass at target pixel density. A higher device pixel ratio increases shaded area quadratically when both dimensions scale.

## Alpha and color

Inspect matte and paint elements apart from the finished image. Check edges against bright and dark backgrounds, fine detail, transparency, motion blur, disocclusion and temporal chatter. AI masks and removals need the same checks plus subject identity over the range. Preserve editable masks, paint-only elements or source passes when handoff benefits.

When an edge looks dark, bright or colored, inspect both the RGB beneath its alpha and the alpha itself. Confirm whether each input is straight or premultiplied before applying blur, color correction or a transform. Fix spill, edge color, premultiplication or matte shape at the responsible layer. A larger feather can hide detail without solving the mismatch. Check the repair during motion and across both dark and bright plate regions.

Composite in a known color chain. Keep input, working and display views consistent during comparison. Match light direction, contact, exposure, black levels, sharpness, noise, grain, motion blur and atmospheric depth to the plate. For an invisible effect, restraint and consistent integration can be the visual success. A beautiful isolated element can still fail the shot.

For a premultiplied pixel, unpremultiply before a nonlinear grade only where alpha is safely above zero, and restore the convention required by the next stage. Compare edges over white, black and the actual background. A transparent pixel with unknown hidden color cannot be repaired by division. For a plate with a known encoding, transform into the working space deliberately and compare through the intended output view.

## History and recovery

For history-based effects, initialize history, reset it on cuts or route changes, and avoid sampling a buffer while writing to it. Verify first frame, motion, pause, resize and recovery after context or device loss. Check the actual browser or device capability and provide an intentional fallback when a renderer is unavailable. A lower quality path should preserve the point of the effect.

When an effect uses previous frames, mark what should stick to a surface and what may lag in screen space. Test camera motion, a moving object and disocclusion separately. Ghosting after a route change can be old history, while a swim on a static wall may be wrong reprojection or a quality-tier switch. Diagnose the responsible pass before changing the look.

Freeze the source, then move only the camera, subject and exposure in separate trials. A trail behind a newly uncovered edge suggests invalid history. A stationary hue or brightness shift on toggling a neutral pass suggests an output conversion or blending mismatch. A change confined to frame boundaries suggests an uncleared or stale target. Capture the first incorrect intermediate image, then inspect its inputs and ownership.

## Record the chain

Use stable IDs for passes and stable identities for buffers. The optional `inspect({id, index, input, output, target, frame, width, height, resetHistory})` callback on `createChain` runs synchronously after each pass. Read or copy the target immediately before the next pass reuses it. Restore any renderer binding changed by the probe. Keep readback disabled outside review.

Each pass receives `resetHistory` on the first frame, after resize, after an explicit `frame.cut` or `frame.resetHistory` and when the upstream sequence changes. The pass must clear its own history or establish a fresh valid sample. Record the observed clearing independently of the request. Use `draw(source, passes, frame, {bypass:["glow"]})` to omit a pass ID or a group. Use a fresh matching initial state for each branch. A skipped pass must not leave a downstream pass reading its stale output.

Record the actual display path as JSON and run `node scripts/check.mjs trace.json`. The example tests the first frame after a cut and a premultiplied edge. Buffer names refer to texture identities. The number of transforms means the number of complete working-to-display conversions across the whole path, including presentation. Inspect both halves of any combined tone and transfer operation.

```json
{
  "frames":[
    {"id":"cut","width":640,"height":400,"cut":true,"source":"scene",
     "passes":[{"id":"glow","input":"scene","output":"a"},
               {"id":"resolve","input":"a","output":"b","temporal":true,"cleared":true}],
     "presented":"b","transforms":1}
  ],
  "tolerance":0.005,
  "edges":[{"id":"rim","alpha":"premultiplied","rgba":[0.2,0.1,0,0.5],
            "black":[0.2,0.1,0],"white":[0.7,0.6,0.5]}]
}
```

Use normalized linear samples before a nonlinear transform for the edge test. Keep the pixel, exposure and camera fixed. For bypass evidence add a `bypasses` array of records containing `pass`, `controlScope`, `bypassScope`, `fullHash` and `bypassHash`. Use matching scope IDs covering the same moment and hashes computed on equivalent buffers. An identical image can be intentional. Different bytes alone do not establish an improvement. The check only covers the supplied passes, edges and comparisons. Exit 2 means incomplete or invalid evidence, 1 means a mismatch and 0 means no hard failure. Inspect review flags separately.
