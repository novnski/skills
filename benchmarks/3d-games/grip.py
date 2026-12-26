"""Build a geometric calibration for a pad against two moving handle sizes."""
from pathlib import Path
import math
import sys

import bpy
from mathutils import Euler, Vector

folder = Path(sys.argv[-1])
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'
scene.unit_settings.scale_length = .01
scene.frame_start, scene.frame_end = 1, 13
scene.render.fps = 60


def empty(name):
    bpy.ops.object.empty_add(type='ARROWS')
    obj = bpy.context.object
    obj.name = name
    return obj


for index, diameter in enumerate((32, 48)):
    # Centimetres in the scene. Geometry and independent measured tracks use
    # separate transform hierarchies. The socket follows the rail.
    r = diameter / 20
    suffix = str(diameter)
    pivot = empty("Rail" + suffix)
    bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=r, depth=30, rotation=(math.pi/2, 0, 0))
    bpy.context.object.parent = pivot
    anchor = empty("Seat" + suffix)
    anchor.parent = pivot
    anchor.location.z = r
    for take in ("Pad", "Drift", "Offset", "Sink"):
        point = empty(take + suffix)
        for f in range(1, 14):
            center = Vector((index*48+f*.85, f*.5, 2*math.sin(f*.24)))
            orientation = Euler((.047*f, .103*f, -.16*f))
            if take == "Pad":
                pivot.location, pivot.rotation_euler = center, orientation
                for key in ("location", "rotation_euler"):
                    pivot.keyframe_insert(data_path=key, frame=f)
            clearance = max(0, 4-f, f-10)*.9
            u = .8 if take == "Drift" and f == 7 else .6 if take == "Offset" else 0
            v = -.4 if take == "Sink" and f == 8 else clearance
            point.location = center + orientation.to_matrix() @ Vector((u, 0, r+v))
            point.keyframe_insert(data_path="location", frame=f)
scene.frame_set(4)
bpy.ops.wm.save_as_mainfile(filepath=str(folder / "grip.blend"))
