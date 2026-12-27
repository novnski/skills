# Asset to playable build

## Exchange a small, difficult asset

Try one doorway with a moving leaf, one rigged body with a bend and blink, or one repeated curb at a grade change. Keep a metric witness and asymmetric forward marker. Record stable IDs, units, handedness, up and forward axes, pivot, transform, export preset, material slots, collision intent, animation rate and rights. Keep the editable master. Bake constraints and procedural materials on an export copy. Name the expected losses before converting.

1. Import into an isolated area. Compare world dimensions, root count and orientation with a known ruler. Check transforms in the final hierarchy. A factor of 100 suggests a metres/centimetres mismatch. Inspect scale at each boundary before changing anything. Compare UV scale, normal direction under a rotating key, winding, tangents, alpha, roughness channels and color decoding.
2. For a skeleton, inspect rest pose, bind scale, deform hierarchy, skin influences, expressions and material assignments. Compare clip start/end times, sampling, root delta, a stressed joint and animated blink. Preview the morph extremes independently. Retarget only after the first skeleton works.
3. Change one visible property on the source copy. Export and **reimport into the same destination asset**. Save, close and reopen the target level or project. Verify the existing instance reflects the edit and references, placements, overrides, collision, LODs and clip bindings survived. Rebuild the runnable target and revisit the scene. Preserve logs and warnings. A preview in another tool verifies only that tool.

## Share evaluation across hosts

Start with the existing project. When a portable 3D slice needs a first native target, use a Godot C++ GDExtension around the same C++20 evaluator. Keep loading, engine types and callbacks in the adapter. A separate TypeScript adapter can drive a Wasm build for a requested browser target. Verify every claimed host separately.

- **Import once.** For glTF 2.0 preserve source indices and instance paths for nodes, skins, animation channels and materials. Names are hints unless unique. Keep a map through importer renames. Reject ambiguous, missing or incompatible targets. Apply axis and unit conversion once, including normals, winding and tangent sign. For a shared representation use metres, seconds, radians, right-handed +Y up, a camera facing −Z, XYZW rotations and column vectors. Compose local = T × R × S and world = parent × local. Preserve matrix nodes when decomposition would lose shear.
- **Bind per instance.** In Godot resolve actual imported nodes after instantiation. Share immutable setup and give each actor its own clocked state. Test two instances with different phases. Disable competing writers to the same tracks. If a required node disappears, stop dispatch, report the missing target and release stale bindings. Rebind after replacement or reload. Remove subscriptions and release the instance on teardown.
- **Step in order.** The game samples controls, applies requested motion through the movement owner once, then reports accepted displacement and support to the [footfall sampler](footfalls.md). Give each effect a single event source. Let rendering interpolate finished states. On retry restore the input cursor, actor state and host-owned world together. Test a pause, a blocked move and release from a moving support.
- **Verify import and playback.** Replace one animated asset, reimport, reopen the scene and repeat the route in a packaged build. For additional hosts compare the same tick inputs, accepted outputs, event order and units before comparing captured frames. Distinguish numeric parity, actual gameplay, visual quality and cost.

## Collision and traversal

Use simple shapes or convex parts sized to the movement rules. Separate blocking, triggers, walkable surfaces, camera obstruction and decorative meshes. Test query filters and collision responses from both sides. Where detailed static collision is justified, compare performance and edge behavior with simpler proxies. Never assume a visible hole or Nanite detail is navigable.

Measure the narrowest point against capsule diameter plus required clearance. Sweep through a doorway and stairs at full speed, graze corners and try a diagonal approach. Check the step and slope just below and above the limit, ceiling during ascent, drop landing, reopening doors, moving platforms and safe spawn. For navigation agents compare the generated walkable region with the actual agent radius and turning room. Test when a route becomes blocked. Check the camera separately behind posts and on return from occlusion.

## Spend geometry where players see it

Start from screen coverage at real camera distances. Protect profile, sockets, foot height, contact edges, critical apertures and readable landmarks. Compare evaluated triangles, split vertices, skinning cost, sections, texture residency and overdraw after import. Reduce hidden detail and material switches before destroying silhouette. Keep collision stable across visual LODs. For skinned assets verify bone reduction leaves active sockets, facial animation and attachment chains intact.

Walk both directions through each transition. Check pop, shadow change, transparency, wind, texture mip seams and hysteresis. Compare grouped instances against individual visibility and culling. Test foliage from inside the overlap. Revisit after cold streaming, teleport, fast turns and repeated unloads. Keep the route traversable while detail streams. A lower-quality tier still needs the cues that explain the game.

## Unreal profile

Check project version, active importer, editor and packaged platform first. Unreal commonly uses centimetres and Z up. Check a 1 m witness against 100 cm in the level. Follow the project's static mesh naming, collision and LOD import path. Inspect simple collision visualization and placed scale. Build a native master material with the right texture flags and instances where useful. Recheck normal orientation and channel packing instead of relying on generated materials.

For FBX, Epic's [animation pipeline](https://dev.epicgames.com/documentation/en-us/unreal-engine/fbx-animation-pipeline-in-unreal-engine) identifies FBX 2020.2. Verify exporter compatibility with a small file. Start with one animation per file, an explicit sample range and one known skeleton. For a new character, test a separate skeleton before mapping to the project rig. Enable [morph target import](https://dev.epicgames.com/documentation/en-us/unreal-engine/fbx-morph-target-pipeline-in-unreal-engine) when required. Verify the curve in a playing sequence after reopening. For hair, check Alembic scale, binding and LOD behavior against simpler cards. Reimport through the same pipeline and check a standalone or packaged map in addition to editor play.

## Optional browser hosts and other engines

For a Three.js or WebGPU host keep rendering, asynchronous loading and pointer handling in the browser layer. If using Wasm, copy the result or renew typed views after memory growth and destroy each instance on unload. For a web build use a compatible GLB loader, one simulation clock, explicit coordinate conversion and a tested graphics path. Preserve glTF color semantics and the roughness G / metallic B channels. Avoid cloning materials per instance without need. Check the resolved asset URLs on the served build, cold loading, resize, pixel ratio, focus loss, graphics-context recovery and teardown. Test the actual input path after pointer capture is released. A WebGPU feature check is insufficient if adapter or device initialization fails. Exercise the promised fallback.

Inspect the clips and their targets before selecting an animation by index. A mesh can have a valid blink track in a separate clip from the body. Play the intended layers together or export a single coordinated action. Check the actual eyelid and arm moving at the same time in the live player.

For other engines map the same checks to their importer presets, physics layers, character body, animation graph, profiler and shipping target. Keep authored scene data separate from generated import caches. Confirm that a clean build resolves all dependencies.

### Optional Rapier physics

For an existing browser physics build, check [Rapier's JS setup](https://rapier.rs/docs/user_guides/javascript/getting_started_js/) before adding a second solver. In a compatible fresh prototype add `@dimforge/rapier3d-compat`, await RAPIER.init(), create a World with the host up axis and advance on the fixed tick. Bake static cliff collision as a simplified triangle mesh where a heightfield blocks an underpass. Sweep the actual player and camera through both directions. Prefer the existing engine's collision tools when available.

### A streamed Babylon.js level

Use the project's pinned Babylon.js packages and corresponding loader registration. Export one GLB from Blender or Angelo with a metre witness, a named collider, one mirrored-looking sign with readable text, an animated parent and one material variation. Verify handedness conversions at import. Do not add another negative scale on top of an existing conversion root.

- Treat each loadable section as owned resources. A staged [AssetContainer](https://github.com/BabylonJS/Babylon.js/blob/4da6161ea459fd813a16fb5abd1f38a89e61c02e/packages/dev/core/src/assetContainer.ts) lets the project inspect meshes, skeletons and animation groups before adding them. Decide which materials and geometry can be shared and which skeletons or animated objects require independent state. Reject stale results when a player leaves a zone during loading.
- Use [thin instances](https://github.com/BabylonJS/Babylon.js/blob/4da6161ea459fd813a16fb5abd1f38a89e61c02e/packages/dev/core/src/Meshes/thinInstanceMesh.pure.ts) for repeated compatible props. Partition by visibility cell. Maintain the index-to-source-ID mapping through removal and compaction. After editing the backing matrix array directly, check whether `thinInstanceBufferUpdated("matrix")` and `thinInstanceRefreshBoundingInfo` are needed for the selected update path. Try the outermost instance with the source mesh out of sight. Verify picking and collision separately.
- Set up the host physics world before attaching bodies. A [physics aggregate](https://github.com/BabylonJS/Babylon.js/blob/4da6161ea459fd813a16fb5abd1f38a89e61c02e/packages/dev/core/src/Physics/v2/physicsAggregate.ts) joins shape and body to a transform. Keep ownership of shared shapes explicit. Test a seam during load, unload and respawn. Avoid disappearing floors by making replacement collision ready before retiring the old cell.
- For a large world, enumerate reachable entries and edges, then drive actual controls across the highest-risk transitions. Detect sustained input without progress, falls outside the floor, unexpected teleports, trigger failures and blocked recovery. Save spawn, seed and the shortest input trace. Replay at a different speed and opposite direction. A navigation graph alone cannot prove traversal.
- Separate material readiness, shader compilation, draw count, fill, scripting and physics. Give [optimizer steps](https://github.com/BabylonJS/Babylon.js/blob/4da6161ea459fd813a16fb5abd1f38a89e61c02e/packages/dev/core/src/Misc/sceneOptimizer.ts) a deliberate priority. Compare one degradation at a time. Inspect the same interactive moment and report actual output size after a resolution change.
