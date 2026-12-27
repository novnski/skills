---
name: reconstruct-3d
description: "Turn photos, video frames, depth maps, camera solves or scans into usable 3D geometry, camera rigs or Gaussian splats. Use for image-to-3D, photogrammetry, sparse or dense reconstruction, pose conventions, scale recovery, point clouds, portable C++20 pinhole projection and unprojection, mesh cleanup and verification in Blender or Angelo. Distinguish inferred objects from measured scenes. For modeling from a design reference alone use an asset workflow."
license: MIT
metadata:
  author: novnski
  version: "0.2.0"
---

# Reconstruct 3D

Identify what must survive the conversion. A recognizable object, a measurement, an editable model, a free viewpoint and a navigable level have different failure modes. Keep the originals, calibration, masks, solver output and edited derivative separate.

## Decide what the images can establish

- **One object, few views.** For inferred geometry and appearance, read [references/objects.md](references/objects.md). Preserve visible features and label invented backs and undersides. For dimensions or hidden interfaces, use measured constraints or additional photographs.
- **Several overlapping views or known cameras.** For camera solves, depth, scale and reprojection, read [references/capture.md](references/capture.md). Use `scripts/cameras.py` for a sparse camera and landmark check in either Blender or Angelo. It consumes a solve and independent observations.
- **Reuse a calibrated view across hosts.** Read [portable calibration](references/calibration.md) for the standalone C++20 helper `scripts/calibration.hpp`. Compare a metric point, an off-centre lens and a held-out view before adapting either camera to a renderer.
- **Point clouds, Gaussian splats, panoramas or a mesh requiring repair.** Read [references/representations.md](references/representations.md) before choosing an interchange format, removing points or filling holes. Preserve the original representation and its attributes.

Use tooling available for the requested target. Prefer a compatible local Angelo host for new authoring and keep existing Blender work on its intended version. Check the actual plug-ins, Python, graphics backend and checkpoint requirements. Run specialist solvers in their supported environment. Bring a small export into the destination before committing to full inference. Keep private captures local unless external processing is authorized. Check licences for code, weights, preprocessors and source media separately.

## Verify with evidence the solver did not choose

1. Hold back useful views or landmarks before fitting. Record a dimension that can set scale and a second baseline or feature that can challenge it. Note uncertainty where independent evidence is missing.
2. Compare projected edges, silhouette, landmark residuals and occlusion at matching focal length and pose. Report the worst miss alongside the mean. Look beyond the fitted camera path for double surfaces, holes or made-up detail.
3. Inspect the raw solve before smoothing. Diagnose a systematic offset in calibration, units or axes before remodeling the object. Keep an unmodified result and compare the repaired version on withheld evidence.
4. Reopen the delivered asset in the requested host. Check scale, up axis, pivots, normals, materials, camera framing and actual use. A playback test cannot certify metric accuracy. A plausible view through a splat field cannot establish collision.

Return the editable source or requested interchange, source-to-world transform, missing or inferred regions, measurement and viewing limits, and a repeatable comparison. Identify whether the job used a real solve, a supplied solve, a generative approximation or a manual reconstruction.

For overlapping photographs use [COLMAP's tutorial](https://colmap.github.io/tutorial.html) with a supported local build. Start with a small, separated image set. Run feature extraction, matching and sparse mapping in its own workspace. Check registered cameras, metric scale from a known span and a withheld view before densifying. Mask moving grass and water. Keep inferred cliff backs separate from measured surfaces. For already reconstructed meshes skip the solve.
