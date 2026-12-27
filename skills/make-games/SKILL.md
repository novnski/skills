---
name: make-games
description: "Build, improve or playtest original games, vertical slices and photorealistic first-person walkthroughs. Automatically use make-game-ui alongside this skill on every game build, even when the brief omits UI. Use for native or browser game loops, levels, navigation, controls, collision, traversal, movement, game assets, AAA art passes or frame pacing. Also use for architectural exploration, atmospheric places and the Afterlight approach to custom global illumination, wet reflections, spatial sound and body-camera movement. Covers portable C++20 interaction timelines, footfall timing and diffuse lighting. Use an asset workflow for an isolated mesh, a rendering workflow for an isolated shader defect or a motion workflow for a film. For an isolated HUD, inventory or menu use make-game-ui."
license: MIT
metadata:
  author: novnski
  version: "0.8.0"
---

# Make Games

**Always use `make-game-ui` when building or changing a game.** Before planning or implementation, read and apply [Make Game UI](../make-game-ui/SKILL.md) automatically, even when the brief says nothing about UI. This includes prototypes, vertical slices, updates and repairs. Use the registered skill path if it lives elsewhere. If already loaded, continue with it in the same workflow.

**For AAA visuals, photorealism or a realistic reference**, read `references/fidelity.md` before selecting the engine, art direction or prototype. Keep the requested target and visual standard locked. Never substitute a quick browser demo for native play or toy proportions and flat materials for realism. Honor an explicit web target or stylized art direction. Track the quality of the images, playability and measured runtime separately.

**For a game**, define what the player can **choose**, what changes in the world and how they recognize the consequence. Make that loop playable early. A small repair keeps the surrounding game intact. For a review, reproduce the issue and report the input, build, state and evidence without editing.

**For a walkthrough**, exploration can be the whole experience. Start with [the walkthrough workflow](references/photoreal-walkthroughs.md). Connect ordinary input, a body and a controllable eye early. Follow a detail from the doorway to arm’s length and back. A camera path alone cannot verify control or collision.

## Walkthrough decisions

- For a reference, a first playable room or an added wing read [the glasshouse route](references/route.md). Keep the approach, closest view, threshold crossing and return.
- For a custom bake, bounced light or flashlight read [daylight and probes](references/daylight.md). Compare the open and closed slot with `node scripts/courtyard.mjs` using `scripts/daylight.mjs` from the skill root. For the same offline study in C++20 see [the native courtyard study](references/daylight-native.md) and [scripts/daylight.hpp](scripts/daylight.hpp).
- For wet floors, glass, worn finishes and repeated detail read [surfaces](references/surfaces.md). Follow a reflection as the eye moves.
- For first-person movement, room changes and spatial sound read [presence](references/presence.md). Check what the visitor can hear through the same opening.
- For frozen comparisons, crossing defects, HDR, delivered resolution and continuous replay read [walkthrough verification](references/verification.md).

## Start in the actual game

For a substantial 3D game from one brief, study real examples of the action and place. Resolve open creative choices within the brief. Get the whole loop playable with simple art and reserve most of the work for playing, looking and revising. Leave time for a packaged run on the target.

1. Find the normal launch path, engine and build profile, target devices, controls, camera and save behavior. Check the existing level and relevant code. Capture the current failure or baseline from spawn. Keep a rollback point and protect real saves.
2. For a new game choose one defining interaction, a readable place to learn it and a harder situation that rewards learning. Pick a feasible stack from the project and delivery surface. Use an original world, character, rules, art and sound. Draw on familiar mechanics and reference qualities. Keep a ledger for external assets, code, motion, audio, permissions and notices. Use original or appropriately licensed music.
3. Establish a repeatable route with a choice, an interruption or failure, recovery and a second attempt. Pin the build, input timeline, seed, spawn, resolution, device and frame budget. For an art pass lock movement, level layout, camera and collision. For tuning, change one system at a time.

## Player interface

Design the first player decision together with its cue, input and consequence. Keep game state authoritative. Use `make-game-ui` for how the player reads and acts on that state, from the first playable build through the final playtest. For a HUD-free game, make the cue legible in the world. A focused change should preserve unrelated screens.

Test the decision with the gameplay camera at rest and under pressure. For HUDs, inventories, maps, titles, settings and pause flows, check visible focus, denial, cancel and the first action after returning to play. Match the game's art direction. Avoid stock website panels, inflated cartoon controls and decorative rewards unless the brief calls for them.

If the companion is missing from both the skill catalog and the sibling folder, apply the checks above directly and disclose the missing skill. Keep the game build moving.

## Gameplay and integration decisions

Keep the game’s existing engine and physics owner. For reusable 3D logic prefer C++20 value inputs and results with immutable setup, one state per instance and an explicit tick. Keep input, scene access, collision, rendering, audio and resource lifetime in the host. Use `portable-3d` if installed for a shared runtime or binary interface. The examples here work independently.

- For implausible material response use `material-realism` if installed. For wind, drape or cloth clipping use `world-dynamics` if available. Recheck the actual gameplay camera and budget with the feature active and after a reset.
- For outdoor levels use `natural-environments` when terrain, habitat or water behavior needs work and the skill is installed. Walk the grade from a building to a crossing. Check stream direction, the submerged bank and agreement between visible ground and collision.
- For a new loop, progression, input, level layout, game feel, accessibility or test route read `references/play.md`. Prove the graybox with ordinary controls before expanding the world.
- For an interruptible action, contact approval, delayed reply or retry read [the survey lamp interaction](references/actions.md). Use [scripts/actions.hpp](scripts/actions.hpp) to separate pose previews from decisions that change the game.
- For routes across changing bridges or platforms read [navigation and replanning](references/navigation.md). Use [scripts/navigation.hpp](scripts/navigation.hpp) to compare authored crossings, then verify clearance and arrival in the game.
- For controller authority, traversal, ledges and moving platforms read `references/locomotion.md`. Give one system authority over displacement and collision. Use `make-characters` if installed when the defect is in the performance or contact on a working rig.
- For footsteps from accepted travel, sloped ground or rotating platforms use [the footfall replay](references/footfalls.md) with [scripts/gameplay.hpp](scripts/gameplay.hpp). Choose one event source per cue.
- For assets, LODs, physics, streaming and host integration read `references/integration.md`. Includes Godot, Unreal and optional web profiles. Reimport changes and reopen the target.
- For a rendering upgrade, Metal support, frame cost or a visual regression read `references/rendering.md`. For renderer architecture, hybrid lighting, shadow and reflection failures use `real-time-rendering` if installed. Verify the result in the actual game.
- For repeatable route, timing or contact evidence read `references/evidence.md`. The optional `scripts/trace.mjs` compares observations with an independent plan. It cannot operate the game or prove an attachment is seated.
- For examples of scoped requests and rejection criteria read `references/prompts.md`. Adapt only what the project needs.

## Finish in the player's hands

Treat the first complete 3D build as a draft. Capture a normal run and an awkward detour. Compare a full frame and native-size background crops to references. Step through neighboring frames around a turn, impact or LOD switch. Fix the worst observed problem first. If a distant tree still collapses edge-on after shading changes, try a different silhouette or LOD transition on a copy. When authorized and available, let a fresh reviewer play or inspect the capture without your diagnosis. Label a solo review accurately. After critique run the whole loop again, including any action the repair could have disturbed.

Play from the entry point, leave the planned route, reverse, fail, resume and replay where relevant. Check input at the weakest supported size or quality tier. Recheck the exact defect and one nearby state on the final build. Keep the smallest change that improves the intended experience without breaking the other requirements. If a tradeoff remains, show the evidence.

Deliver the build or runnable source as requested, launch steps, controls, known limits, matched captures and the route to reproduce them. Separate scripted showcase, automated interaction, human play, hardware measurements and untested claims. Record missing devices, counters or independent review explicitly.
