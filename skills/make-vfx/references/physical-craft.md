# Weight, contact and physical performance

Use physical reasoning to decide what moves, what resists and what changes as a result. Choose which laws the piece respects. A graphic smear, impossible fold or stretched instant works when the viewer can still follow the action. Do not make every shot realistic. Make the chosen departures legible.

For particles, fields, fluids, volumes and caches use [particles and simulation](particles-fields.md). For surface response, shading, texture, light and shadow use [materials and light](light-materials.md). For framing and continuity use [cinematography](cinematography.md). For scale, space and scenery use [environments](environments.md).

## Establish a measurable world

Find a known length, a duration and a contact surface. Record the units, up axis, ground, gravity direction, camera, time origin and any intentional time scaling. In a drawing, use a recurring body length, perspective grid or prop. In a scene exchange, measure the transformed object after import. Parent scale and unit conversion can invalidate an apparently correct local value. See [OpenUSD linear units](https://openusd.org/release/api/group___usd_geom_linear_units__group.html) and [animated time](https://openusd.org/release/user_guides/time_and_animated_values.html).

Watch relevant movement or inspect consecutive reference poses. Mark the last supported instant, release, maximum extension, contact, deepest compression and recovery as applicable. Look for differences between the leading mass, the extremities and what the environment does. Use footage you can legitimately study. Keep observations separate from assumptions. For an unfamiliar animal, machine or material, check its actual range and construction before polishing.

## Work out the forces

- In gravity alone, vertical position is `y0 + vy*t - g*t*t/2` with up positive. Horizontal speed stays constant. For equal takeoff and landing heights and flight time T, launch speed is `g*T/2` and height is `g*T*T/8`. At Earth scale a 0.60 s flight rises about 0.44 m. A one-metre rise needs roughly 0.90 s in the air. Sample at the delivery clock and inspect the nearest frames to contact. Change the arc, scale or deliberate time treatment if the numbers disagree.
- Two freely falling masses have the same gravitational acceleration in the absence of drag. Show weight through effort, momentum, the time and distance needed to brake, pressure on supports and the response of other things. At the same speed a heavier load carries more momentum. Stopping it in the same time requires a larger average net force.
- In a simple bounce against a fixed surface, the rebound speed normal to it is the incoming magnitude times restitution. Under the same gravity the next height scales with restitution squared. Repeated equal-height impacts need an energy source. Let an active performer push off, or make the violation deliberate.
- Track translation and rotation separately. A rolling wheel without slip travels radius times angle in radians. A tool swings around a grip until release, then its center of mass follows the flight. A changing pivot with no handoff looks like sliding. For a mechanism, draw the linkage and check every joint at both extremes.
- Air, water and soft material change the motion. A broad sheet tumbles and catches air. A submerged body meets drag and buoyancy, displaces water and leaves a wake. Avoid applying a generic spring or slow ease to every mass. An impact may stop sharply while attached fabric continues.

## Block a performance that carries weight

Start with a silhouette and a side or overhead view. Track a few landmarks through time. In a static balanced pose the projected center of mass normally lies inside the support area. In dynamic motion it can travel outside that area. Show how momentum, a new support or an external force prevents a fall. Keep a planted point fixed in world space for the loaded interval. On a moving support, hold it in that support’s local space instead. Roll a foot through heel, ball and toes where the gait calls for it.

For character work, locate pelvis, rib cage, shoulder girdle, head and the load-bearing chain. A hand lifting a full case can tighten before the case moves. The torso shifts, the handle takes tension, then the load breaks contact. On set-down, meet the surface, absorb the remaining motion, release the fingers and let the body recover. Check the negative space around limbs. Watch from the final camera for hidden contacts. Use IK for planted constraints and FK for free arcs when useful. Match the pose when switching spaces and inspect both sides of the switch.

In drawn work, redraw the weight-bearing shapes through a turn. Move internal landmarks around the form, change overlaps, compress the supporting side and extend the free side. A smear should connect credible poses and occupy the time of the fast action. Inspect a held pose long enough to read intent. A rigid cutout can be exactly right for a hinge. An organic turn usually changes contour and visible anatomy. Decide where volume is conserved, exaggerated or deliberately lost.

## Secondary motion and simulation

Separate the driven action from the response. Animate the support first. For hair, tails and cables, preserve attachment and length where appropriate. Follow the traveling bend along the chain, stagger changes of direction, then damp according to stiffness. Inspect penetration under fast reversals. For cloth, test pinned points, thickness, friction, stretch and self-contact in a coarse version before adding folds. A heavier hem can lag while a taut seam transmits a pull immediately. Keep a clean rest shape and stable topology for a reusable cache.

For soft bodies decide whether the material springs back, yields permanently, fractures or flows. Match the response at the contact patch and the far side. Compression of nearly incompressible material needs lateral displacement. Dry brittle material may separate abruptly with few large pieces before fines. Distinguish a designed graphic response from a physical prediction.

Use stable solver time steps. Separate simulation time from display refresh. Compare a difficult interval at smaller steps and higher constraint iterations independently. More iterations can help a constraint converge. Smaller steps can catch fast motion that skipped an obstacle. Preserve seeds, solver versions, start state and cache dependencies. Check for drift by seeking, replaying and reopening. A deterministic seed alone does not guarantee identical parallel solver results. See [fixed time stepping](https://gafferongames.com/post/fix_your_timestep/).

## Repair an unconvincing landing

1. Disable effects and camera motion in a review copy. Plot the mass path and the support point. If the body eases to a halt before contact, restore incoming speed and let the support stop it.
2. Step through the last airborne frame, contact and maximum load. If the sole drifts, lock the planted region, repair the chain above it and release at push-off. If the object intersects, fix timing, collision thickness or sampling before adding a dust puff.
3. Restore lighting. Inspect the contact patch, cast shadow, occlusion and reflection against the same surface. A shadow that does not close the gap can undo a correct pose.
4. Restore deformation, loose parts, sound and debris. Align each with its actual cause. Test at speed with and without sound and from the delivery camera. A stylistic exception should improve the performance when compared in motion.

For practical implementation compare the installed tools with [Blender rigging fundamentals](https://studio.blender.org/training/rigging-fundamentals/), [collision shapes](https://docs.blender.org/manual/en/latest/physics/rigid_body/properties/collisions.html) and [cloth settings](https://docs.blender.org/manual/en/latest/physics/cloth/settings/physical_properties.html). When transferring a performance between proportions, preserve the interaction in world space. Retargeting joint angles alone can move a grip off the handle or shorten a stride. Re-solve the contact interval and blend into the incoming and outgoing arcs. Recheck silhouette and intent from the delivery camera.
