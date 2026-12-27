# From a reference to a working dependency

When a brief calls for a library, asset, engine or example, find one that changes the failed part of the result. Check project manifests, existing tools and bundled skill helpers first. Follow the relevant primary source. Treat a social post as a lead. A product image does not establish the implementation, license or availability of its engine. Use a documented export or a compatible alternative if its internals are inaccessible.

1. Identify the host and its pinned version, language, GPU backend, rights, cost and offline requirements. Verify current releases, peer ranges, entry points and separate asset licenses. For npm inspect `npm view name@version dependencies peerDependencies exports license`, then use the project's own package manager. For source-only projects inspect a pinned commit and its build instructions. Keep downloads separate from shipping assets.
2. Select the smallest appropriate integration. Prefer an existing local tool or a static bake if a runtime dependency would change the platform. Never force peers, install a collection wholesale, add a plugin globally, upload private work or start a paid service merely to examine a reference.
3. In a scratch copy, run one real import or action through the target, then exercise the failure or return path. Inspect the visible output at the actual camera or control. Remove the candidate from the plan if it fails. State whether the route was inspected, imported or exercised end to end. Preserve the source URL, pin, terms, transform and a repeatable test with the work.

## Nine leads from [the 3D resource post](https://x.com/AKhomssi/status/2136930551508480178)

Choose a single row by intent. Use the named specialist when installed. Otherwise start from the linked upstream and verify the minimal test.

| Need | Upstream and receiving skill | Smallest useful test |
| --- | --- | --- |
| DCC export QA | [Blender Skills](https://github.com/EL4CTEO/blender-skills) · make-3d | Review the asset QA module and compare a fresh import with a saved mesh |
| Svelte scene | [Threlte](https://github.com/threlte/threlte) · interactive-3d | Mount one Canvas, pick, unmount and return |
| Vue scene | [TresJS](https://github.com/Tresjs/tres) · interactive-3d | Mount one TresCanvas and retest a pick after resize |
| glTF inspection | [model-viewer](https://github.com/google/model-viewer) · interactive-3d | Orbit a known GLB independently of the production renderer |
| Light transport reference | [Three GPU PathTracer](https://github.com/gkjohnson/three-gpu-pathtracer) · real-time-rendering | Pin the BVH and compare one static, supported material with the host |
| Native material extension | [Custom Shader Material](https://github.com/FarazzShaikh/THREE-CustomShaderMaterial) · shader-surfaces | Compile the vanilla WebGL entry on a lit test object. Use native nodes for WebGPU |
| Speech and face | [TalkingHead](https://github.com/met4citizen/TalkingHead) · make-animation | Test a local viseme-enabled GLB, short audio and interruption |
| Rig exchange | [three-vrm](https://github.com/pixiv/three-vrm) · make-characters | Load a permitted VRM and inspect rest pose, blink and secondary motion |
| Avatar controller | [three-avatar](https://github.com/VerseEngine/three-avatar) · character-motion | Check legacy Three and VRM dependencies before testing a walk and stop |

For terrain use [GeoloJS](https://github.com/maxliebscher/GeoloJS) or [Poly Haven](https://polyhaven.com/models) with geological-modeling. None of the nine entries above is a replacement for generating an actual cliff section. Keep the camera fixed and compare shape, material and habitat separately.
