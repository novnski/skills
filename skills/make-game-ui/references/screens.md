# Screens that answer player decisions

Define entry, ownership of time, focus, possible actions, destructive edge, failure and return before styling each mode. Each screen needs the right answer for the current player. Preserve the requested surface. An inventory fix need not redesign the title.

## Begin, suspend and return

- **Title and continue.** Compose one recognizable place, sound or motion from the world. Find a quiet surface for a short hierarchy of real actions. For a returning player identify the save, location or chapter before Continue. Give New Game and deleting data different paths. Ensure settings and essential access options are reachable before the first timed action. Try no save, an existing run, multiple profiles and a failed load.
- **Pause.** Show the exact relationship to the world. In solo play freeze the intended systems. In live play explicitly communicate that time continues and preserve essential threats. Provide a short path back. A menu clock must continue when world time stops. Test pausing during an interaction, opening options over pause, controller loss and resuming into held movement.
- **Saves and checkpoints.** Distinguish loading, creating and overwriting. Identify the source and destination by stable slot, progress, place and time. Separate autosave from a deliberate write. Do not announce success before the host confirms it. A conflict, lack of space or lost connection needs a recovery option. Keep focus on the affected record after cancellation.
- **Loading.** Preserve the transition’s cause. Use actual progress only when known. Avoid simulated numerical certainty. Name a recoverable failure and allow an appropriate retry. Keep confirmed choices intact through reconnect, streamed areas and interrupted resume.
- **Defeat and results.** State the decisive cause, what changed, what is retained and the fastest safe way back. Put a short retry path before extended analysis. Let a repeat player bypass a long reward count without losing the receipt. Test a draw, multiple winners, time penalty and disconnect where relevant.

## Inspect, compare and commit

| Surface | Primary decision | Keep visible | Failure to stage |
| --- | --- | --- | --- |
| Inventory | Carry, sort, inspect or discard | Capacity, quantity, selection, owner and a free destination | Last stack consumed, filtered item disappears, awkward rotation or split |
| Equipment | Equip A in place of B | Equipped item, preview, slot, changed values and nonnumeric effects | Duplicate names, incompatible class, missing requirement or inaccessible off-hand |
| Crafting | Spend ingredients on one or many | Owned and required amounts, output quantity, cap, station and projected remainder | One ingredient changes while choosing quantity |
| Trade | Buy, sell, exchange or transfer | Owner, currency, total, balance after action, receiving capacity | Price or stock changes before acknowledgement |
| Skills | Spend now or unlock a path | Current rank, prerequisite, exact result, preview and refund policy | Locked branch, insufficient points or a consequential reset |
| Reward | Select one or waive | Actual alternative, rarity meaning, opportunity cost and effect on the current build | Reroll, duplicate, skip or reward already claimed |
| Character creator | Decide which version to retain | Neutral light, editable area, current choice, compare and undo | Changed body invalidates garment, pose hides the edit, randomize then undo |
| Lobby or loadout | Prepare and join safely | Ready state, local player, teammates, restrictions, queue and exit | Party changes, timeout, admission while editing, spectator or unavailable service |

Choose a grid when recognition or geometry is part of play, a list for long names or comparison, and a diagram when relationships matter. Keep a stable place for details. Put equipped, highlighted, previewed, owned and unavailable in separate states. A single colored frame cannot represent them all. Use a stable item ID for commands. When an asynchronous change invalidates it, explain and refocus a surviving neighbor without firing a second action.

**An example of deliberate density.** A blacksmith shows an equipped glove and a potential replacement. Keep armor, warmth, dexterity, mass and lost perk in aligned rows. State why a negative mass delta may help. Show the effect on the player’s total load. Avoid repeating the item’s mass in three places. Leave enough of the hand visible to compare silhouette. Use a small inline explanation for unfamiliar symbols. A player who switches back should recover the same prior glove and row.

## Maps, quests and documents

1. Make the route itself readable at a distance. Separate geographic labels, authored routes, known obstacles, speculative information and the player’s own marks. Hide or group lower-priority detail as scale changes. Preserve a selected destination through decluttering.
2. Give the player a search strategy beyond driving a tiny cursor across an enormous map. An index, previous target, quick recenter or nearest-important filter can reconnect list and location. Both should update one target. Keep destination confirmation distinct from inspecting the marker.
3. When zooming around the pointer, compute the world point underneath it first. Recalculate the offset so that point remains under the pointer at the new scale. For rotated, floor-based or nonuniform maps include the complete inverse transform. Clamp only at the end. Verify zoom in → pan → select floor → cancel → resume.
4. A quest list needs the next meaningful verb, place, unresolved condition and tracking state. A journal can be written in character. Keep the actual objective recoverable without rereading a page of lore. Make uncertainty explicit when the destination is only rumored. Preserve clues or visited pages by stable ID.
5. Maps, dossiers and books benefit from their own typography. Treat a citation, observation, guess and confirmed conclusion differently. Support zoom, text alternatives and a recoverable reading position for handwriting or inserted pictures.

## Dialogue, tutorials and settings

**Dialogue.** Keep the speaker and response owner clear. Distinguish what the protagonist will say, what skill is tested and whether an answer closes a branch. Avoid moving a chosen reply as another speaker finishes. Reserve room for translated text and captions. A timed answer needs a clear expiry, predictable default and an appropriate accessibility alternative. Never let the input that advances the previous line choose the first reply.

**Teaching.** Give one cue at the moment the action is valid. Link its verb to a target and show success in the world. If the action fails, explain the failed condition. Allow rediscovery without replaying a whole chapter. Test a player who already performed the action, remapped it or declined the lesson.

**Settings and access.** Prioritize settings that change whether the player can operate or understand the game. Preview size, contrast, brightness and color changes in real content. Indicate current versus proposed values. Protect against an unusable display by making unconfirmed mode changes recoverable. Separate per-setting reset from resetting everything. Verify persistence after reload, a new controller and a different local player.

**Photo and spectator modes.** Separate camera speed, exposure, subject selection and hiding the controls. Avoid capturing focus rectangles in the photograph. Enter, hide, adjust, restore settings and return to the intended camera without moving the avatar. Consider spoiler and hidden-information boundaries when viewing other players.
