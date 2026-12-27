---
name: real-time-rendering
description: "Design, implement, profile or debug a real-time 3D renderer in an engine or browser. Use for dynamic skies, day and night, weather transitions, cloud shadows, volumetrics, hybrid GI, lightmaps, probes, planar reflections, HDR, visibility and render diagnostics. For a single material, post effect, viewer control or complete game use the matching specialist."
license: MIT
metadata:
  author: novnski
  version: "0.7.0"
---

# Real-Time Rendering

Start with a visible relationship and the intended platform. What must respond when the camera, light, object or architecture moves? Preserve the requested renderer, visual style and input path. A small diagnostic scene is useful for isolation. Verify the change again in the real project.

## Choose a path

- For changing sun, fog, clouds, storms, rain or wet ground read `references/weather.md`. Check the same event in the sky, on a receiver and in its reflection. Separate cold start, steady cost and transition peaks.
- For static versus dynamic transport, shadows, probes, reflection views and moving light, read `references/lighting.md`. Name what is stored and what invalidates it before committing to a bake.
- For Filament and glTF resource loading, a new rendering subsystem, a browser or native engine handoff, procedural materials versus baked maps, performance or HDR output, read `references/pipeline.md`. Reuse working engine infrastructure. Decide the smallest capability that needs custom code.
- For a visual defect, missing reflection or lighting pop, read `references/captures.md`. Save a camera bookmark and reproduce the movement before accepting the proposed cause. The optional dependency-free `scripts/view-pair.mjs` measures regions from captured RGBA buffers and rejects mismatched controls.

For washed-out ridges, a shaded cliff, a mirrored shoreline, missing contact under ledges or a path-traced comparison, follow [terrain lighting](references/terrain-light.md). Trace actual surface IDs and geometry through every receiving pass. Use `geological-modeling` for a missing overhang in depth.

For mountainous shots sample the skyline, upper and middle flanks, base and moving shore in each principal view. Toggle material, fog and detail levels independently. Verify that a round silhouette stays curved and a broken edge stays broken in depth, shadow and reflection. For wave contact inspect incidence, retained foam and wetness separately using natural-environments when available.

For a generated valley use [the terrain lighting checks](references/terrain-light.md) to compare geometry-only, indirect visibility and final frames at matched positions. Confirm that the actual receiving pass keeps the shelter attributes, that the waterline follows the rebuilt surface, and that distant ridges keep their depth order without a hard cutoff.

When an approved still looks stronger than the movie, use [the same-camera comparison](references/captures.md) before changing the mesh. Check scene identity and final playback, including grading, camera changes and compression. A strong close-up does not validate the wide shot.

## Prove a connected slice

When asked for more realism, identify a broken relationship in motion before choosing an effect. For plastic wood, move a broad light and inspect the roughness and reflection environment. For flat distance, compare contrast at known depths. For a floating light shaft, move an occluder. For a disappearing reflection, track an offscreen landmark in the reflected view. Keep unrelated changes out of the comparison.

Choose an opening, a shaded receiver, a reflective edge and something that can change. Capture direct and indirect contributions separately where possible. Turn around. Move a light or caster across the doorway. Follow a reflected landmark as the eye moves sideways. Cover or move the source. Check what stays fixed and what follows.

Keep the real-time frame loop independent of offline generation. Separate resource creation, update, visibility, drawing and disposal. Record actual backend, internal and output size, configuration and the cost of the hardest view. Use a fallback only when it preserves the intended result or its loss is clearly reported.

For a single shader use the material workflow, for a composited image use the pass workflow, and for a controlled character or level use the corresponding motion or game workflow. Do not expand a lighting repair into a renderer rewrite.

> A patch of wet stone loses the far window when I back through the arch. Save the two sides of the threshold. Inspect depth and both camera visibility sets, show the first pass that breaks and repair the cause. Replay in both directions and measure the cost under the same settings.
