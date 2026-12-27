# Check a cliff in the renderer that will ship

Distinguish the observed picture from a list of engine features. [Springer's engine notes](https://x.com/Ben__Springer/status/2093318724145098835) discuss a custom BRDF, displacement, sky visibility and screen-space indirect light. [Fog test](https://x.com/Ben__Springer/status/2094565024270344692). These are possible techniques. No specific setting or scan is established for his [gorge](https://x.com/Ben__Springer/status/2136946100019888199/photo/1).

## Trace one pixel through the scene

- Save a fixed camera with a projecting edge, a receiver under it, a pool and a far ridge. Keep a second camera behind the lip. Inspect geometry in depth and normals with all finishing disabled, then neutral skylight, direct light alone, indirect, reflection, fog and display. Choose one variable at a time. Preserve negative space beneath the ledge. If depth is smooth across a purported deep fracture, send the repair back to geometry.
- For a custom Three.js or native WebGPU geometry buffer reserve a material ID that survives packing and half precision. Test branch order with a temporary ID visualization. Forward UVs or rest coordinates explicitly. Check the depth convention, normal space and the actual map values just before shading. The normal view may work even when the material silently falls through to a generic branch.
- Include new geometry in camera, shadow and reflection draws with consistent displacement and clip planes. Check culling from the reflected eye. Rebuild sky accessibility from the new wall, including its underside. A horizon lookup from the old elevation field misses the roof. Bake local visibility using hemisphere samples from the offset surface or use a mesh-aware solution. Keep direct shadow and indirect attenuation separate. Do not multiply the same dark cavity into albedo, baked visibility and screen AO.
- Move sideways and turn back. Inspect contact at screen edges where a ray loses its source. Keep a probe, sky or local bake for missing samples. Use view distance for haze and check the reduced contrast of successive ridges. A uniform lift erases the foreground. Restore the grade only after the nearest seam and far outline work under broad light.
- For matching pairs use this skill's capture guide. Compare the lip, the shaded receiver, a reflection and an untouched control separately. Check repeat noise, frame time and memory with and without the added geometry. Never infer a quality score from pixel change alone.

## Optional reference renderer

[Three GPU PathTracer](https://github.com/gkjohnson/three-gpu-pathtracer) exposes an experimental WebGPU path in 0.0.31. Check `npm view three-gpu-pathtracer@0.0.31 peerDependencies exports` first. In a separate compatible test project use `npm install --save-exact three@0.187.0 three-mesh-bvh@0.10.1 three-gpu-pathtracer@0.0.31`. Verify the lockfile and `npm ls three three-mesh-bvh`. Do not force peer resolution. Keep the BVH pinned. Inspect the [API](https://gkjohnson.github.io/tools/docs/three-gpu-pathtracer/) for the chosen release.

Use `WebGPURenderer` from `three/webgpu`, await renderer.init(), verify the actual backend, import `WebGPUPathTracer` from `three-gpu-pathtracer/webgpu`, instantiate with the renderer, await setScene(scene, camera) and accumulate renderSample() with a fixed camera. Rebuild or reset accumulation on changes. Begin with an ordinary static mesh, standard PBR and the same environment. A custom WGSL post chain, animated displacement, shader-only water or a bespoke geometry pass needs a baked proxy or the host renderer. A converged reference can expose missing bounce. It cannot prove live performance. When unavailable, use a matched offline Cycles render and the target's direct/indirect debug passes.


### Capture a static check

For the pinned version, in a browser module with an initialized WebGPU renderer and a prepared scene, use a bounded loop. The first presentation can be black while the scene builds and shaders compile. Check for a recognizable object in the result as well as completion. The 16-sample budget below is a functional smoke test. For a lighting judgment refine until the patch stops changing at the required scale.

```js
import { WebGPUPathTracer } from 'three-gpu-pathtracer/webgpu';
const tracer = new WebGPUPathTracer(renderer);
tracer.adaptiveFrameBudget = false;
tracer.dynamicLowRes = false;
tracer.renderDelay = 0;
tracer.maxSamples = 16;
await tracer.setScene(scene, camera);
let counts;
for (let i = 1; i <= 180; ++i) {
  tracer.renderSample();
  if (i % 8 === 0) {
    counts = await tracer.getSampleCountsAsync();
    if (counts.finished >= 1) break;
    await new Promise(requestAnimationFrame);
  }
}
if (!(counts?.finished >= 1 && counts.min > 0)) throw Error('Incomplete reference');
tracer.renderSample();
const frame = await new Promise(resolve => renderer.domElement.toBlob(resolve));
if (!frame?.size) throw Error('No capture');
```

Inspect the capture before using it. Check the light source, normals, display transform and alpha if the result is blank. Release the test resources after saving. Keep GPU readbacks out of the interactive loop.

## From a wall buffer through the final frame

For a wall with several heights at the same ground position, compute local shelter on the wall. Sample neighboring directions over increasing distances, measure the signed height above the local tangent plane divided by range and keep the maximum positive value per direction. An average of these horizons gives an artistic openness cue. The optional geology tools in `natural-environments` provide this in the third component of the wall fields. The first two components describe hard-face blend and a recess cue. Openness here cannot include another bank, attached blocks or invisible backs. Retain a separate shadow or visibility solution for those.

Carry fields explicitly through the geometry pass. Check their encoding at a lip, a flat face and a pocket. Normalize interpolated normals before using their length to transport an ID, or use a dedicated attachment. Test the material branch in primary and reflected views. Compare the same rock with a moving light and stationary albedo. Add short-range contact only where the larger visibility calculation misses it. When using screen-space depth, reconstruct with the current camera matrices, account for subpixel jitter, reject off-screen and far-depth samples, and keep the radius in scene units. A reflected camera needs its own projection and clipping.

Check a reverse view out to open water. Fade the water into the same atmospheric horizon as the sky before a finite ray limit, so an arbitrary distance cutoff cannot become an apparent wall of water. For an audit pair disable color grading, lens blur, bloom, rain streaks and animated grain. Keep the near edge crisp, the middle face readable and far silhouettes distinct. Restore the intended look only after inspecting this pair, then verify the grade did not conceal a new seam.
