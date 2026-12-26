"""Measure the distance from a named origin to an evaluated mesh in Blender."""
import json
import math
import sys
from pathlib import Path

import bpy
from mathutils.bvhtree import BVHTree


def measure(scene, marker, surface, frame, scale):
    scene.frame_set(frame)
    if scene.frame_current != frame:
        raise ValueError(f"Frame {frame} outside supported range")
    graph = bpy.context.evaluated_depsgraph_get()
    point = marker.evaluated_get(graph).matrix_world.translation.copy()
    obj = surface.evaluated_get(graph)
    mesh = obj.to_mesh()
    try:
        mesh.calc_loop_triangles()
        triangles = [tuple(face.vertices) for face in mesh.loop_triangles]
        if not triangles:
            raise ValueError(f"No triangles at frame {frame}")
        # World coordinates keep distances correct with non-uniform or parent scale.
        vertices = [obj.matrix_world @ vertex.co for vertex in mesh.vertices]
        tree = BVHTree.FromPolygons(vertices, triangles, all_triangles=True)
        hit, _, _, distance = tree.find_nearest(point)
        if hit is None or not math.isfinite(distance):
            raise ValueError(f"No finite nearest point at frame {frame}")
        return dict(frame=frame, markerM=list(point * scale), nearestM=list(hit * scale),
                    gapM=distance * scale, triangles=len(triangles))
    finally:
        obj.to_mesh_clear()


def main():
    source, output = sys.argv[sys.argv.index("--") + 1:]
    spec = json.loads(Path(source).read_text(encoding="utf-8"))
    if set(spec) != {"marker", "surface", "frames", "maxGapM"}:
        raise ValueError("Expected marker, surface, frames and maxGapM")
    frames, limit = spec["frames"], spec["maxGapM"]
    if not isinstance(frames, list) or not frames or any(type(f) is not int for f in frames):
        raise ValueError("Provide a nonempty array of integer frames")
    if type(limit) not in (float, int) or not math.isfinite(limit) or limit < 0:
        raise ValueError("maxGapM must be finite and nonnegative")
    scene = bpy.context.scene
    scale = scene.unit_settings.scale_length
    if scene.unit_settings.system == 'NONE' or not math.isfinite(scale) or scale <= 0:
        raise ValueError("Set scene units and confirm the physical scale first")
    layer = bpy.context.view_layer
    marker, surface = (layer.objects.get(spec[k]) for k in ("marker", "surface"))
    if marker is None or surface is None or surface.type != 'MESH' or surface == marker:
        raise ValueError("Name a marker and a distinct mesh in the active view layer")
    frame, subframe = scene.frame_current, scene.frame_subframe
    try:
        samples = [measure(scene, marker, surface, f, scale) for f in frames]
    finally:
        scene.frame_set(frame, subframe=subframe)
    passed = all(row["gapM"] <= limit for row in samples)
    report = {"pass": passed, "spec": spec, "metresPerUnit": scale,
              "version": bpy.app.version_string, "samples": samples}
    with Path(output).open("x", encoding="utf-8") as file:
        json.dump(report, file, indent=2, allow_nan=False)
    if not passed:
        raise ValueError("Contact tolerance exceeded. See the saved report.")


main()
