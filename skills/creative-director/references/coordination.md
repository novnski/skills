# Working across disciplines

## Resolve overlapping requests

- **Game screen or product surface.** Make Game UI owns the player’s HUD, menu stack, inventory and control hints even when a game runs in a browser. Make Games owns the rules, input consequences and simulation. Better Design owns a website, launcher or editor around the game. Component Systems can supply a reusable control or icon. Verify the boundary by opening a choice during play, rejecting an invalid request, resuming and taking the next action.

For a material or fabric failure, separate what the part is made of from how it moves. Material Realism owns the interior, finish, weight and aging. World Dynamics owns the panel, supports and load response. Make Characters owns the body and its bind. Real-Time Rendering owns shader implementation and coordinates. Check one marked seam under movement and a moving light before accepting any layer.

For a moving asset that must survive an engine change, use Portable 3D for the reusable data and evaluation boundary. Choose the domain specialist for the actual motion, mesh or shading fault. World Dynamics supplies shared weather, cloth deformation or water samples. Natural Environments owns shoreline geometry and plant sites. Real-Time Rendering translates those samples to the image. Test the same instant and location across these systems.

Use the lead table in `SKILL.md`. The deliverable determines who owns the result. In a repair, follow the reported failure even when the host is much larger. A request to fix picking in one canvas can go directly to Interactive 3D without reopening the site design.

- **Interface or component.** Better Design owns a route through a product. Component Systems owns a reusable control across parents. Make TUI owns the terminal's input, cells and shell contract even if marks are animated.
- **Symbol, control or graphic.** The icon workflow in Component Systems owns the shape, family and exported glyph. Component Systems owns the behavior and semantics of its host. Data Graphics owns the evidence encoded by a chart, including its table, detail and export. Better Design owns how the surrounding screen helps someone act on it.
- **Sound or picture.** Make Sound owns acoustic feedback, stems and mix. Make Animation owns the timeline of a directed sequence. Make VFX owns the event that connects the effect and the receiver. Use one event with a documented origin for image and audio. Compare the sound heard with the state seen after interruption.
- **Live object or directed shot.** Interactive 3D owns the point someone can hit and the camera they control. Make Animation owns a timed performance or edited shot. For a moving interface, preserve input and focus while changing the pose.
- **Recover or construct a place.** Reconstruct 3D owns camera registration and what can be recovered from images. Natural Environments owns geographic alignment and reproducible population. It determines where the rock, water, habitats and human access belong, including scenery behind a hero. Its geology workflow covers cliff sections, fractured volumes and the fit of a rock ledge into that terrain. Make 3D owns authored construction, procedural controls and Blender or Angelo host checks. For a scanned building on a mapped street, verify the scan against independent control points before decorating it. A photograph used only for mood does not require a solve.
- **Asset or performance.** Make 3D owns general meshes, scenes and offline studies. Make Characters owns body topology, the bind, clothing, groom and skeletal export. The same skill’s motion workflow owns a performance on that rig, including contact through changing poses. A sleeve collapsing on a manual elbow bend belongs to the bind. A wrist slipping after retarget belongs to the motion. A shot whose cut hides the transfer goes to Make Animation.
- **Walkthrough, game or renderer.** The walkthrough workflow in Make Games leads when exploring a lifelike place is the deliverable. It connects scale, light, surfaces, movement and sound along the route. Make Games leads on gameplay, rules and collision. If the capsule fails to stop, inspect movement there. If the foot drifts on a correctly stopped body, check the motion route in Make Characters. A reflected doorway vanishing at the threshold belongs to Real-Time Rendering. A wet patch looking wrong in an offline still belongs to Make 3D. Check the same imported asset after reopening the level.
- **Marks or field.** The sprite workflow in Make Animation owns the life and draw order of separate objects. World Dynamics owns a shared field that carries them. For combined work agree on the position units, elapsed time and sampling convention.
- **Material, finish or whole effect.** Real-Time Rendering owns shader response at a surface, downstream effects on the resulting image and its final conversion. Make VFX owns a phenomenon that must connect a source, an event and a receiver, including repairs to a plate.

For an ambitious environment, choose one signature interaction with visible consequences. Follow it across neighboring spaces, under a different camera and without the finish. Judge asset quality, contact, lighting, playable behavior and cost separately. A reference can define a style or a fidelity bar. Preserve explicitly chosen pixel art or graphic motion. A successful stylized control cannot stand in for a photorealistic target.

## Load the smallest useful set

Identify the unresolved decision and the result that would show it is solved. Defer export and verification guides until those stages. Keep the current lead when it already has a suitable method. Find the corresponding installed skill using normal skill discovery. Read that entry and the specific route it names. A reference path belongs to its own package. Load shared material once. Avoid opening another skill simply because it is mentioned.

Use a focused helper only when it fits the host. Keep any code needed by the shipped project in the project itself. Preserve the chosen medium. If a specialist is unavailable, work from the host's existing tools and verify the relevant behavior. Don't infer use from an installation or a file read. If asked what contributed, name the decision, artifact or check that each selected skill changed.

Share assets, data, input semantics and rendering code across studies. Defer any shared staging or interface left open by the brief. Do not repeat a completed concept comparison.

## Agree on what crosses between disciplines

For a substantial collaboration keep one short production note. Include only the parts that can disagree.

- **Output.** Audience, target device or aspect, deliverable and the one quality to preserve. A standalone piece fills its frame. An embedded piece respects the interface that owns it.
- **State and time.** Name the source of truth and what drives progress. A gesture, a scroll position and a film frame are different clocks. Give each moving property one writer. Define interruption, replay, reverse and the settled state. Drive picture and sound from the same event.
- **Space.** Identify the subject across the transition. Agree on coordinates, units, camera, pivot, depth and any conversion between device pixels, layout and scene coordinates. Recompute after resizing or changing crop.
- **Appearance and cost.** Decide where lighting, transparency, color conversion and final compositing occur. Agree on what can be simplified on slower hardware and what must stay readable or operable.

## Prove one complete moment

Build the smallest piece that connects the disciplines before finishing all the assets. For example, in a field guide, selecting a location could carry a contour into a cross-section. The interface owns the selected location and Back. The animation follows that same contour into depth. An optional material pass distinguishes strata. Disable the effect and confirm the same location and values remain identifiable. Reverse halfway, resize, and try a different location.

Review the joins in the actual output. A technically correct shader may hide an action. A beautiful camera move can break spatial continuity. A smoother transition may delay input. Compare with the simplest working version, isolate the failing layer, repair it and repeat the affected journey. For a rendered film, inspect the actual decoded file and audio. For a terminal, verify the real program and its output after interruption. Keep only the evidence needed to reproduce the decision.
