# Direct contact and persistence

For free spray, individual particles plus collision may be enough. For liquid whose bulk must displace, conserve volume and drive secondary spray, consider a free-surface solver such as FLIP. For material whose deformation and constitutive response matter, investigate a supported material point method. For thin constrained surfaces, fibers or small collections of interacting elements, consider a position-based solver. Check the actual material models and available coupling in the installed tool. Test one representative boundary before committing. Compare [SideFX MPM](https://www.sidefx.com/docs/houdini/mpm/workflow), [FLIP](https://www.sidefx.com/docs/houdini/nodes/dop/flipsolver) and [Vellum versus FLIP](https://www.sidefx.com/docs/houdini/vellum/vellumvsflip).

The dye solver in [flow.mjs](../scripts/flow.mjs) models a sheet of flow. It can carry a mark but has no free surface, breaking waves, depth, solid obstacles inside the field or volume conservation for a liquid body. Use the host's particle, surface or volume solver for those requirements. For a single isolated ripple, a timed radial displacement may be enough. For repeated impacts in shallow water over a fixed bed, use the [C++20 basin](water-runtime.md) or the [JavaScript wave study](shore-waves.md).

## Work through a surface strike

1. Establish the instant and point of contact in the same coordinates as the surface. Inspect the clean plate and collision proxy. Sample relative velocity along the local normal. A glancing strike should differ from a perpendicular one.
2. Build the displacement or graphic contact shape. A shallow skim can throw a sheet along travel with a lower wake behind it. Separate the continuous sheet, torn edges, heavy drops, fine mist and returning ripples where visible. In 2D, redraw the silhouette as it opens, breaks and rejoins the surface. Preserve useful negative space.
3. Integrate released drops using the scene clock. Gravity bends their paths. Air drag affects small mist strongly. Sweep the segment from the previous position to the new one or substep near thin colliders. At re-entry, remove, merge or emit a smaller response. Bound the number of generations.
4. Let the receiver change. A ripple begins at its own impact time. Use surface distance from that impact and elapsed time to place its front. Attenuate with distance and time. Decide how boundaries reflect or interrupt it. Distort reflections and illumination consistently with the surface normals.
5. Check before contact, maximum spread and the settling interval against the clean shot. A particle pass may be hiding a missing depression, a reflection crossing the wrong object or a disconnected shadow. Keep only layers that earn their place.

## Pick the field and verify the result

- **Smoke, clouds and mist.** Design sources, obstacles, prevailing flow and buoyancy at a useful scale. Inspect density slices, velocity and boundaries before increasing resolution. A fine turbulent field cannot restore a missing broad roll. Check dissipation against travel time. Separate density, emission and scattering so bright regions do not automatically become opaque. Test the volume against light and dark backgrounds.
- **Liquids.** Check units, closed collision geometry, surface thickness, inflow and outflow, particle separation and pressure behavior. Compare volume over time where conservation is expected. Inspect the reconstructed mesh at the silhouette and thin sheets. Excessive smoothing can erase breakup. Derive foam or spray from meaningful curvature, speed or impact regions and let it persist after the trigger falls.

A useful lesson from [Pixar's 2026 fire production paper](https://research.pixar.com/docs/2026.SiggraphTalks.GGL.pdf) is to connect the event to changes in its surroundings. For a fictional spreading transformation, store first arrival time on the receiver. Derive a moving active edge from local elapsed time. Drive temporary illumination, delayed material change, secondary release and a persistent mark from that same history with different response curves. Check the bare receiver pass. It should explain where the event has been even after the active effect disappears. Keep high-detail simulation near decisive interactions and use less expensive art-directed representations where the camera cannot distinguish them.

For interactive work, store checkpoints or evaluate analytically when reversal is required. Reset feedback buffers on discontinuous seeks, resizes or camera cuts as appropriate. A negative time step does not undo random births or dissipative integration. Compare the same moment after forward play, backward seek and restart. In offline work, cache the approved coarse behavior, record invalidating inputs and compare the refined result at matched times. Check a reopened frame from the middle with the source cache unavailable to expose missing dependencies before handoff.

## Separate numerical errors from artistic choices

Record the stroke once in field coordinates. Display velocity direction, density and the final shaded response separately. Compare the same instant after halving the time step, then after changing grid resolution. Keep physical speed and brush footprint fixed by rescaling their grid units. If the direction changes when only the display resolution changes, check coordinate conversion. If a dye front vanishes while velocity persists, inspect interpolation and dye loss before increasing force.

## Replay at matched times

Copy the field and replay modules together or import them from the installed package. Read `examples/stroke.json` into `stroke`. It is a single rightward stroke intended to stay near the left side of the domain. The limits illustrate one fixture. Choose limits from the intended phenomenon and matched observations. This is optional local simulation work, separate from a visual review.

Run from the package root. Save the JSON output with the input and revision, or pass the same object to the host's evidence writer.

```sh
node --input-type=module <<'JS'
import { readFileSync } from "node:fs";
import { replayStrokes, reviewWake, compareFields } from "./scripts/replay.mjs";
const stroke = JSON.parse(readFileSync("examples/stroke.json", "utf8"));
const coarse = replayStrokes(stroke, [64, 36]);
const fine = replayStrokes(stroke, [128, 72]);
const checks = [coarse, fine].map(capture => reviewWake(capture, stroke.limits));
const differences = compareFields(coarse, fine, { distance: 2, speed: 1 });
console.log(JSON.stringify({ coarse, fine, checks, differences }));
if (checks.some(c => !Object.values(c).every(Boolean)) ||
    differences.some(d => d.status !== "PASS")) process.exitCode = 1;
JS
```

Tick zero describes rest. A stroke at tick zero is applied before the first advance. Coordinates and radius are physical domain units and velocity is the added speed in those units per second. Display scaling must not alter the field clock. The helper rejects grids that would stretch the circular brush. Use one unit for both dimensions and a matching aspect ratio.

Check each returned Boolean and inspect differences. The wake fixture checks zero input, forward centroid travel, maximum flow through the stored right or bottom faces, dye leaking into the last tenth of the horizontal extent and falloff after input stops. The opposite two faces are closed implicitly by this solver. Change the probe when evaluating a different direction or a periodic domain. For reversals compare signed travel per interval and watch the memory of the old stroke. Do not assume instant reversal.

Use `inspectField(field, domain)` for observations from an actual host. Adapt GPU readback to the solver's row order, face locations and units. Use matching field times and inputs when comparing runs. A centroid match cannot reveal a split wake or loss of fine detail. A missing sample remains unverified.
