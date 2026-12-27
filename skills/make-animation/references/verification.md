# Verify motion through time

Run the actual entry point or open the delivered project in its intended application. Watch the full piece at normal speed. For interaction, complete the defining journey through a consequence and back. Then inspect selected extreme poses, adjacent frames around transitions, holds and the end or loop seam. Capture a sequence, contact sheet or timecoded observations that a reviewer can replay. Separate observed behavior from claims made by source code or a render command.

Check the requirements appropriate to the surface. For interactive work try touch and keyboard, resize, repeated actions, reversal during motion, rapid interruption, hidden-tab return and reduced motion. For drawn work inspect pose changes, registration, exposure and loop. For 3D inspect depth, contact, camera, clipping and target export. For editorial media decode frame rate, dimensions, duration, text, audio sync and alpha if required. If performance matters, measure with representative data and hardware and report the tested device. A silent video cannot prove audio sync. A still cannot prove cadence.

A complete handoff states the editable source, exact replay or build command, exported artifact, relevant checks and known limitations. Preserve the original request and clearly identify any later polish. If a check fails, repair the source and rerun the affected path. Keep private review notes out of the final media or UI. Do not fabricate a pass for a route that could not be run.

For an exhibition-scale event, record the precise moment a visual or physical rule changes. Inspect the previous and next eight decoded frames, then watch that interval and the whole film at normal speed. If a cut skips the first visible change, compare an uncut rough before calling the reveal earned. Check whether load, contact, fragments, environment, light and sound react to the same event and whether a visible consequence survives the final hold. A beautiful asset on an unchanging display stage may still fail a requested sense of scale or danger. State that creative failure directly; do not convert a relative jury win into release readiness.

For standalone work, inspect decoded opening, middle, weak transition and ending frames for any presentation chrome, unrequested text or letterboxing that hides a small composition. An interactive artwork should show its moving stage across the viewport at real desktop and phone sizes, with direct input affecting the artwork beyond a tiny control. A film should play as a clean picture without a webpage frame. Reject a contaminated export and rebuild the composition rather than crop it. Check the exact user-requested dimensions, rational cadence, frame count, duration, codec, alpha, audio and color tags through `references/export.md` or the project's verified native exporter.

For short local films, `scripts/inspect_motion.py` is an optional repeatable inspection helper. With Python 3.9 or later and FFmpeg/FFprobe on PATH, run `python3 scripts/inspect_motion.py film.mp4 review-dir --frame 30` in a new review directory. It writes stream metadata, exact frame counts and intervals, repeated decoded frames, boundary samples and an offline HTML index. Inspect its images and the actual film yourself. A repeated frame may be an intentional exposure or hold, and the script cannot judge acting, taste, legibility, physical plausibility or audio quality. Use an equivalent tool when the stack already has one.

## Locate a flash when the frame is unknown

Run `python3 scripts/inspect_motion.py film.mp4 scan-review --scan`. This optional extra decode reads every frame. Open the linked peaks in `index.html` and inspect the frames around each mark. `report.json` records the grid, threshold, candidate frame, peak signal, zero-based column and row from the top left, and the three consecutive values at that cell. The source and sample PNGs remain unmarked.

The scan averages brightness and Sobel edge strength separately into 48 columns by 32 rows. At each interior frame it looks for a peak or dip outside the range of the two neighbors, discounts cells already changing and checks one surrounding cell in each direction for moving detail. It ranks one peak per frame and links at most eight with non-overlapping three-frame windows. `--scan 16` lowers the default threshold of 32 on the 8-bit proxy. Compare scores only within the same decode setup. For a marked cell (x, y), its center is approximately ((x + 0.5) / 48, (y + 0.5) / 32) of the oriented picture. Recheck that region at native size.

**Interpretation.** This is a screen-space search for short transients. An intentional flash, a quick pan or a cut can score highly. Slow shimmer, subcell details, colored changes of equal brightness, alpha and peaks at the endpoints can escape it. A clip shorter than three frames has no interior samples. Check cue times, action, actual timestamps and playback even when the result is empty.

For moving surfaces, use available vectors and depth or reliable bidirectional optical flow to align the same surface. Exclude disocclusions, reflections with mismatched motion, low-confidence samples and cuts. Record valid coverage. Compare raw, denoised and displayed patches separately against a stable interval. A five-frame average can erase thin detail or carry an old edge forward. Repair the earliest failing stage and compare the untouched source with the fix during motion.

## Inspect one detail across frames

From the installed skill folder, choose a spot in the decoded image. In this example, a rope seems to jump when it meets a cleat near frame 30. Use a new output folder.

```sh
python3 scripts/inspect_motion.py film.mp4 rope-review --frame 30 --crop 101 57 241 135
```

`--frame` uses zero-based presentation order and includes the available neighbors. Repeat it for other moments. `--crop X Y WIDTH HEIGHT` adds the same rectangle to every sampled frame. Count pixels from the top left of the decoded image after automatic rotation, before preview scaling. Keep the entire region inside the picture. Allow enough space for movement. The rectangle stays fixed as the subject moves.

Open `rope-review/index.html`. Compare 29, 30 and 31 at the attachment, then watch the full action. If the cleat moves with the rope, check the camera or boat transform. If the line slips relative to the cleat, inspect the attachment. Click a detail to open its unscaled PNG. In `report.json`, `crop` gives the rectangle and `sampled_indices[k]` identifies the source frame for `crop-0000.png` at k = 0 and so on. These RGBA previews preserve pixel positions. Use the original color-managed source to judge HDR or grading.
