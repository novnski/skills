# Portable poses and a stable boundary

## Decide what crosses the boundary

Keep C++ types within the library. Across DLLs, shared libraries, Wasm or engine plug-ins, expose an explicitly versioned surface with opaque handles, scalar widths, buffer counts, error statuses and paired release functions. Document calling convention and symbol visibility for each build. A static or embedded C ABI can work without any shared-library export decorations. Export the symbols explicitly for a dynamic package. Avoid exceptions, allocator ownership, engine objects, borrowed filenames and STL layouts at the boundary.

For an established library adapt the public header and use its supported subset. The following example defines its own small contract. It is suitable for learning, tooling and bounded single-clip playback. A host with an existing GLB decoder can reuse its arrays. The helper does not parse files, implement every glTF feature, sample morph weights, solve IK, perform skinning, blend clips or implement animation events.

## Run a two-node example

From the installed package, save the following as `example.cpp` in a scratch directory. Set `OUT` to that directory. Build with a C++20 compiler and exceptions enabled. No rendering or external library is required.

```cpp
#include "pose.h"
#include <cmath>
#include <cstdio>
#include <memory>

int main() {
    if (p3_version() != P3_ABI_VERSION) return 1;
    // A marker at local X=2 under a parent with animated translation.
    const int32_t parents[] = {1, -1};
    const float rest[] = {2,0,0, 0,0,0,1, 1,1,1,  0,0,0, 0,0,0,1, 1,1,1};
    const uint32_t tracks[] = {1, P3_TRANSLATION, P3_LINEAR, 2};
    const double times[] = {0, 2};
    const float keys[] = {0,0,0, 4,0,0};
    p3_asset *raw = nullptr;
    if (p3_asset_create(parents,2,rest,20,tracks,4,times,2,keys,6,&raw)) return 2;
    std::unique_ptr<p3_asset,decltype(&p3_asset_destroy)> asset(raw,p3_asset_destroy);
    p3_player *ptr = nullptr;
    if (p3_player_create(asset.get(), &ptr)) return 3;
    std::unique_ptr<p3_player,decltype(&p3_player_destroy)> player(ptr,p3_player_destroy);
    asset.reset(); // A bound player retains its own share of the asset.
    if (p3_sample(player.get(), 0.5, P3_CLAMP)) return 4;
    const auto x = p3_world(player.get())[12];
    std::printf("Marker world x = %.3f m\n", double(x));
    return std::abs(x - 3.0f) < 1e-5f ? 0 : 5;
}
```

```sh
c++ -std=c++20 -O2 -I scripts "$OUT/example.cpp" scripts/pose.cpp -o "$OUT/example"
"$OUT/example"
```

The marker remains 2 m from the parent. The parent travels 1 m. The reported X must be 3 m. At −0.5 s in loop mode it must be 5 m. Inspect this before testing a complex rig. A C caller compiles against `pose.h` as C and links the C++ object and runtime using the C++ linker.

## ABI 1.0 of this example

Check `p3_version()` before using the other symbols. A release that changes meaning, memory layout or calling convention requires a new major version. Check availability of additive symbols before calling them. The example wrapper requires an exact version. Its numbers are distinct from asset schema versions and engine versions.

- Pass aligned contiguous input arrays that remain valid through the call. Counts describe **scalar elements**, except node count for the parent array. Validate byte ranges, offsets and multiplication before constructing pointers from file data. The library cannot validate a dishonest allocation length. Set a caller budget for nodes, keys, decoded bytes, workers and live instances.
- Supply at least one node. Parents are signed 32-bit source indices, −1 for roots. Each node has ten rest floats in order `tx ty tz qx qy qz qw sx sy sz`. Require finite values and unit rotations. The example accepts at most 0.0002 absolute error in squared length at load, then normalizes. A cycle, invalid parent or duplicate channel for a node fails.
- Each track has four unsigned 32-bit words, `node channel interpolation keys`. Channels 0, 1, 2 mean translation, rotation, scale. Interpolation 0, 1, 2 means STEP, LINEAR, CUBICSPLINE. Each track has at least one key. Time arrays concatenate by track, in nonnegative strictly increasing double seconds within each track. Widen stored glTF float key times without rounding the requested time to float. Values concatenate in the same track order. Supply three floats per translation or scale key and four per rotation, tripled for cubic. Supply zero counts for a static asset.
- Cubic keys are incoming tangent, value, outgoing tangent. Evaluate the Hermite basis using derivatives multiplied by segment duration. Normalize the interpolated quaternion. Preserve cubic tangent signs. For linear quaternion interpolation take the shortest arc, normalize the near-parallel case and keep the antipodal case finite. A zero-length result is invalid. Follow the [glTF animation rules](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html#animations).
- Playback is absolute. At an exact STEP key use that key. Before the first or after the last key of a channel hold its endpoint. The clip duration is the maximum last time across tracks. Loop into [0, duration), including negative times. A static clip samples at zero. Reset restores the authored rest pose, which can differ from frame zero.
- Use a null-initialized output slot for creation. On success the asset owns copied arrays. Bind one player per independent instance. Releasing an asset wrapper leaves existing players usable. The library owns all arrays. Call each destroy function once, clear your handle and never use a stale pointer. Separate players may share a clip. Serialize operations and reads on one player.
- Status 0 means success, 1 invalid input, 2 a range or evaluation failure, 3 allocation failure. Keep the previous published pose if sampling fails. Reads return borrowed views of 16 floats per node in original index order. Read or copy them before the next sample, reset or disposal. Reacquire typed views after a Wasm heap change. The evaluator allocates output and scratch on creation and reuses them at sample time.
- Do not serialize a native pointer, structure image or player handle. Save a versioned description plus source identity, playback mode and explicit time. Recreate each player against the same asset revision.
