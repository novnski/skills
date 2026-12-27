# Keep the right surface sharp

Save the sharp source, linear depth, signed circle of confusion, near and far contributions, rejection mask and final image for one fixed camera. Repeat with a thin foreground object crossing the subject. If the raw image is already soft, first check render scale, mip selection, camera motion and the source lens.

## Direct a focus change

1. Pick the plane the viewer should follow. Use **positive axial distance** along the camera's forward axis, in the same units as linearized pixel depth. A target at the edge of the frame can have a longer radial distance while staying on the same plane. Check center and edge. Reconstruct depth using the real projection, including reversed Z or a logarithmic encoding. Give missing depth, transparent layers and the sky explicit policies.
2. For a perspective thin lens the signed radius in render pixels is proportional to `1 − focusDepth / depth`. Negative is near, zero is sharp and positive is far. With focal length f, f-number N, focus distance s greater than f, effective horizontal sensor width w and render width W, the radius at infinity is `W × f² / (2 × w × N × (s − f))`. Use one physical unit throughout. Recompute it for each focus distance and internal size. Do not treat a diameter as a radius. Prefer the engine's own lens model for anamorphic, tilted or orthographic views.
3. Keep near and far layers separate on reduction. Do not average signed radii across the silhouette. Reject foreground samples when gathering far color, propagate near coverage beyond the original silhouette and composite premultiplied near color over the far result. A sharp foreground must still occlude a soft background. A single depth layer cannot recover hidden color behind a defocused foreground. Use another layer or a lens render for critical occlusions.
4. Follow a named target through a short occlusion. Decide whether to hold the last reliable distance or pull to a second subject. Smooth the chosen target over elapsed time. Keep the rate independent of frame rate. Do not chase a rail passing through the center. Compare sharp, near, transition, far and return at playback speed. Keep HUD and gameplay cues legible.

### Optional GLSL

Insert `focusHistoryGLSL` from `scripts/composite.mjs` once in a high-precision fragment shader. It provides math only. Pass positive finite distances, a nonnegative far radius and a finite tolerance in depth units. Clamp the signed radius to the pass support before sampling. Reject invalid depth before division. For a focus distance of 2 m and a radius at infinity of 6 px, surfaces at 1, 2 and 4 m should give −6, 0 and +3 px. Test the resolution at which the pass actually runs.

## Reuse a sample only when it still belongs

The chain's `resetHistory` invalidates the whole view. Its absence proves nothing about a particular pixel. Use a separate, persistent history per camera and resolution. Commit it after a successful view. Never use the chain's rotating scratch targets for persistent history.

- Map the same surface to its **previous** screen position. Include object deformation and the two jitter offsets exactly once. Test the sign and units of the motion vectors by moving a known marker one pixel. The current and previous axial depths may legitimately differ during a camera move.
- Project that point into the previous camera to obtain expected previous depth. Compare it with history depth in that same space. With `historyDepthMatches(previousUV, 1.0 / previousSize, expected, stored, tolerance)` supply a nearest previous depth and a tolerance justified by depth precision and slope. Reject behind-camera, missing, offscreen and incompatible samples. Check each contributing tap for a wider footprint. A filtered mix of unrelated depths can pass accidentally.
- Reject incompatible IDs, normals or large changes to the signed blur footprint, even at matching depth. For a focus pull reduce history confidence as the radius changes. Use a reactive mask or the current frame for flashes, rapidly changing specular light, spray and transparent motion. Rescale valid pre-exposed color into the same exposure before comparison. Only then clamp history to a supported neighborhood and blend. Fall back to the current pixel on rejection.
- On cuts, seeks, lost history, lens jumps and topology changes, explicitly clear or bypass incompatible history. Keep this distinct from a gradual focus pull. Verify the actual cleared buffer with the [pass trace](diagnosis.md). A reset request alone cannot prove the shader respected it.

## Rejection checks

| Trial | Failure to look for |
|---|---|
| Move a thin near rail across a bright sign. Freeze just after it clears. | A halo on the rail or a dark trail in the exposed sign. Inspect near coverage, previous depth and the acceptance mask. |
| Keep the camera fixed and move only focus from face to wall and back. | Brightness breathing, an old blurred face persisting or sharp hair bleeding into the wall. Compare a frame with zero history weight. |
| Translate the camera forward with a static subject. | Rejecting a valid surface because current depth was compared directly to stored previous depth. |
| Flash once, then pause, resize, bypass and return. | A second flash, an afterimage, reuse of another view's history or a double display transform. Check the cue separately from accidental flicker. |

See [Epic's cinematic depth of field](https://dev.epicgames.com/documentation/en-us/unreal-engine/cinematic-depth-of-field-in-unreal-engine), [Three.js depth of field inputs](https://threejs.org/docs/pages/DepthOfFieldNode.html) and [Yang et al. on history validation](https://research.nvidia.com/labs/rtr/publication/yang2020survey/).
