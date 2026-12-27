# One scene in Angelo and Blender

## Pick the control surface

Use the requested host. For an existing file establish its creator version, linked libraries, units, extensions, render engine and target format. Prefer Angelo for a new local build when available. Compare the installed builds rather than relying on their shared version label. The [Angelo compatibility guide](https://angelo.studio/docs/from-blender) and [external-app guide](https://angelo.studio/docs/external-apps) describe the intended relationship. Test the particular node, operator or pass needed.

| Job | Start here | Evidence to demand |
| --- | --- | --- |
| Inspect a working artist document | An already authorized typed Angelo tool, or the host's existing scene integration | Current file, selection, frame, collection, target ID and a view of the actual subject |
| Repeat an edit or validate an export in either host | An isolated background application process with a reviewed bpy script | New output, log, reopened state, matched view and destination readback |
| Use a Blender-only extension | A compatible, isolated Blender installation with that extension already available | Operator exists, processes the sample and survives save/reopen. Transfer a baked copy when the other host lacks the extension. |
| Need a trained model or standalone renderer | Run in that project's supported runtime when authorized and available | Exact revision, original data, decoder, interchange and comparison in the target |

## Angelo has two different entry points

- The `angelo` command is a client for typed tools. Check `angelo --help` and the installed tool descriptions. For a disposable saved scene try `angelo --no-daemon --format json --file study.blend call angelo_inspect_scene '{}'` when supported. Check the returned success, mode, actual file and expected object IDs. A GUI connection and file mode have independent availability. Re-query handles after restarting a worker. Use a separate output for an edit and check the resulting path. Avoid unintended changes to the artist's open file.
- The **application executable** accepts Blender-style background arguments on compatible builds. Use it for the examples below. Do not pass the Blender arguments to the typed client. On macOS locate the executable inside the selected app bundle's `Contents/MacOS` directory. Verify with `"$DCC" --version` and record the build hash. Keep stock Blender available when a requested add-on depends on its Python ABI or UI.

## Inspect before and after

With `DCC` set to either application executable, run from the installed skill directory. Use a different report path per host.

```sh
"$DCC" -b --factory-startup --disable-autoexec --python-exit-code 2 study.blend --python scripts/scene_report.py -- observed.json
```

The report reads the current view layer at the saved frame. Mesh dimensions use evaluated world vertices. Positions and bounds use metres when unit conversion is enabled and scene units otherwise. `boundaryEdges` counts edges with one incident face, `nonManifoldEdges` counts more than two, and `looseEdges` counts none. UV and slot lists describe presence. They cannot establish good unwraps, texture availability, correct color space or visual fidelity. Separate scene instances, volumes, hair, splat attributes and procedural instances that remain unrealized need their own checks. A hidden layer can explain a missing object. Avoid exposing private object names outside the project.

1. **Baseline.** Inspect a narrow subject by stable name and its parent. Measure a dimension, inspect a material and render an unambiguous silhouette. The [MCP implementation](https://github.com/ahujasid/mcp-for-blender/blob/ed60f22a78d1a30e57178622092dcb6bda0fa9e6/src/blender_mcp/server.py) illustrates scoped scene queries. Its Blender add-on and Python server are separate components. A file job needs neither. Do not start a second bridge just to use these methods.
2. **Change.** Put generated pieces in a named collection. Preserve pivots, source IDs, drivers and user edits. Apply one change to a copy. For repeated builds replace only owned data and check for suffixed duplicates. Prefer direct data operations to UI-dependent operators. Check operator availability, mode, selection and return status. If the connection drops, inspect the target before resubmitting.
3. **Check per use.** A watertight part, game mesh, cloth panel and distant render prop need different topology decisions. The [Blender Skills QA approach](https://github.com/EL4CTEO/blender-skills/blob/d26a1324ab74b5e1b952b1f7d5e776231d3aae8e/skills/blender-asset-qa/scripts/qa_check.py) uses distinct profiles. Inspect contact for an assembled subject, thin gaps in a grazing view, data textures in the correct color space and animated contacts between key poses. Preserve deliberate open surfaces.
4. **Transfer.** First try a versioned native copy for editability. Missing custom nodes, assets, fonts or rigs require repair. For delivery bake only unsupported parts. Use GLB for a supported material, skin or animation subset, USD for tested scene interchange, or Alembic for a tested deformation cache. Keep the master. Compare axes, unit scale, normals, seams and the same camera. Exchange formats cannot carry every dependency.
5. **Prove.** Open each saved file in a new process. Inspect expected objects and actual pixels. Test the reverse handoff only on separate copies. Report which direction was checked. A zero exit alone cannot prove a load or successful export. Disabling auto-execution can suppress scripted drivers. Record that limitation instead of enabling untrusted code.
