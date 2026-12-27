# Twenty 3D repositories reviewed for Blender and Angelo

The [original list](https://x.com/cryptowluha/status/2136937897651773559) mixes authoring integrations, standalone solvers, browser renderers, libraries and examples. The [companion guide](https://x.com/cryptowluha/status/2135348319060631932) advocates rough scenes and repeatable play. Those practices already appear in our [3D review workflow](../../skills/creative-director/references/3d-review.md). The largest gaps were **recovering a scene from observations** and **placing a world on an Earth reference**. Those tasks deserve independent skills. The other techniques belong with the deliverable they affect.

## What the evidence covers

For each project we inspected a pinned tree, its documentation and selected implementations or examples, following the release branch or a pinned submodule where the landing page was insufficient. Links below identify the evidence. This is a source review and a test of our own integration paths. It does not certify the third-party products, every file, model or extension. No external add-on, bridge, network listener or inference runtime is required by the new helpers.

| Need | Starting point | Handoff |
| --- | --- | --- |
| Make changes to a native scene | [Make 3D](../../skills/make-3d/references/hosts.md) | Edited copy, actual view and evaluated object report |
| Recover an object, room or camera | [Reconstruct 3D](../../skills/reconstruct-3d/SKILL.md) | Source observations, inferred regions, cameras and geometry or splats |
| Place an area with terrain or procedural layers | [Geospatial Worlds](../../skills/natural-environments/references/geospatial-worlds.md) | Reference frame, control points, layers, origins and repeatable tile build |
| Publish a viewer or game | [Interactive 3D](../../skills/interactive-3d/references/delivery.md) or [Make Games](../../skills/make-games/references/integration.md) | An actual interaction and repeatable return path |
| Give a character a performance | [Make Characters](../../skills/make-characters/references/rig.md) then [Character Motion](../../skills/make-characters/references/retarget.md) | A working bind, mapped action and measured contacts |

### How to read compatibility

For new work, Angelo has a useful advantage when its typed tools answer the question directly. In our test the file-mode client inspected a saved Blender scene without launching an interactive workspace. For repeatable geometry and projection checks, the two background executables gave matching results. This establishes compatibility for those operations. It provides no comparative evidence about visual quality or universal add-on compatibility. See [the replay and limitations](README.md#map-and-camera-handoff).

Keep a host-specific add-on in a verified environment. Transfer a clean copy with dependencies baked as necessary. Renderer-specific effects remain in their renderer. Defer expensive inference to an authorized, compatible machine, preserving a local package of source data, camera transforms, material attributes and output. Check access and usage requirements for each asset, model and preprocessor.

## Control and production

### 1. MCP for Blender

[Server and tool boundary](https://github.com/ahujasid/mcp-for-blender/blob/ed60f22a78d1a30e57178622092dcb6bda0fa9e6/src/blender_mcp/server.py) · [Blender-side operations](https://github.com/ahujasid/mcp-for-blender/blob/ed60f22a78d1a30e57178622092dcb6bda0fa9e6/addon.py) · [Scene queries](https://github.com/ahujasid/mcp-for-blender/blob/ed60f22a78d1a30e57178622092dcb6bda0fa9e6/src/blender_mcp/blender_scripts.py)

The server is a client of an in-application add-on. A connection, a scene summary, a viewport capture and an exported object establish different things. Scene queries can scope the root, fields and result size. The screenshot path carries view information needed to interpret a pick. If a view changes between capture and interaction, query the subject again.

**Decision.** Keep the useful sequence of scoped inspection, edit, readback and independent visual confirmation. Use existing authorized tools. Prefer the Angelo client for supported native actions and background Python for deterministic batch work. Do not install a parallel bridge or assume a Blender socket is an Angelo interface. On an ambiguous edit verify the object count, transform and output before retrying.

### 2. Blender Skills

[Skill directory](https://github.com/EL4CTEO/blender-skills/tree/d26a1324ab74b5e1b952b1f7d5e776231d3aae8e/skills) · [Host runner](https://github.com/EL4CTEO/blender-skills/blob/d26a1324ab74b5e1b952b1f7d5e776231d3aae8e/skills/blender-core/scripts/run_in_blender.py) · [Profile-based QA](https://github.com/EL4CTEO/blender-skills/blob/d26a1324ab74b5e1b952b1f7d5e776231d3aae8e/skills/blender-asset-qa/scripts/qa_check.py) · [Batch handling](https://github.com/EL4CTEO/blender-skills/blob/d26a1324ab74b5e1b952b1f7d5e776231d3aae8e/skills/blender-pipeline-automation/scripts/batch_process.py)

The 28 entry points separate production decisions from executable helpers. Four patterns are especially useful. First, resolve the real host and marshal arguments through a background process. Second, choose a QA profile before deciding if an open boundary or missing UV is a defect. Third, use an evaluated mesh and several views. Fourth, detect inputs that would overwrite one another before batch conversion. A floating-part heuristic can misclassify an intentionally disassembled product.

**Decision.** Keep [native inspection](../../skills/make-3d/scripts/scene_report.py) small and observational. Use a project-specific interpretation of open edges, slots, units and bounds. The report does not implement upstream overlap, UV distortion or full rig tests. In Geometry Nodes check the field's evaluation domain before and after subdivision, preserve seam data on corners and retain stable instance identities through density changes. Test extensions for registration, unregister and reopen in the exact host before using them on a master.

### 3. Open 3D Skills

[Nine workflows](https://github.com/Moh4696/open-3d-skills/tree/abb53d2322de84e18c644c4fb43bbddd2cb6ca7e/skills) · [Assembly staging](https://github.com/Moh4696/open-3d-skills/blob/abb53d2322de84e18c644c4fb43bbddd2cb6ca7e/skills/exploded-view/SKILL.md) · [Frame comparison](https://github.com/Moh4696/open-3d-skills/blob/abb53d2322de84e18c644c4fb43bbddd2cb6ca7e/skills/frame-capture/scripts/compare.py) · [Loop evaluation](https://github.com/Moh4696/open-3d-skills/blob/abb53d2322de84e18c644c4fb43bbddd2cb6ca7e/skills/motion-assets/scripts/loop_check.py)

The collection spans code-authored scenes, scrolling film, cursor-driven illustration, exploded products, motion assets, keyed transparency, reels, capture and site checks. A deterministic recording clock separates animation errors from missed real-time draws. A comparison sheet exposes composition across shots. A last-to-first frame difference is a useful warning but can miss a velocity jump or an intentional cut.

**Decision.** Keep source transforms immutable and calculate staged disassembly at any progress value. Compare named views under matched light, reverse midway and test picking after reassembly. Check seeking, media readiness and frame delivery independently. A keyed 2D overlay can decorate a scene. Keep the spatial subject and its contacts genuinely three-dimensional.

## Terrain, places and atmosphere

### 4. Infinigen

[Environment pins](https://github.com/princeton-vl/infinigen/blob/3a33ea7191a9cece395eb572ee6136643b3c2a80/pyproject.toml) · [Generation stages](https://github.com/princeton-vl/infinigen/blob/3a33ea7191a9cece395eb572ee6136643b3c2a80/docs/source/HelloWorld.md) · [Visibility partitioning](https://github.com/princeton-vl/infinigen/blob/3a33ea7191a9cece395eb572ee6136643b3c2a80/src/infinigen/core/placement/split_in_view.py) · [Instance scatter](https://github.com/princeton-vl/infinigen/blob/3a33ea7191a9cece395eb572ee6136643b3c2a80/src/infinigen/core/placement/instance_scatter.py) · [Export constraints](https://github.com/princeton-vl/infinigen/blob/3a33ea7191a9cece395eb572ee6136643b3c2a80/docs/source/ExportingToExternalFileFormats.md)

A coarse layout drives later terrain detail and population. Visibility and distance select where to spend detail. This can save considerable geometry for a planned camera while leaving gaps when a player turns around. Freeze the seed and configuration, compare a second camera outside the original plan and verify the nearest seam before a large generation.

**Decision.** The Python package pins Python 3.11 and bpy 4.2.0. Keep it isolated from a 5.3 host. The documented full-scene exchange is USDC, with limited animation assurances. Reopen a patch and compare shader bakes, instance expansion and support. For a native implementation use masked sampling, a border halo and stable cell seeds in [Geospatial Worlds](../../skills/natural-environments/references/population.md).

### 5. Blosm

[Information branch](https://github.com/vvoovv/blosm/blob/d61f45dba7302141e6cfadefd36f1c9897821364/README.md) · [Release packaging](https://github.com/vvoovv/blosm/blob/152cdd27128672ed4a6f45a32f25cf7122cc98df/docs/extensions.md) · [OSM session](https://github.com/vvoovv/blosm/blob/152cdd27128672ed4a6f45a32f25cf7122cc98df/app/osm_import.py) · [Projection](https://github.com/vvoovv/blosm/blob/152cdd27128672ed4a6f45a32f25cf7122cc98df/util/transverse_mercator.py) · [Terrain placement](https://github.com/vvoovv/blosm/blob/152cdd27128672ed4a6f45a32f25cf7122cc98df/action/terrain.py)

The default branch describes editions. The release branch contains the code. Its extension expects an existing data directory, even with a local extract. Filtering can keep whole intersecting features. Empty extents, missing relation members, terrain coverage and origin changes deserve separate checks. Features outside the terrain can be skipped. An unexpectedly small import can therefore be a data alignment problem.

**Decision.** Use a verified extension for complex OSM relations or tile imports. The [local map helper](../../skills/natural-environments/scripts/local_map.py) accepts an explicit small GeoJSON subset. It uses ENU instead of Blosm's transverse Mercator calculation. Compare known geodetic control points before combining layers. Retain attribution and distinguish public map data, paid add-on features and imagery rights.

### 6. Three Geospatial

[Ellipsoid basis](https://github.com/takram-design-engineering/three-geospatial/blob/b012ad06d858fc035d88aacfd73f092f93c994e4/packages/core/src/Ellipsoid.ts) · [Atmosphere](https://github.com/takram-design-engineering/three-geospatial/blob/b012ad06d858fc035d88aacfd73f092f93c994e4/packages/atmosphere/README.md) · [Solar lighting](https://github.com/takram-design-engineering/three-geospatial/blob/b012ad06d858fc035d88aacfd73f092f93c994e4/packages/atmosphere/src/SunDirectionalLight.ts) · [Cloud model](https://github.com/takram-design-engineering/three-geospatial/blob/b012ad06d858fc035d88aacfd73f092f93c994e4/packages/clouds/README.md)

The globe uses Earth-fixed metres. The ellipsoid surface normal establishes up. An east vector derived from the equatorial projection becomes ill-conditioned at a pole, so define a meridian explicitly there. A small local authoring scene can use a tangent frame while the atmosphere receives an Earth-fixed position and time. The sky and the light illuminating a mesh must share the same basis.

**Decision.** Keep the [frame transform](../../skills/natural-environments/references/atmosphere.md) with the scene. Choose the post-process lighting path or conventional scene lights deliberately. Check cloud shadows against a static landmark and reset temporal history when changing origins. Export sun direction and exposure references for Blender or Angelo. Recreate the atmosphere in the destination.

### 7. HunyuanWorld 1.0

[Panorama generation](https://github.com/Tencent-Hunyuan/HunyuanWorld-1.0/blob/57fa9f3a79eae1079c279968cdb9d82c75fa7c86/demo_panogen.py) · [Layer workflow](https://github.com/Tencent-Hunyuan/HunyuanWorld-1.0/blob/57fa9f3a79eae1079c279968cdb9d82c75fa7c86/demo_scenegen.py) · [World composer](https://github.com/Tencent-Hunyuan/HunyuanWorld-1.0/blob/57fa9f3a79eae1079c279968cdb9d82c75fa7c86/hy3dworld/models/world_composer.py) · [Licence](https://github.com/Tencent-Hunyuan/HunyuanWorld-1.0/blob/57fa9f3a79eae1079c279968cdb9d82c75fa7c86/LICENSE)

A panorama is decomposed with foreground labels and indoor or outdoor context. Mask processing and completed layers become separate meshes. The example writes a PLY per layer and optionally compressed geometry. That organization allows selective repair behind a foreground object. It cannot establish the geometry that was actually hidden from a single view.

**Decision.** The release terms expressly exclude the EU, UK and South Korea. Keep the model out of workflows covered by those exclusions. A region-independent production technique is to author a proxy from owned imagery, isolate silhouettes and check an allowed range of lateral movement. Label invented content. Check the panorama seam, covered floor and collisions separately.

## Renderers and interaction

### 8. Filament

[Material model](https://github.com/google/filament/blob/e617d5e7de692885c60b940c521f4a9c4eb25e39/docs/main/materials.html) · [Environment preprocessing](https://github.com/google/filament/blob/e617d5e7de692885c60b940c521f4a9c4eb25e39/tools/cmgen/README.md) · [Indirect light](https://github.com/google/filament/blob/e617d5e7de692885c60b940c521f4a9c4eb25e39/filament/include/filament/IndirectLight.h) · [Resource loader](https://github.com/google/filament/blob/e617d5e7de692885c60b940c521f4a9c4eb25e39/libs/gltfio/src/ResourceLoader.cpp)

Parsing a glTF scene can yield nodes before textures are ready. The loader has separate caches and asynchronous updates. Check texture readiness and the scene's color interpretation before altering a material. Broad irradiance and prefiltered specular response are distinct from a visible sky. Matching the visible background alone cannot prove lighting parity.

**Decision.** Compare a small exported material ramp on the actual destination with a matching exposure. Use compatible material compiler and runtime versions. Check a failed load and reload. The [renderer guide](../../skills/real-time-rendering/references/pipeline.md) now identifies where the host stops and the Filament lifecycle begins.

### 9. OpenMoonRay

[Build graph](https://github.com/OpenMoonRay/openmoonray/blob/4d9c3df7ef165d6251f52465ca39df384828fb82/.gitmodules) · [Apple silicon profiles](https://github.com/OpenMoonRay/openmoonray/blob/4d9c3df7ef165d6251f52465ca39df384828fb82/building/macOS/README.md) · [Two render paths](https://github.com/OpenMoonRay/openmoonray/blob/4d9c3df7ef165d6251f52465ca39df384828fb82/building/scripts/smoke-test.sh) · [Pinned integrator](https://github.com/OpenMoonRay/moonray/blob/68c3dee5853d7f8658dc74afaa66059fbe7492e7/lib/rendering/pbr/integrator/PathIntegrator.cc) · [Checkpoint controller](https://github.com/OpenMoonRay/moonray/blob/68c3dee5853d7f8658dc74afaa66059fbe7492e7/lib/rendering/rndr/CheckpointController.cc)

The root assembles many projects. Following its pinned renderer exposes separate light and scattering sampling, output routing and checkpoint cost estimates. The smoke test feeds a native scene to the standalone executable and a USD scene through a Hydra delegate. A successful native test does not prove the delegate is installed.

**Decision.** Keep [external rendering](../../skills/make-animation/references/production-3d.md) optional. Verify each intended mode with a known scene, then the transferred camera, units, shader, shutter and passes. Measure a resume across a representative interval. Apple silicon build profiles do not guarantee an installed Metal pipeline or a live connection from either host.

### 10. Spark

[Splat lifetime](https://github.com/sparkjsdev/spark/blob/6af54f082c6d11a39418e6ca50a17bccb45170c6/src/SplatMesh.ts) · [Renderer](https://github.com/sparkjsdev/spark/blob/6af54f082c6d11a39418e6ca50a17bccb45170c6/src/SparkRenderer.ts) · [LoD storage](https://github.com/sparkjsdev/spark/blob/6af54f082c6d11a39418e6ca50a17bccb45170c6/docs/docs/lod-getting-started.md) · [Performance](https://github.com/sparkjsdev/spark/blob/6af54f082c6d11a39418e6ca50a17bccb45170c6/docs/docs/performance.md)

A splat field is a view-dependent representation. Preserve covariance, opacity and directional appearance when present. The renderer's camera-dependent work, blending and data paging are separate bottlenecks. Higher-precision storage for a loaded instance and the renderer's paged pool use different switches. A monolithic RAD file and a chunked hierarchy require different hosting checks.

**Decision.** Keep camera and landmark proxies in the authoring host. Check a splat-native viewer at a novel angle. Test initialization, refinement after input stops, first missing chunk, recovery and unloading. Supply separate interaction geometry. A mesh-only PLY reader can discard essential attributes.

### 11. Babylon.js

[Asset ownership](https://github.com/BabylonJS/Babylon.js/blob/4da6161ea459fd813a16fb5abd1f38a89e61c02e/packages/dev/core/src/assetContainer.ts) · [Thin instances](https://github.com/BabylonJS/Babylon.js/blob/4da6161ea459fd813a16fb5abd1f38a89e61c02e/packages/dev/core/src/Meshes/thinInstanceMesh.pure.ts) · [Physics aggregate](https://github.com/BabylonJS/Babylon.js/blob/4da6161ea459fd813a16fb5abd1f38a89e61c02e/packages/dev/core/src/Physics/v2/physicsAggregate.ts) · [Optimization](https://github.com/BabylonJS/Babylon.js/blob/4da6161ea459fd813a16fb5abd1f38a89e61c02e/packages/dev/core/src/Misc/sceneOptimizer.ts)

Containers separate load from scene participation. Thin-instance buffers trade object-level convenience for batch efficiency. Editing a backing array can leave uploaded data or bounds stale. A shape shared by several physics bodies also needs an explicit owner. A level becomes unreliable if visible geometry, collision and loaded state change at different times.

**Decision.** Use one staged section with an outermost selectable prop and an animated parent. Test move, removal, unload during load and re-entry. Verify colliders before retiring a neighbor. Compare priority-based reductions against measured frame cost and preservation of the defining action. Keep the game host responsible for actual play.

## Materials and repair

### 12. Dream Textures

[Projection](https://github.com/carson-katri/dream-textures/blob/5895fcb5cb20eab1885276145b4d6ecec3d5a191/operators/project.py) · [Device choice](https://github.com/carson-katri/dream-textures/blob/5895fcb5cb20eab1885276145b4d6ecec3d5a191/generator_process/actions/choose_device.py) · [Registration](https://github.com/carson-katri/dream-textures/blob/5895fcb5cb20eab1885276145b4d6ecec3d5a191/__init__.py) · [Seam handling](https://github.com/carson-katri/dream-textures/blob/5895fcb5cb20eab1885276145b4d6ecec3d5a191/generator_process/actions/detect_seamless/__init__.py)

The add-on connects scene options, selected geometry, depth or color guidance, generation and a UV bake. Its device selection includes CPU, CUDA and MPS paths. The ability to select a backend does not establish that its libraries, render hooks and Blender API are compatible with the active host. Projection also sees only the faces that the source view can explain.

**Decision.** Isolate the selection and depth map before spending an inference run. Keep a separate target UV set, exclude occluders and inspect the boundary from the side. Relight the material to find baked highlights. For either host, a permitted image and native projection offer the same geometric test. Verify native dependencies before relying on the extension.

### 13. Poly Haven Assets

[Distribution](https://github.com/Poly-Haven/polyhavenassets/blob/014da32f2e3a3ac81782451c802efbdc5a00de93/README.md) · [Physical scale](https://github.com/Poly-Haven/polyhavenassets/blob/014da32f2e3a3ac81782451c802efbdc5a00de93/operators/tex_scale_fix.py) · [Texture swapping](https://github.com/Poly-Haven/polyhavenassets/blob/014da32f2e3a3ac81782451c802efbdc5a00de93/operators/resolution_switch.py) · [Model LOD](https://github.com/Poly-Haven/polyhavenassets/blob/014da32f2e3a3ac81782451c802efbdc5a00de93/operators/lod_switch.py)

The library operator can change delivery resolution independently of geometry detail. Its scale tool distinguishes real-world millimetres, UV mapping and box mapping. This explains a common failure where loading a better scan makes the object look worse because the grain became the wrong size. Changing resolution, mapping and geometry together makes the cause hard to isolate.

**Decision.** Record the physical span and asset ID before attaching textures. Inspect repeats with a metre witness. Compare each resolution at the same distance, then change only the LOD. Test offline reopen with a deliberately separate project folder. Verify access to the add-on, API and asset separately. The [surface guide](../../skills/make-3d/references/surface-study.md) also covers manual maps.

### 14. MeshLab

[Cleanup filters](https://github.com/cnr-isti-vclab/meshlab/blob/71e7b0b53cd98f520f84cb17b31bac6f1ef947cc/src/meshlabplugins/filter_clean/cleanfilter.cpp) · [Meshing filters](https://github.com/cnr-isti-vclab/meshlab/blob/71e7b0b53cd98f520f84cb17b31bac6f1ef947cc/src/meshlabplugins/filter_meshing/meshfilter.cpp) · [Quadric simplification](https://github.com/cnr-isti-vclab/meshlab/blob/71e7b0b53cd98f520f84cb17b31bac6f1ef947cc/src/meshlabplugins/filter_meshing/quadric_simp.cpp) · [Sampling](https://github.com/cnr-isti-vclab/meshlab/blob/71e7b0b53cd98f520f84cb17b31bac6f1ef947cc/src/meshlabplugins/filter_sampling/filter_sampling.cpp)

Cleanup, repair and reduction have different effects. Merging close vertices can weld a narrow slit or combine distinct surfaces. A boundary-edge-count threshold for closing holes can change meaning after decimation. Texture-aware edge collapse has a different cost from pure geometry reduction. Sampled surface distance is directional and dependent on sampling density.

**Decision.** Preserve an untouched source. Measure gaps, component count and open loops before deciding what to merge. Make a separate patch for intentional versus accidental openings. Compare two-way sampled error, UV seams and a feature silhouette before and after reduction. Import into Blender or Angelo for the final application check. Our report measures incidence and bounds, leaving nontrivial repairs to an appropriate editing tool.

## Photographs and reconstructions

### 15. TripoSG

[Input preparation](https://github.com/VAST-AI-Research/TripoSG/blob/a2fce33522cebc080247ad35ab811aeeedc19581/scripts/image_process.py) · [Inference](https://github.com/VAST-AI-Research/TripoSG/blob/a2fce33522cebc080247ad35ab811aeeedc19581/scripts/inference_triposg.py) · [Pipeline](https://github.com/VAST-AI-Research/TripoSG/blob/a2fce33522cebc080247ad35ab811aeeedc19581/triposg/pipelines/pipeline_triposg.py) · [Component notices](https://github.com/VAST-AI-Research/TripoSG/blob/a2fce33522cebc080247ad35ab811aeeedc19581/NOTICE)

The foreground test and crop decide how much of the object enters the model. The example seeds a CUDA generator, extracts vertices and faces and optionally runs merge and quadric simplification. These stages can lose thin geometry for different reasons. Retain the prepared image, dense shape and reduced mesh as separate checkpoints. Compare the aperture of a handle from a second view.

**Decision.** Route to the single-object procedure. Preserve the seed, foreground and output topology before texturing. The upstream demo downloads a background remover with separate terms, even though its shape pipeline has a different licence. Confirm permitted dependencies or use a compatible alternative. Check the actual geometry and target scale in the local host.

### 16. TRELLIS.2

[Platform requirements](https://github.com/microsoft/TRELLIS.2/blob/75fbf0183001ed9876c8dbb35de6b68552ee08bd/README.md) · [Image pipeline](https://github.com/microsoft/TRELLIS.2/blob/75fbf0183001ed9876c8dbb35de6b68552ee08bd/trellis2/pipelines/trellis2_image_to_3d.py) · [GLB export](https://github.com/microsoft/TRELLIS.2/blob/75fbf0183001ed9876c8dbb35de6b68552ee08bd/example.py) · [Voxel post-processing](https://github.com/microsoft/TRELLIS.2/blob/75fbf0183001ed9876c8dbb35de6b68552ee08bd/o-voxel/o_voxel/postprocess.py)

The output couples a surface with spatial appearance. Export reconstructs topology when requested, parameterizes UVs, rasterizes them, maps samples toward the high-resolution surface and samples material attributes. Texture padding helps at seams. Some branches fill holes. That is an important distinction for a lattice, pierced ring or hollow product. The example enables a WebP texture extension.

**Decision.** Test an opening, a roughness change and a UV seam across the intermediate mesh and exported GLB. Check decoder support before stripping textures. The reference setup calls for Linux and at least 24 GB on an NVIDIA GPU. Preserve the upstream representation for rebaking on supported hardware. Keep the authored local source editable.

### 17. VGGT

[Preprocessing](https://github.com/facebookresearch/vggt/blob/a288dd0f14786c93483e45524328726ab7b1b4ce/vggt/utils/load_fn.py) · [Camera encoding](https://github.com/facebookresearch/vggt/blob/a288dd0f14786c93483e45524328726ab7b1b4ce/vggt/utils/pose_enc.py) · [Geometry](https://github.com/facebookresearch/vggt/blob/a288dd0f14786c93483e45524328726ab7b1b4ce/vggt/utils/geometry.py) · [COLMAP example](https://github.com/facebookresearch/vggt/blob/a288dd0f14786c93483e45524328726ab7b1b4ce/demo_colmap.py) · [Checkpoint note](https://github.com/facebookresearch/vggt/blob/a288dd0f14786c93483e45524328726ab7b1b4ce/README.md)

The COLMAP path distinguishes direct confidence-filtered unprojection from track-based bundle adjustment. A camera expressed as world-to-camera must be inverted before placement in a scene. The export helper rescales calibration and image points after padding and resizing. Comparing processed principal points to original photographs creates systematic errors. The example also queries CUDA capabilities before its apparent CPU device selection, so a CPU fallback string alone is weak evidence.

**Decision.** Preserve the original and processed calibration, track coverage and pose convention. Test independently picked landmarks in a second view. Use the [sparse projection check](../../skills/reconstruct-3d/references/capture.md) for supported rectified cameras. Review the exact checkpoint and restrictions. The project identifies a specific commercial checkpoint.

### 18. Depth Anything 3

[Model distinctions](https://github.com/ByteDance-Seed/Depth-Anything-3/blob/3d835ec1a5802d64a8b8b15f817a1ab54809bfe4/README.md) · [Pose and scale](https://github.com/ByteDance-Seed/Depth-Anything-3/blob/3d835ec1a5802d64a8b8b15f817a1ab54809bfe4/src/depth_anything_3/api.py) · [GLB viewer output](https://github.com/ByteDance-Seed/Depth-Anything-3/blob/3d835ec1a5802d64a8b8b15f817a1ab54809bfe4/src/depth_anything_3/utils/export/glb.py) · [Gaussian export](https://github.com/ByteDance-Seed/Depth-Anything-3/blob/3d835ec1a5802d64a8b8b15f817a1ab54809bfe4/src/depth_anything_3/utils/export/gs.py)

The family includes relative, metric and combined approaches. The API can normalize poses and align predictions back to known camera scale. The raw metric model and the nested model have different conversion rules. The GLB visualization can adjust sky depth and align the scene with the first camera. The rendered point cloud can therefore look right while the world transform is wrong for a second dataset.

**Decision.** Choose the model by required output, select a compatible licence and preserve numerical arrays. Record whether poses were supplied, whether scale alignment ran and which depth convention was exported. Validate a second physical baseline, sky masks and the nearest depth break. Use Gaussian output only when the chosen checkpoint and settings supply it.

## Character authoring and motion

### 19. Kimodo

[Generation](https://github.com/nv-tlabs/kimodo/blob/e1c219c99b4b94ba48be1fb6a1cbc64ecee4c954/kimodo/scripts/generate.py) · [Constraint types](https://github.com/nv-tlabs/kimodo/blob/e1c219c99b4b94ba48be1fb6a1cbc64ecee4c954/kimodo/constraints.py) · [Format choices](https://github.com/nv-tlabs/kimodo/blob/e1c219c99b4b94ba48be1fb6a1cbc64ecee4c954/docs/source/interactive_demo/export_results.md) · [BVH serialization](https://github.com/nv-tlabs/kimodo/blob/e1c219c99b4b94ba48be1fb6a1cbc64ecee4c954/kimodo/exports/bvh.py)

Generation can combine prompts, durations, root waypoints, fixed body poses and hand or foot targets. Exports depend on the skeleton. The SOMA writer converts neutral offsets and root positions to centimetres and declares rotation channels in a particular order. The file's frame interval is derived from the source rate. An importer that guesses metres or retags the rate can produce a plausible pose with wildly wrong motion.

**Decision.** Keep the constraint data with the take. Check one displacement and one bend in the imported source skeleton before retargeting. Use world and receiver-relative contact tests after baking. The ability to create an NPZ does not imply direct action import. Verify model-specific terms and the target importer.

### 20. Mesh2Motion

[API boundary](https://github.com/Mesh2Motion/mesh2motion-app/blob/342da14956893dab0d2a4687588c2ce09f423e01/API.md) · [Initial weights](https://github.com/Mesh2Motion/mesh2motion-app/blob/342da14956893dab0d2a4687588c2ce09f423e01/src/lib/solvers/WeightCalculator.ts) · [Normalization](https://github.com/Mesh2Motion/mesh2motion-app/blob/342da14956893dab0d2a4687588c2ce09f423e01/src/lib/solvers/WeightNormalizer.ts) · [Mapping](https://github.com/Mesh2Motion/mesh2motion-app/blob/342da14956893dab0d2a4687588c2ce09f423e01/src/lib/processes/animations-listing/ImportedAnimationRetargeter.ts) · [GLB skin cleanup](https://github.com/Mesh2Motion/mesh2motion-app/blob/342da14956893dab0d2a4687588c2ce09f423e01/src/lib/processes/export-to-file/GlbSkinCleanupService.ts)

The public JSON API lists assets. Binding is implemented in the application. The weight solver uses bone proximity and region-specific corrections. A normalizer assumes four influences. Matching names can still leave an incomplete motion chain. The GLB cleanup handles an exporter assumption that the first skin joint is the common root, which can fail with reordered source bones.

**Decision.** Separate fitting, binding, motion fitting and export checks. Keep the original joint-index mapping. Test a tight elbow, fingers beside the leg, a head turn and release. Verify an actual skinned vertex on the reimported GLB. Preserve working motion clips and inspect asset provenance separately from code.

## Practical boundaries

Use ordinary scene files for local creation, with a saved rollback point and a small test export. Only add a provider or host extension if the task needs that exact capability. This collection includes original procedural guidance and small independent helpers. It does not bundle upstream add-ons, model weights, third-party skill packs, asset libraries or renderer binaries. A clean local replay demonstrates the tested paths. It does not imply parity for untested extensions, drivers, training data or model output.
