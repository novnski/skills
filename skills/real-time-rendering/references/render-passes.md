# Render Passes

State what should change between the source and the final image. Identify what must stay untouched, especially type, controls, silhouettes and alpha. Capture a fixed moment so individual layers can be compared under identical exposure, input, camera and timing.

**Find the first bad image.** If an edge, exposure or highlight is already wrong in the source, fix that stage first. Use [pass diagnosis](diagnosis.md) for matte edges, color transforms, ghosting, history resets and recovery.

For depth of field, a focus pull, disocclusion or flicker read [focus and history](focus-history.md). Establish a sharp control and inspect foreground coverage and reprojected depth. The optional `focusHistoryGLSL` in `scripts/composite.mjs` supplies a signed blur radius and a depth consistency test.

If a portal or reflection drops objects in the source, inspect its own camera and visible set before changing the composite. For live scene lighting use the [lighting guide](lighting.md). For diffuse contribution in an offline Blender or Angelo still, use `make-3d` and the original scene. A delivered flat image alone cannot recover its light passes.

## Plan the image path

Draw the scene once into a known working space. Resolve multisampling before sampling. Keep depth and normal inputs alive only as long as needed. Choose an alpha convention at each boundary. For translucent blur, filter premultiplied color and coverage together. Apply nonlinear color transforms to straight color where alpha is nonzero, then restore the expected convention.

In an engine, connect the effect to the existing render graph at the stage where its inputs are valid. Identify who resolves depth, supplies motion vectors and presents the result. Translate the shader to the backend’s depth, origin and color conventions. Read back a near and far sample to compare with [the CPU reference](optics.md). Keep allocation, synchronization and image history in the engine.

For a synchronous JavaScript renderer, copy `scripts/composite.mjs`. Call `createChain` with adapters for two distinct scratch targets. Each enabled pass reads one color texture and completely writes a different target. The external scene stays intact. The last callback presents once, including when every effect is disabled. Passes own any auxiliary textures they allocate.

```js
import { createChain } from "./composite.mjs";
const chain = createChain({
  allocate: makeLinearTarget, release: target => target.dispose(),
  texture: target => target.texture, present: outputToDisplay
});
function render(width, height, seconds, enabled, bypass = []) {
  const previous = renderer.getRenderTarget();
  try {
    chain.resize(width, height);
    renderSceneInto(source);
    chain.draw(source.texture, [
      { id: "extract", group: "glow", run: extractHighlights, enabled },
      { id: "horizontal", group: "glow", run: blurAcross, enabled },
      { id: "vertical", group: "glow", run: blurDown, enabled },
      { id: "combine", group: "glow", run: addToSource, enabled }
    ], { seconds }, { bypass });
  } finally {
    renderer.setRenderTarget(previous);
  }
}
// Call chain.dispose() on teardown. Release the scene target separately.
```

The host supplies `run({input, target, source, frame, width, height})` and `present({input, source, frame, width, height})`. Use the supplied `source` for the original in the add pass. Keep dependent passes enabled as a group. For glow on an opaque scene use `highlightGLSL` and `gaussian` from the same module before recombining in linear light. Scale blur offsets by inverse source dimensions. Choose threshold from the actual highlight distribution. Adapt size and gain to the source.

For an intermediate capture use the optional `inspect` callback. Pass `{bypass:["glow"]}` as the fourth argument to `draw` for a controlled comparison. Check saved pass traces with `scripts/check.mjs` and the [diagnostic format](diagnosis.md). Read back the target before the next pass overwrites it.

## Integrate and compare

Fuse neighboring pointwise color operations when order is preserved. Keep a new sample boundary for neighborhood filters, coordinate warps that depend on previous results, and temporal history. Put tone mapping and display encoding in one final owner. Keep UI outside that path when it should remain sharp.

In a framework, register one render callback after transforms. If it takes over presentation, suppress the default second draw. Apply resize in drawing-buffer units. On teardown unregister first, restore host state and release only owned targets.

Compare all-off, the isolated contribution and the completed frame. Inspect a highlight, a near-black edge, transparent detail and a fast move. Repeat after resize, disable and remount. Keep a pass only when its contribution justifies the cost and survives the weakest supported device.

For an existing Three.js WebGPU host, inspect [RenderPipeline](https://threejs.org/docs/pages/RenderPipeline.html) at the installed revision. Connect a scene pass to one output first. Add a diagnostic depth or normal branch, then bypass it to check output transform and alpha. Keep a custom pass graph if one already owns the targets. A displaced cliff must also update the depth, mirror and shadow inputs.
