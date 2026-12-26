"""Background fixture. Run in a fresh factory session via replay.mjs only."""
import json
import sys
from pathlib import Path

import bpy
from mathutils import Vector

folder = Path(sys.argv[-1])
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'
scene.unit_settings.scale_length = 0.1


def finish(name, color, metal=0.0):
    material = bpy.data.materials.new(name)
    if not material.node_tree:
        material.use_nodes = True
    shader = material.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = (*color, 1)
    shader.inputs["Metallic"].default_value = metal
    shader.inputs["Roughness"].default_value = 0.37
    return material


def cylinder(name, radius, height, z, material):
    bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=radius, depth=height, location=(0, 0, z))
    obj = bpy.context.object
    obj.name = name
    obj.data.materials.append(material)
    bevel = obj.modifiers.new("Rounded lip", 'BEVEL')
    bevel.width = 0.065
    bevel.segments = 3
    return obj


if sys.argv[-2] == 'readback':
    scene.unit_settings.scale_length = 1
    bpy.ops.import_scene.gltf(filepath=str(folder / 'press.glb'))
    base = scene.objects['Base']
    # The destination has one metre per unit.
    width = base.dimensions.x * scene.unit_settings.scale_length
    slots = sorted({mat.name for obj in scene.objects if obj.type == 'MESH' for mat in obj.data.materials})
    top = scene.objects['Cap'].matrix_world.translation.z
    data = dict(widthM=width, capCenterM=top, materials=slots)
    (folder / 'readback.json').write_text(json.dumps(data))
    assert abs(width - 0.42) < 0.0001 and abs(top - 0.249) < 0.0001, data
    assert slots == ['Brass', 'Enamel', 'Rubber'], data
else:
    rubber = finish("Rubber", (0.025, 0.03, 0.04))
    brass = finish("Brass", (0.72, 0.39, 0.09), 0.78)
    enamel = finish("Enamel", (0.016, 0.17, 0.19))
    base = cylinder('Base', 2.1, 0.52, 0.26, enamel)
    pad = cylinder('Pad', 1.65, 0.18, 0.61, rubber)
    stamp = cylinder('Stamp', 1.25, 0.38, 0.89, brass)
    grip = cylinder('Grip', 0.51, 1.22, 0.8, enamel)
    grip.parent = stamp
    cap = cylinder('Cap', 0.78, 0.38, 1.6, brass)
    cap.parent = stamp
    bpy.ops.object.empty_add(location=(0.85, 0, -0.19))
    marker = bpy.context.object
    marker.name = 'Rim'
    marker.parent = stamp
    bpy.ops.mesh.primitive_plane_add(size=200)
    floor = bpy.context.object
    floor.data.materials.append(finish("Slate", (0.10, 0.12, 0.16)))
    bpy.ops.object.camera_add(location=(6, -10, 4.2))
    scene.camera = bpy.context.object
    scene.camera.rotation_euler = (Vector((0, 0, 1.25)) - scene.camera.location).to_track_quat('-Z', 'Y').to_euler()
    for x, y, z, power in ((-4, -4, 6, 750), (2, 3, 5, 550), (5, -2, 3, 180)):
        bpy.ops.object.light_add(type='AREA', location=(x, y, z))
        light = bpy.context.object
        light.rotation_euler = (-light.location).to_track_quat('-Z', 'Y').to_euler()
        light.data.energy, light.data.size = power, 5
    scene.render.engine = 'CYCLES'
    scene.cycles.device = 'CPU'
    scene.cycles.samples = 12
    scene.cycles.use_denoising = True
    scene.render.resolution_x, scene.render.resolution_y = 480, 320
    scene.render.resolution_percentage = 100
    scene.frame_end = 24
    for take, lift in [('before', 0.32), ('after', 0.0)]:
        for frame, offset in [(1, 0), (12, lift), (24, 0)]:
            stamp.location.z = 0.89 + offset
            stamp.keyframe_insert(data_path='location', frame=frame)
        scene.frame_set(12)
        scene.render.filepath = str(folder / (take + '.png'))
        bpy.ops.wm.save_as_mainfile(filepath=str(folder / (take + '.blend')))
        bpy.ops.render.render(write_still=True)
    bpy.ops.object.select_all(action='DESELECT')
    # Convert the static export in memory after saving the animated master.
    # This exporter wrote raw scene coordinates with a 0.1 m scene unit.
    factor = scene.unit_settings.scale_length
    scene.unit_settings.scale_length = 1
    stamp.animation_data_clear()
    for root in (base, pad, stamp):
        root.scale *= factor
        root.location *= factor
    bpy.context.view_layer.update()
    for obj in (base, pad, stamp, grip, cap):
        obj.select_set(True)
    bpy.ops.export_scene.gltf(filepath=str(folder / 'press.glb'), use_selection=True,
                              export_format='GLB', export_animations=False, export_apply=True)
