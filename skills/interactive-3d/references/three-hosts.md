# Choose a Three.js host

Use an existing viewer if it owns input, camera and load state. Check the lockfile and installed runtime. For npm projects run `npm ls three svelte vue` and inspect `npm view PACKAGE@VERSION peerDependencies dependencies exports` before adding an integration. Use equivalent commands in the project's package manager. Test one compatible path in isolation. Preserve a working engine. Do not install this list together.

## Svelte

[Threlte](https://github.com/threlte/threlte) · [installation](https://threlte.xyz/docs/learn/getting-started/installation). For an existing Svelte 5 project with a compatible Three.js, add `@threlte/core@8.7.0` using the host manager. This release declares Three >=0.172. Import `Canvas` and `T` from `@threlte/core` or from `@threlte/core/webgpu` for the matching renderer. Put the camera, light and a small test mesh inside Canvas. Load the real asset in a child component and use `useTask` there for updates. Avoid starting another frame loop. Confirm a real WebGPU backend where required, then resize, unmount and remount. Check GPU allocations and pointer handlers after the second visit.

## Vue

[TresJS](https://github.com/Tresjs/tres) · [installation](https://docs.tresjs.org/getting-started/installation). For Vue >=3.4 with compatible Three.js add `@tresjs/core@5.13.0`. Import `TresCanvas` from `@tresjs/core` or its `/webgpu` entry. Use the documented Vue compiler options for Tres elements. Mount a camera and a single mesh before introducing a large GLB. Keep frame callbacks within the canvas lifecycle. Verify a pointer hit after CSS resize and a route return. The declared Three range alone cannot guarantee compatibility with a specific WebGPU API.

## Standalone GLB preview

[Google model-viewer](https://github.com/google/model-viewer) · [examples](https://modelviewer.dev/). Version 4.4.0 declares Three ^0.183.0. Use a separate preview project if the scene is pinned to r187. For an empty scratch project with an existing module bundler:

```sh
npm install --save-exact @google/model-viewer@4.4.0 three@0.183.0
```

Import `@google/model-viewer` once on the client. Serve a permitted local GLB over HTTP and render `<model-viewer src="/piece.glb" alt="Weathered cliff section" camera-controls></model-viewer>`. Wait for load or error. Orbit behind the edge, look for exposed seams, inspect real dimensions and compare with the intended renderer. A working GLB preview tests interchange. It does not exercise custom render passes, world-space population, collision or shader-only water.

## Plain Three.js

Stay with the existing scene and the release-matched [GLTFLoader](https://threejs.org/docs/pages/GLTFLoader.html). Call loadAsync on the local asset URL, add the returned scene once, update world matrices and measure its Box3 before framing. Keep one lifecycle and dispose only owned GPU resources on teardown. For geology use actual solids at close range, with [GeoloJS](https://github.com/maxliebscher/GeoloJS) or a fitted asset, and verify the deepest undercut from two positions. A framework binding alone will not change the geometry.
