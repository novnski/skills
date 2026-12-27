---
name: make-vfx
description: "Create, adapt, repair and review visual effects across web, native, 2D, 3D, games, projection and video compositing. Use for optical, graphic, material, procedural, simulated and invisible effects. Standalone effect artwork fills its frame without presentation chrome. Choose a production tool from the requested deliverable and available stack, keep editable source, and verify actual time and media output."
license: MIT
metadata:
  author: novnski
  version: "0.15.1"
---

# Make VFX

Name the cause, visible change and receiver. Respect supplied plates, references, rights and delivery constraints. For a short brief choose a plausible medium and state material assumptions. For a review, change files only when asked. A standalone effect fills its frame. Keep page chrome, captions, titles and diagnostic controls out of the artwork unless they belong to the requested subject. Preserve an existing interface when it is part of the work.

## Choose the necessary route

For a focused repair or a supporting role use the lead's existing study. Open only the route for the decision at hand. Read shared craft material once. For general effect decisions see `references/shared.md`.

- For website, app, shader, canvas, SVG or native effects use `references/screen.md`. For live implementation see `references/web-toolbox.md` and use `shader-surfaces`, `fluid-motion` or `render-passes` where needed.
- For drawn, vector, pixel, game, type or 2D effects use `references/graphic.md`. For an open 2D showcase use `references/graphic-exploration.md`. For a nonliteral optical or material field use `references/graphic-field.md`. In that open exploration, make three distinct moving studies. Reject repeated composition, plates or disappearance tricks. Use independent blind selection when available and authorized. Otherwise compare observed motion yourself and state that limit. Honor an explicit style.
- For simulation, procedural geometry and spatial work use `references/spatial.md`. For tracking, repair, mattes and plates use `references/compositing.md`. For projection, installations or AR add `references/live.md`.

When directing a featured piece, film, launch, game moment or open brief, read `references/showpiece.md` and `references/production-proof.md` before production. Use `references/phenomena.md` for material or abstract events. For a burn, crossing, disintegration or reveal that changes the receiver use `references/event-depth.md`.

## Inspect the cause

For weight, impact and contact see `references/physical-craft.md`. Choose `references/particles-fields.md` for particles, fluids and volumes, `references/light-materials.md` for surfaces and lighting, `references/cinematography.md` for camera travel or `references/environments.md` for scenery and environmental response.

For a moving attachment read `references/continuity.md` and inspect sampled poses with `scripts/path_check.py`. Compare the source, isolated contribution, receiver and composite at the same moment with `scripts/compare_layers.py`. Check both sides of contact and the first frame after interruption.

For mixed work agree on clock, coordinates, camera, scale, seed, color and output. When available, use `make-animation` for timing, `better-design` for interface behavior and `make-sound` for audible response. Keep the defining event synchronized.

## Delivery

Use `references/production-tools.md` when choosing tools or preparing the editable source and media contract. Use `scripts/export_sequence.py` for supported image sequences. Check installed versions and consult `references/sources.md` for primary documentation when needed.

Before delivery follow `references/finish.md`. Operate the result, reopen the source where relevant and watch the actual decoded file. Use `scripts/inspect_motion.py` to locate suspect timing and `--crop` to track a small edge at native size. For a substantial 3D effect review the first complete composite as a draft. If tweaking the emitter leaves the water still at impact, revisit the receiver. Recheck the whole shot after correcting the strongest mismatch. Report exactly what was verified.

For a shoreline effect use the host's signed water distance and depth. With Three.js see [DepthTexture](https://threejs.org/docs/pages/DepthTexture.html). Attach it to the opaque target, reconstruct both surfaces into the same view space and suppress foam behind foreground rocks. Check a mirrored view and an exposed dry edge. Without readable depth use authored contact geometry registered to the final shore.
