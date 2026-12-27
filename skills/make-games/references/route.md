# From a picture to a place

## Start with a walk someone can describe

Use the user's brief first. Fill in ordinary gaps with reversible decisions. Settle choices early if they change the build, especially the target device, walkable limits, changing time of day, destructive edits and whether the light transport itself is the deliverable. A walkthrough with a fixed afternoon sun and one with an operable roof can share meshes but need different lighting plans.

The example brief specifies a browser. Keep the requested host for other builds. The route, physical scale, light paths and return checks also work with a native controller.

> Build an original first-person glasshouse in the browser just after a storm. Start at the loading door of a florist's packing room. I should hear drips in the next room and find my way there. Late sun through the roof lands on a green workbench. I want to see that green reflected as soft light under a white shelf, and see individual roof bars move across water on the floor as I sidestep. Let me lean close enough to read the worn scale, turn around and walk back. Keep the exterior convincing from the open door.
>
> Use real references for sizes, finishes and light. Build the space in 3D. The roof and sun stay fixed. A hand lamp moves. Give me a playable room early, then complete the route. Save the approach, the low wet view and the reverse crossing. Show the contribution of the bounced light with the camera locked.

If the user wants a renderer from first principles, add a specific boundary.

> Use the host engine for meshes, cameras and drawing. Write the diffuse light solver, its data export and the runtime lighting combination. Explain the units, expose direct sky and indirect light separately, and show the result of covering the roof opening. Keep an interactive preview while the final bake runs.

If asked only for direction, stop with a walk expressed in the senses. What does the visitor notice, what do they do, what changes, what can they see when they look back? Name the one technical decision that most affects the scene.

## Read a reference like a builder

1. **Establish the camera.** Find a horizon from parallel lines on the ground plane. Match vertical convergence, eye height, likely crop and field of view in a rough model. A known opening or fixture supplies a scale check. Report inferred measurements as estimates. Check another angle or a second known object before repeating a module across the building.
2. **Reconstruct depth.** Sketch a plan and section through the dominant opening and the illuminated patch. Where do roof bars, frames, reveals, lintels and ledges actually sit? Trace the ray back from the patch. At solar elevation θ a vertical separation h gives a horizontal shadow offset of h / tan(θ) on a level floor. A 3 m drop at 30° needs about 5.2 m. Check that the geometry permits it.
3. **Separate light and finish.** Look for a surface continuing from sun into shade. Note its base color, shadow edge, bounce tint, roughness and reflected landmarks separately. Record one way a cheap solution would fail, such as a dark line at every modular seam or a reflection that follows the UVs.
4. **Read the history of use.** Identify clean reach zones, water paths, places where dirt collects and what moved recently. Choose a few causes that explain several details. Keep unaffected areas quiet.
5. **Fill missing views.** Inspect the opposite side, behind the entrance, beside the nearest wall and under the camera. Use suitable licensed assets or original work. Record sources, permitted uses, scale, transforms and processing for shipped assets. A concept image helps settle placement. Check its perspective and physical plausibility before treating it as a plan.

If an image is useful and generation is available within the brief, ask for a standing viewpoint with a specified lens, a side opening, a readable contact shadow and foreground, middle and far detail. Ask separately for flat material inputs. Build silhouettes, occlusion, parallax and depth into the playable scene. Do not stretch a perspective illustration over the camera.

## An example route to block out

Use the following dimensions only as a starting study. Work in metres or define a conversion once. Let +Y be up, +X lead from the packing room to the glasshouse and the dividing wall sit at x = 0. Align an opening with z = 0. Start with a 1.6 m eye and check the requested visitor's actual reach and clearance.

| Bookmark | Eye (x, y, z), m | Action | What it reveals |
| --- | --- | --- | --- |
| Loading door | (-5, 1.6, 0) | Face +X, then look behind | A distant drip locates the room. The door has a latch, thickness and an exterior. |
| Workbench | (-1.5, 1.6, 1) | Turn toward a sunlit bench and look under the shelf | Direct light ends at the lip. The shelf still receives colored fill. |
| Threshold | (0, 1.6, 0) | Cross slowly, back up, turn and cross again | Sightlines, mist, room tone, contact and reflections change continuously. |
| Spill | (2, 1.6, 0) | Look down at a shallow angle and slide along Z | A roof bar stays anchored to the roof while its reflection travels through the wet mask. |
| Far gate | (7, 1.6, 0) | Look out, turn back, return to the loading door | The garden grows to fill the frame. The back of the bench and the near frame survive inspection. |

Save the resulting full poses including projection from the actual controller. A position without a view direction is only a location hint.

## Make the first build useful

- Reuse the selected project. Fit the most important proportions, sun direction and opening first. Supply simple collision, a working spawn and a way to pause, resume and recover. Keep the camera out of structure and resolve near clipping before accepting the lens.
- For a new native slice use the project's controller and the [host integration checks](integration.md#share-evaluation-across-hosts). Validate a doorway and one receiver in a packaged build.
- For a new browser build, one workable split is Three.js with WebGL 2 for scene submission, GLSL for lighting, a CPU baker for static data and a build tool such as Vite. Preprocess textures with the project's image pipeline or a tool such as Sharp. Browser automation such as Playwright can repeat the route. Confirm actual renderer support before selecting tools.
- Export one world description for the draw meshes, collision proxies, bake mesh, rooms, openings and audio anchors. Give shared objects stable identifiers. A doorway moved in one system must reach the others. Use cheaper proxies only where they preserve the light path, silhouette or clearance they represent.
- Share the working local address or launch command, one movement instruction and a known unfinished area. Keep the preview working while higher quality assets or lighting are built. Put expensive output in a new version and switch the complete matching set together. Keep a failed bake from replacing the last usable one.
- Before extending the world, approach the opening until the sliver beyond fills the screen. Provide real depth on both sides, including sightlines in mirrors. Retest controls with final detail. Keep the rest of the requested scope in view.

## Steer with observations

| Feedback the visitor can give | Next controlled check |
| --- | --- |
| “The window looks right from the door. When I get close, everything outside seems stuck together.” | Strafe at the opening. Compare the reveal, nearest exterior object and skyline for independent parallax, occlusion and contact. |
| “I see the same chipped corner five times.” | View the wall in flat color and then roughness. Separate the repeated module from large weather streaks and unique damage. |
| “The floor looks soft on my big display.” | Expose the actual scene buffer, reflection target and output dimensions. Compare the same pose before changing textures or sharpening. |
| “Standing by the cart, I see dark squares below the tap.” | Save that exact view. Inspect depth, surface ownership and wet mask from the center and either side. |
| “It flashes when I back out looking toward the glass.” | Save the facing direction, crossing plane, speed and travel direction. Replay a path and a frozen pair across the plane. |
| “Make the next space feel occupied a moment ago.” | Plan the transition by room. Let a running fan be audible first, then show a moving tag and a wet work surface with one interrupted task. |

When the brief changes, keep the saved route and working systems that still fit. Add a new bookmark for the change. Before a new opening or wing ships, revisit visibility, collision, navigation, shadows, cached transport, probes, streaming, fog, audio paths and moving-light occlusion across both old and new rooms.
