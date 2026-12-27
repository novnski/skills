# Deliver motion in a web interface

Decide what motion adds in `motion.md`. Start with a usable initial view. Keep semantic content, accessible equivalents, focus, scrolling and the return path independent of an optional renderer. Check the deployment path and actual device.

## Choose a source

- Inventory supplied photography, models, dimensions, marks, reference clips, existing runtimes and available authoring tools. Prefer approved product geometry. For a fictional object, make coherent geometry procedurally or in a modeller. For an organic subject, good photography, a licensed model or a directed render usually beats assembling primitive shapes.
- Work from assets you can use. Keep author, license, attribution, edit and distribution rights with the source. Check each download. [Poly Haven](https://polyhaven.com/license) and [ambientCG](https://ambientcg.com/license) offer lighting, materials and models. Their website content can have different terms. A public image, gallery video or generated-looking asset carries no automatic permission. Obtain permission before uploading private work or spending credits.

For a still or layered scene, plan the hardest crop, repair exposed areas and allow the full travel at both sizes. Keep masks and shadows attached to the right surfaces. For many moving layers use the sprite guidance in `make-animation` for pivots and exposure bounds. For a changing surface use the shader guidance in `real-time-rendering` for registered sampling. A visible new side needs an additional view or actual geometry.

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

## Film and frames

Match the first picture to the poster. Keep the last usable frame while seeking. Serve the correct media type and verify byte ranges on the deployment host. For scrubbing, retain the latest target and service it again when the current seek completes. Compare a short video with a bounded window of decoded frames. Budget roughly width × height × 4 bytes per RGBA8 image before browser copies. In `make-animation` see the web media guide for encoding, keyframe spacing, frame selection and reverse seeking.

## Live models and cost

Fit moving bounds at the narrowest crop. Keep camera, visible mesh and hit area in agreement. Check contact, clipping and control on return. Use `interactive-3d` for asset preparation, camera math, loaders, export and runtime cleanup. Use the render pass guidance in `real-time-rendering` only for treatments that need the completed image.

Measure the still and the enhanced path under the same conditions. Separate transfer and decode time from drawing cost. Scale the backing buffer once, pause hidden work, resume without time jumps and release owned resources. Disable one expensive layer at a time. Keep the user's action and readable result available after an asset, context or device failure.
