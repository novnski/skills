# One view for drawing and picking

Use [viewer.hpp](../scripts/viewer.hpp) for reusable C++20 framing, projection, rays and hit checks. It takes values and borrowed spans, stores a copy of each view and returns results by value. Each host owns the scene, clock, controls, visibility queries, drawing and disposal. Keep gesture, selection, damping and animation state per viewer.

## Follow a part from the asset to a click

1. **Resolve the part.** Save the glTF 2.0 revision, instance ID and source node index. Bind render children to their semantic target at import. A unique name can help recover a binding. After reimport check the revision and source map before reusing an old selection. In an editor preview the same evaluator, undo a pivot change, reload and compare the exported pose and selected part in the target host.
2. **Sample one pose.** Work in right-handed metres with +Y up and camera forward −Z. Convert once at the boundary. Use radians, seconds, XYZW rotations and column vectors. Compose each local as `T * R * S` and call `compose(parent_world, local)`. Pass the resulting affine matrix and a local landmark to `world_point`. When a host supplies final world positions, use them directly. For a deforming mesh follow the evaluated surface after morphs and skinning.
3. **Set the camera.** Transform extreme bounds into the desired camera axes relative to its target, with +Z towards the eye. Call `fit(bounds, vertical_radians, content, occupancy)` for a centered perspective. Occupancy scales both half extents in (0, 1]. Use the effective vertical angle after zoom. Place the eye at the target plus camera +Z times the returned distance. Convert that pose into the camera parent's local frame if needed. Extend the suggested near and far planes to cover other visible geometry. For orthographic, asymmetric or cropped projections use the actual camera to check each corner.
4. **Snapshot the displayed view.** Build `View::make(projection_times_view, content, depth)` with a finite, invertible column-major matrix. Supply clip +Y up and choose `Depth::minus_one_one`, `zero_one`, `reverse_minus_one_one` or `reverse_zero_one` from that exact matrix. Check known near and far points. Keep the frame ID, pose, viewport and matrix together. Discard stale asynchronous picks after a camera change, resize or reload.
5. **Locate the input.** Use a top-left logical content rectangle `{left, top, width, height}`, excluding borders and bars. Reject zero area and points outside the half-open bounds. For a raw capture use `remap(pixel, captured_content, logical_content)` once. For a rotated embed apply its inverse placement first. Keep the backing texture size separate. A logical pointer already in this space needs no device scaling.
6. **Query the host.** Use `view.ray(logical_pointer)` for perspective or orthographic projection. Distances start at the near-plane origin along a unit world direction. Infinite far has no length limit, so choose the host query extent explicitly. Supply hit distances in metres. If the query supplies a world point, use its displacement from the ray origin dotted with the direction. Include a nonselectable occluder as a hit without a target. Match transparency, masks and proxies to the visible interaction. Use an object-ID or depth pass when physics geometry disagrees with the surface.
7. **Resolve and check.** `closest` considers in-range hits and keeps input order on ties. Use a stable tie order consistent with the host. `Selection{}` records an intentional miss or blocker. An absent selection means no trustworthy observation. `review` compares the expected target and a separately observed location with the actual selection and projected landmark. A hit requires a landmark. Set tolerance in logical units. Record the error even if the wrong instance received the event.

An empty fit, view, transformed point or ray means skip that operation. Projection also returns empty for clipped landmarks. Never query using an earlier ray. For an invalid view keep the last useful presentation and an operable alternative. Flag missing evidence as unverified.

`View::make` rejects dependent rows and numerically unstable inverses. It checks each pivot relative to the original column and verifies that the matrix times its inverse recovers the identity. For large world coordinates, rebase the camera and geometry to the same nearby origin before forming the matrix. Apply the same offset to landmarks and host queries.

Depth planes include the boundary. The projection check allows for floating-point roundoff in the depth and W calculations. Test an orbit by projecting each ray's near-plane origin back to the original pointer. A point just towards the eye should be clipped. For an infinite projection verify the ray has no length limit after rotation. The helper identifies an infinite far plane from the original matrix, so a distant finite plane remains bounded while its coefficients are distinguishable.

## Godot C++ GDExtension

Build the header into the existing extension. Resolve the active camera in the viewport that actually draws this part. Once it is in the tree, take `get_camera_projection()` and the inverse of `get_camera_transform()` together. Convert numeric components explicitly, including offsets, and verify with the camera's `unproject_position()` on a visible landmark. Check the projection's own depth range before applying any GPU conversion. [Camera3D](https://docs.godotengine.org/en/stable/classes/class_camera3d.html)

Use the receiving viewport's pointer position and visible rectangle. If the event is still in the embedder's coordinate space, invert the target viewport's `get_final_transform()` for that boundary. Skip this conversion for events already forwarded in target coordinates. For captured orbit use motion deltas and release capture on cancellation. [Input coordinates](https://docs.godotengine.org/en/stable/tutorials/inputs/mouse_and_input_coordinates.html) · [Viewport transforms](https://docs.godotengine.org/en/stable/classes/class_viewport.html)

Keep all engine calls in the adapter. Schedule collision queries on the host's allowed physics step and tag replies with the originating view and pose. For directed motion sample explicit time and hand the current pose and target to orbit on interruption. Reset and replay elapsed steps when seeking stateful motion. Release callbacks and owned resources on exit.

## Run a numeric example

From the installed skill directory, compile a small orthographic scene in a fresh temporary directory with a 2× inset capture and a supplied hit on the Z = 0 plane. Expect `600 160 0` for logical X, logical Y and error.

```sh
out=$(mktemp -d) || exit 1
c++ -std=c++20 -O2 -Wall -Wextra -Wpedantic -I scripts -x c++ - -o "$out/viewer-demo" <<'CPP'
#include "viewer.hpp"
#include <cstdio>
int main() {
    using namespace creative::viewer;
    const Rect box{100,60,800,400};
    const Mat4 clip{.5,0,0,0, 0,1,0,0, 0,0,-.5,0, 0,0,0,1};
    const auto view = View::make(clip,box);
    const auto pos = remap({1020,212},{20,12,1600,800},box);
    if (!view || !pos) return 1;
    const auto ray = view->ray(*pos);
    if (!ray) return 2;
    const Target catch_id{7,42};
    const Hit hits[]{{2,catch_id}};
    const auto row = review(*view,*pos,catch_id,closest(*ray,hits),Vec3{.5,.5,0},.25);
    if (row.status != Status::pass || !row.error) return 3;
    std::printf("%g %g %g\n",(*pos)[0],(*pos)[1],*row.error);
}
CPP
"$out/viewer-demo"
```

For a browser sharing the evaluator compile the same source to Wasm. Pass numeric buffers through a narrow wrapper and let TypeScript own loading, pointer capture, canvas layout and Three.js or WebGPU draws. Keep C++ containers inside the module. For an existing web-only implementation see [browser probes](registration.md) and [Three.js hosts](three-hosts.md). The JavaScript fit takes degrees and the registration clock uses milliseconds. Convert these explicitly when comparing the same fixture with C++.

## Verify the actual interaction

Repeat a visible hit, a blocking cover and a blank tap at wide and portrait sizes, after a display-scale change, and on return. Try two instances with the same node index. Interrupt a move, dismiss the view, reopen it and operate the part by keyboard. Check restored selection, focus, reduced motion, load failure and retry. For demand rendering pass the host's actual draw timestamps to `idle(settled, observed_until, grace, draws)` in seconds. Observe beyond the grace interval. Keep captures and hit records per host. A numeric replay alone cannot establish visibility, native input behavior or browser performance.
