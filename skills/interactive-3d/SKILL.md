---
name: interactive-3d
description: "Use to frame an interactive 3D object, direct a scroll-driven camera or multiscale viewer, connect picking and orbit controls, or fix cropping, idle redraws, camera handoff and resize. For the whole website use a design workflow. For the renderer itself use real-time-rendering."
license: MIT
metadata:
  author: novnski
  version: "0.5.0"
---

# Interactive 3D

Decide what depth lets someone discover or manipulate. Choose a useful first angle from the subject's shape, working parts and silhouette. Preserve a reliable route to the same action when the model cannot load.

**Direct the object.** Identify the working joint or feature. Keep its pivot and contact believable through the move. Make a turn reveal something or let someone operate a part. Check an off-object action as well as a hit. For model preparation, export, lighting, occlusion and performance read `references/delivery.md`.

For scroll-linked 3D, scene-library integration or a journey across scales read `references/scroll-scenes.md`. Keep an operable static path through the same information. For a failure in light transport or reflected visibility use `real-time-rendering` if available.

For an exploded assembly, a captured product move or a Gaussian splat viewer with Spark, read `references/delivery.md`. Check the transition back to ordinary interaction.

For Three.js, a Svelte or Vue integration, or a standalone glTF preview read [Three.js hosts](references/three-hosts.md). Choose the binding that fits the existing host. Test one scene lifecycle before bringing in the complete asset.

## Frame and pick

Copy `scripts/viewport.mjs` into the project for perspective fitting, pointer conversion and an optional on-demand clock. Pass the corners of the moving subject's bounds relative to the desired target, rotated into camera axes. Positive Z points toward the camera. Use the effective vertical field of view after zoom in degrees. The helper fits these points inside the requested fraction of a centered viewport with clearance at the nearest point. The example assumes an unparented camera at its intended orientation and positive viewport dimensions. For moving parts include the extreme poses that must stay visible.

```js
import { frameBounds, pointerNDC } from "./viewport.mjs";
const view = frameBounds(corners, camera.getEffectiveFOV(), width / height, 0.9);
camera.position.set(0, 0, view.distance).applyQuaternion(camera.quaternion).add(target);
camera.near = view.near;
camera.far = view.far;
camera.aspect = width / height;
camera.updateProjectionMatrix();
camera.updateMatrixWorld();
const point = pointerNDC(event, canvas.getBoundingClientRect());
if (point) raycaster.setFromCamera(point, camera);
```

Include the rest of the scene when setting clip planes. For an off-axis view or a reserved text area, project the corners with the real projection matrix and solve against the available rectangle. Measure the displayed content area in CSS pixels, accounting for borders and letterboxing. Keep buffer resolution separate.

For live hit tests, interruption and idle redraws read `references/registration.md`. Compare named points in a capture with the camera projection and real pointer hits using `scripts/registration.mjs`. Test the occluded case and an empty region separately.

## Give control to the right owner

- Identify the nearest visible hit, including blocking geometry. Resolve a mesh hit to its semantic parent. Distinguish a tap from an orbit by travel. Capture the active pointer during a drag and release on cancellation, lost capture or exit. Do not block vertical page scrolling on a passive embed.
- During a directed move, suspend orbit updates. On interruption transfer the current pose and target together, clear old damping velocity and resume input without a jump. Supply keyboard or native controls for meaningful actions.
- Use the host frame hook in an existing scene. With demand rendering, invalidate on control changes, loading, resize and each remaining damping step. For a bare browser use `const clock = demandLoop(draw)`, call `clock.invalidate()` for a changed frame and return true from `draw(seconds)` only while motion continues. Dispose on teardown.

Check the first frame, closest allowed view, furthest moving part and return at wide and portrait sizes. Pick the same part after resize and camera travel. Pause, resume, unmount and return. Look for clipping, a stale hit, duplicate listeners or a scene still drawing at rest.
