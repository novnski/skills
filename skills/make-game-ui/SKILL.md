---
name: make-game-ui
description: "Art-direct, implement or critique a game's actual player interface. Use alongside make-games on every game build, including prototypes and HUD-free games, even when the brief omits UI. Use for game UI, GUI or UX, HUDs, aiming, quick wheels, pause and title screens, inventory, maps, quests, dialogue, shops, loadouts, skill trees, settings, touch and controller navigation. Especially useful when the interface looks generic, cartoonish, like a website or out of place in the world. Works in native engines and browser games. For a game website, launcher or dashboard use a product design workflow."
license: MIT
metadata:
  author: novnski
  version: "0.6.0"
---

# Make Game UI

Look at the game with the interface hidden. Find the player's eyes, hands, instrument, target and next danger. **What does the player need to decide, by when, and what can they already see?** Give each mark a job in that decision. Let the game supply its character.

For a critique, reproduce the reported state and give specific locations, causes and corrections. For a build, work in the actual host and play through the change. Preserve the intended genre, art direction, control scheme, accessibility options and scope. A working website about a game is a different brief.

## Establish the visual direction

1. **Get evidence.** Inspect actual game frames, concept art, a representative save or the closest available build. Pick an ordinary moment and the hardest background. For a new scene use a meaningful provisional camera and real content. Record assumptions. Never claim to have inspected a frame you could not open.
2. **Choose references by problem.** For substantial new work consult [the screen atlas](references/atlas.md) selectively. Run `node scripts/atlas.mjs --list`, then `node scripts/atlas.mjs --style horror --task inventory`, `node scripts/atlas.mjs "diegetic HUD"` or `node scripts/atlas.mjs RDR2 --task hud`. Use strict filters for a specific combination and free text to explore. Open a close match and a contrasting solution. Identify one relationship to adapt, one thing to avoid and how to test the difference. Credit the specific screens. A screenshot supports appearance. Test behavior separately.
3. **Build a visual language.** Read [art direction](references/art-direction.md) before choosing typography, marks, material or motion. For a grounded, mature or historical direction study [the Red Dead Redemption 2 breakdown](references/red-dead.md). When appearance alone cannot explain a choice, use [the developer accounts and design trials](references/decisions.md) for menu response, camera framing, combat, navigation, gear comparison and accessible presentation. Draw from the project's own setting. Use original compositions, lettering, symbols and permitted assets.
4. **For an open brief, make two genuinely different playable studies.** Give each the same data and camera. One might let a player act on a route drawn on the terrain. The other might start from the departure board and reveal which trips are viable. Changing color and border treatment alone tests one idea twice. Reuse adequate existing studies. For a focused repair compare against the current version.
5. **Select under pressure.** Test the first read, the decision, a wrong move and the return. Choose the version that protects the action and expresses this particular world. Name what it sacrifices. Take another full pass after the first convincing result.

## Route only the work you need

- For health, ammo, objectives, racing instruments, warnings, stealth, squads, splitscreen and diegetic displays use [live HUDs](references/hud.md). Test the worst aim, movement or camera change.
- For title, pause, save, inventory, shops, maps, dialogue, results and settings use [screen decisions](references/screens.md). Define what changes on focus, preview, confirm, denial and Back.
- For gamepad focus, stick selection, mouse, touch, input switching or host implementation use [controls and ownership](references/controls.md). Preserve input capture and return focus in the actual engine.
- For shared viewport math, protected label placement, focus restoration or a radial selector read [the C++20 walkthrough](references/runtime.md) and use [game_ui.hpp](scripts/game_ui.hpp) if it fits the host.
- For scale, typography, subtitles, localization, contrast, low vision, remapping and motion tolerance use [reading under load](references/readability.md). Check rendered glyphs and moving backgrounds on the intended display.
- When the renderer can isolate text, follow [the measurement guide](references/measurement.md) and run [contrast.mjs](scripts/contrast.mjs) on matched final, backing and mask captures to find the exact weak region.
- For style comparisons and concrete fixes use [contrasting approaches](references/contrasts.md). For completion use [review and replay](references/review.md) with a short artifact the user can inspect.

## Reject the habitual first draft

For a grounded game, start with the world, one legible intervention and space to see. Avoid inflated outlines, padded toy buttons, piles of currencies, glowing rarity cards, mascot faces, fake brass screws, constant bounce and identical floating rectangles unless the game's design actually calls for them. A bank of black glass panels with thin white type can be just as generic. Removing decoration cannot fix the wrong information structure.

Keep an intentional cartoon, arcade, pixel or graphic style when requested. Find its specific mark, motion and construction rules. Check that turning off the finish still leaves the action legible. Then restore the single strongest piece of character.

When working with `make-games`, use its existing gameplay loop and playtest route. Design and verify the cues and controls in that same pass. Respect a HUD-free brief with world, sound or haptic feedback appropriate to the game. For a UI-only task, work directly in the existing game.

If installed, `component-systems` can supply a reusable control or icon, `make-sound` the feedback and `portable-3d` a shared C++ boundary. Keep layout, focus and drawing in the host. Do not require another skill, a new renderer or a web overlay to do this work.

## Deliver

Show the actual game frame at rest and at the moment of highest demand. State which references informed which decisions, how to reproduce the interaction, what changed after inspection and what remains weak or unverified. For a design-only request provide the composed views and behavior notes. Keep critique overlays, proof labels and reference material out of the shipped game.
