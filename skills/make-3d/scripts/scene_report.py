"""Inspect the active view layer at the saved frame, without saving the project."""
import collections
import json
import sys
from pathlib import Path

import bpy


def inspect(obj, graph, factor):
    evaluated = obj.evaluated_get(graph)
    matrix = evaluated.matrix_world
    record = {"name": obj.name, "type": obj.type,
              "location": list(matrix.translation * factor),
              "mirrored": matrix.to_3x3().determinant() < 0}
    if obj.type == "CAMERA":
        record.update(lensMm=evaluated.data.lens, shift=list((evaluated.data.shift_x, evaluated.data.shift_y)))
    if obj.type != "MESH":
        return record
    mesh = evaluated.to_mesh()
    try:
        mesh.calc_loop_triangles()
        incidence = collections.Counter(loop.edge_index for loop in mesh.loops)
        record.update(vertices=len(mesh.vertices), triangles=len(mesh.loop_triangles),
                      edges=len(mesh.edges), looseEdges=len(mesh.edges)-len(incidence),
                      boundaryEdges=sum(n == 1 for n in incidence.values()),
                      nonManifoldEdges=sum(n > 2 for n in incidence.values()),
                      uvLayers=[uv.name for uv in mesh.uv_layers],
                      materials=[slot.name if slot else None for slot in mesh.materials])
        if mesh.vertices:
            low, high = [float("inf")]*3, [-float("inf")]*3
            for vertex in mesh.vertices:
                for i, v in enumerate((matrix @ vertex.co) * factor):
                    low[i], high[i] = min(low[i], v), max(high[i], v)
            record.update(min=low, max=high)
    finally:
        evaluated.to_mesh_clear()
    return record


def main():
    if not bpy.app.background or not bpy.data.filepath:
        raise ValueError("Load a saved scene in background mode")
    target, = sys.argv[sys.argv.index("--")+1:]
    scene = bpy.context.scene
    graph = bpy.context.evaluated_depsgraph_get()
    metric = scene.unit_settings.system != "NONE"
    factor = scene.unit_settings.scale_length if metric else 1.0
    report = {"version": bpy.app.version_string, "frame": scene.frame_current,
              "unit": "m" if metric else "scene", "viewLayer": bpy.context.view_layer.name,
              "objects": [inspect(obj, graph, factor) for obj in bpy.context.view_layer.objects]}
    content = json.dumps(report, allow_nan=False, indent=2)
    with Path(target).open("x", encoding="utf8") as out:
        out.write(content + "\n")


if __name__ == "__main__":
    main()
