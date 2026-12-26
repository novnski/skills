"""Exercise skeletal and morph transport using two original geometric proxies."""
import json
import sys
from math import pi
from pathlib import Path

import bpy

mode, directory = sys.argv[-2:]
folder = Path(directory)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'
scene.render.fps = 24
scene.frame_start, scene.frame_end = 0, 12
asset = str(folder / 'motion.glb')


def block(name, center, size):
    bpy.ops.mesh.primitive_cube_add(size=1, location=center)
    obj = bpy.context.object
    obj.name = name
    obj.scale = size
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    return obj


def extent(name):
    obj = scene.objects[name].evaluated_get(bpy.context.evaluated_depsgraph_get())
    vertices = [obj.matrix_world @ v.co for v in obj.data.vertices]
    return [max(axis) - min(axis) for axis in zip(*vertices)]


if mode == "build":
    bpy.ops.object.armature_add(enter_editmode=True)
    rig = bpy.context.object
    bones = rig.data.edit_bones
    root = bones[0]
    root.name = "Root"
    arm = bones.new("Forearm")
    arm.parent = root
    arm.head, arm.tail = root.tail, (0, 0, 1.5)
    arm.use_connect = True
    bpy.ops.object.mode_set(mode='OBJECT')
    sleeve = block("Sleeve", (0, 0, 1.25), (0.06, 0.06, 0.50))
    sleeve.parent = rig
    sleeve.modifiers.new("Skin", 'ARMATURE').object = rig
    group = sleeve.vertex_groups.new(name="Forearm")
    group.add(list(range(len(sleeve.data.vertices))), 1.0, 'REPLACE')
    eye = block("Eye", (0.3, 0, 1.6), (0.15, 0.02, 0.08))
    eye.shape_key_add(name="Basis")
    blink = eye.shape_key_add(name="Blink")
    for v in blink.data:
        v.co.z = 1.6 + (v.co.z - 1.6) / 16
    joint = rig.pose.bones["Forearm"]
    joint.rotation_mode = 'XYZ'
    for tick, weight in [(0, 0), (6, 1), (12, 0)]:
        joint.rotation_euler.x = weight * pi / 2
        joint.keyframe_insert(data_path="rotation_euler", frame=tick)
        blink.value = weight
        blink.keyframe_insert(data_path="value", frame=tick)
    scene.frame_set(0)
    bpy.ops.wm.save_as_mainfile(filepath=str(folder / "motion.blend"))
    bpy.ops.export_scene.gltf(filepath=asset, export_format='GLB', export_animation_mode='SCENE',
                              export_anim_scene_split_object=False, export_frame_range=True,
                              export_morph_animation=True)
else:
    bpy.ops.import_scene.gltf(filepath=asset, merge_vertices=True)
    if mode == "reopen":
        bpy.ops.wm.save_as_mainfile(filepath=str(folder / "reimport.blend"))

rig, = [obj for obj in scene.objects if obj.type == 'ARMATURE']
assert len([b for b in rig.data.bones if b.parent is None]) == 1
assert scene.objects["Sleeve"].find_armature() == rig
assert "Blink" in scene.objects["Eye"].data.shape_keys.key_blocks
samples = []
for tick in (0, 6, 12):
    scene.frame_set(tick)
    samples.append(dict(tick=tick, sleeveM=extent("Sleeve"), eyeHeightM=extent("Eye")[2]))
(folder / ("motion-" + mode + ".json")).write_text(json.dumps(samples, indent=2))
for row in samples:
    bent = row["tick"] == 6
    expected = (0.06, 0.50, 0.06) if bent else (0.06, 0.06, 0.50)
    assert all(abs(a-b) < 0.0001 for a, b in zip(row["sleeveM"], expected)), row
    assert abs(row["eyeHeightM"] - (0.005 if bent else 0.08)) < 0.0001, row
