# Verify a game UI skill in use

## Failure cases before implementation

- A search for a paused map can return an unrelated combat scene because both mention the player. A direct title query can split an accented name, mix a sequel with the original or expose an enormous index. A stale remote link must not be treated as a newly observed screen. Test exact topics, an accented title, a title with a sequel, a multiword query, bounded output, no result, bad input and missing data on a fresh install. Check the frame that actually supplied the observation.
- Test terms a player would actually use. “RDR2 pause”, “weapon wheel”, “GTA V”, “diegetic HUD” and “horror inventory” should find the intended visual situations. Repeated HUD modes should not monopolize a broad search. A strict filter should never silently return a different task or visual family.
- An attractive composition can hide the avatar, route, cursor or next threat. A neutral controller can act twice, a radial selection can jump at the seam and a reopened menu can lose the player’s place. Test safe insets, offset split-screen viewports, a blocked selection, cancel, re-entry, device swaps, input loss, reordered items, invalid state and return. Verify the game receives zero unintentional actions.
- A still can hide unreadable text during camera movement. Inspect a dim and bright world, a high-entropy background, expanded copy, remapped prompts, an accessibility configuration, multiple aspect ratios and the closest actual viewing distance available. Test the final build rather than only an isolated artboard.
- A borrowed color palette can make two versions of one layout look like two ideas. Use the same facts and cost in both, covering the title and decorative layer. The player must be able to do or discover something differently. Reject a direction when its strongest flaw remains visible in normal play.

## Soundings prototype

Before implementing the game, reject these paths.

1. A call is lost when the player changes between the full chart and a radio list. A screen can hide the course cost, the reason a shoal is closed or the way back. Keep the same call and arrival data in both directions. The focus cue must survive a change of medium.
2. A controller moves onto the closed crossing, presses a face button and silently launches a rescue. Show the deficit. Quitting this explanation spends nothing. One noisy analog event must not steal focus from another input method.
3. A held key signs off twice. A pointer press begins inside the selected route and ends elsewhere. Releasing after switching screens commits an order the player never reviewed. Exercise the complete press and release paths in the engine. Open review, Back out, enter again and commit once.
4. During piloting a wrong course advances a leg, an active warning hides the solution or the game cannot return to the selected call. Reject the first wrong course. Steer to each bearing, reach the rescue, return by the promised action and inspect the original focus.
5. A different aspect ratio, large text, long station name, device glyphs or a closed-route reason collides with a command. Save the same decision on both surfaces at full and constrained size, plus a warning and a return. Check the actual input regions alongside the pixels.

## Text against a changing world

Plan this check before turning a screenshot into a number. A global palette can hide a single breaking wave behind a heading. A crop can land on its neighbor. Font edges and a mask at a different scale can corrupt the result. A missing mask can even yield an apparent pass with zero observations.

- Exercise the installed CLI from another directory. Send a legible exposure, one bright patch, a threshold change and a mask without any solid glyph interiors. Check the reported location and the failure exit status.
- Reject mismatched sizes, invalid coverage data, out-of-bounds regions, damaged files, unsupported pixel formats and invalid contrast thresholds. Keep the fixture independent of the reader.
- Replay the actual engine with the same state and geometry. Capture the final composite, the surface behind the foreground and a separate mask with identical glyph positions. Use short named regions. Inspect the poorest region in the original frame and a second size. A mask or crop can be wrong even if the inputs decode successfully.
- Compare a deliberately harsh exposure and the normal shot. Measure again after a fix. Distinguish reading contrast from shape, control size, phrasing and the player's ability to read under time pressure.

## Interpretation

Check in three passes. The first records the player’s first read and actual decision. The second checks input and state transitions against an independent expectation. The last inspects the rendered revision after the worst problem has been repaired. Separate subjective judgement, numerical observations and actual physical device tests. A reference or a successful tool run cannot certify the art.
