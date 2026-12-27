"""Exercise a real exposed Geometry Nodes control across two saved files on 5.3."""
from pathlib import Path
import sys

import bpy


def make():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    obj = bpy.data.objects.new("Panel", bpy.data.meshes.new("Source"))
    bpy.context.scene.collection.objects.link(obj)
    tree = bpy.data.node_groups.new("Panel scale", "GeometryNodeTree")
    tree.interface.new_socket(name="Width", in_out="INPUT", socket_type="NodeSocketFloat")
    tree.interface.new_socket(name="Geometry", in_out="OUTPUT", socket_type="NodeSocketGeometry")
    source = tree.nodes.new("NodeGroupInput")
    combine = tree.nodes.new("ShaderNodeCombineXYZ")
    combine.inputs["Y"].default_value = 0.25
    combine.inputs["Z"].default_value = 1
    cube = tree.nodes.new("GeometryNodeMeshCube")
    output = tree.nodes.new("NodeGroupOutput")
    for idx, node in enumerate((source, combine, cube, output)):
        node.location.x = idx*225
    tree.links.new(source.outputs["Width"], combine.inputs["X"])
    tree.links.new(combine.outputs["Vector"], cube.inputs["Size"])
    tree.links.new(cube.outputs["Mesh"], output.inputs["Geometry"])
    obj.modifiers.new("Dimensions", "NODES").node_group = tree


def size():
    bpy.context.view_layer.update()
    return list(bpy.data.objects["Panel"].evaluated_get(bpy.context.evaluated_depsgraph_get()).dimensions)


mode, destination = sys.argv[sys.argv.index("--")+1:]
out = Path(destination).resolve()
assert bpy.app.background and not out.exists()
if mode == "create":
    assert not bpy.data.filepath
    make()
    width = 2.0
elif mode == "edit":
    assert bpy.data.filepath and size() == [2.0, 0.25, 1.0]
    width = 3.5
else:
    raise ValueError(mode)
modifier = bpy.data.objects["Panel"].modifiers["Dimensions"]
socket = modifier.node_group.interface.items_tree["Width"]
getattr(modifier.properties.inputs, socket.identifier).value = width
assert size() == [width, 0.25, 1.0], size()
assert "FINISHED" in bpy.ops.wm.save_as_mainfile(filepath=str(out))
print("Panel dimensions", size())
