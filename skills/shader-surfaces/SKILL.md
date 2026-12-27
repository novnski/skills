---
name: shader-surfaces
description: "Use for custom fragment shaders, layered materials, interactive backgrounds, glass and refraction, or matching a GPU texture to a scrolling image, crop or pointer."
license: MIT
metadata:
  author: novnski
  version: "0.4.1"
---

# Shader Surfaces

Name the material, what causes its change and where that change should stop. Choose coordinates accordingly. A printed mark stays attached to the object, a reflection responds to the viewer, a shadow belongs on a receiver. A static surface may need no clock.

**Separate appearance from shape.** Move the light while holding the camera still, then swap. A highlight moving with the pigment usually means lighting is baked into the wrong layer. For layered materials, filtering, displacement, procedural texture, interactive reveals and diagnostic views read `references/material.md`. A wrong reflection view, missing caster or stale lightmap belongs with `real-time-rendering` when installed.

## Establish registration

When a surface reads as the wrong substance, use `material-realism` if installed to decide which layer reflects, transmits or exposes a cut. For a moving fabric solve the load with `cloth-dynamics` where available. Keep yarn and wear in the rest coordinates of the deformed part.

Keep a usable image or semantic element in layout. For a local image plane, position a pointer-transparent canvas over the same content box, inside the same scrolling and clipping ancestors. Match aspect fit, focal point and transforms. For a shared canvas, subtract its client origin from each current element rectangle. Invert non-axis-aligned transforms before hit testing.

Copy `scripts/surface.mjs` for a WebGL 2 image plane. Its `mountSurface` takes a dedicated canvas and an already decoded, origin-clean image. Set the canvas CSS width and height explicitly, independent of its backing resolution. It mirrors CSS cover with fractional object positions, defaulting to center. Supply a visible fallback underneath for an opaque image. For translucent images swap visibility after the first successful draw to avoid double compositing. Keep the original available on context loss, failure and unmount.

```js
import { mountSurface, localPoint } from "./surface.mjs";
await image.decode();
const plane = mountSurface(canvas, image);
const draw = (event, phase) => plane.draw({
  pointer: localPoint(event, image.getBoundingClientRect()),
  phase, strength: reducedMotion ? 0 : response, scale: pixelRatio
});
draw(null, 0);
// Call draw from the host on input, intrinsic layout changes or active motion.
// Call plane.dispose() on unmount. Recreate after WebGL context restoration.
```

For suspected material drift, repeat one pose with different `view` values. Pass matched pixel samples to `scripts/regions.mjs`. Use the diagnostic procedure in `references/material.md` before retuning light, color or displacement.

## Shape the response

For a procedural solid, layered ground or height-based self-shadow, use the coordinate and range checks in `references/material.md`. Separate the stored height range, the eye ray and the shadow ray before adjusting the lighting.

The example bends a moving ridge under a pointer. Replace `heightAt` with a field derived from the subject. Use a periodic phase in turns for a loop. Input coordinates start at the top left. Strength zero is the unmodified crop. Keep color grading separate. For animated backgrounds, independently tune the resting field and the gesture response. In a mesh material, displace two tangent neighbors by the same rule as the center, then recompute the surface normal from their cross product before lighting.

Inspect the unmodified image, field alone, distortion alone and shaded result. Check a known corner or landmark in both crops, a fast reverse, scrolling, a long pause, and the loop boundary. Inspect transparent edges on light and dark. Suspend idle frames offscreen and release listeners, observers and GPU resources on exit.
