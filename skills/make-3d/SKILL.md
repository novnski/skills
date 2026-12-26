---
name: make-3d
description: "Model, texture, rig, light or review editable 3D assets and environments. Use for Blender or Angelo scenes, props, modular worlds, original characters, topology, UVs, PBR look development, still renders and game asset export or reimport. For a playable loop or live controller use a game workflow. For viewer picking or a timed film use the corresponding specialist."
license: MIT
metadata:
  author: novnski
  version: "0.1.0"
---

# Make 3D

Start with the most revealing use of the asset. A drawer must clear its frame, a station must read from a moving train, a sleeve must survive the bend. Identify the **view, motion or edit that could expose a cheat**. Test that before committing to detail. For a review, report observed defects without modifying the scene.

## Set the scale of the work

Read the existing project, units, tool versions, asset terms and requested outputs. Preserve the source and work on a versioned copy. Follow its toolchain. For new Blender work use Angelo when available and compatible, otherwise the available Blender build. Check which features actually run. Use a trusted local background process for repeatable work. Keep unknown scripts, auto-run code and remote bridges out of live scenes.

Turn the brief into a short description of what the viewer should notice, what must stay fixed and how to check it. Name one scale reference, a hero view, an unforgiving second view and a failure worth catching. Save the baseline. If the subject is open, compare two rough constructions that differ in shape or use. For a narrow repair go straight to the failing part.

## Build only the relevant stages

- For a prop, hard surface, organic mesh, retopology, UV or bake read `references/modeling.md`. Define dimensions, joins and movable parts before detailing. Verify silhouette and assembly in plain shading.
- For a district, interior, landscape or reconstruction read `references/worlds.md`. Finish one representative span and a seam into its neighbor before multiplying it.
- For a body, rig, expression, garment or groom read `references/characters.md`. Test deformation and the destination skeleton early. See `references/character-tools.md` only when choosing a missing capability.
- For materials, lighting, camera, critique, render budgets or a reusable shot read `references/look.md`. Separate layout, surface response and final rendering. Judge the result at its actual viewing size and a smaller size.
- For contact measurements, dependencies, export and destination checks read `references/delivery.md`. The optional Blender script `scripts/contact.py` measures one marked point against an evaluated mesh across specified frames.
- For an under-specified brief, comparison or repair, adapt the closest outcome in `references/prompts.md`. Keep the user's subject and limits.

## Decide what survives

Keep the same lens, camera, frame, lights, exposure and output transform between comparisons unless one is the variable. Inspect the actual result. Locate the most consequential defect by view and part, change one cause, then repeat that view and a neighboring pose. Keep an earlier version if the repair makes another required use worse. Cap costly iteration by measured time, storage and remaining uncertainty.

Use original work, supplied material with permission, or assets licensed for the intended use. Track the origin, terms, modifications and attribution of each dependency. Preserve editable controls separately from optimized exports. Reopen the saved master, exercise the promised edit and verify exchanged files in the requested target. Report the actual paths, representative evidence, measurements, deliberate compromises and checks still open. A self-review and a separate evaluator's opinion are different evidence.
