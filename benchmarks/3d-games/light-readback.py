"""Decode both runs in a new process. Check the actual displayed PNG against a second render."""
import sys
from pathlib import Path

import bpy
import numpy as np

root = Path(sys.argv[-1])


def load(name):
    image = bpy.data.images.load(str(root / name))
    try:
        assert image.size[:] == (640, 400) and image.channels == 4
        rgba = np.empty(640*400*4, dtype=np.float32)
        image.pixels.foreach_get(rgba)
        assert np.isfinite(rgba).all()
        return rgba.reshape(400, 640, 4)
    finally:
        bpy.data.images.remove(image)


for run in ("indirect-on", "indirect-off"):
    full = load(f"{run}/raw-full.exr")
    direct = load(f"{run}/raw-direct.exr")
    direct[:, :, :3] *= load(f"{run}/raw-weight.exr")[:, :, :3]
    direct[:, :, 3] = 1
    full.tofile(root / run / "full.f32")
    direct.tofile(root / run / "direct.f32")

# This diffuse-only scene contains no glossy, transmission or volume terms.
# The sky itself is still present in both images. Compare decoded PNG values.
error = np.abs(load("indirect-on/without-diffuse-indirect.png") - load("indirect-off/full.png"))
print("Mean absolute image error", float(error.mean()))
assert error.mean() < .001
