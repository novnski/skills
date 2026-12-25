# Direct and deliver a browser sequence

Use this for web playback, scroll-scrubbed film and frame sequences. Keep the host's controls, text and user choices in the host. For standalone artwork preserve its intended stage.

## Work from a reference without inheriting a template

1. Watch the whole reference once at normal speed. For a local recording, use its transcript for intent and sample frames around every change, more densely during transitions. Separate what you can see from guesses about the engine. A recording of an interactive page is a film.
2. At each significant beat note the trigger, what holds still, the focal point's location and size relative to the viewport, what passes in front, what becomes readable and where the action remains reachable. Distinguish time, pointer, drag and scroll. Check the return journey. Record only the beats the new subject needs.
3. Decide which relationships to keep. Use a supplied design faithfully. For inspiration, borrow the principle and invent the content, framing, timing and assets for the brief. Never redistribute a library prompt, source or artwork without permission.
4. Compose a finished still at the hardest pose with real headline, controls and narrow crop. Then compose the landing pose. For a moving hero, separate the background plate, subject, shadow or foreground mask as needed. Keep live text and actions in the DOM. Check readable space along the entire path, including when the font loads.
5. Build one transition in the real layout. Compare it with the still. Fix art, scale, reading order and the handoff to the next section before adding effects. Carry a strong idea into the rest of the page without repeating the trick.

## Plan source assets

- With a still generator, describe the subject and immutable features, exact viewpoint, lens, horizon, light, materials, scale in frame, crop and the region that must stay quiet for live text. Use separate references for composition and identity if available. Ask for clean art without interface lettering. Review it with the actual type overlaid. Request a clean plate with the subject removed, a matching isolated subject with a usable matte, and any genuinely needed foreground. Keep one master to preserve registration. Inspect hair, glass and fine edges. Use a real logo separately.
- With an available video tool, feed the approved still and, where supported, a matched end pose. Direct a single change. State what remains locked, who moves, the path, pace, hold and exit. Inspect the middle for changing part counts, melting edges, label drift, cuts and exposure flicker. For a loop compare both pose and velocity across the seam. For reversible action avoid effects that look wrong backwards. If only still generation is available, composite planes, author real geometry or render offline. Do not imply a generated still contains recoverable back views.
- With an approved model in Blender or an equivalent, animate the relevant joints or camera. Test low-resolution poses in the page before paying for final samples. Render lossless numbered frames at the actual crops. Bake complex lighting for a fixed shot. Keep editable masters outside the shipped bundle. Record tool versions and export settings. Distinguish a concept render from an accurate depiction.

## Film

Use an eager, correctly sized poster when it is the first meaningful picture. Select the crop before assigning media sources. Keep below-fold clips dormant until near use. For silent ambient playback use muted inline video, handle a rejected play promise and show controls or retain the still. A pinned loop keeps its own clock. For a scrubbed film keep playback paused.

Example starting encode for even-sized, display-ready SDR frames numbered from one, using a local FFmpeg with H.264 and WebP. Choose dimensions for the slot. Supply a separate portrait crop where needed. Preserve meaningful audio separately when required.

```sh
ffmpeg -framerate 24 -start_number 1 -i frames/%04d.png -an -c:v libx264 -pix_fmt yuv420p -crf 21 -g 8 -movflags +faststart shot.mp4
ffmpeg -i shot.mp4 -frames:v 1 -quality 86 poster.webp
ffprobe -v error -show_entries stream=codec_name,width,height,duration:format=size shot.mp4
```

The short keyframe interval is a seek experiment. Compare against a longer one for linear playback. Inspect color, gradients and the poster handoff in each target browser. Negotiate supported formats and keep a tested fallback. Verify correct MIME and [byte ranges](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Range_requests) on the actual host. A range request should return 206 and the matching Content-Range. Test a cold reverse seek.

For scrubbed playback, retain the newest desired time. Wait for finite metadata, clamp to the last useful frame, and issue a seek only if the difference warrants one and no seek is pending. On `seeked` service the latest target again, including a final change after scrolling stops. Use a tolerance appropriate to frame duration. Avoid a retry loop when the decoder quantizes. Confirm display with `requestVideoFrameCallback` where available. On stall or error keep the last valid picture, expose the ordinary layout and allow recovery. If the target trails the hand on mobile, compare sparse frames. See [video loading](https://web.dev/articles/lazy-loading-video) and the [OPTIKKA team's comparison](https://tympanus.net/codrops/2025/10/16/creating-smooth-scroll-synchronized-animation-for-optikka-from-html5-video-to-frame-sequences/).

## Frames

Export only distinct poses. Try responsive WebP or AVIF with alpha when needed. Test actual decode time. Draw the nearest ready frame into one correctly sized canvas. The desired index is `round(progress * (count - 1))`. Decode the entry, useful stops and nearby frames first. Prioritize in the travel direction, cap concurrency, discard stale results after a jump, and redraw when the requested frame arrives even if scrolling stopped. Never clear the last good image while waiting. Bound the cache and close evicted ImageBitmaps. Recompute the crop on resize. A few carefully directed poses may be enough.

Raw RGBA8 bytes are approximately width × height × 4 per decoded image. Ninety 960 × 540 frames would take about 178 MiB together before browser copies. Avoid eagerly decoding a whole long sequence, especially on phones. Compare actual transfer, peak working set and reversal delay against film and a small model.

## Watch the switch

Hold a visible picture until the next medium actually paints. A ready event can arrive earlier. Compare the outgoing frame with the incoming crop, color, focus and apparent velocity. Interrupt the first handoff and reverse it on a slow connection. Inspect the real browser or device captures. Verify the playhead can return to the same moment without replaying the entire sequence.
