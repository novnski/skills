# Reproducible sequences and documentary shots

Use for a film or animation built in code, assembled from departments or driven by changing data. The output may be a single continuous shot. A request for a game still requires a separately operated build.

## Freeze the scene around one clock

1. Identify the defining event, viewpoint, duration, rational frame rate and delivery format. Make a small shot sheet with the frame interval, subject, source revision, camera, cue, transition, handles and rejection test. Use half-open frame intervals so no boundary frame belongs to two shots. Define how timeline frames map to the renderer's start frame.
2. Keep metric layout, asset IDs, ground queries, time, wind and event times in a single scene definition. For a mixed production, name which module writes each transform, material, light, sound cue and camera property. Separate source generation from assembly and rendering. One person or agent can do this. A production plan grants no permission to launch workers.
3. Prove the entire camera route cheaply with real timing. Record the closest approach and time in focus for each visible asset. In a first-person shot check eye height, gaze leading head turns, balance before stepping, near clipping, contact, shadow and reflections. A hidden hand cannot explain an object moving by itself. Rehearse the moment of interaction, exposure adaptation and sound perspective together.
4. Freeze a versioned assembly with dependencies and caches. Render an ordinary, an easy and an expensive frame plus a short continuous segment at representative settings. Compare with actual references. Measure cost and storage by shot class. Record preparation, queue, computation and encoding separately. Schedule memory-heavy work against actual headroom. Do not assume the throughput of a creator's hardware.
5. Evaluate scripted animation by absolute frame or bake a cache that can reproduce it. Write numbered frames to a versioned directory. Rerender a mid-shot frame in a fresh process and compare against its neighbor and earlier copy. Check missing or corrupt frames and stale inputs before resuming. A partial render can be reused only if its camera, lighting, assets, color pipeline and simulation inputs still match.
6. Preserve the first complete cut. Review decoded motion and listen to the actual mix where available. Mark the weakest interval by frame, diagnose the responsible layer and retest it plus the joins. Keep technical diagnostics out of the film. Identify the primary edit by role, frame range, version and digest. A later test encode does not become the master automatically.

## Rehearse a first-person take

Draw the support surfaces and the route. At the start, hardest transfer and arrival, describe what the viewer is watching, which contacts carry weight and what sound establishes distance. Try the move in a cheap full-length pass. Pair the final lens with a side view at the same time. A pleasing camera can hide a floating foot or an impossible reach.

- **Reference.** Match angle, physical scale and viewing transform. Compare corresponding shadow, midtone and highlight patches, including their median, lower and upper percentiles and clipped area. Check the shadow color and edge softness. A compressed reference gives relative cues. Do not infer scene radiance from its brightest pixel. Establish key direction and fill before tuning texture detail. Verify the nearest visible surface at the actual lens distance.
- **Support.** Mark approach, load, hold, roll, slip and release. Track the actual pad or sole against an independent point on the receiver after constraints. Measure in the receiver's frame when it moves. During a foot roll change the point of support. A hand sliding on a rope should follow the grip path. Let the eyes anticipate the head and the head respond to the body. Check that a constrained hand still has enough elbow travel.
- **Motion.** Sample the evaluated joints and camera each frame. Divide displacement by elapsed seconds and compare neighboring velocities within each phase. Inspect apparent jumps in screen pixels as well as world motion. Step through the largest unexpected changes and their neighbors, including the frame when a constraint takes over. Compare with impact and release cues before smoothing anything. Check subframes inside the shutter when a motion-blurred edge crosses a support.
- **Preview.** A half-rate preview can hide a one-frame error. If rendering alternate frames first, prove random access with baked caches or absolute time. Keep the final frame numbers, shutter and timestamps. Reindex a separate preview at half rate or specify the actual intervals to avoid changing duration. Render critical transfers at full rate early. Resume from verified numbered images, then check every presentation interval and the audio against the complete sequence.

For a grip on a moving platform, try replaying a middle frame out of order after reopening the scene. Compare the receiver transform, hand offset, camera and contact sound against continuous playback. If they disagree, repair the clock or cache before distributing the render. Use [Blender's frame sequence workflow](https://docs.blender.org/manual/en/latest/render/output/animation.html) and [shutter controls](https://docs.blender.org/manual/en/latest/render/cycles/render_settings/motion_blur.html) where applicable.

## Automate a proven shot

Direct one convincing example before making a template. Keep immutable art direction and editable data separate. Parameterize the subject, text, source values, units, reference year, duration, progress, framing and cues. Reuse a lens, palette and lighting family when the return shot should feel like the same place. Keep text measurable and inside the delivered frame at the longest expected label. Name the source, distinguish estimate from projection and avoid implying a trend from a single-year comparison.

For a **45-second example at 24 fps** use three frame intervals. Adapt to the requested rate.

| Frames | Editorial purpose | Acceptance check |
| --- | --- | --- |
| [0, 192) | Reveal that a pair of objects in a room also encode a quantity. | The first shot reads as an intentional picture at phone size. |
| [192, 672) | Compare two sourced values at one baseline and scale. | Drive lengths by a shared progress from 0 to 1. Check units, denominator, sign, year and final bar ratio. No decorative overshoot in the measured values. |
| [672, 1080) | Return to the same room to show why the comparison matters. | No change of measure or subject identity across the cut. Keep narration, effects and optional cleared music separate. |

Replace one record with the longest name and a smaller or larger value. Render both versions without changing the scale or timing unless the domain requires it. Inspect cuts and labels with sound off, then verify narration against what is actually visible. Compare the exported pixels or geometry with independently computed values. Use the installed Data Graphics guidance for difficult encodings and Make Sound for the mix. Use original or licensed material. Do not import a reference soundtrack.

> Direct a continuous shot through a ceramics workshop. A rolling wheel stops before the owner reaches the door. Preserve the source of that movement in a reflection. Show the arrival, stop and return in a full rough cut. Then render the most demanding transition and identify the contact or temporal artifact most likely to break it.

> Use my verified table to make a 45-second explainer. Begin and end at the same shelf. In the middle compare two shares without changing the denominator. Replace one row, render again and show the longest label, both measured endpoint lengths and the actual cut frames.

A rendering recipe documents reproducibility. Without a controlled comparison it cannot attribute quality, cost or speed to a model or a particular number of contributors.
