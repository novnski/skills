"""Inspect a conventional Blender skin and expected expression samples without saving the source."""
import json
import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector


def require(ok, message):
    if not ok:
        raise ValueError(message)


def name(v):
    return isinstance(v, str) and bool(v.strip())


def number(v):
    return type(v) in (float, int) and math.isfinite(v)


def skin(mesh, rig, deform, plan):
    mods = [m for m in mesh.modifiers if m.type == 'ARMATURE' and (m.show_viewport or m.show_render)]
    require(len(mods) == 1 and mods[0].show_viewport and mods[0].show_render
            and mods[0].object == rig and mods[0].use_vertex_groups,
            f"{mesh.name} needs one matching armature and vertex groups in viewport and render")
    require(not mods[0].use_bone_envelopes and not mods[0].vertex_group,
            f"{mesh.name} uses envelopes or masked deformation")
    allowed = {g.index for g in mesh.vertex_groups if g.name in deform}
    vertices = mesh.data.vertices
    require(len(vertices), "Empty skin")
    issues = {"unweighted": 0, "unnormalized": 0, "overBudget": 0}
    examples = []
    peak = 0
    for vertex in vertices:
        assigned = [g.weight for g in vertex.groups if g.group in allowed]
        require(all(number(w) and w >= 0 for w in assigned), f"Invalid weight on vertex {vertex.index}")
        weights = [w for w in assigned if w > 0]
        peak = max(peak, len(weights))
        reasons = []
        if not weights:
            reasons.append("unweighted")
        elif abs(sum(weights) - 1) > plan["weightTolerance"]:
            reasons.append("unnormalized")
        if len(weights) > plan["maxInfluences"]:
            reasons.append("overBudget")
        for reason in reasons:
            issues[reason] += 1
        if reasons and len(examples) < 12:
            examples.append({"vertex": vertex.index, "reasons": reasons})
    return dict(vertices=len(vertices), peakInfluences=peak, issues=issues, examples=examples)


def expressions(scene, spec, obj, scale):
    require(set(spec) == {"mesh", "key", "samples", "tolerance"} and name(spec["key"]),
            "Expected mesh, key, samples and tolerance")
    require(number(spec["tolerance"]) and spec["tolerance"] >= 0, "Invalid morph tolerance")
    samples = spec["samples"]
    require(isinstance(samples, list) and samples, "Supply frame/value observations")
    results = []
    for frame, expected in samples:
        require(type(frame) is int and number(expected), "Invalid frame or morph value")
        scene.frame_set(frame)
        require(scene.frame_current == frame, "Frame outside supported range")
        ev = obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
        keys = obj.data.shape_keys
        require(keys and keys.use_relative and spec["key"] in keys.key_blocks,
                f"Missing relative shape {spec['key']} on {obj.name}")
        shape = keys.key_blocks[spec["key"]]
        value = shape.value
        require(math.isfinite(value) and len(ev.data.vertices), "Invalid morph or empty evaluated mesh")
        corners = [ev.matrix_world @ Vector(p) for p in ev.bound_box]
        bounds = [[min(a)*scale, max(a)*scale] for a in zip(*corners)]
        results.append(dict(frame=frame, value=value, expected=expected, muted=shape.mute,
                            boundsM=bounds, matches=not shape.mute and abs(value-expected) <= spec["tolerance"]))
    return results


def main():
    config, dest = sys.argv[sys.argv.index("--") + 1:]
    plan = json.loads(Path(config).read_text(encoding="utf-8"))
    required = {"armature", "bones", "meshes", "maxInfluences", "weightTolerance"}
    require(required <= set(plan) <= required | {"root", "morphs"}, "Check plan fields")
    require(name(plan["armature"]) and ("root" not in plan or name(plan["root"])), "Invalid rig name")
    for field in ("bones", "meshes"):
        names = plan[field]
        require(isinstance(names, list) and names and all(map(name, names)) and len(set(names)) == len(names),
                f"Name unique {field}")
    require(type(plan["maxInfluences"]) is int and plan["maxInfluences"] >= 1, "Invalid influence limit")
    require(number(plan["weightTolerance"]) and 0 <= plan["weightTolerance"] < 1, "Invalid weight tolerance")
    morphs = plan.get("morphs", [])
    require(isinstance(morphs, list), "Invalid morph list")
    scene = bpy.context.scene
    scale = scene.unit_settings.scale_length
    require(scene.unit_settings.system != 'NONE' and number(scale) and scale > 0, "Confirm physical units")
    objects = bpy.context.view_layer.objects
    rig = objects.get(plan["armature"])
    require(rig and rig.type == 'ARMATURE', "Armature absent from active view layer")
    roots = [b.name for b in rig.data.bones if not b.parent]
    deform = {b.name for b in rig.data.bones if b.use_deform}
    errors = []
    if "root" in plan and roots != [plan["root"]]:
        errors.append("Root hierarchy mismatch")
    errors.extend("Missing deform bone " + b for b in plan["bones"] if b not in deform)
    skins, tracks = {}, []
    for key in plan["meshes"]:
        obj = objects.get(key)
        require(obj and obj.type == 'MESH', f"Missing mesh {key}")
        skins[key] = skin(obj, rig, deform, plan)
        if any(skins[key]["issues"].values()):
            errors.append("Skin weights on " + key)
    frame, fraction = scene.frame_current, scene.frame_subframe
    try:
        for spec in morphs:
            obj = objects.get(spec["mesh"])
            require(obj and obj.type == 'MESH', "Missing expression mesh")
            result = expressions(scene, spec, obj, scale)
            tracks.append(dict(mesh=obj.name, key=spec["key"], samples=result))
            if not all(s["matches"] for s in result):
                errors.append("Unexpected morph value on " + obj.name + "/" + spec["key"])
    finally:
        scene.frame_set(frame, subframe=fraction)
    report = {"pass": not errors, "plan": plan, "version": bpy.app.version_string, "roots": roots,
              "skins": skins, "tracks": tracks, "issues": errors}
    with Path(dest).open("x", encoding="utf-8") as out:
        json.dump(report, out, indent=2, allow_nan=False)
    if errors:
        raise ValueError("Character check failed. See the saved report.")


main()
