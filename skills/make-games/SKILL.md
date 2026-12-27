---
name: make-games
description: "Build, improve or playtest original games and vertical slices. Use for native or browser walkthroughs, game loops, controls, collision, traversal, movement systems, game assets, photorealistic or AAA art passes and frame pacing. Use an asset workflow for a standalone mesh or a motion workflow for a film."
license: MIT
metadata:
  author: novnski
  version: "0.5.3"
---

# Make Games

**For AAA visuals, photorealism or a realistic reference**, read `references/fidelity.md` before selecting the engine, art direction or prototype. Keep the requested target and visual standard locked. Never substitute a quick browser demo for native play or toy proportions and flat materials for realism. Honor an explicit web target or stylized art direction. Track the quality of the images, playability and measured runtime separately.

Define what the player can **choose**, what changes in the world and how they recognize the consequence. Make that loop playable early. A small repair keeps the surrounding game intact. For a review, reproduce the issue and report the input, build, state and evidence without editing.

## Start in the actual game

For a substantial 3D game from one brief, study real examples of the action and place. Resolve open creative choices within the brief. Get the whole loop playable with simple art and reserve most of the work for playing, looking and revising. Leave time for a packaged run on the target.

1. Find the normal launch path, engine and build profile, target devices, controls, camera and save behavior. Check the existing level and relevant code. Capture the current failure or baseline from spawn. Keep a rollback point and protect real saves.
2. For a new game choose one defining interaction, a readable place to learn it and a harder situation that rewards learning. Pick a feasible stack from the project and delivery surface. Use an original world, character, rules, art and sound. Draw on familiar mechanics and reference qualities. Keep a ledger for external assets, code, motion, audio, permissions and notices. Use original or appropriately licensed music.
3. Establish a repeatable route with a choice, an interruption or failure, recovery and a second attempt. Pin the build, input timeline, seed, spawn, resolution, device and frame budget. For an art pass lock movement, level layout, camera and collision. For tuning, change one system at a time.

## Load by decision

- For implausible material response use `material-realism` if installed. For wind, drape or cloth clipping use `cloth-dynamics` if available. Recheck the actual gameplay camera and budget with the feature active and after a reset.
- For outdoor levels use `natural-environments` when terrain, habitat or water behavior needs work and the skill is installed. Walk the grade from a building to a crossing. Check stream direction, the submerged bank and agreement between visible ground and collision.
- For a new loop, progression, input, level layout, game feel, accessibility or test route read `references/play.md`. Prove the graybox with ordinary controls before expanding the world.
- For controller authority, traversal, ledges and moving platforms read `references/locomotion.md`. Give one system authority over displacement and collision. Use `character-motion` when the defect is in the performance or contact on a working rig.
- For importing assets, LODs, physics, streaming, Babylon.js and engine-specific checks read `references/integration.md`. Includes Unreal and web profiles. Reimport changes and reopen the target.
- For a rendering upgrade, Metal support, frame cost or a visual regression read `references/rendering.md`. For renderer architecture, hybrid lighting, shadow and reflection failures use `real-time-rendering` if installed. Verify the result in the actual game.
- For repeatable route, timing or contact evidence read `references/evidence.md`. The optional `scripts/trace.mjs` compares observations with an independent plan. It cannot operate the game.
- For examples of scoped requests and rejection criteria read `references/prompts.md`. Adapt only what the project needs.

## Finish in the player's hands

Treat the first complete 3D build as a draft. Capture a normal run and an awkward detour. Compare a full frame and native-size background crops to references. Step through neighboring frames around a turn, impact or LOD switch. Fix the worst observed problem first. If a distant tree still collapses edge-on after shading changes, try a different silhouette or LOD transition on a copy. When authorized and available, let a fresh reviewer play or inspect the capture without your diagnosis. Label a solo review accurately. After critique run the whole loop again, including any action the repair could have disturbed.

Play from the entry point, leave the planned route, reverse, fail, resume and replay where relevant. Check input at the weakest supported size or quality tier. Recheck the exact defect and one nearby state on the final build. Keep the smallest change that improves the intended experience without breaking the other requirements. If a tradeoff remains, show the evidence.

Deliver the build or runnable source as requested, launch steps, controls, known limits, matched captures and the route to reproduce them. Separate scripted showcase, automated interaction, human play, hardware measurements and untested claims. Record missing devices, counters or independent review explicitly.

For an existing browser physics build, check [Rapier's JS setup](https://rapier.rs/docs/user_guides/javascript/getting_started_js/) before adding a second solver. In a compatible fresh prototype add `@dimforge/rapier3d-compat`, await RAPIER.init(), create a World with the host up axis and advance on the fixed tick. Bake static cliff collision as a simplified triangle mesh where a heightfield blocks an underpass. Sweep the actual player and camera through both directions. Prefer the existing engine's collision tools when available.
