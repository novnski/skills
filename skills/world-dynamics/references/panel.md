# Bake a small cloth proxy

Use [panel.mjs](../scripts/panel.mjs) for an indexed prototype, a controlled wind comparison or a lightweight cache. It runs as an ES module with plain JavaScript in a browser or Node. Use a dedicated cloth solver for production layers, self-collision, friction, continuous collision detection or calibrated material fitting. This example has distance constraints, diagonal shear links, optional longer links for approximate bend resistance and discrete triangle contact against prescribed spheres. It cannot predict sail performance.

For portable C++20, use [cloth.hpp and its replay example](cloth-runtime.md). The two versions use the same force model and link order. For a comparison, use uniform air, identical pins, step, iterations and contact order. JavaScript accepts a target map and flat XYZ buffers. C++ uses typed triples, an ordered tick and optional per-face air. It also rejects unresolved contact and collapsed faces before committing a step.

## Mesh and units

- Supply flat world XYZ positions in metres and flat triples of triangle indices. Weld intended seams before simulating. Exclude duplicated UV splits, zero-area triangles, orphan vertices, trim and rigid pieces. Make a single vertex at a triangular sail tip. Closed shells must not accidentally count a lining twice.
- Provide explicit links as `[i,j,compliance]`, optionally followed by a positive rest length in metres. Use the same edge once. For a woven grid assign warp and weft from the pattern, shear across both diagonals, and flexible links between second neighbors only where appropriate. A longer chord is a bending shortcut that can also resist in-plane compression. It does not reproduce a hinge with a signed rest angle. Use a shell solver for that.
- Compliance in metres per newton is zero for a hard length constraint. Treat these as discrete link settings. They depend on mesh spacing and construction. Recheck at another resolution. The helper uses an [XPBD update](https://matthias-research.github.io/pages/publications/XPBD.pdf) with compliance divided by the squared substep and multipliers accumulated within the step. Small steps can help fast motion and stiff cloth.
- Supply fabric mass per area as `gsm`. The helper assigns one third of each triangle's rest mass to its vertices. Set `pins` to vertex indices. Each pin takes a world-space target for this step, falling back to its initial position if omitted. A pin at the wrong location can make the constraints impossible. Do not reuse a skinned position as an additional deformation after solving.

## Call from a host

```js
import {createPanel} from './scripts/panel.mjs'
const panel = createPanel({positions, triangles, links, pins, gsm: 310,
                           dt: 1/240, iterations: 14, damping: 3.4})
// Example for 24 fps, ten solver steps per video frame.
// Cache frame zero separately. Supply all moving targets at each substep.
for (let frame = 1; frame <= frames; frame++) {
  for (let i = 1; i <= 10; i++) {
    const time = ((frame - 1) * 10 + i) * panel.dt
    const {wind, targets, spheres} = poseAt(time)
    panel.step({wind, targets, spheres})
  }
  saveFrame(frame, panel.positions.slice())
}
```

Define `poseAt` and `saveFrame` in the project. Use an absolute simulation index or accumulator for other frame rates. The example values illustrate one setup. Pick a measured or reasoned mass for the actual fabric. Damping is an exponential rate per second. The default gravity is Y-down. Set `gravity: [0,0,-9.81]` for Z-up. Wind is air velocity in m/s in the same inertial frame. A step returns elapsed time and an approximate summed `pressureForceN` before constraint reactions. Do not add that force again if the host already couples the sail to the boat.

Use a Map of vertex index to target XYZ for `targets` and an array of `{center:[x,y,z],radius}` for `spheres`. Include the intended cloth clearance in each radius. Sphere contact projects the closest point on the triangle using its barycentric weights and inverse vertex masses. Recheck face interiors after the final sweep. A vertex-only check can miss the whole width of an intersection. Keep a known-good initial fit, use substeps for moving colliders, and switch methods if a thin fast layer tunnels. Very large pressure, coarse links, nearly coincident pins or conflicting constraints can make a step unstable. Validate the cache and reduce the step before shipping.

## Transfer and verification

Bind each detailed vertex to an intended source panel, triangle and rest barycentric coordinates. Store normal offset for stitching. Avoid nearest-point remapping each frame. Preserve separate attachments for ropes, hems, buttons and graphics. Under rotated parents, transform the result back to local coordinates exactly once. Update bounds, normals and tangents, and use the same deformed state for shadows and reflections.

Call `reset()` to restore the initial position, velocity and clock, then replay the same inputs. Verify fixed-step agreement at shared sample times, mass, support error, interior clearance, directional stretch, settling, time to fill, rest and the worst transition. Use a still-air run, opposite wind and a moving support as controls. A very high strain, a stuck crossing, a uniformly moving free edge or a different result after seeking invalidates the bake.
