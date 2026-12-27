# Choosing a web effect

Name the event, the affected surface and the visible consequence. Start with the smallest implementation that can express it in the existing renderer. The skills below supply original modules. Read the relevant entry only when the corresponding problem arises. Use the same method in the host stack if the module is unavailable or a different platform fits better.

## Decide which data needs to change

- **A surface changes now.** See shader surfaces in `real-time-rendering`. Establish undistorted registration, derive a height or mask from the input, then change a single property such as sampling position or reflected light. Keep the mask visible as a diagnostic view. Derive normals from the displaced surface when light should move with it.
- **The response persists.** See fluid motion in `world-dynamics`. Inject velocity and density in field coordinates, solve pressure, then advect the visible quantity. Inspect velocity before tuning color. Feed the resulting dye into opacity or sample neighboring cells to drive a distortion. A still finger should not accumulate unbounded force.
- **Separate objects carry the response.** See sprite scenes in `make-animation`. Spawn from the actual source, preserve overlap order and bound travel through the shutter interval. To carry sprites in a flow, sample velocity at their positions, convert cells per second to scene units, then integrate on the same tick as the field.
- **The subject moves in depth.** Use `interactive-3d`. Resolve hits through the camera that drew the frame. Anchor the effect to the hit in object space. Project the same point again after motion and verify that an intervening surface hides it.
- **The effect depends on the completed frame.** See render passes in `real-time-rendering`. Keep the scene color intact. Extract the contributing pixels, filter them on distinct targets and recombine once. Bypass the whole dependent group together. Verify that the final output transform happens exactly once.

## Connect the layers

For a dragged ink trail, measure the content rectangle once per layout change and update its position on scroll. Convert the pointer to top-left UV. Resample the gesture on simulation ticks and inject each displacement once. Sample the resulting dye at the same UV in the material. Flip the vertical coordinate at one boundary only if the renderer needs it. A display resize changes the output buffer. A grid resize also changes velocity units, so rescale the field or reset it deliberately.

Compare a static smear, a moving wake and the same wake with highlights. Keep the simplest version where the direction and character of the stroke remain legible. When the GPU path fails, return the original element and preserve the action.

## Make the response specific

Define a cause the audience can perceive. For a surface dragged by a finger, compare a slow press, a fast stroke and a near miss. A drag might change local velocity, stretching highlights downstream while an untouched region stays still. A different material needs a different response. If an unrelated object would produce the exact same effect, revisit the mapping.

For a simulation, keep the read and write buffers distinct. Separate simulation resolution from display resolution. Step consistently across refresh rates, bound catch-up after suspension and define when to retain or reset history. For a deterministic replay, use a known seed and the same input sequence. For backward travel, use checkpoints or a reversible parameterization where the effect requires it.

Inspect the same frame with the effect disabled, isolated and integrated. Measure frame time on the intended device and compare the least powerful supported path. Cut passes that add cost without improving the moment. Preserve meaning with reduced motion, missing textures and graphics-context failure. See `screen.md` for input registration and `finish.md` for delivery checks.
