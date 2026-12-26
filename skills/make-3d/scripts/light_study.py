"""One background Cycles render, with and without its diffuse indirect contribution."""
import argparse
import hashlib
import json
import sys
from pathlib import Path

import bpy
import numpy as np


PASSES = {"full": "Image", "weight": "Diffuse Color",
          "direct": "Diffuse Direct", "indirect": "Diffuse Indirect"}
PREVIEWS = ("full", "diffuse-direct", "diffuse-indirect", "without-diffuse-indirect")


def digest(path):
    sha = hashlib.sha256()
    with path.open("rb") as stream:
        for block in iter(lambda: stream.read(1024 * 1024), b""):
            sha.update(block)
    return sha.hexdigest()


def enable_passes(scene, layer, folder):
    """Replace the compositor only in this disposable process. No project file outputs."""
    layer.use_pass_combined = True
    layer.use_pass_diffuse_direct = True
    layer.use_pass_diffuse_indirect = True
    layer.use_pass_diffuse_color = True
    tree = bpy.data.node_groups.new("Light study", "CompositorNodeTree")
    scene.compositor_effects.clear()
    scene.compositor_effects.new("Diagnostics").node_group = tree
    source = tree.nodes.new("CompositorNodeRLayers")
    source.scene, source.layer = scene, layer.name
    tree.interface.new_socket(name="Image", in_out="OUTPUT", socket_type="NodeSocketColor")
    tree.links.new(source.outputs["Image"], tree.nodes.new("NodeGroupOutput").inputs[0])
    files = tree.nodes.new("CompositorNodeOutputFile")
    files.directory = str(folder)
    files.file_name = "raw-"
    files.format.media_type = 'IMAGE'
    files.format.file_format = 'OPEN_EXR'
    files.format.color_mode = 'RGBA'
    files.format.color_depth = '32'
    files.save_as_render = False
    for stem, name in PASSES.items():
        files.file_output_items.new('RGBA', stem)
        tree.links.new(source.outputs[name], files.inputs[stem])


def read_pixels(path):
    im = bpy.data.images.load(str(path), check_existing=False)
    try:
        width, height = im.size
        if width * height == 0 or im.channels != 4 or not im.is_float:
            raise ValueError(f"Expected a floating-point RGBA file for {path.name}")
        rgba = np.empty(width * height * 4, dtype=np.float32)
        im.pixels.foreach_get(rgba)
        if not np.isfinite(rgba).all():
            raise ValueError(f"Non-finite values in {path.name}")
        return rgba.reshape(height, width, 4)
    finally:
        bpy.data.images.remove(im)


def inspect(scene, folder):
    combined = read_pixels(folder / "raw-full.exr")
    height, width, _ = combined.shape
    preview = bpy.data.images.new("Preview", width, height, alpha=True, float_buffer=True)
    preview.alpha_mode = 'PREMUL'

    def rgb(stem):
        data = read_pixels(folder / f"raw-{stem}.exr")
        if data.shape != combined.shape:
            raise ValueError(f"Inconsistent dimensions in {stem}")
        return data[:, :, :3]

    def save(stem, pixels):
        if not np.isfinite(pixels).all():
            raise ValueError(f"Invalid result in {stem}")
        preview.pixels.foreach_set(pixels.ravel())
        preview.save_render(str(folder / f"{stem}.png"), scene=scene)

    # Cycles stores diffuse BSDF weights separately. Keep all arithmetic scene-linear.
    save("full", combined)
    weight = rgb("weight")
    contribution = combined.copy()
    contribution[:, :, :3] = rgb("direct") * weight
    save("diffuse-direct", contribution)
    contribution[:, :, :3] = rgb("indirect") * weight
    save("diffuse-indirect", contribution)
    combined[:, :, :3] -= contribution[:, :, :3]
    save("without-diffuse-indirect", combined)
    return {"size": [width, height], "peakAbsDiffuseIndirect": float(np.max(np.abs(contribution[:, :, :3])))}


def main():
    if not bpy.app.background or not bpy.data.filepath or "--" not in sys.argv:
        raise RuntimeError("Use a saved .blend in a fresh background process")
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("output", type=Path)
    cli.add_argument("--camera")
    cli.add_argument("--frame", type=int)
    cli.add_argument("--percent", type=int, default=50)
    cli.add_argument("--samples", type=int, default=32)
    cli.add_argument("--device", default="CPU")
    args = cli.parse_args(sys.argv[sys.argv.index("--") + 1:])
    scene = bpy.context.scene
    render = scene.render
    layer = bpy.context.view_layer
    if not hasattr(scene, "compositor_effects") or render.engine != 'CYCLES':
        cli.error("Requires a Cycles scene and the Blender 5.3 compositor API")
    if render.use_multiview or render.use_border or not layer.use:
        cli.error("Use an enabled view layer, single view and full frame")
    if args.frame is not None:
        scene.frame_set(args.frame)
        if scene.frame_current != args.frame:
            cli.error("Frame outside the supported range")
    camera = scene.objects.get(args.camera) if args.camera else scene.camera
    if camera is None or camera.type != 'CAMERA':
        cli.error("Expected a camera in the scene")
    if not 1 <= args.percent <= 100 or args.samples <= 0:
        cli.error("Use 1–100 percent and a positive sample count")
    scene.camera = camera
    camera.data.dof.use_dof = False
    scene.cycles.device = 'CPU'
    devices = ["CPU"]
    if args.device != "CPU":
        prefs = bpy.context.preferences.addons["cycles"].preferences
        prefs.compute_device_type = args.device
        devices = []
        for device in prefs.get_devices_for_type(args.device):
            device.use = device.type == args.device
            if device.use:
                devices.append(device.name)
        if not devices:
            cli.error("Requested Cycles device unavailable")
        scene.cycles.device = 'GPU'
    scene.cycles.use_denoising = False
    scene.cycles.use_adaptive_sampling = False
    scene.cycles.samples = args.samples
    if scene.cycles.samples != args.samples:
        cli.error("Sample count outside the supported range")
    layer.samples = 0
    render.resolution_percentage = args.percent
    render.use_motion_blur = render.use_sequencer = False
    render.use_compositing = True
    render.compositor_device = 'CPU'
    render.compositor_precision = 'FULL'
    render.image_settings.file_format = 'PNG'
    render.image_settings.color_mode = 'RGBA'
    render.image_settings.color_depth = '16'
    render.image_settings.color_management = 'FOLLOW_SCENE'
    render.dither_intensity = 0
    folder = args.output.resolve()
    folder.mkdir(parents=True, exist_ok=False)
    enable_passes(scene, layer, folder)
    source = Path(bpy.data.filepath)
    view = scene.view_settings
    cam = camera.evaluated_get(bpy.context.evaluated_depsgraph_get())
    record = dict(role="offline diffuse contribution study", source=source.name,
                  sourceSHA256=digest(source), scene=scene.name,
                  engine=render.engine, version=bpy.app.version_string, requestedDevice=args.device,
                  enabledDevices=devices, samples=scene.cycles.samples, layer=layer.name,
                  maxBounces=scene.cycles.max_bounces, diffuseBounces=scene.cycles.diffuse_bounces,
                  frame=scene.frame_current, subframe=scene.frame_subframe, camera=camera.name,
                  worldMatrix=[list(row) for row in cam.matrix_world],
                  projection=cam.data.type, lensMM=cam.data.lens, exposureEV=view.exposure,
                  sensorMM=[cam.data.sensor_width, cam.data.sensor_height], fit=cam.data.sensor_fit,
                  shift=[cam.data.shift_x, cam.data.shift_y], orthoScale=cam.data.ortho_scale,
                  clip=[cam.data.clip_start, cam.data.clip_end],
                  pixelAspect=[render.pixel_aspect_x, render.pixel_aspect_y],
                  display=scene.display_settings.display_device, transform=view.view_transform,
                  look=view.look, gamma=view.gamma, seed=scene.cycles.seed,
                  animatedSeed=scene.cycles.use_animated_seed)
    if 'FINISHED' not in bpy.ops.render.render(layer=layer.name):
        raise RuntimeError("Render did not finish")
    if scene.camera != camera or scene.frame_current != record["frame"] or view.exposure != record["exposureEV"]:
        raise RuntimeError("Camera, frame or exposure changed during the render")
    record.update(inspect(scene, folder))
    outputs = [f"raw-{k}.exr" for k in PASSES] + [f"{k}.png" for k in PREVIEWS]
    record["files"] = {name: digest(folder / name) for name in outputs}
    (folder / "study.json").write_text(json.dumps(record, indent=2, allow_nan=False), encoding="utf-8")
    print("Light study written to", folder)


main()
