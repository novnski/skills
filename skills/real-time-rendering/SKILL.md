---
name: real-time-rendering
description: "Design, implement, profile or debug a real-time 3D renderer in an engine or browser. Use for hybrid GI, direct and baked light, lightmaps, probes, moving shadows, planar reflections, volumetrics, HDR output, visibility across rooms and render diagnostics. For a single material, post effect, viewer control or complete game use the matching specialist."
license: MIT
metadata:
  author: novnski
  version: "0.3.0"
---

# Real-Time Rendering

Start with a visible relationship and the intended platform. What must respond when the camera, light, object or architecture moves? Preserve the requested renderer, visual style and input path. A small diagnostic scene is useful for isolation. Verify the change again in the real project.

## Choose a path

- For static versus dynamic transport, shadows, probes, reflection views and moving light, read `references/lighting.md`. Name what is stored and what invalidates it before committing to a bake.
- For Filament and glTF resource loading, a new rendering subsystem, a browser or native engine handoff, procedural materials versus baked maps, performance or HDR output, read `references/pipeline.md`. Reuse working engine infrastructure. Decide the smallest capability that needs custom code.
- For a visual defect, missing reflection or lighting pop, read `references/captures.md`. Save a camera bookmark and reproduce the movement before accepting the proposed cause. The optional dependency-free `scripts/view-pair.mjs` measures regions from captured RGBA buffers and rejects mismatched controls.

## Prove a connected slice

Choose an opening, a shaded receiver, a reflective edge and something that can change. Capture direct and indirect contributions separately where possible. Turn around. Move a light or caster across the doorway. Follow a reflected landmark as the eye moves sideways. Cover or move the source. Check what stays fixed and what follows.

Keep the real-time frame loop independent of offline generation. Separate resource creation, update, visibility, drawing and disposal. Record actual backend, internal and output size, configuration and the cost of the hardest view. Use a fallback only when it preserves the intended result or its loss is clearly reported.

For a single shader use the material workflow, for a composited image use the pass workflow, and for a controlled character or level use the corresponding motion or game workflow. Do not expand a lighting repair into a renderer rewrite.

> A patch of wet stone loses the far window when I back through the arch. Save the two sides of the threshold. Inspect depth and both camera visibility sets, show the first pass that breaks and repair the cause. Replay in both directions and measure the cost under the same settings.
