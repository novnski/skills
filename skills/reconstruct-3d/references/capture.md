# Calibrated views, depth and scale

## Before solving

Keep original pixels, capture order, lens information and orientation. Record whether the object or the camera moved. A turntable with a fixed background violates a single rigid scene model unless the background is masked. For a room use overlapping perspectives with sideways translation, multiple heights and loop closure. Repeated flat walls and pure rotation provide weak constraints on depth. Inspect motion blur, moving people, glass, exposure changes and rolling shutter. Keep conflicting surfaces masked or in separate solves.

Define what is known. An image-space error in pixels measures registration. A second independent physical distance measures scale. Neither proves the unseen side. Compare results on withheld views and describe how their camera poses were obtained. Reusing a feature to estimate and evaluate a pose overstates accuracy.

## Two useful solver paths

**VGGT.** The [COLMAP example](https://github.com/facebookresearch/vggt/blob/a288dd0f14786c93483e45524328726ab7b1b4ce/demo_colmap.py) predicts world-to-camera extrinsics, intrinsics, depth and confidence. A fast route unprojects filtered depth. The bundle-adjustment route builds tracks across views and refines the reconstruction. Keep both when diagnosing a weak baseline. Check track length and spatial coverage before interpreting a small residual. Retain camera and image IDs from the exported model. A point cloud by itself loses the camera mapping. Check the exact checkpoint's [usage terms](https://github.com/facebookresearch/vggt/blob/a288dd0f14786c93483e45524328726ab7b1b4ce/README.md#license).

**Depth Anything 3.** Match the [model table](https://github.com/ByteDance-Seed/Depth-Anything-3/blob/3d835ec1a5802d64a8b8b15f817a1ab54809bfe4/README.md) to the question. Relative depth supports order, a suitable multi-view model supports camera estimation, a pose-conditioned path can use known intrinsics and extrinsics, and only supported checkpoints supply Gaussian output. Inspect [the API](https://github.com/ByteDance-Seed/Depth-Anything-3/blob/3d835ec1a5802d64a8b8b15f817a1ab54809bfe4/docs/API.md) before requesting it. Keep the numerical output alongside visualizations.

- For the pinned DA3METRIC-LARGE raw output the documented conversion is `focal_pixels * raw / 300`. Use the focal length for the processing resolution. DA3NESTED-GIANT-LARGE already returns metric depths. Do not apply either rule to unrelated checkpoints or results already converted by a wrapper. Verify a distance against an external witness.
- Preserve the original coordinates. The [GLB exporter](https://github.com/ByteDance-Seed/Depth-Anything-3/blob/3d835ec1a5802d64a8b8b15f817a1ab54809bfe4/src/depth_anything_3/utils/export/glb.py) uses a first-camera visualization frame, filtering and special sky treatment. A sky depth chosen for display is no measurement. Inspect the raw arrays before using the visualization for placement.
- If supplying poses, document whether output scale was aligned back to the inputs. Compare two camera centres and a known baseline in both spaces. Validate per-frame consistency before fusing a long sequence.

## Maintain one coordinate contract

For an undistorted [pinhole camera](https://docs.opencv.org/4.x/d9/d0c/group__calib3d.html), store the exact image size, pixel origin, focal lengths, principal point and world-to-camera transform. Use column vectors below.

```text
camera = R * world + t
centre = -transpose(R) * t
u = fx * X / Z + cx
v = fy * Y / Z + cy
```

Positive Z is forward in this camera convention. For axial depth z, unproject a pixel to `((u-cx)*z/fx, (v-cy)*z/fy, z)`. For radial range multiply a **unit** ray by range. Reject missing, negative and unreliable samples. Avoid stitching triangles across a large depth step. Test a thin rail, a doorway and a nearly edge-on surface.

If an image is resized then padded or cropped, carry the image transform into calibration. For a continuous top-left origin, `u' = sx*u + dx` gives `fx' = sx*fx` and `cx' = sx*cx + dx`, with a matching Y rule. Undo the transform consistently before comparing to original measurements. When converting between pixel-centre and pixel-edge conventions, shift both principal point and observations together. Account for EXIF rotation and lens correction before resizing. A half-pixel translation everywhere often reveals an origin mismatch.

For Blender and Angelo, invert the world-to-camera pose, then postmultiply by diag(1,−1,−1,1) to adapt camera-local axes. Keep the world transform separate. Apply the same similarity transform to landmarks and camera centres. A model in arbitrary units has no metric scale until anchored. For a known baseline of length L and measured solve distance d, scale translations and geometry by L/d. Keep rotations orthonormal.

## Inspect a sparse solve in the host

Use the Blender or Angelo **application executable** as `DCC`. From the installed package run the following with a new output path. This optional helper creates actual cameras and a vertex-only landmark mesh. It validates their projections through the host API. It performs no inference or bundle adjustment.

```sh
"$DCC" -b --factory-startup --disable-autoexec --python-exit-code 2 --python scripts/cameras.py -- solve.json checked.blend
```

A small format example for `solve.json` follows. Replace synthetic targets with independent observations for a real check.

```json
{
  "size":[800,600], "metresPerUnit":2, "tolerancePx":0.05,
  "points":{"A":[2,0,4],"B":[2,1,4]},
  "cameras":[
    {"name":"front","f":400,"cx":390,"cy":310,
     "worldToCamera":[[1,0,0,0],[0,1,0,0],[0,0,1,0]],
     "observations":{"A":[590,310],"B":[590,410]}},
    {"name":"side","f":300,"cx":400,"cy":300,
     "worldToCamera":[[0,0,-1,4],[0,1,0,0],[1,0,0,-0.5]],
     "observations":{"A":[400,300],"B":[400,500]}}
  ]
}
```

All views must share output dimensions, square pixels, zero skew, equal X/Y focal lengths per view and no residual lens distortion. Supply `f` in pixels and a continuous top-left pixel-edge origin. Use `null` for unknown metres per unit. The helper leaves the reconstructed world axes as supplied. Set tolerance from measurement uncertainty before testing. Work near a local origin and within the created cameras' clipping range. Unsupported lenses need a calibrated camera model or pre-rectified images.

Check the exit status and fresh output. Inspect each logged residual and the maximum stored on each camera. Reopen and compare the side eye at (1,0,8) m in this fixture. A deliberately wrong B observation at (400,505) should stop the save. A mirrored pose, missing observation or point behind the camera also fails. A sparse check can pass despite wrong scene topology or incorrect absolute scale.
