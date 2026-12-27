# Review and handoff

Run the actual artifact. For an interactive effect, operate the real controls and check focus, resizing, unavailable renderer, reduced motion and return to a stable state. For an offline effect, view a playable export and inspect adjacent frames around start, transition, peak, occlusion, reset or loop seam. Keep intentional stepped motion and holds when they serve the style.

Inspect the delivered pixels without their private review page. For a standalone effect, every captured frame should contain only the artwork. Remove unsolicited page headers, captions, legends, HUDs, sliders, player controls and decorative text at the source. A crop of a small demo panel does not turn it into a full-frame composition. Keep controls direct and instructions outside the frame. Preserve text only when the actual subject requires it.

For a local encoded movie, run the installed skill's `scripts/inspect_motion.py` with `input.mov review-dir --frame 30` to make an offline contact view and timing report. Use its full path from a project directory. Add `--alpha` when the movie really has transparency and the installed decoder supports it. The helper needs Python 3.9+ and recent ffmpeg/ffprobe on PATH. It samples decoded frames, exact holds, time intervals and stream metadata. It cannot decide whether the motion is beautiful, physically coherent or safe. Inspect the generated images and original movie yourself. A constant encoded cadence does not prove a real-time interaction stayed smooth.

For a matte edge or small reflection, try `python3 scripts/inspect_motion.py input.mov edge-review --frame 30 --crop 101 57 241 135` from the skill folder. Choose a new directory. The four integers are left, top, width and height in decoded pixels after automatic rotation. Keep the rectangle inside the picture. The same region appears unscaled beneath every sample, including available neighbors of zero-based frame 30. Compare the edge against a stable landmark, then recheck the composite at speed. Open a detail for its PNG. The JSON report records `crop` and the source frame for each sample in `sampled_indices`. Use the original source for high-range color decisions.

Check representation-specific risks. Examine contact and depth in spatial work, sorting and pixel grid in graphic work, matte edges and track drift in composites, and frame time and context recovery in live screen effects. Inspect final encoded dimensions, duration, cadence, audio and alpha or color metadata against the request. Reopen editable source and rerender a short segment where practical.

For effects driven by controls or events, test the range, not just the default. Check extreme values, a quick reversal, interrupted input, repeat, resize and final rest. Look at the source, moment of change and endpoint in each. A successful build command or a simulator flag does not replace this journey.

Record the original request, assumptions that materially shaped the result, source and rights, tools and versions actually used, what commands or journeys passed, what you observed, and what remains unverified. Supply a repeatable way to view or rerender. Self-review is for finding repairs and should not be presented as an independent verdict. Fix the weakest actionable issue, then rerun the affected journey and preserve the previous evidence when a comparison matters.

For a featured work, also test the artistic claim. Identify the precise moment you would replay and what the subject makes surprising about it. Inspect what happens just before and after, the weakest frame or interaction and the ending. Compare with strong professional work in the same medium, without copying it. Ask whether the art direction, surprise and payoff, temporal execution and finish hold up at the intended scale and at small size. A competent demonstration can be a useful draft. If the work is meant for public exhibition and the premise still feels interchangeable, develop a new direction before calling it finished. This self-review guides revision and is separate from any independent jury.

For substantial layered work, `scripts/compare_layers.py` can place real base, element, response and final PNGs from selected frames into an offline review page with hashes and dimensions. Empty layers are marked unsupplied. Inspect the actual output movie with `scripts/inspect_motion.py` after encoding. The private page and its labels are diagnostic only. If the asset, camera, material or scene response fails, return to that production stage rather than polishing the final grade. Confirm the media contract through `references/production-tools.md` and the export receipt. A successful process exit without the expected frames or passes is a failed handoff.

## Match the captures

When each layer has been captured separately, add `"matched":true` to the top level of the comparison manifest. Each frame then needs all four files and a `conditions` map. Record the actual settings from each capture, with the same unit, crop space and exposure convention. Use a camera pose identifier that changes with the transform and projection. A camera name alone cannot distinguish two viewpoints.

```json
{
  "matched":true,
  "frames":[{
    "frame":10,"base":"source.png","element":"layer.png","response":"spill.png","final":"result.png",
    "conditions":{
      "base":{"ms":400,"camera":"view-10","crop":[0,0,1280,720],"exposure":0},
      "element":{"ms":400,"camera":"view-10","crop":[0,0,1280,720],"exposure":0},
      "response":{"ms":400,"camera":"view-10","crop":[0,0,1280,720],"exposure":0},
      "final":{"ms":400,"camera":"view-10","crop":[0,0,1280,720],"exposure":0}
    }
  }]
}
```

A mismatch stops the comparison before writing the board. The receipt lists byte-identical layers. They may be intentional during an inactive interval. Check whether the medium actually reacts at contact. Equal capture metadata cannot prove equal scene state, correct alpha or an artistic contribution. Keep settings and diagnostics in the private evidence.
