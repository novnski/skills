# Fluid Motion

Use a simulation when previous input should affect the next stroke. Choose the behavior from the material. A wake carries direction after the source leaves. A wash keeps color while circulation dies. Control those lifetimes separately. If the shape should track a fixed scroll position exactly, consider a reversible field instead.

**Choose the representation.** Track what the source leaves behind and how the receiver changes. A broad sheet, a timed ripple and detached spray behave differently. For contact timing, smoke, liquid volume, cache and replay decisions read [direct contact and persistence](contact.md). The bundled dye grid handles 2D transport.

For a reusable field, start with [C++20 water and dye](water-runtime.md). `Flow` takes positions, velocities and radii in physical units. The JavaScript implementation below takes normalized positions, cells per second and cell radii. Convert once at the boundary. A downward image stroke maps to +Z only when the chosen projection makes those directions coincide.

For a shoreline, waves crossing an inlet, reflected ripples, foam memory and solid obstacles, read [waves over a fixed bed](shore-waves.md). Use `scripts/shore-waves.mjs` for a local linear shallow-water approximation and `node scripts/wave-report.mjs` for a repeatable pulse, barrier and decay check. Use the host solver for moving shorelines, overturning waves and strong displacement.

## Build a small field first

Use [flow.mjs](../scripts/flow.mjs) for a dependency-free 2D incompressible flow approximation. Pick a grid proportional to the displayed rectangle so cells stay close to square. Position uses normalized top-left coordinates. Impulses add grid cells per second, radius uses cells, time uses seconds. It returns live row-major scalar dye and face velocities. Map dye to opacity, refraction or another material parameter in the host. Keep input and display resolutions independent. Supply the host's upload function when calling `tick`. The import starts at the package root.

```js
import { flow } from "./scripts/flow.mjs";
const field = flow(96, 64, { drag: 1.8, fade: 0.7, iterations: 24 });
const step = 1 / 60;
function tick(strokes, uploadDensity) {
  for (const { u, v, du, dv } of strokes) {
    field.impulse(u, v, du * field.width * 5, dv * field.height * 5, 4, 0.25);
  }
  field.advance(step);
  uploadDensity(field.dye, field.width, field.height);
}
```

Resample input at fixed simulation ticks. Use normalized displacement since the previous tick for `du,dv`. Split a long stroke spatially and divide its total impulse and dye among samples. Clear the previous pointer on lift. Bound catch-up after a pause. Use `field.clear()` for restart, or checkpoint a copy of `xFlow`, `yFlow` and `dye` for scrubbing.

## Move work to the GPU only when needed

Keep a readable texture and a distinct output for each evolving quantity. Store signed velocity in two floating channels and dye or pressure in a scalar channel where renderable. Check attachment completeness and filtering support. Use manual four-tap interpolation if linear float sampling is unavailable. Keep a CPU or still path.

Apply impulses, backtrace velocity, compute divergence, iterate pressure with alternating targets, subtract its gradient, then transport and fade the dye with the corrected velocity. Match the face locations and closed walls of the CPU version. Convert velocity from grid units to UV per second before sampling a finer dye texture. A history texture survives a frame. A temporary pressure target can be reused after projection.

For a fixed stroke and comparisons in physical units use `scripts/replay.mjs` with `examples/stroke.json`. See [matched replay](contact.md#replay-at-matched-times) for the replay, wall, direction and decay checks. Separate simulation quality from display resolution.

## Judge the motion

Compare the velocity field, dye and final image for a tap, a slow arc, a fast reversal and a stroke along a wall. Check direction, leakage to the opposite edge, decay and recovery after suspension. If detail disappears, inspect grid scale and distance travelled per step before adding turbulence. For reduced motion keep the same information or response available without a drifting field.

For a GPU port compare with [NVIDIA's grid fluid chapter](https://developer.nvidia.com/gpugems/gpugems/part-vi-beyond-triangles/chapter-38-fast-fluid-dynamics-simulation-gpu). Import flow from the bundled `scripts/flow.mjs` as a CPU reference. Replay one fixed stroke. Match grid spacing, boundary conditions and time step, then compare divergence and wake travel before increasing resolution. Use separate read and write targets in the host backend.
