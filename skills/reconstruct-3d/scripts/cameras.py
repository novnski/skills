"""Validate sparse pinhole observations in a new Blender or Angelo camera scene."""
import json
import math
import os
import sys
from pathlib import Path

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Matrix, Vector


def require(test, reason):
    if not test:
        raise ValueError(reason)


def scalar(x):
    require(type(x) in (float, int) and math.isfinite(x), "Expected a finite number")
    return x


def values(row, size):
    require(isinstance(row, list) and len(row) == size, "Wrong vector length")
    return [scalar(v) for v in row]


def pose(rows, scale):
    require(isinstance(rows, list) and len(rows) == 3, "Expected a 3 by 4 world-to-camera matrix")
    rows = [values(r, 4) for r in rows]
    rotation = Matrix([r[:3] for r in rows])
    gram = rotation.transposed() @ rotation
    error = max(abs(gram[i][j] - int(i == j)) for i in range(3) for j in range(3))
    require(error < 1e-4 and abs(rotation.determinant()-1) < 1e-4, "Expected a proper rotation")
    # Scale translation and landmarks together. Convert camera axes once.
    view = rotation.to_4x4()
    view.translation = Vector([r[3]*scale for r in rows])
    return view.inverted() @ Matrix.Diagonal((1, -1, -1, 1))


def main():
    require(bpy.app.background and not bpy.data.filepath, "Start a fresh background process without a project")
    source, dest = map(Path, sys.argv[sys.argv.index("--")+1:])
    require(dest.suffix == ".blend" and not os.path.lexists(dest), "Choose a new .blend output")
    spec = json.loads(source.read_text(encoding="utf8"))
    width, height = values(spec["size"], 2)
    require(all(type(v) is int and 4 <= v <= 65536 for v in (width,height)), "Invalid pixel dimensions")
    tolerance = scalar(spec["tolerancePx"])
    metric = spec["metresPerUnit"] is not None
    scale = scalar(spec["metresPerUnit"]) if metric else 1.0
    require(scale > 0 and tolerance > 0, "Scale and pixel tolerance must be positive")
    require(spec["points"] and spec["cameras"], "Need landmarks and cameras")
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.resolution_x = width
    scene.render.resolution_y = height
    scene.render.resolution_percentage = 100
    scene.render.pixel_aspect_x = scene.render.pixel_aspect_y = 1.0
    scene.unit_settings.system = "METRIC" if metric else "NONE"
    scene.unit_settings.scale_length = 1.0
    scene["metres_per_source_unit"] = scale if metric else "unknown"
    points = {key:Vector(values(xyz,3))*scale for key,xyz in spec["points"].items()}
    cloud = bpy.data.meshes.new("Landmarks")
    cloud.from_pydata(list(points.values()), [], [])
    markers = bpy.data.objects.new("Landmarks", cloud)
    markers["point_ids_json"] = json.dumps(list(points))
    scene.collection.objects.link(markers)
    for record in spec["cameras"]:
        name = record["name"]
        require(isinstance(name, str) and name.strip() and len(name.encode()) <= 63
                and name not in scene.objects, "Use distinct short camera names")
        camera = bpy.data.cameras.new(name)
        camera.sensor_fit = "HORIZONTAL"
        camera.sensor_width = 36
        focal = scalar(record["f"])
        require(focal > 0, "Expected a positive focal length in pixels")
        camera.lens = focal * camera.sensor_width / width
        camera.shift_x = (width/2 - scalar(record["cx"])) / width
        camera.shift_y = (scalar(record["cy"]) - height/2) / width
        require(abs(camera.lens * width / camera.sensor_width - focal) < 0.001, "Unsupported focal length")
        obj = bpy.data.objects.new(name, camera)
        scene.collection.objects.link(obj)
        obj.matrix_world = pose(record["worldToCamera"], scale)
        if not scene.camera:
            scene.camera = obj
        bpy.context.view_layer.update()
        errors = {}
        for label, observed in record["observations"].items():
            u,v = values(observed, 2)
            require(0 <= u < width and 0 <= v < height, "Observation outside frame")
            ndc = world_to_camera_view(scene, obj, points[label])
            require(camera.clip_start <= ndc.z <= camera.clip_end, f"{name}/{label} behind eye or clipped")
            error = math.hypot(ndc.x*width-u, (1-ndc.y)*height-v)
            require(error <= tolerance, f"{name}/{label} misses by {error:.4f} px")
            errors[label] = error
        require(errors, "Each camera needs at least one observed landmark")
        obj["max_error_px"] = max(errors.values())
        print(json.dumps({"camera":name, "residualsPx":errors}, allow_nan=False))
    require("FINISHED" in bpy.ops.wm.save_as_mainfile(filepath=str(dest.resolve())), "Save failed")


if __name__ == "__main__":
    main()
