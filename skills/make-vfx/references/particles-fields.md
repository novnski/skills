# Particles, fields, fluids and volumes

Start from the phenomenon and the scale at which it will be seen. A handful of drawn shapes can describe a splash more clearly than a dense simulation. Use a solver when interaction, perspective, lighting or reuse needs it. Design the main moving shape first. Inspect it without fine particles.

## Choose the simplest behavior that reads

Define a source in space and time and the receiving surface. Decide when particles detach. Carry the appropriate source velocity into released material and use one clock for the initial displacement, airborne paths, contact and settling. Confirm the response starts where the event happens. A wake should persist after its source moves away. Check before, during and after against the clean shot.

- For independent marks see the sprite scenes guide in `make-animation` when available. Set a stable seed, distribute births along the travelled path, budget steady count as emission rate times mean lifetime and allow room for bursts. Check bounds, overlap and filter cost at peak density.
- For coupled motion see the fluid motion guide in `world-dynamics` if available for field choice, a surface strike, playback and diagnostics. A 2D field can advect a texture. Bulk liquid needs volume and collision handling. For smoke check buoyancy, source scale and dissipation. Match any secondary spray or glow to the same event.

- **Weather.** Sample the same time, wind and precipitation as the rest of the scene. Carry wind into streaks, spray and smoke in their own space. Use accepted surface hits for splash locations. Keep one owner for wetness and feed the same contact time to runoff, visible spray and sound. Test a wind reversal, shelter and a dry interval.
- **Granular material and fragments.** Establish support and failure order. Weight size distribution toward a few readable masses. Match friction, spin, sleeping and settling to the substrate. Carry dust from actual separation and impacts. Inspect for chatter, floating resting pieces and repeated identical rotations.
- **Attraction, swarms and graphic fields.** Make the governing behavior observable. Test one path and a small group before scaling up. Animate target motion, neighborhood response and arrival independently. Preserve clear shapes at crossings. A curl field can produce coherent eddies but cannot by itself enforce collision, density or a believable flock.
- **Light through participating media.** For a homogeneous segment of length d and extinction coefficient σ, transmittance is `exp(-σ*d)`. When marching, use the actual step length so doubling samples does not double opacity. Accumulate front to back with remaining transmittance. Inspect shadowing inside the medium, light direction and temporal noise when the camera moves. A bright fog wash can remove all depth.

## Deliver and debug

Compare coarse and refined behavior at matched times. Cache the approved simulation and its inputs. Reopen a middle frame. Check a discontinuous seek and replay from a known checkpoint. Reverse time requires stored history or an analytic response. Test the target representation for clipped bounds, transparency, missed collisions and performance.

For implementation details see [Houdini particle sourcing](https://www.sidefx.com/docs/houdini/nodes/dop/popsource), [moving collision geometry](https://www.sidefx.com/docs/houdini/nodes/sop/collisionsource.html) and [Niagara scalability](https://dev.epicgames.com/documentation/unreal-engine/scalability-and-best-practices-for-niagara). Check the installed renderer and version. Use [materials and light](light-materials.md) for shading, compositing and filtering.
