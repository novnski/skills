# Shader Surfaces

Name the material, what causes its change and where that change should stop. Choose coordinates accordingly. A printed mark stays attached to the object, a reflection responds to the viewer, a shadow belongs on a receiver. A static surface may need no clock.

**Separate appearance from shape.** Move the light while holding the camera still, then swap. A highlight moving with the pigment usually means lighting is baked into the wrong layer. For layered materials, filtering, displacement, procedural texture, interactive reveals and diagnostic views read [material diagnostics](material.md). For a wrong reflection view, missing caster or stale lightmap read [lighting](lighting.md).

## Establish registration

When a surface reads as the wrong substance, use `material-realism` if installed to decide which layer reflects, transmits or exposes a cut. For a moving fabric solve the load with the cloth workflow in `world-dynamics` where available. Keep yarn and wear in the rest coordinates of the deformed part.

For a native scene, start with the host material and one known marker on the imported mesh. Feed the shader the resolved hit in the same space as its mask. Check the marker before and after a camera move, object motion, a scale change and an occlusion. Translate a world-space event to rest or local coordinates once when its mark must remain attached. Test color, depth, shadow and reflection under the same deformation.

## Browser image plane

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

## Optional Three.js material extension

For an existing WebGL shader, inspect [Custom Shader Material](https://github.com/FarazzShaikh/THREE-CustomShaderMaterial) and its peer requirements. Add `three-custom-shader-material@6.4.0` with the host manager. Import the default from `three-custom-shader-material/vanilla` for plain JS. Start with MeshStandardMaterial as baseMaterial. Set csm_DiffuseColor in the fragment hook to retain lighting, or csm_Position in the vertex hook for local displacement. Test an unchanged baseline and a moving light. Repeat displacement in depth and shadow materials and adjust bounds. For Three.js WebGPU use [TSL](https://threejs.org/docs/pages/TSL.html) or host WGSL. Verify the actual backend before promising compatibility.
