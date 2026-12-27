# Applying portable poses in Godot

For a native Godot host, compile [pose.cpp](../scripts/pose.cpp) into a C++20 GDExtension with exceptions enabled. Keep the sampler free of Godot types. Godot owns scene import, the active clock, transforms, cameras, sound and drawing. The example below covers unskinned TRS nodes, including meshless anchors.

## Build and bind

1. Match the host's architecture, precision, API version and build target. Register the wrapper classes at scene initialization. Match the exported C entry symbol and library path in the `.gdextension` manifest. Check `p3_version() == P3_ABI_VERSION` before loading. See the [official GDExtension example](https://docs.godotengine.org/en/stable/tutorials/scripting/cpp/gdextension_cpp_example.html).
2. Load the actual GLB with [GLTFDocument](https://docs.godotengine.org/en/stable/classes/class_gltfdocument.html). Use a fresh [GLTFState](https://docs.godotengine.org/en/stable/classes/class_gltfstate.html) per import. Set `create_animations = false` when the portable player drives those nodes. Check the append result and the generated scene. If normalized track data comes from a sidecar, verify its source digest against the GLB before use.
3. For each **source index** `i`, resolve `state.get_nodes()[i].get_scene_node_path(state)` against the final generated scene. In the Godot 4.8 replay, mesh conversion replaced some source objects. Keeping the earlier references lost those meshes. Use the [generated path](https://docs.godotengine.org/en/stable/classes/class_gltfnode.html#class-gltfnode-method-get-scene-node-path) and verify the live object. Paths into skeleton bones need a separate bone binding.
4. Check every target is a distinct, in-tree `Node3D`. Validate source count, expected parents, root placement and any required semantic identities before applying anything. Build all entries before checking edges, since a parent can follow its child in the source. Allow name lookup only for verified unique names. The replay requires its authored names to match. Production bindings can persist source indices across renaming.
5. Use one immutable asset and one player per instance. [pose.h](../scripts/pose.h) specifies the array layout and ownership. Release the asset handle after creating the players. Each retains its clip. Destroy each player with its owner and rebuild bindings on reimport. Stage a replacement until it imports, binds and samples successfully.

## Advance and apply

Keep placement on a separate parent. Resolve stored instance IDs with `ObjectDB::get_instance` on the scene thread before each update. Reject missing, queued, renamed or reparented targets according to the binding contract. Require normal transform inheritance, with top-level mode and scale suppression off. Keep tree mutation and reentrant callbacks out of the apply loop. A stale mapping must leave every node untouched.

Sample once with explicit seconds and `P3_CLAMP` or `P3_LOOP`. On failure keep the previous pose. On success consume the borrowed `p3_local` view immediately. Godot and the source convention here both use right-handed metres with +Y up. Pass basis **columns** and origin to [Node3D](https://docs.godotengine.org/en/stable/classes/class_node3d.html) with no axis flip or Euler decomposition.

```cpp
#include "pose.h"
#include <godot_cpp/variant/transform3d.hpp>

// m points to p3_local(player) + 16 * source_index after validation.
inline godot::Transform3D local_transform(const float *m) {
    const godot::Basis basis({m[0], m[1], m[2]}, {m[4], m[5], m[6]}, {m[8], m[9], m[10]});
    return godot::Transform3D(basis, {m[12], m[13], m[14]});
}
```

Call `set_transform` once per target. Let Godot compose the hierarchy. Applying `p3_world` here would double parent motion. Compare the live local transform and global transform separately. With placement, the expected global is placement times sampled world. On reset apply the authored rest pose. Seeking to zero instead evaluates the first keys.

## Reproduce the host check

The optional replay lives in the skills repository, outside the installed package. From its root use Node 22+, CMake 3.22+, Python 3, a C++20 compiler, the Godot 4.8 single-precision executable and a matching [godot-cpp checkout](https://github.com/godotengine/godot-cpp/tree/7d69bf214ce5f4bd2a75ce9047f606bdd536e679). Set `GODOT` to the executable and `GODOT_CPP` to the SDK directory. Use fresh input and output directories.

```sh
node benchmarks/portable/hosts/fixture.mjs "$input"
GODOT="$GODOT" GODOT_CPP="$GODOT_CPP" node benchmarks/portable/hosts/godot/run.mjs \
  "$input" "$output" skills/portable-3d
```

The final argument can point to the installed skill. The runner stages a temporary project, builds the extension and uses [headless mode](https://docs.godotengine.org/en/stable/tutorials/editor/command_line_tutorial.html). Set `GODOT_BUILD` to retain a dedicated out-of-tree CMake directory. The replay checks independent players, rejected bindings, parent placement, invalid time, negative loops, backward seeks and reset. Compare `result.json` local and world arrays with the native replay in sample and source order.

The timed loop includes script dispatch, validation, sampling and scene writes. It excludes matrix readback and drawing. [Godot static memory monitors](https://docs.godotengine.org/en/stable/classes/class_performance.html) cover engine allocations and retained results. Measure whole-process memory separately.

Headless success establishes scene data only. On Linux, set `GODOT_XVFB=1` with `xvfb-run`, `xauth` and a working OpenGL compatibility renderer. Inspect the five 960×600 PNGs and compare `narrow.png` at 360×480 with `frame-1.png`. The `render` record measures 120 intervals between post-draw callbacks after 15 warmup draws, without saving images. This includes scheduling and pacing. A virtual display cannot establish target-device GPU time or presentation latency. Check exported projects separately, including packaged extension libraries and any raw files required for runtime loading.
