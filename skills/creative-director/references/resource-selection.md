# From a reference to a working dependency

When a brief calls for a library, asset, engine or example, find one that changes the failed part of the result. Check project manifests, existing tools and bundled skill helpers first. Follow the relevant primary source. Treat a social post as a lead. A product image does not establish the implementation, license or availability of its engine. Use a documented export or a compatible alternative if its internals are inaccessible.

1. Identify the host and its pinned version, language, GPU backend, rights, cost and offline requirements. Verify current releases, peer ranges, entry points and separate asset licenses. For npm inspect `npm view name@version dependencies peerDependencies exports license`, then use the project's own package manager. For source-only projects inspect a pinned commit and its build instructions. Keep downloads separate from shipping assets.
2. Select the smallest appropriate integration. Prefer an existing local tool or a static bake if a runtime dependency would change the platform. Never force peers, install a collection wholesale, add a plugin globally, upload private work or start a paid service merely to examine a reference.
3. In a scratch copy, run one real import or action through the target, then exercise the failure or return path. Inspect the visible output at the actual camera or control. Remove the candidate from the plan if it fails. State whether the route was inspected, imported or exercised end to end. Preserve the source URL, pin, terms, transform and a repeatable test with the work.

## Shared runtime or host tool

For a multi-engine task start with the data and a single failing operation. Check the native compiler and language level, supported architectures, exception policy and build profiles. Require a plain C++20 consumer with no engine SDK for portable evaluation. Bind the result at the host edge. Verify Godot extension ABI and build precision separately from browser heap growth, module loading and transfer costs. See [glTF 2.0](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html), [Godot GDExtension](https://docs.godotengine.org/en/stable/tutorials/scripting/cpp/gdextension_cpp_example.html) and [Emscripten interoperability](https://emscripten.org/docs/porting/connecting_cpp_and_javascript/Interacting-with-code.html).

Keep a generator, DCC add-on, engine plug-in or browser viewer on the side of the boundary that actually needs it. Check its exported bytes and a second consumer before selecting it as a shared asset path. A framework-specific loader or render hook can be excellent within its host while an adjacent calculation remains portable.

## Nine host-specific leads from [the 3D resource post](https://x.com/AKhomssi/status/2136930551508480178)

Choose a single row by intent. Use the named specialist when installed. Otherwise start from the linked upstream and verify the minimal test.

| Need | Upstream and receiving skill | Smallest useful test |
| --- | --- | --- |
| DCC export QA | [Blender Skills](https://github.com/EL4CTEO/blender-skills) · make-3d | Review the asset QA module and compare a fresh import with a saved mesh |
| Svelte scene | [Threlte](https://github.com/threlte/threlte) · interactive-3d | Mount one Canvas, pick, unmount and return |
| Vue scene | [TresJS](https://github.com/Tresjs/tres) · interactive-3d | Mount one TresCanvas and retest a pick after resize |
| glTF inspection | [model-viewer](https://github.com/google/model-viewer) · interactive-3d | Orbit a known GLB independently of the production renderer |
| Light transport reference | [Three GPU PathTracer](https://github.com/gkjohnson/three-gpu-pathtracer) · real-time-rendering | Pin the BVH and compare one static, supported material with the host |
| Three.js material extension | [Custom Shader Material](https://github.com/FarazzShaikh/THREE-CustomShaderMaterial) · real-time-rendering | Compile the vanilla WebGL entry on a lit test object. Use native nodes for WebGPU |
| Speech and face | [TalkingHead](https://github.com/met4citizen/TalkingHead) · make-animation | Test a local viseme-enabled GLB, short audio and interruption |
| Rig exchange | [three-vrm](https://github.com/pixiv/three-vrm) · make-characters | Load a permitted VRM and inspect rest pose, blink and secondary motion |
| Avatar controller | [three-avatar](https://github.com/VerseEngine/three-avatar) · make-characters | Check legacy Three and VRM dependencies before testing a walk and stop |

For terrain use [GeoloJS](https://github.com/maxliebscher/GeoloJS) or [Poly Haven](https://polyhaven.com/models) with natural-environments. None of the nine entries above is a replacement for generating an actual cliff section. Keep the camera fixed and compare shape, material and habitat separately.
