---
name: make-games
description: "Build, improve or playtest original playable games and vertical slices. Use for game loops, level design, player controls, collision, traversal, character locomotion, game asset integration, AAA-style real-time rendering and frame pacing in Unreal, browser and other engines. Use an asset workflow for a standalone mesh or a motion workflow for a film."
license: MIT
metadata:
  author: novnski
  version: "0.1.0"
---

# Make Games

Define what the player can **choose**, what changes in the world and how they recognize the consequence. Make that loop playable early. A small repair keeps the surrounding game intact. For a review, reproduce the issue and report the input, build, state and evidence without editing.

## Start in the actual game

1. Find the normal launch path, engine and build profile, target devices, controls, camera and save behavior. Check the existing level and relevant code. Capture the current failure or baseline from spawn. Keep a rollback point and protect real saves.
2. For a new game choose one defining interaction, a readable place to learn it and a harder situation that rewards learning. Pick a feasible stack from the project and delivery surface. Use an original world, character, rules, art and sound. Draw on familiar mechanics and reference qualities. Keep a ledger for external assets, code, motion, audio, permissions and notices. Use original or appropriately licensed music.
3. Establish a repeatable route with a choice, an interruption or failure, recovery and a second attempt. Pin the build, input timeline, seed, spawn, resolution, device and frame budget. For an art pass lock movement, level layout, camera and collision. For tuning, change one system at a time.

## Load by decision

- For a new loop, progression, input, level layout, game feel, accessibility or test route read `references/play.md`. Prove the graybox with ordinary controls before expanding the world.
- For walking, turning, video reference, retargeting, foot plants, ledges or moving platforms read `references/locomotion.md`. Give one system authority over displacement and collision.
- For importing assets, LODs, physics, streaming and engine-specific checks read `references/integration.md`. Includes Unreal and web profiles. Reimport changes and reopen the target.
- For an AAA look, renderer choice, Metal support, performance or visual regression read `references/rendering.md`. Match the live gameplay camera and measure the expensive turn.
- For repeatable route, timing or contact evidence read `references/evidence.md`. The optional `scripts/trace.mjs` compares observations with an independent plan. It cannot operate the game.
- For examples of scoped requests and rejection criteria read `references/prompts.md`. Adapt only what the project needs.

## Finish in the player's hands

Play from the entry point, leave the planned route, reverse, fail, resume and replay where relevant. Check input at the weakest supported size or quality tier. Recheck the exact defect and one nearby state on the final build. Keep the smallest change that improves the intended experience without breaking the other requirements. If a tradeoff remains, show the evidence.

Deliver the build or runnable source as requested, launch steps, controls, known limits, matched captures and the route to reproduce them. Separate scripted showcase, automated interaction, human play, hardware measurements and untested claims. Record missing devices, counters or independent review explicitly.
