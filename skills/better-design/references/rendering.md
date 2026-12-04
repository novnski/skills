# Building and delivering a moving scene

Choose the experience in [motion.md](motion.md) first. Jump to **Assets**, **Planes**, **Scroll**, **Film**, **Frames**, **Geometry** or **Cost**. Use the project's tools. The linked libraries and services are alternatives. A plain page can stay plain HTML with one local module.

## Assets

- Inventory supplied photography, models, dimensions, marks, reference clips, existing runtimes and available authoring tools. Prefer approved product geometry. For a fictional object, make coherent geometry procedurally or in a modeller. For an organic subject, good photography, a licensed model or a directed render usually beats assembling primitive shapes.
- Work from assets you can use. Keep author, license, attribution, edit and distribution rights with the source. Check each download. [Poly Haven](https://polyhaven.com/license) and [ambientCG](https://ambientcg.com/license) offer lighting, materials and models. Their website content can have different terms. A public image, gallery video or generated-looking asset carries no automatic permission. Obtain permission before uploading private work or spending credits.
- With a still generator, describe the subject and immutable features, exact viewpoint, lens, horizon, light, materials, scale in frame, crop and the region that must stay quiet for live text. Use separate references for composition and identity if available. Ask for clean art without interface lettering. Review it with the actual type overlaid. Request a clean plate with the subject removed, a matching isolated subject with a usable matte, and any genuinely needed foreground. Keep one master to preserve registration. Inspect hair, glass and fine edges. Use a real logo separately.
- With an available video tool, feed the approved still and, where supported, a matched end pose. Direct a single change. State what remains locked, who moves, the path, pace, hold and exit. Inspect the middle for changing part counts, melting edges, label drift, cuts and exposure flicker. For a loop compare both pose and velocity across the seam. For reversible action avoid effects that look wrong backwards. If only still generation is available, composite planes, author real geometry or render offline. Do not imply a generated still contains recoverable back views.
- With an approved model in Blender or an equivalent, animate the relevant joints or camera. Test low-resolution poses in the page before paying for final samples. Render lossless numbered frames at the actual crops. Bake complex lighting for a fixed shot. Keep editable masters outside the shipped bundle. Record tool versions and export settings. Distinguish a concept render from an accurate depiction.

## Planes and authored motion

For actual shallow depth, separate near and far planes and repair the background behind them. Overscan each by at least its maximum travel at both crops. Keep perspective, scale change and occlusion consistent. Keep shadows attached to the receiving surface. Use natural DOM stacking and explicit pointer behavior. Verify masks at intermediate positions. Limit a flat plane to angles that preserve the illusion. A new visible side needs another view.

CSS transforms, masks, SVG and the Web Animations API cover many cases. Use [Rive](https://rive.app/docs/runtimes/web/web-js) for authored vector states when its runtime earns its cost. Use an existing motion library if it fits. Avoid installing an engine for a translate and fade. Keep layout stable during playback.

## Scroll and input

Let document flow define the duration. Put the subject in a sticky region inside its own section only when it must persist. Check ancestor overflow, available height, stacking contexts and where it releases. Keep the text and anchors in reading order. Establish a useful base layout. Add the long scroll space and pin only after enhancement succeeds and only while appropriate. Remove both under reduced motion and failure.

For pure transforms try [CSS view timelines](https://developer.chrome.com/docs/css-ui/scroll-driven-animations) with feature detection. For a sticky stage that starts at the viewport top and releases at its section's bottom, this maps the local range to a reversible value. Measure the containing **section**, since the sticky child stops moving.

```js
function progress(section, stage) {
  const box = section.getBoundingClientRect();
  const travel = box.height - stage.getBoundingClientRect().height;
  return travel > 0 ? Math.max(0, Math.min(1, -box.top / travel)) : 0;
}
```

Account for any sticky inset or different scroll container. Evaluate on mount, restored navigation, layout and viewport changes as well as scroll. Coalesce updates into one pending animation frame. Read layout before writes. Map progress to the authored beats. Derive the whole pose from the current value so fast skips and reversals work. Avoid integrating wheel deltas or starting a fresh tween per event. If [ScrollTrigger](https://gsap.com/docs/v3/Plugins/ScrollTrigger/) already owns a complex timeline, refresh after layout changes and revert it on teardown. Give each property one owner.

For horizontal inspection, keep vertical pan and pinch zoom available, capture the active pointer during manipulation and release on end, cancel or lost capture. A second touch must not strand the gesture. Provide named view controls or another equivalent. Keep a useful neutral pose without hover. A drag must not accidentally activate a link.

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

## Geometry

1. **Prepare.** Work in consistent units and axes. Match references from several views. Check silhouette, topology, normals, seams, thickness, bevels, joints and pivots. Preserve named parts, clips, variants and picking targets. Inspect unknown backs and undersides. For generated meshes, repair or limit the view to what is supported. A convincing hero still can hide bad geometry.
2. **Choose a runtime.** For one inspectable glTF/GLB, start with [model-viewer](https://modelviewer.dev/docs/) and its [editor](https://modelviewer.dev/editor/). Set poster, alternative text, bounds, camera target, reachable controls and touch behavior. Gate source assignment when fetch must wait. For independent parts, picking, shaders or a custom camera use [Three.js](https://threejs.org/docs/pages/GLTFLoader.html), or [React Three Fiber](https://r3f.docs.pmnd.rs/advanced/scaling-performance) in an existing React stack. Reuse Babylon or PlayCanvas where present. For an authored [Spline scene](https://docs.spline.design/exporting-your-scene/web/exporting-as-spline-viewer), test the actual export, interaction fidelity and hosting terms. Pin compatible loaders, decoders and runtimes. Verify module, worker, texture and model URLs on the deployment path.
3. **Light and frame.** Set a real focal point. Fit camera distance to both dimensions at the narrowest crop. Use sensible near and far planes. Check backfaces, clipping and ground contact through the turn. Use an environment for reflections, deliberate key and fill, and the cheapest shadow that sells contact. For PBR, mark base color and emissive as color data, keep normal, roughness and metalness linear, and convert output once. Match exposure and tone mapping to the poster and approved colors.
4. **Export.** Keep a master and a separate delivery copy. Inspect with [glTF Transform](https://gltf-transform.dev/cli) and validate with [Khronos](https://github.khronos.org/glTF-Validator/) locally for private assets. Remove unused data. Simplify against projected silhouette, instance repeats, merge only compatible static parts. Resize textures by visible detail. Compare KTX2 with its transcoder on target hardware. Test Meshopt or Draco when geometry dominates, including decoder overhead and support for the exact extensions. Recheck animation, picking and variants after optimization.
5. **Render on demand.** Invalidate on input, asset readiness, resize and state changes. Continue only while visible motion or damping needs frames. In R3F use demand rendering and invalidate imperative changes. Pause invisible scenes and hidden tabs, reset time on resume, and respect a user pause. Reuse one renderer where practical. Dispose owned textures, buffers, targets, listeners, observers, workers and loops on exit. Avoid disposing shared cached assets while another view uses them. Restore or rebuild on context restoration. Keep a useful fallback on loss.

## Cost and acceptance

Set the budget from the page and its audience. Record a still-only baseline. Defer optional runtime and scene downloads until needed. Reveal on successful paint. Avoid serving both crops or decoding assets behind an invisible layer. Compare first useful paint, cold transfer including dependencies, input response, long frames, peak buffers and idle behavior. For a 60 Hz target the entire frame has about 16.7 ms. Inspect slow frames while dragging, resuming and crossing sections. Averages can hide a bad handoff.

- If transfer dominates, inspect the largest requests first. A smaller mesh does little when most bytes are textures.
- If fill cost dominates, cap backing pixels. A starting scale is the minimum of device pixel ratio, a tested quality ceiling and `sqrt(pixelBudget / (cssWidth * cssHeight))`. Skip zero-sized hosts. Apply scale once. Doubling both dimensions quadruples shaded pixels. Update projection and hit coordinates on resize. Keep DOM text sharp.
- If the device struggles, reduce transparent overdraw, live shadows, transmission, post-processing and resolution in measured steps. If CPU bound, inspect repeated layout, scene traversal, allocations and draw calls. Keep the effect's defining feature. Fall back to the directed alternative if it reads better.
- Recheck the worst pose and actual task after each saving. Test on representative hardware where possible. See [WebGL good practice](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices) and [Three on demand](https://threejs.org/manual/pages/rendering-on-demand.html). Finish the evidence in [motion.md](motion.md).
