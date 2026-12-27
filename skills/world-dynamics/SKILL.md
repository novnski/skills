---
name: world-dynamics
description: "Build or diagnose weather, wind, cloth and fluid motion in games, shots and interactive scenes. Use for spatial gusts, shelter, rain, wetting and drying, garment fit, drape, sleeves, layered clothing, sails, flags, curtains, upholstery, stretch, seam tension, body contact and clipping, cloth caches, surface waves, wakes, shore foam, obstacle reflections, smoke, ink, dye transport, particles advected in a CPU or GPU velocity field and gesture-driven flow. Includes deterministic C++20 field, cloth and water helpers and optional JavaScript studies. Use for one effect or several interacting under the same clock."
license: MIT
metadata:
  author: novnski
  version: "0.1.0"
---

# World Dynamics

Start with one visible cause and one response. Mark where a gust reaches the sail, which edge releases first and how long it takes the wake to fade. For an isolated sleeve or an ink stroke, go straight to that route. Keep the project's solver, authoring tools and physical scale when already established.

## Weather and wind

Use [weather, exposure and recovery](references/weather.md) for a spatial gust, a shower passing over cover, a wet surface drying or several systems sharing conditions. `scripts/weather.hpp` samples absolute air and drop velocities, rain and atmospheric extinction. It also advances a separate retained film on each moving or stationary receiver.

Establish wind direction in world space. Mark exposed and sheltered points. Follow one feature between them before adding small flutter or spray. A roof may stop rain while admitting a breeze. After the shower ends, inspect the retained water independently of the number of visible drops.

## Cloth, garments and sails

Start with [cloth dynamics](references/cloth-dynamics.md) for construction, attachment, load, collision, cache export and approval in motion. Identify the supports, rest shape and free edges. Test gravity, loading, reversal and release with the actual support motion.

- Read [fabric and fit](references/fabric.md) for weave, tailoring, ease, layering, stretch or upholstery.
- Read [wind and sailing](references/wind.md) for moving frames, pressure, luff, twist or tension in a rig.
- Use [C++20 cloth](references/cloth-runtime.md) with `scripts/cloth.hpp` for a portable indexed proxy with pins, air loads and sphere contact.
- Use [panel replay](references/panel.md) with `scripts/panel.mjs` for a JavaScript study or cache. Escalate layered garments, swept contact or fitted fabric behavior to an appropriate production solver.

## Fluid motion, water and wakes

Start with [fluid motion](references/fluid-motion.md) for transport, persistent input, choosing a field and comparing CPU and GPU behavior. Trace the source, its path and the residue. A wake can carry momentum after the object leaves. A dyed patch can outlast the flow.

- Read [contact and transport](references/contact.md) for smoke, splash, displaced liquid, impact timing and cache checks. Use `scripts/flow.mjs` for 2D dye and velocity. Compare the same `examples/stroke.json` at two resolutions with `scripts/replay.mjs`.
- Use [C++20 water](references/water-runtime.md) with `scripts/water.hpp` for portable dye transport, open swell, a basin driven by spatial wind or the transition between surfaces.
- Read [waves over a fixed bed](references/shore-waves.md) for boundaries, reflection, offshore blending and foam history. The JavaScript study uses `scripts/shore-waves.mjs`. Run `node scripts/wave-report.mjs` for pulse, barrier and decay evidence.

## Connect only what the shot needs

1. **Choose ownership.** Prefer pure C++20 for new reusable calculations. Keep immutable setup, per-instance history and explicit inputs separate. The host owns scene objects, collisions, gameplay forces, renderer, audio and clocks. Feed one accepted pose or contact back at a known tick. Avoid adding a predicted force on top of an existing solver.
2. **Align measurements.** Use right-handed world metres, +Y up, camera forward −Z, seconds, radians and velocities in m/s. Convert source axes and units once. Keep a stable origin for weather and grids. Transform positions and directions correctly when rebasing. Match an imported mesh by source index for that revision and use names only when unique.
3. **Use one clock.** At each fixed tick sample fields at actual receiver positions. Advance each history once using its own stable substeps. Give all cameras, shadows and reflections the same published state. On pause keep the state. On seek restore a matching checkpoint or reset and replay ordered inputs. A changed camera alone leaves simulation history intact.
4. **Check the failure.** Record the seed, input track, units, time step and worst observable error. Compare a calm or disabled control, onset, strongest load and recovery. Repeat after reset, at another display rate and with a smaller step. Check for drift, nonfinite output, incorrect flow direction, lost water and implausible contact as relevant.
5. **Review delivery.** Reopen the cache or build and inspect consecutive frames at the intended and constrained sizes. Save a replay and matched views with the weakest transition identified. Separate numerical agreement from visual results and name the hosts actually exercised.

The headers use the C++20 standard library independently. Run the optional JavaScript checks with Node from the package root or import their modules in the existing browser project. If the host needs a binding, start with a thin Godot C++ GDExtension adapter or a Wasm adapter for a browser target. Keep either adapter outside the calculations.
