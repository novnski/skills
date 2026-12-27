# Carry a measured camera between hosts

Use [capture](capture.md) first for the solve and its limits. The optional [C++20 header](../scripts/calibration.hpp) checks a **supplied** rectified, zero-skew pinhole solve. It has no solver, renderer, lens correction or occlusion test. Use a specialist model for distorted lenses. Unknown scale can stay in the authoring workflow until a measured baseline supports conversion to metres.

## Register once

1. Keep one capture revision with camera and image IDs, image dimensions, lens model, focal lengths and principal point in pixels, crop history, source coordinates and measured landmarks. Separate observations used in fitting from held-out measurements. Resolve EXIF rotation and undistortion first.
2. Use `Frame` for metres per solve unit and a proper rotation from solve world to a right-handed, +Y-up world with the same origin. Rebase large coordinates and update the solve translations consistently before this step. `world_m` maps each **source** landmark. A `Pose` contains three rows of the source world-to-camera matrix, with +X right, +Y down, +Z forward. Keep translation in solve units. Rotation rows must be orthonormal to 1e−8 with positive determinant. Preserve enough precision when exporting.
3. `Camera::from_solve` maps the eye and changes the camera basis once. The result looks along local −Z. The three `world_to_camera_rows()` act on the world point **minus** `centre_m()` as a column vector. For camera placement transpose those rows and use the eye as translation. A host requiring a different basis handles its own conversion at the boundary.
4. Supply continuous pixel-edge coordinates from the top left. `reframe` makes a new camera for a positive per-axis resize followed by a pixel offset. Transform observations the same way. `unproject` accepts in-frame pixels and positive axial depth in metres. For radial range, first divide range by the length of `((u-cx)/fx, (v-cy)/fy, 1)`. `project` keeps off-screen predictions for diagnosis. Test `intrinsics().contains(pixel)` separately.

## Replay the sparse fixture

From the installed skill directory with a C++20 compiler, use a fresh output path. This uses the [same side view](capture.md#inspect-a-sparse-solve-in-the-host) as the authoring check. Here the front camera defines the world orientation, so the source eye (1, 0, 8) m becomes (1, 0, −8) m. The authoring script deliberately leaves world axes unchanged.

```sh
out=$(mktemp -d) &&
c++ -std=c++20 -O2 -Wall -Wextra -Wpedantic -I scripts -x c++ - -o "$out/check" <<'CPP' && "$out/check"
#include "calibration.hpp"
#include <cstdio>

int main() {
    using namespace creative::calibration;
    const Frame frame{2, {{{1,0,0}, {0,-1,0}, {0,0,-1}}}};
    const Pose side{{{0,0,-1,4}, {0,1,0,0}, {1,0,0,-0.5}}};
    const auto camera = Camera::from_solve(frame, {800,600,300,300,400,300}, side);
    const auto b = frame.world_m({2,1,4});
    if (!camera || !b) return 1;
    const Observation landmarks[]{{*b, {400,500}}};
    const auto result = camera->residuals(landmarks);
    if (!result) return 2;
    std::printf("max %.4f px\n", result->max_px);
    return result->max_px > 0.05 ? 3 : 0;
}
CPP
```

Expect zero error. Changing the measured Y to 505 gives 5 px and exit 3. Pick a tolerance from the actual measurement uncertainty. An empty optional means invalid data, including a missing view, rejected pose, invalid depth or non-finite result. The batch fails on any invalid observation. Keep the failing view and inspect each point separately. Report mean, maximum and the landmark ID at the zero-based `worst` index.

## Verify the destination

Pass camera values and landmark IDs to the receiving host. Keep image access, clipping, window size, drawing and resource lifetime there. For a new native integration test a Godot C++ GDExtension first. For a browser target replay the same values through Wasm and TypeScript with the chosen renderer. Respect existing project targets. If a lens shift or unequal focal lengths cannot be represented, retain the calibration separately and report the mismatch.

Render the withheld angle. Compare edge and centre reprojections at the actual output size after crop, clipping and any display scaling. Reopen the destination, repeat at a second resolution and check another measured span. A numeric match alone establishes neither image quality nor absolute scale.
