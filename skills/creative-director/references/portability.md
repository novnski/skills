# Choose the reusable part

When the user wants an interactive asset, game library, reusable simulation or matching behavior in more than one engine, ask which result must be the same. One example is a floating marker that moves with the same waves and fires a bell at a threshold. A host can render the marker in many styles. Its position, threshold crossing and cancellation history are useful comparisons.

## Start inside the real project

1. Identify a working reference path, existing asset, tests and public entry points. Preserve editor and native workflows. Record optional engine SDKs separately from the reusable build. Keep new code behind a narrow switch until comparison passes.
2. Choose the single shared operation and one revealing fixture. One clip with nested parts and an empty socket tests a transform boundary. One gust striking a pier tests the connection between weather, material and movement. Avoid a renderer migration for a data problem.
3. For new portable work put math, curves, sampleable fields and data in C++20. Accept plain values, asset indices and explicit time. Return typed local transforms, world queries, contact proposals or timestamped cues. Put engine-facing loading, rendering, controls, collisions, sound and scheduling in the host. A platform-specific shader or DCC bake can stay where it belongs.
4. Use a small versioned C boundary when a binary or foreign-language interface is needed. Test a fresh consumer with no SDK. Give Godot the first native adapter if the target is open. Use a TypeScript wrapper around the same WebAssembly build for a browser host. Treat further engines as untested until real imports, behavior and rendering are observed there.
5. Compare inputs, math, actual bound objects and the final experience separately. Include a bad asset, changed hierarchy, two independent instances, interruption, rewind where supported, teardown and reload. Measure frame cost, memory and load time under named conditions. Preserve the working implementation if acceptance is incomplete.

## Decide where specialist work goes

- A cutscene can use the same pose sampler as gameplay. Make Animation owns timing. Make Games owns event authority and input recovery. Portable 3D owns the shared ABI and integration proof. A pure seek must not replay live side effects.
- A georeferenced forest needs Natural Environments for map anchors, slope, drainage and planting. Use World Dynamics for air and retained surface state. Material Realism defines the response of a wet leaf. Real-Time Rendering owns the shading implementation and visibility. Make VFX owns any spray that leaves the surface.
- A garment can fail because of rest geometry, skeleton binding, pressure or shading. Use Make Characters for fit and deformation controls. World Dynamics owns the response to load and prescribed collisions. Check the same marked position against the body and the light at three consecutive ticks.
- An existing interface, illustration, offline render, data chart, audio mix or terminal workflow keeps its own medium, tools and interaction semantics. Add a shared C++ layer only for an actual shared runtime responsibility. Keep earlier JavaScript, Python and shader examples for authoring, adapters, reference comparisons or their intended standalone use.

## Former names

Use the current owner when a brief uses a former package name. Within its folder, open the named guide for the original workflow. If an older installation is all that is available, use its entry and note the version difference.

| Former request | Current owner and guide | Scope | Keep this check |
| --- | --- | --- | --- |
| `icon-systems` | `component-systems` → `icon-systems.md` | A missing glyph, icon family or export mismatch | Compare neighbors at shipping sizes and operate the command |
| `geospatial-worlds` | `natural-environments` → `geospatial-worlds.md` | A georeferenced site, terrain data, procedural population system or sky alignment | Verify the origin, distances, elevation and a crossing between cells |
| `geological-modeling` | `natural-environments` → `geological-modeling.md` | Cliff geometry, overhangs, rock scans, fractured outcrops or rockfall | Inspect the underside in clay, matched scar and deposit, then traverse the finished wall |
| `cloth-dynamics` | `world-dynamics` → `cloth-dynamics.md` | Fit, drape, wind response, pressure, seams or contact in a garment, sail or drape | Track attachments, folds and clearance through a load reversal and release |
| `character-motion` | `make-characters` → `character-motion.md` | A clip fit, skeletal retarget, planted step, grip or prop transfer on a rig | Check support through the worst frame, release and recovery |
| `photoreal-walkthroughs` | `make-games` → `photoreal-walkthroughs.md` | A lifelike place explored on foot, from references to the finished first-person route | Inspect a shaded receiver up close, follow a reflection sideways and walk back through the opening |
| `sprite-scenes` | `make-animation` → `sprite-scenes.md` | Independent 2D elements, atlas motion, trails or bursts | Replay peak overlap and check ordering, pivots and clipping |
| `shader-surfaces` | `real-time-rendering` → `shader-surfaces.md` | A material, fragment shader or image-bound effect | Check registration and response under changing input or light |
| `fluid-motion` | `world-dynamics` → `fluid-motion.md` | A persistent wake, dye or velocity field | Reverse the gesture and inspect transport, decay and recovery |
| `render-passes` | `real-time-rendering` → `render-passes.md` | Post-processing, render targets, alpha or color output | Bypass each pass and check the final transform and edges |
