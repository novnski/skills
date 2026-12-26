# Character acceptance exercises

Keep technical fixtures separate from artistic evaluation. The [character brief](prompts/keeper.txt) and [delivery contract](prompts/keeper.contract.txt) need a permitted rig, real views and a target. The following small exercises test the tool paths and failure detection. Use a fresh working folder. Keep original files intact.

## What can fail

- **Binding.** A correct-looking pose can hide several armatures, an unintended root, unweighted vertices, excessive influences or a dead facial channel. Replay the bend and blink in the reopened source and a fresh GLB import. Check times and actual deformed extents independently. A held-open eyelid after export must fail even when its name and slider survive. A vertex assigned to an unrelated control group is still missing a deform influence.
- **Contact.** A world-space marker can travel while perfectly seated on a rotating support. A constant offset can hide a wrongly placed grip. A sliding pad can return by the last frame. A signed error can cancel if averaged. Measure every frame of the intended hold against an independently driven socket. Vary prop thickness and preserve the full range of motion. Include a released frame outside the hold. Reject missing markers, invalid units and degenerate or sheared target axes.
- **Evidence.** A missing observation is unverified. A passing marker does not prove non-intersection across the hand, mechanical stability, anatomical accuracy or game input. The calibration proxies have no face, realistic clothing or production groom.

## Visual and gameplay extension

> Author an original station keeper. The silhouette, short jacket, hairline and one familiar tool should read at the actual camera distance. Use one deform skeleton. Prove an elbow bend and blink before adding the jacket, then compare the same poses in the saved source and destination. Provide a neutral portrait, a profile and a stress pose. Track the terms for each input separately.

> On that rig, play an approach, an interrupted reach, a steady grip and a release on a moving trolley. Test both sides and two handle diameters. Keep the wrist under one owner. Check thumb and finger pads separately from arm reach. Repeat the turn with a shorter body. Preserve the time and view of the worst miss, a withheld angle, and the corrected take.

If a game is requested, let the player miss, retry and release while reversing. Verify the visible outcome, collider state, cue and return of control. In a film, verify the exact frames and the decoded motion. Keep mechanical checks, visual preferences, runtime timing and tested tool versions separate.

## Repeat the calibration

Use the [project installation instructions](README.md) and run `node "$suite/character-replay.mjs" "$out"` in a fresh installation of Make Characters and Character Motion. The helper needs a Blender or compatible Angelo build with its bundled glTF importer and exporter. It builds a small original rig, exports a GLB, imports in another process, saves and reopens. A 24 fps skin and morph action must return to rest. The controls cover an orphaned vertex, a frozen or muted blink, a viewport-only bind and a wrong expected root. Inspect the fresh reports in `character-checks`.

The second scene uses centimetres and two rail diameters, 32 and 48 mm. A marker driven independently of its seat follows the moving rail from frames 4 through 10 at 60 fps. The deliberately faulty takes have an 8 mm returning slip, a constant 6 mm offset and a 4 mm penetration. Missing markers, degenerate or sheared axes and unknown units must leave no passing report. This tests relative frames and unit conversion using geometric proxies. It cannot assess realistic fingers or a live grab.
