# Contact and exchange

## Inspect the actual geometry

Use world-space bounds to find possible pairs or obvious separations. Overlapping boxes can enclose empty space. For a known support, put an Empty at the intended sole, hinge stop or rim **on the moving part**. Parent it so it follows the evaluated motion. Use multiple markers across a footprint. Select the intended receiver, set real scene units and establish an acceptable gap from the brief.

The optional Blender helper uses the active view layer, current dependency graph and evaluated mesh triangles transformed to world space. It checks the shortest **unsigned** distance in metres from the evaluated marker origin to the named mesh at the listed frames. A 1 mm example for a stamp resting on a pad follows. Save as `check.json`.

```json
{"marker":"Rim","surface":"Pad","frames":[1,12,24],"maxGapM":0.001}
```

Run from the installed skill directory with a trusted scene copy and a fresh output name. Keep the file before the inspection script in the command.

Set `DCC` to the Blender or Angelo application binary that accepts background arguments. The `angelo` typed client has a separate command interface.

```sh
"$DCC" -b --factory-startup --disable-autoexec --python-exit-code 2 press.blend --python scripts/contact.py -- check.json report.json
```

Read the new report and exit status together. Success requires exit 0 and `pass: true`. Excess distance writes a failed report and triggers exit 2 with this command. A missing object, invalid data or failed load can leave no report. Treat that as unverified. Verify the loaded scene and version in the log, especially if drivers or add-ons are disabled. The helper changes frame in memory, restores it and never saves the scene.

A thin shell can be penetrated yet near a surface. A nearby side wall can be the nearest point. Inspect the reported nearest position and cross-section. Use signed distance along the expected normal, intersection tests and a swept collision query as appropriate. Check neighboring frames, not just keys. Measure sliding separately in receiver coordinates. This probe excludes separate instances and cannot establish simulation, render-only settings, mesh-wide clearance or physical stability.

## Save and exchange

1. **Master.** Save a versioned editable source. Include units, axis convention, origins, selection, seed, camera, color management, versions and bake recipe. Check packed and linked files, relative paths, UDIM tiles, image sequences, libraries, fonts and cache frames after reopening from a clean copy. Exercise a parameter change and restore it on the copy. Preserve the source of any procedural asset.
2. **License record.** For each item record stable ID, author or owner, source URL or receipt, version, license text or link, permitted uses, edits, attribution, and whether raw source may travel with the build. Check model, texture, HDRI, motion, sound, font and code separately. If redistribution is unclear, replace it with an original or cleared item. [Poly Haven](https://polyhaven.com/license) distinguishes its CC0 assets from site content.
3. **Export copy.** Export only intended roots. Set units, forward and up, pivot, skin, morphs, tangents, triangulation and sampling deliberately. Bake procedural surfaces into supported maps and unsupported constraints into clips. Use GLB for a compatible PBR runtime, FBX where the target skeleton pipeline calls for it, or a verified cache format for baked geometry. For glTF metallic-roughness pack roughness in green and metallic in blue. Occlusion can share red when separately assigned. Check import settings in the target.
4. **Round trip.** Measure a known dimension and an asymmetric axis marker in source, a clean import and the destination. A 0.42 m object arriving at 4.2 m suggests a factor-of-ten conversion error. Inspect the raw coordinates, node scales and scene-unit policy. Normalize the export copy once, including translation and child relationships. Avoid stacking export, parent and importer fixes. Retest the same expected size.
5. **Read back.** Compare hierarchy, pivot in motion, bounding size, thickness, handedness, normals under a moving key, UV channels, material slots, texture color spaces and missing files. For rigs compare rest pose, root displacement, clip duration, morph playback and contact at matched times. For game assets test LODs, collision and the actual gameplay camera. Reimport an updated asset into its existing target, save, close and reopen the destination. Check placement and references survived.

Report failures at the first boundary where they appear. A successful Blender reimport establishes only that round trip. A runtime, a DCC viewport and an offline render can all display different results.

When several exports exist, record each file's **role**, relative path, revision, engine, camera or clip range and digest. Mark the requested primary deliverable explicitly. Reopen that exact file and compare the identifying shot or action against the brief. A later technical inspection can be newer than the intended walkthrough. Keep diagnostic stills, editable sources and alternate cuts separately identified.

## Keep a runtime binding through reimport

For a reusable asset, test a small assembly with a moving part before exporting a library. Keep the editable master in the project's authoring tool. Preserve the existing importer and build targets.

1. **Identify the revision.** For glTF 2.0 record the source digest, chosen scene, node index, parent, mesh and primitive indices, applicable skin, animation and material indices. Store the part's stable authoring ID separately. Source indices belong to one revision. A second export can reorder them. Use a name only after checking uniqueness. Keep an explicit source-to-host map when an importer renames, merges or splits parts.
2. **Carry the metadata.** Keep pivot and axis, contact points, approved rest dimensions, LOD membership, material roles, collision proxy, clip range and root-motion owner. Use verified importer metadata or a versioned companion file. Reopen and read the actual values. Reject a stale binding or an ambiguous required part before replacing the current asset.
3. **Check the transform.** Use right-handed metres, +Y up, a camera looking along local −Z, radians, seconds and XYZW quaternions. With column vectors compose local TRS as `T * R * S` and world as `parent * local`. Preserve a supplied local matrix. Convert unit and basis once, accounting for any conversion the importer already performed. Verify a reflected part, an offset pivot and a child under nonuniform scale. See [geometry checks](geometry.md) for measured bounds and LOD errors.
4. **Split evaluation from presentation when shared logic is needed.** Pass immutable geometry, clip data and explicit samples into pure C++20. Keep mutable playback per instance. The host owns loading, scene nodes, input, drawing, physical response and disposal. Assign one writer to each animated transform. For stateful effects supply fixed steps and reset or replay on seek. For a new native integration start with a Godot C++ GDExtension. For a web target compare the same values through Wasm and TypeScript in the chosen renderer. Keep engine-specific materials and physics in their own adapters.
5. **Exercise the replacement.** Change a panel width in the master. Re-export and reimport over the test asset. Rebuild the binding for the new revision and release old handles. Preserve placement and per-instance overrides. Open two copies to different hinge angles, switch detail level and interrupt playback on just one. Check both feet, hinge clearance, socket position, collision and shadow at the switch and on return. Save, close and reopen the actual destination. Confirm one copy can be removed and restored without disturbing the other. Record the build and platforms actually exercised. Keep numeric agreement, visual inspection and device performance as separate results.
