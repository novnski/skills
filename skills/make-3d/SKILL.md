---
name: make-3d
description: "Model, texture, light or review editable 3D assets and worlds. Use for Blender or Angelo scenes and stills, isolating direct and indirect light in Cycles, photorealism, AAA environment art, Geometry Nodes, procedural modifiers, topology, UVs, PBR materials, seeded MapSynth (formerly Matsynth) bakes, glTF asset exchange, C++20 geometry checks, LOD selection and native reimport. For a character or skin bind use make-characters. For playable builds use make-games."
license: MIT
metadata:
  author: novnski
  version: "0.10.0"
---

# Make 3D

**When the brief asks for AAA fidelity, photorealism, live action or the realism of a reference**, open `references/realism.md` before choosing assets or a renderer. Inspect the actual pictures first. Carry their visual standard through the final review. Keep a specified stylized direction when the brief explicitly calls for one. Clay, clean primitives and simplified materials are layout evidence only. Reduce the extent of an open scene before compromising its requested finish.

Start with the most revealing use of the asset. A drawer must clear its frame, a station must read from a moving train, a sleeve must survive the bend. Identify the **view, motion or edit that could expose a cheat**. Test that before committing to detail. For a review, report observed defects without modifying the scene.

## Set the scale of the work

Read the existing project, units, tool versions, asset terms and requested outputs. Preserve the source and work on a versioned copy. Follow its toolchain. For new work prefer compatible Angelo when available. Honor a requested Blender build and verify add-ons in the chosen application. Check which features actually run. Use a trusted local background process for repeatable work. Keep unknown scripts, auto-run code and remote bridges out of live scenes.

Turn the brief into a short description of what the viewer should notice, what must stay fixed and how to check it. Name one scale reference, a hero view, an unforgiving second view and a failure worth catching. Save the baseline. If the subject is open, compare two rough constructions that differ in shape or use. For a narrow repair go straight to the failing part.

For a substantial build from one brief, settle reversible choices within the given direction. Study the real construction or intended style. Test a rough assembly all the way through the promised edit or export. Time a demanding final-quality view early. Reserve time for the final render and reopen, then spend most of the creative time inspecting and correcting the work.

For a smooth mountain wall, geological scan or exposed mesh seam read [fit a scan](references/fit-scan.md). Verify the underside and silhouette on a cross-section, then import the delivered mesh into the actual receiver. Use the rock workflow in `natural-environments` where available for fractured volumes and a procedural gorge.

## Build only the relevant stages

- For materials that look alike, cuts, finishes or use marks, use `material-realism` if available. For the motion of flexible panels, garments and sails use `world-dynamics` if installed. Confirm the target consumes the authored material and deformation.
- When terrain or water carries the setting, use `natural-environments` if available. Hide the hero and inspect the skyline, cliff bases, drainage and settlement grades before dressing even a distant backdrop.
- For choosing the host, background execution, an existing MCP bridge or interchange between Blender and Angelo read `references/hosts.md`. Use `scripts/scene_report.py` on a saved copy to measure evaluated mesh bounds and topology.
- For Geometry Nodes, an editable modifier, a simulation cache or extension compatibility, read `references/procedural.md`. Check the evaluated result after a saved parameter change.
- For a photo or depth solve use `reconstruct-3d` if installed. For map imports, terrain anchors and large procedural populations use `natural-environments` if available. Keep ordinary modeling and art direction here.

- For a prop, hard surface, organic mesh, retopology, UV or bake read `references/modeling.md`. Define dimensions, joins and movable parts before detailing. Verify silhouette and assembly in plain shading.
- For transformed mesh bounds, triangle quality or LOD selection read [geometry checks](references/geometry.md). Use the standalone C++20 helper `scripts/geometry.hpp` for repeatable numeric comparisons. Inspect the actual silhouette and motion in the destination.
- For a district, interior, landscape or reconstruction read `references/worlds.md`. Finish one representative span and a seam into its neighbor before multiplying it.
- For a supporting figure in the scene read `references/characters.md`. For a character deliverable, skin bind, facial shapes, groom or motion on a working rig use `make-characters` if installed.
- For materials, lighting, camera, critique, render budgets or a reusable shot read `references/look.md`. Separate layout, surface response and final rendering. Judge the result at its actual viewing size and a smaller size.
- For Dream Textures, Poly Haven, a generated or scanned surface, a painted-looking reflection or a disputed lighting change read `references/surface-study.md`. Test one sample under a moving light and a moving camera. The optional `scripts/light_study.py` isolates diffuse bounce from one Cycles render.
- For MapSynth, legacy Matsynth or masonry masks read `references/matsynth.md`. Use `scripts/seed_preset.py` to change the seed in a new copy. Compare one tile to a licensed reference at the intended distance. Derive smaller levels from the approved master.
- For contact measurements, dependencies, export metadata, native bindings and reimport checks read `references/delivery.md`. The optional Blender script `scripts/contact.py` measures one marked point against an evaluated mesh across specified frames.
- For an under-specified brief, comparison or repair, adapt the closest outcome in `references/prompts.md`. Keep the user's subject and limits.

For a complete environment inspect the upper third, middle slope and contact line in clay from every major camera. Reject disconnected scan edges and smooth enclosing walls behind detailed foothills. For round silhouettes estimate projected chord error and add geometry where individual straight segments remain visible. Split normals at actual breaks and preserve smooth curvature on rolled or polished parts. Inspect both the saved source and the receiving renderer.

A steep cliff that remains a melted slope in clay needs a different surface layout. For jointed rock use the optional bank generator in `natural-environments` or build a face indexed by distance along the wall and elevation. Preserve the crown boundary and sample the actual air under a lip. Inspect separate geometry, relief and dressing passes as described in [fit a scan](references/fit-scan.md).

## Decide what survives

Treat the first complete assembly as a draft. Compare a matched reference, a native-size crop and an unflattering angle. Check reflected and distant objects. If texture changes leave a cardboard silhouette, rebuild the profile on a copy and compare both views. For moving assets inspect consecutive poses. If a fresh reviewer is authorized and available, give them the views and brief without your diagnosis. Otherwise do a separate self-review. Revisit the whole assembly after critique and inspect the final render at delivery size.

Keep the same lens, camera, frame, lights, exposure and output transform between comparisons unless one is the variable. Inspect the actual result. Locate the most consequential defect by view and part, change one cause, then repeat that view and a neighboring pose. Keep an earlier version if the repair makes another required use worse. Cap costly iteration by measured time, storage and remaining uncertainty.

Use original work, supplied material with permission, or assets licensed for the intended use. Track the origin, terms, modifications and attribution of each dependency. Preserve editable controls separately from optimized exports. Reopen the saved master, exercise the promised edit and verify exchanged files in the requested target. Report the actual paths, representative evidence, measurements, deliberate compromises and checks still open. A self-review and a separate evaluator's opinion are different evidence.
