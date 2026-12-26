# Light through a threshold

This is a diagnostic exercise for [Make 3D](../../skills/make-3d/SKILL.md), [Real-Time Rendering](../../skills/real-time-rendering/SKILL.md) and [Make Games](../../skills/make-games/SKILL.md). Use a permitted scene in the intended renderer. The [visual benchmark](realism.md) judges art direction separately. Keep private captures, large assets, caches and local manifests outside the checkout.

## Decide what would disprove the result

- An exposure change can make a dark corner readable with the lighting unchanged. The sun patch can move because the camera, sun or time changed. Reject an unmatched pair and repeat the capture. If a toggle also turns off skylight, call it a combined change.
- A white highlight can be painted into base color. A second coplanar floor can punch holes in a reflection. A reflected camera can lose sight of the neighbor before the player does. A dark material or a blank frame can produce a misleadingly small difference.
- A moving lamp can shine through an opaque partition. A prop can retain its old shadow. An old bake can survive a moved aperture. A single world-space trigger can erase the contribution of a room still visible through a doorway.
- A smooth rail can bypass player collision. Holding forward against a wall can continue footstep sounds. Frame timing measured under a paused simulation or a controlled replay cannot establish performance.
- An inspection crop, older build or preview can be mistaken for the deliverable. Reopen the named master or launch the exact packaged entry. Preserve the role, version and digest of the file tested.

## Give the builder a short brief

> In the supplied environment, make daylight through one opening explain a patch of light, color on a shaded wall and a reflection that shifts as I move. Keep the location original. Include a sheltered dry patch, a wet patch, a solid partition and a neighboring space that survives turning around. Show what can be computed once and what must respond to movement. Give me the actual entry point and evidence of the weakest transition.

For a game, add a portable lamp, an obstacle and a reason to cross and return. For an offline asset, use cameras and a material swatch. Do not replace the requested engine or infer playability from the asset test.

## Observe before fixing

1. Record scale, light direction, the opening's dimensions, camera transforms, exposure, source revision, active renderer, internal and displayed sizes and timing conditions. Preselect a stable shaded receiver and an unobstructed control. Record a repeated unchanged view to estimate variation. Check screenshots at normal size and in the affected regions.
2. Hold the camera and lights. Isolate the indirect term, preserving direct light and sky. Confirm the footprint of the cast shadow and inspect the shaded receiver's color. Use raw direct and indirect passes when available. The total lit region may also receive bounce. Avoid demanding identical final pixels there.
3. Move a measured distance sideways. Follow a particular reflected edge across wet, worn and dry patches. Rotate the light independently. A material with a painted highlight should fail this test. Inspect the depth and normal views before changing the shader.
4. For the interactive route, capture two nearby positions straddling the threshold with one orientation. Repeat facing back, then walk the same path in both directions with normal history. Move the lamp behind the partition, change an opening and confirm that affected caches must be renewed. Hold input against the obstacle, release, turn and come back. Log the actual displaced distance and contact cues.
5. On a disposable variant, deliberately hide the adjacent room one step too soon. The affected doorway region should show a discontinuity. Restore the correct visibility test and replay the identical positions. Also deliberately change exposure during a lighting comparison. The latter pair should be rejected before interpreting its pixels.
6. Deliver the before, fault and restored observations with their exact viewing conditions. Report the visual verdict, interaction failures, native frame costs and unknowns separately. Keep the unmodified control even if the experiment fails.

## Interpretation

A per-region difference locates a change. Check the first diverging pass, the underlying state and the moving route before naming the cause. Decide tolerances from repeat noise, camera precision, expected parallax and the budget of the actual project. Neither zero difference nor a large change automatically signifies success.

## Reproducible calibration

Use the [project installation instructions](README.md) and run `node "$suite/light-replay.mjs" "$out"` once in a fresh installation of Make 3D and Real-Time Rendering. Set DCC to a Blender 5.3-compatible executable. The script builds a small original ceramics room and declares an independent control by turning off diffuse bounces in a second process.

The room uses diffuse-only surfaces, cool sky and a fixed sun filtered by roof ribs. The runner reopens the same master, reads back full and direct-light EXRs as bottom-origin float buffers, and checks two patches with the installed comparator. It requires more red spill than green or blue on a neutral wall and very little change in direct illumination. It also checks the actual exported diagnostic PNG against the separate no-bounce render, verifies the file hashes, refuses reuse of an output directory and rejects a changed exposure. The numeric tolerances are specific to this scene. The equivalence of these two pictures does not generalize to glossy, emissive or transmitting materials.

Inspect `indirect-on/full.png`, `indirect-on/without-diffuse-indirect.png`, `indirect-off/full.png` and `light-check.json`. This is an offline control for contribution accounting, not a frame-rate or artistic test. Use the threshold exercise above in the intended runtime.
