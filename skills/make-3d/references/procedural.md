# Editable procedural work on both hosts

## Decide what needs to stay live

Use a modifier or node group when the user must change dimensions, density, seed, material or time. A one-time conversion can instead create ordinary data blocks through bpy. Use an extension only for a persistent tool with registration, preferences or repeated UI actions. Keep a clean unmodified input and an explicit output collection. Name the controls a person should change and test the smallest and largest useful settings.

## Geometry Nodes

1. Inspect the input object, modifier stack, group interface, units and applied transforms. A transformed object and a procedural dimension can both change apparent size. Test with a measured edge before writing hundreds of instances.
2. Start with one input and one visible consequence. Wire group input → dimension or selection → generator → group output. Check the output after every branch. After switching node mode or data type inspect the enabled sockets again. Use socket identifiers for modifier inputs. A displayed name can repeat or change with localization.
3. In the tested 5.3.1 builds this change works on a copy of a panel with a single float input named Width. Resolve the real object, modifier and input first. Verify the width is in local units and check for animation or drivers before changing it.

```python
import bpy

panel = bpy.data.objects["Panel"]
modifier = panel.modifiers["Dimensions"]
socket = modifier.node_group.interface.items_tree["Width"]
value = getattr(modifier.properties.inputs, socket.identifier)
value.value = 3.5
bpy.context.view_layer.update()
evaluated = panel.evaluated_get(bpy.context.evaluated_depsgraph_get())
print(tuple(evaluated.dimensions))
```

If the target lacks this interface, inspect that version's RNA and work on a copy. Avoid guessing a numeric socket index. A value that changes in the UI can still be disconnected. Reopen the file, set a second width and check **evaluated geometry**. An input on a modifier belongs to one instance. An edit to the node group itself can affect every user of that data block.

4. Identify the domain at which each field is evaluated. A selection derived from the original face index can change after subdivision or joining. Capture the intended data before the topology change. Separate point color from corner UV data. Inspect attributes on the output and again after export. Preserve hard boundaries and seams.
5. Use stable IDs for per-instance variation. Keep the random seed separate from density. Move a boundary and verify that remote instances remain stable. Estimate the product of source elements, instances, subdivisions and repeat count before realizing geometry. Realize a small sample when the destination needs explicit topology. Keep the instanced master.
6. Distinguish a bounded repeat from a simulation that depends on previous frames. For stateful work evaluate forward from a known initial state. Save the start frame, frame rate, collision thickness, substeps and cache location. Replay into the first impact and through settling from a clean process. A cached preview can conceal a missing dependency.

See the [Geometry Nodes workflow](https://github.com/EL4CTEO/blender-skills/blob/d26a1324ab74b5e1b952b1f7d5e776231d3aae8e/skills/blender-geometry-nodes/SKILL.md) for the upstream design patterns. The two hosts can expose different versions of an apparently identical node.

## Extension compatibility

- Inspect manifest, supported versions, required permissions, Python ABI, wheels, asset directories and GUI dependencies. A preference panel or viewport drawing operator can fail in background mode even when the underlying data edits work. Split those concerns.
- For an authorized extension test use a disposable configuration, a scratch scene and the intended package archive. Record the registered operator ID and the effect it should have. Check poll conditions, the current mode, active object, undo, disabled state and a second enable. Avoid modifying startup files or scene data during registration.
- Register dependencies before consumers and reverse that order on teardown. Remove persistent handlers, timers, keymaps, UI draw callbacks and properties. A second run must not produce duplicate output, handlers or menus. Confirm a failed load can be reopened cleanly.
- Preserve the host-native master with edit controls. For an incompatible destination, export ordinary geometry or cached deformation, bake material channels and reopen there. Verify the same dimension, topology, time sample and view. Identify controls lost in the conversion. Never install another host's binary package merely because the version string matches.
