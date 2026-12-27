# Waves with a bed, a boundary and memory

Use `scripts/shore-waves.mjs` for small-amplitude surface waves over a fixed depth map and simple foam transport. Use `flow.mjs` for a moving dye or velocity field without free-surface elevation. Use a more complete free-surface or wetting and drying solution when the bed changes, water overturns, overtops a sill or moves large objects. The helper is a visual model and does not predict engineering loads.

## Run the closed-basin check

```sh
node scripts/wave-report.mjs
```

The report uses a 96 by 52 basin, a 0.2 m spacing, a one-metre resting depth and an initial crest. A receiver 10 m away sees a signal after about three seconds. A continuous dry barrier leaves the other side at rest. With no new source, a half-second foam half-life leaves one quarter coverage after one second at 36 and 72 steps per second. The command also checks decay and change in integrated surface elevation. These checks apply to this fixture. Repeat them on the project geometry and examine the rendered result.

## Use in a host

```js
import { shoreWaves } from './scripts/shore-waves.mjs';
const field = shoreWaves({width, height, depth, cell, drag: 0.3, halfLife: 0.85});
const steps = Math.ceil(1 / (fps * field.safeStep));
const dt = 1 / (fps * steps);
for (let tick = 0; tick < steps; tick++) {
  // Add any source here using physical time, before each step.
  field.step(dt);
}
```

Depth is positive resting water depth in metres, sampled at square cell centers. Use zero for solid rock or disconnected dry pockets, including obstacles below a projecting shelf. The grid is row-major. Cell i owns the +X and +Z face velocities u[i] and v[i] in m/s. The outer boundary is closed. The level array holds signed displacement from rest in metres. The helper advances face velocities from the surface slope, then uses shared depth-weighted face fluxes to update elevation. It uses linearized gravity waves with damping. See [numerical methods for the shallow-water equations](https://climate.ucdavis.edu/AOSS605-NumericalMethodsLectures.pdf#page=19) for background.

Keep a fixed step at or below safeStep. Use the same number of steps per film frame regardless of render speed. Check that excursions are small relative to local depth. The solver cannot move the wet boundary or prevent negative total depth for an excessive drive. Rebuild the field if depth changes. For a stable replay start with reset(), restore any initial displacement and replay all forcing or load an identical cached state. Camera cuts must not restart the waves.

## Connect to open water

1. Use the host swell as a drive in an offshore band. Ramp in over several cells. For a relaxation rate k per second blend level toward the desired displacement with weight `1 - exp(-k * dt)`. Keep the drive away from rock and enclosed pockets. Warm up before the first shot. Forcing can change mean elevation, so track it separately from closed-basin conservation.
2. Blend the simulated displacement and its spatial gradient into the open-water surface over the same region. Use identical units, origin and sample time for intersection, normals, reflection and boat support. Leave buoyancy on the analytic swell only where the numerical blend is zero. Test the hull waterline from both directions at peak and trough.
3. The source array is the fraction of new foam coverage from local compression and positive crest height relative to depth in a step. The breaking parameter sets the ratio threshold. The foam array carries retained coverage between cells with a bounded upwind approximation. It is a visual tracer, not conserved liquid volume. Use the instantaneous source for bursts, foam for drifting residue and a separate, slower history on the stationary rock. Free droplets can follow ballistic trajectories with the shared gravity and clock. Do not emit on every near-shore pixel.
4. For a baked sequence store displacement, foam, receiver wetness and impact separately. Include calibration, sample rate, start time, grid transform and a final interpolation sample. Clamp to the cached time range. Interpolate adjacent samples, decode signed heights before use and filter the final normal at the projected footprint. Review a fixed receiver at approach, peak, splash and retreat. Check a lee pocket and a newly moved barrier.
