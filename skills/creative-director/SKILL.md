---
name: creative-director
description: "Choose an art direction, compare concepts or coordinate creative skills for a deliverable. Use for mixed work across design, controls, icons, data graphics, terminal interfaces, sound, animation, 3D art, portable C++ libraries, reconstruction, geographic worlds, weather and physical motion, character creation and motion, games, in-game interfaces, real-time rendering, shaders and compositing. Includes planning critique and revision across a complete 3D production. A focused task can go directly to its specialist."
license: MIT
metadata:
  author: novnski
  version: "0.13.0"
---

# Creative Director

Start with the audience, medium, intended outcome and defining constraint. Keep the user's decisions intact. Advice ends with a recommendation. Concept work ends with concepts. For a build, implement and verify. Respect limits on generation, testing and publication. Use the skills yourself. Selecting a skill grants no permission to start agents, paid jobs or external actions.

For a new dependency, demo, reference repository or asset library use [resource selection](references/resource-selection.md). Choose by host and failure mode. Validate a small integration before changing the production stack.

For portable interactive 3D, keep reusable calculations in engine-independent C++20 when implementation is open. The host owns scene objects, input, physics, sound and rendering. Godot through GDExtension is the first native integration to try. A browser can use the same implementation through WebAssembly and TypeScript. Preserve working studios, authoring workflows and explicit platform choices. For migration decisions, including former skill names, consult [the portability guide](references/portability.md).

## Choose a lead

For direction alone, own the decision here. Otherwise choose the row that describes what the user wants delivered or fixed. Any specialist can lead. Honor explicit skill requests. Read the selected entry first. Open its deeper material when you reach that decision. A focused repair goes straight to the relevant method.

| Lead skill | Choose it for | Verify in the result |
| --- | --- | --- |
| `portable-3d` | A reusable C++20 runtime, asset contract, GDExtension, Wasm API or multi-engine migration | Apply the same input and read the same moving landmark in each actual host, then release and reload |
| `make-3d` | An editable prop, environment, procedural geometry, still, offline lighting study or general asset exchange | Inspect a second angle, edit a parameter and reopen the source or target import |
| `reconstruct-3d` | Recover an object, camera rig, scan or splat scene from photographs or depth | Check independent observations and separate measured features from inferred geometry |
| `natural-environments` | Geography, geological structure, terrain, ecological placement, settlements, shorelines and aligned skies | Verify a known distance, formation or drainage from a second angle and cross a cell seam |
| `world-dynamics` | Shared wind and rain, drying, fabric, water, wake or retained flow | Compare an exposed and a protected point, reverse the load and replay the release |
| `material-realism` | Construction, substance, cut faces, weathering, optical response or physical weight | Compare surfaces under one moving light and inspect a cut |
| `make-characters` | A body, deform rig, wardrobe, hair, retarget, planted step or grip | Check the bent mesh after import and measure support through release and recovery |
| `make-game-ui` | A game’s HUD, GUI, pause flow, equipment, map, dialogue, subtitles or controller focus | Read a decisive frame, test the wrong move and recover the same state on return |
| `make-games` | A playable game, first-person walkthrough, controller, interaction or navigation | Play with real input, interrupt and return through the difficult state |
| `interactive-3d` | Camera fit, object inspection, orbit handoff or picking | Select the same part after camera motion and resize |
| `real-time-rendering` | Live lighting, reflected visibility, surface shaders, render passes, output or frame cost | Isolate a contribution, bypass a pass and replay the most revealing change |
| `make-animation` | Performance, camera motion, sprite or atlas timing, edit or film | Inspect critical poses, peak overlap, cue timing and ending |
| `make-vfx` | An effect, shot integration, field visualization or repair | Compare the source, isolated effect and receiver in motion |
| `make-sound` | Interactive audio, Foley, cue timing or a mix | Check onset, response, release, silence and the delivered sound |
| `better-design` | A website, app, dashboard or user journey | Complete the main action and return on a constrained screen |
| `component-systems` | Reusable controls, icons, themes or state semantics | Test glyphs at shipping sizes and operate focus, selection and activation |
| `data-graphics` | Charts, reports or interactive data views | Trace values, units and identity through filters and export |
| `make-tui` | A terminal app, CLI or text interface | Resize, interrupt and check shell and redirected output |

For mixed work read `references/coordination.md`. Add a specialist when you can name the decision it will change. Open only the relevant guidance. If a skill is missing, use the host's tools and the applicable checks above. State any material limit. Never route back to Creative Director.

For a substantial 3D build, including a game or film the user wants finished from one brief, read [references/3d-review.md](references/3d-review.md) before budgeting the work. Keep the chosen lead. Share a single rough, review the first complete version and reserve a full pass after critique plus time to inspect the actual delivery. Each specialist can use the same evidence.

## Choose and protect the idea

For open creative work read `references/selection.md` before settling on a shared layout. Compare what the audience discovers or does beyond the required steps. If only the styling or viewpoint changes, replace the weaker premise. Reuse one comparison across disciplines.

For reference research, a disputed choice or specific feedback use `references/decisions.md`. The optional `scripts/decision.mjs` checks a private decision record.

Check the defining moment in the actual output. What would be lost if the strongest choice disappeared? Repair concrete defects while preserving that strength. Report the result, evidence and limits proportionately. Keep internal critique private unless requested. A self-review is never an independent verdict.
