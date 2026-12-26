"""Report marked contact error in a moving receiver's frame. Run inside Blender."""
import json
import math
import sys
from pathlib import Path

import bpy


def require(ok, message):
    if not ok:
        raise ValueError(message)


def observe(window, scene):
    fields = {"id", "marker", "target", "start", "end", "maxSlipM", "maxOffsetM", "maxGapM"}
    require(set(window) == fields, "Unexpected contact fields")
    require(all(isinstance(window[k], str) and window[k].strip() for k in ("id", "marker", "target")),
            "Supply nonempty contact and object names")
    start, end = window["start"], window["end"]
    require(type(start) is int and type(end) is int and start < end, "Need an inclusive frame interval")
    for k in ("maxSlipM", "maxOffsetM", "maxGapM"):
        value = window[k]
        require(type(value) in (int, float) and math.isfinite(value) and value >= 0, "Invalid " + k)
    objects = bpy.context.view_layer.objects
    marker, target = (objects.get(window[k]) for k in ("marker", "target"))
    require(marker and target and marker != target, "Use different marker and target objects in the active layer")
    scale = scene.unit_settings.scale_length
    rows = []
    for frame in range(start, end+1):
        scene.frame_set(frame)
        require(scene.frame_current == frame, "Frame outside supported range")
        graph = bpy.context.evaluated_depsgraph_get()
        anchor = target.evaluated_get(graph).matrix_world
        delta = marker.evaluated_get(graph).matrix_world.translation - anchor.translation
        axes = [v.normalized() for v in anchor.to_3x3().col]
        x, y, z = axes
        require(max(abs(x.dot(y)), abs(y.dot(z)), abs(z.dot(x))) < 1e-5 and x.cross(y).dot(z) > .99999,
                f"Invalid, mirrored or sheared target axes at {frame}")
        row = [delta.dot(axis)*scale for axis in axes]
        require(all(map(math.isfinite, row)), f"Non-finite contact at {frame}")
        rows.append([frame, *row])
    u0, v0 = rows[0][1:3]
    measures = {
        "slip": [math.hypot(u-u0, v-v0) for _, u, v, _ in rows],
        "offset": [math.hypot(u, v) for _, u, v, _ in rows],
        "gap": [gap for _, _, _, gap in rows],
    }
    peaks = {}
    for key, values in measures.items():
        at = max(range(len(rows)), key=lambda i: abs(values[i]))
        limit = window["max" + key.title() + "M"]
        peaks[key] = {"frame": rows[at][0], "metres": values[at], "limit": limit,
                      "pass": abs(values[at]) <= limit}
    return {"window": window, "samples": rows, "peaks": peaks, "pass": all(v["pass"] for v in peaks.values())}


def main():
    source, output = sys.argv[sys.argv.index("--")+1:]
    plan = json.loads(Path(source).read_text(encoding="utf-8"))
    require(set(plan) == {"windows"} and isinstance(plan["windows"], list) and plan["windows"],
            "Supply a nonempty windows array")
    scene = bpy.context.scene
    scale = scene.unit_settings.scale_length
    require(scene.unit_settings.system != 'NONE' and math.isfinite(scale) and scale > 0, "Confirm units")
    frame, subframe = scene.frame_current, scene.frame_subframe
    records = {}
    try:
        for window in plan["windows"]:
            record = observe(window, scene)
            require(window["id"] not in records, "Duplicate contact ID")
            records[window["id"]] = record
    finally:
        scene.frame_set(frame, subframe=subframe)
    passed = all(v["pass"] for v in records.values())
    result = {"pass": passed, "metresPerUnit": scale, "version": bpy.app.version_string,
              "fps": scene.render.fps / scene.render.fps_base, "contacts": records}
    with Path(output).open("x", encoding="utf-8") as file:
        json.dump(result, file, indent=2, allow_nan=False)
    if not passed:
        raise ValueError("Contact outside tolerance. Inspect the saved peaks.")


main()
