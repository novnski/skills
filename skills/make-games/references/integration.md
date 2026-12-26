# Asset to playable build

## Exchange a small, difficult asset

Try one doorway with a moving leaf, one rigged body with a bend and blink, or one repeated curb at a grade change. Keep a metric witness and asymmetric forward marker. Record stable IDs, units, handedness, up and forward axes, pivot, transform, export preset, material slots, collision intent, animation rate and rights. Keep the editable master. Bake constraints and procedural materials on an export copy. Name the expected losses before converting.

1. Import into an isolated area. Compare world dimensions, root count and orientation with a known ruler. Check transforms in the final hierarchy. A factor of 100 suggests a metres/centimetres mismatch. Inspect scale at each boundary before changing anything. Compare UV scale, normal direction under a rotating key, winding, tangents, alpha, roughness channels and color decoding.
2. For a skeleton, inspect rest pose, bind scale, deform hierarchy, skin influences, expressions and material assignments. Compare clip start/end times, sampling, root delta, a stressed joint and animated blink. Preview the morph extremes independently. Retarget only after the first skeleton works.
3. Change one visible property on the source copy. Export and **reimport into the same destination asset**. Save, close and reopen the target level or project. Verify the existing instance reflects the edit and references, placements, overrides, collision, LODs and clip bindings survived. Rebuild the runnable target and revisit the scene. Preserve logs and warnings. A preview in another tool verifies only that tool.

## Collision and traversal

Use simple shapes or convex parts sized to the movement rules. Separate blocking, triggers, walkable surfaces, camera obstruction and decorative meshes. Test query filters and collision responses from both sides. Where detailed static collision is justified, compare performance and edge behavior with simpler proxies. Never assume a visible hole or Nanite detail is navigable.

Measure the narrowest point against capsule diameter plus required clearance. Sweep through a doorway and stairs at full speed, graze corners and try a diagonal approach. Check the step and slope just below and above the limit, ceiling during ascent, drop landing, reopening doors, moving platforms and safe spawn. For navigation agents compare the generated walkable region with the actual agent radius and turning room. Test when a route becomes blocked. Check the camera separately behind posts and on return from occlusion.

## Spend geometry where players see it

Start from screen coverage at real camera distances. Protect profile, sockets, foot height, contact edges, critical apertures and readable landmarks. Compare evaluated triangles, split vertices, skinning cost, sections, texture residency and overdraw after import. Reduce hidden detail and material switches before destroying silhouette. Keep collision stable across visual LODs. For skinned assets verify bone reduction leaves active sockets, facial animation and attachment chains intact.

Walk both directions through each transition. Check pop, shadow change, transparency, wind, texture mip seams and hysteresis. Compare grouped instances against individual visibility and culling. Test foliage from inside the overlap. Revisit after cold streaming, teleport, fast turns and repeated unloads. Keep the route traversable while detail streams. A lower-quality tier still needs the cues that explain the game.

## Unreal profile

Check project version, active importer, editor and packaged platform first. Unreal commonly uses centimetres and Z up. Check a 1 m witness against 100 cm in the level. Follow the project's static mesh naming, collision and LOD import path. Inspect simple collision visualization and placed scale. Build a native master material with the right texture flags and instances where useful. Recheck normal orientation and channel packing instead of relying on generated materials.

For FBX, Epic's [animation pipeline](https://dev.epicgames.com/documentation/en-us/unreal-engine/fbx-animation-pipeline-in-unreal-engine) identifies FBX 2020.2. Verify exporter compatibility with a small file. Start with one animation per file, an explicit sample range and one known skeleton. For a new character, test a separate skeleton before mapping to the project rig. Enable [morph target import](https://dev.epicgames.com/documentation/en-us/unreal-engine/fbx-morph-target-pipeline-in-unreal-engine) when required. Verify the curve in a playing sequence after reopening. For hair, check Alembic scale, binding and LOD behavior against simpler cards. Reimport through the same pipeline and check a standalone or packaged map in addition to editor play.

## Browser and other engines

For a web build use a compatible GLB loader, one simulation clock, explicit coordinate conversion and a tested graphics path. Preserve glTF color semantics and the roughness G / metallic B channels. Avoid cloning materials per instance without need. Check the resolved asset URLs on the served build, cold loading, resize, pixel ratio, focus loss, graphics-context recovery and teardown. Test the actual input path after pointer capture is released. A WebGPU feature check is insufficient if adapter or device initialization fails. Exercise the promised fallback.

Inspect the clips and their targets before selecting an animation by index. A mesh can have a valid blink track in a separate clip from the body. Play the intended layers together or export a single coordinated action. Check the actual eyelid and arm moving at the same time in the live player.

For other engines map the same checks to their importer presets, physics layers, character body, animation graph, profiler and shipping target. Keep authored scene data separate from generated import caches. Confirm that a clean build resolves all dependencies.
