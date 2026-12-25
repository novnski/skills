# Continuity before polish

Capture a short sequence from the existing pose function or DCC at the project's time base. Export camera position, the focal point, a moving joint, the tip of a carried object or a landmark on the surface receiving an effect. Use one world space per recording, or convert every point to a common displayed coordinate space. For a screen-space comparison account for camera moves and changes of crop first. A visible speed jump can come from the camera even when the object is still.

Run `python3 scripts/path_check.py poses.json` with Python 3.9+. Use numeric positions in two or three dimensions and increasing times in milliseconds. Supply any checks appropriate to the event. This illustrative recording tracks a point while the receiver turns.

```json
{
  "unit":"cm","dimensions":2,"cuts":[],"contacts":[1],
  "frames":[
    {"ms":0,"points":{"tip":[1,0]},"spaces":{"block":{"origin":[0,0],"axes":[[1,0],[0,1]]}}},
    {"ms":40,"points":{"tip":[1,1]},"spaces":{"block":{"origin":[1,0],"axes":[[0,1],[-1,0]]}}},
    {"ms":80,"points":{"tip":[2,1]},"spaces":{"block":{"origin":[2,0],"axes":[[0,1],[-1,0]]}}}
  ],
  "checks":[
    {"point":"tip","check":"attachment","space":"block","offset":[1,0],"range":[0,2],"maximum":0.05},
    {"point":"tip","check":"speed"}
  ]
}
```

An attachment check projects the point into the receiver's orthonormal axes. A rigidly attached point keeps its expected local offset, even during rotation. Use the real orientation and include the release frame. Relative distance alone can miss sideways sliding. A deforming surface needs a tracked local frame or a different adapter. For a freely travelling particle, stop testing attachment once it detaches.

A `speed` measurement uses units per second. `velocityChange` measures the magnitude of the difference between adjacent velocity vectors in the same units. Sample at consistent cadence before comparing. Mark the first frame after a cut in `cuts` and contact frames in `contacts`. Only a velocity-change check skips a declared contact. A gap in sampling may hide short defects. Do not add exceptions just to make the check pass.

A `range` is inclusive and zero-based. Without a project-derived `maximum` the result is a measurement only. Incomplete evidence exits 2. A required limit violation exits 1. Check the frames around the reported time in context. Re-evaluate at the delivery rate and on reverse or interrupted travel if the medium supports it.

## Compare an approved edit

Use `python3 scripts/cut_check.py approved.mov delivery.mov` with local files, FFmpeg and ffprobe. Feed it the unframed original recording before adding editorial zoom or a moving device surround. The two inputs need the same edit boundaries and frame count. Check intentional holds, optical transitions and cuts between shots. The helper compares presentation times and decoded grayscale thumbnails in a rolling three-frame window. It notes when the next or previous approved frame is a closer match, and when motion in the reference became a hold.

The optional `--margin` is a mean 8-bit luminance difference for triage. `--time-ms` is the allowed absolute timestamp difference. A color grade, block compression or tiny moving detail can confuse these comparisons. Exit 0 means the comparison completed. Inspect `flags`, `worstFrame` and the actual playback. Missing evidence exits 2. For different cuts or revisions use the intended event timecodes instead. Use `inspect_motion.py` to sample marked frames. For a picture-locked sound change verify video packets and decoded audio with Make Sound if available.
