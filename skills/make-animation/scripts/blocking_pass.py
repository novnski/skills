"""Render a neutral Blender camera study without saving changes to the scene.

Run with blender -b scene.blend --python blocking_pass.py -- --out NEW_DIR --frames 1,48,96
"""
import argparse
from fractions import Fraction
import json
import sys
from pathlib import Path

import bpy


def options():
    args = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument("--frames", required=True, help="Comma-separated 1-based frame numbers")
    parser.add_argument("--scale", type=int, default=100, help="Resolution percentage, 1-100")
    return parser.parse_args(args)


def camera_at(scene, frame):
    selected = scene.camera
    for marker in sorted(scene.timeline_markers, key=lambda m: m.frame):
        if marker.frame <= frame and marker.camera:
            selected = marker.camera
    return selected


def main():
    if not bpy.app.background:
        raise SystemExit("Use Blender background mode (-b)")
    opt = options()
    if not (1 <= opt.scale <= 100):
        raise SystemExit("scale must be 1-100")
    try:
        frames = [int(x.strip()) for x in opt.frames.split(",")]
    except ValueError as exc:
        raise SystemExit("frames must be comma-separated integers") from exc
    scene = bpy.context.scene
    if not frames or len(set(frames)) != len(frames) or any(f < scene.frame_start or f > scene.frame_end for f in frames):
        raise SystemExit("frames must be unique and inside the scene range")
    if opt.out.exists():
        raise SystemExit("output directory must be new")
    opt.out.mkdir(parents=True)
    scene.render.engine = "BLENDER_WORKBENCH"
    scene.render.resolution_percentage = opt.scale
    scene.render.image_settings.file_format = "PNG"
    scene.render.film_transparent = False
    if hasattr(scene.render, "use_compositing"):
        scene.render.use_compositing = False
    shading = scene.display.shading
    shading.light = "STUDIO"
    shading.color_type = "SINGLE"
    shading.single_color = (0.64, 0.67, 0.69)
    shading.show_shadows = True
    shading.show_cavity = True
    rate = Fraction(scene.render.fps / scene.render.fps_base).limit_denominator(100000)
    receipt = {
        "source": bpy.data.filepath,
        "blender": bpy.app.version_string,
        "frameRange": [scene.frame_start, scene.frame_end],
        "rate": f"{rate.numerator}/{rate.denominator}",
        "resolution": [scene.render.resolution_x, scene.render.resolution_y, opt.scale],
        "objects": {kind: len([o for o in bpy.data.objects if o.type == kind]) for kind in sorted({o.type for o in bpy.data.objects})},
        "actions": len(bpy.data.actions),
        "samples": [],
    }
    for frame in frames:
        scene.frame_set(frame)
        camera = camera_at(scene, frame)
        if camera is None:
            raise SystemExit(f"No camera at frame {frame}")
        scene.camera = camera
        target = opt.out / f"frame_{frame:04d}.png"
        scene.render.filepath = str(target)
        bpy.ops.render.render(write_still=True)
        if not target.is_file() or target.stat().st_size == 0:
            raise SystemExit(f"Missing render at frame {frame}")
        receipt["samples"].append({"frame": frame, "camera": camera.name, "file": target.name})
    (opt.out / "receipt.json").write_text(json.dumps(receipt, indent=2) + "\n")
    print(f"Rendered {len(frames)} neutral frames to {opt.out}")


if __name__ == "__main__":
    main()
