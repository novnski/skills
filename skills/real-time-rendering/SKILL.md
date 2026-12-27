---
name: real-time-rendering
description: "Build, profile or debug a real-time 3D renderer, material shader or post-processing pass. Use for visibility, dynamic skies, day and night, weather, cloud shadows, volumetric fog, hybrid GI, lightmaps, probes, planar reflections, custom fragment shaders, procedural or layered surfaces, glass, refraction, interactive backgrounds, matching a GPU texture to a scrolling image, crop or pointer, render targets, pass ordering, compositing, bloom, depth of field, focus pulls, temporal history rejection, ghosting, alpha, HDR and tone mapping. Compare C++20 optics with an engine or browser frame. Use a viewer workflow for picking and a game workflow for playable levels."
license: MIT
metadata:
  author: novnski
  version: "0.8.0"
---

# Real-Time Rendering

Start with a visible relationship and the intended platform. What must respond when the camera, light, object or architecture moves? Preserve the requested renderer, visual style and input path. A small diagnostic scene is useful for isolation. Verify the change again in the real project.

## Locate the first wrong contribution

- **Surface.** For a fragment shader, image-bound effect, interactive background or moving material, read [shader surfaces](references/shader-surfaces.md). Compare the undistorted crop, the response alone and the final surface. The optional WebGL 2 plane in `scripts/surface.mjs` works with a decoded image.
- **Material.** For procedural solids, layering, relief, glass, refraction, texture filtering or drifting marks, read [material diagnostics](references/material.md). Lock the camera and move the light, then reverse the experiment. Use `scripts/regions.mjs` for named RGBA8 patches.
- **Pass graph.** For compositing, bloom, target ownership or a bypass, read [render passes](references/render-passes.md). Keep the original scene intact. The optional JavaScript chain in `scripts/composite.mjs` uses a synchronous renderer adapter.
- **Output.** For incorrect alpha, repeated tone mapping, stale buffers or failure after resize, read [pass diagnosis](references/diagnosis.md). Record observed texture identities, clears and presentation. Run `scripts/check.mjs` on the saved trace.
- **Focus and history.** For depth of field, a focus pull, flicker or ghosting, read [focus and history](references/focus-history.md). Follow a thin foreground edge across the subject and inspect the first exposed pixel.
- **Shared calculations.** For a native and browser comparison of aerial perspective, coverage, blur and temporal acceptance, read [the optics replay](references/optics.md). Use `scripts/rendering.hpp` as an independent C++20 reference. Inspect the corresponding shader outputs in the target.

## Trace a scene through the renderer

- For changing sun, fog, clouds, storms, rain or wet ground read `references/weather.md`. Check the same event in the sky, on a receiver and in its reflection. Separate cold start, steady cost and transition peaks.
- For static versus dynamic transport, shadows, probes, reflection views and moving light, read `references/lighting.md`. Name what is stored and what invalidates it before committing to a bake.
- For Filament and glTF resource loading, a new rendering subsystem, a browser or native engine handoff, procedural materials versus baked maps, performance or HDR output, read `references/pipeline.md`. Reuse working engine infrastructure. Decide the smallest capability that needs custom code.
- For a visual defect, missing reflection or lighting pop, read `references/captures.md`. Save a camera bookmark and reproduce the movement before accepting the proposed cause. The optional dependency-free `scripts/view-pair.mjs` measures regions from captured RGBA buffers and rejects mismatched controls.

For washed-out ridges, a shaded cliff, a mirrored shoreline, missing contact under ledges or a path-traced comparison, follow [terrain lighting](references/terrain-light.md). Compare geometry, indirect visibility and final frames at the same pose. Track surface IDs and shelter attributes through every receiving pass. If an overhang is absent in depth, inspect the solid with `natural-environments` when available.

Sample the skyline, upper and middle flanks, base and moving shore in each principal view. Toggle material, fog and detail levels independently. Keep curved silhouettes and broken edges intact in depth, shadow and reflection. Verify that the waterline follows rebuilt terrain and distant ridges keep their depth order without a hard cutoff. For wave contact inspect incidence, retained foam and wetness separately using `world-dynamics` when available.

When an approved still looks stronger than the movie, use [the same-camera comparison](references/captures.md) before changing the mesh. Check scene identity and final playback, including grading, camera changes and compression. A strong close-up does not validate the wide shot.

## Keep one owner for each operation

For reusable sampling, pass measured values to pure C++20 math. Start a new native binding with a Godot C++ GDExtension. A browser can use the same math through WebAssembly and TypeScript alongside the existing Three.js renderer. Respect an existing project’s stack. Use `portable-3d` if available for asset mapping and a shared C interface. A single shader repair can stay entirely in the host.

The host owns cameras, scene objects, input, audio, physics, time, shader execution, render targets and presentation. Use one simulation snapshot per tick across main, reflected and shadow views. Keep separate histories per view. Compare numeric samples first, then prove each claimed host with real frames, interaction and teardown.

## Verify in motion

When asked for more realism, identify a broken relationship in motion before choosing an effect. For plastic wood, move a broad light and inspect the roughness and reflection environment. For flat distance, compare contrast at known depths. For a floating light shaft, move an occluder. For a disappearing reflection, track an offscreen landmark in the reflected view. Keep unrelated changes out of the comparison.

Choose an opening, a shaded receiver, a reflective edge and something that can change. Capture direct and indirect contributions separately where possible. Turn around. Move a light or caster across the doorway. Follow a reflected landmark as the eye moves sideways. Cover or move the source. Check what stays fixed and what follows.

Keep the real-time frame loop independent of offline generation. Separate resource creation, update, visibility, drawing and disposal. Record actual backend, internal and output size, configuration and the cost of the hardest view. Use a fallback only when it preserves the intended result or its loss is clearly reported.

For a single shader use the material workflow, for a composited image use the pass workflow, and for a controlled character or level use the corresponding motion or game workflow. Do not expand a lighting repair into a renderer rewrite.

> A patch of wet stone loses the far window when I back through the arch. Save the two sides of the threshold. Inspect depth and both camera visibility sets, show the first pass that breaks and repair the cause. Replay in both directions and measure the cost under the same settings.
