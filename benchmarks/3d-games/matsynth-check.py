"""Observe three standard Matsynth PNG bakes. Runs no generator. Requires NumPy and Pillow."""
import argparse
import hashlib
import json
import math
from pathlib import Path
import sys

import numpy as np
from PIL import Image


FORMATS = {"diff": (8, 2), "nor_gl": (8, 2), "rough": (8, 0), "disp": (16, 0)}


def require(ok, message):
    if not ok:
        raise ValueError(message)


def load(folder, side, measure=False):
    files, images = {}, {}
    stem = None
    for key, (bits, color) in FORMATS.items():
        matches = list(folder.glob(f"*_{key}_{side // 1024}k.png"))
        require(len(matches) == 1, f"{folder.name} needs exactly one {key} PNG")
        path = matches[0]
        name = path.name.removesuffix(f"_{key}_{side // 1024}k.png")
        require(name and (stem is None or name == stem), "Inconsistent map stems")
        stem = name
        with path.open("rb") as source:
            header = source.read(26)
            require(header[:8] == b"\x89PNG\r\n\x1a\n" and header[12:16] == b"IHDR"
                    and header[24:26] == bytes((bits, color)), f"Unexpected PNG encoding for {key}")
            source.seek(0)
            digest = hashlib.sha256()
            for block in iter(lambda: source.read(1024 * 1024), b""):
                digest.update(block)
        files[key] = {"name": path.name, "sha256": digest.hexdigest(), "bytes": path.stat().st_size}
        with Image.open(path) as image:
            require(image.size == (side, side), f"Wrong dimensions for {key}")
            if measure:
                images[key] = np.asarray(image, dtype=np.float32) / ((1 << bits) - 1)
            else:
                image.verify()
    return files, images


def wrap_ratio(rows):
    wrap = float(np.abs(rows[0] - rows[-1]).mean())
    # Bound temporary memory for a 4096-square RGB image.
    total = sum(float(np.abs(np.diff(rows[i:i + 129], axis=0)).sum(dtype=np.float64))
                for i in range(0, len(rows) - 1, 128))
    mean = total / (rows.size - rows[0].size)
    require(mean > 0, "Cannot score a constant axis")
    return wrap / mean


def orientation(height, normal, metres):
    side = len(height)
    idx = np.arange(0, side, max(1, side // 1024))
    grid = np.ix_(idx, idx)
    actual = normal[grid] * 2 - 1
    length = np.linalg.norm(actual, axis=2)
    require(float(np.max(abs(length - 1))) < .01, "Expected unit tangent normals")
    left, right = (idx - 1) % side, (idx + 1) % side
    dx = (height[np.ix_(idx, right)] - height[np.ix_(idx, left)]) * (.5 * side / metres)
    dy = (height[np.ix_(left, idx)] - height[np.ix_(right, idx)]) * (.5 * side / metres)
    z = actual[:, :, 2]
    keep = (z > .4) & (dx * dx + dy * dy > 1)
    require(keep.any(), "Insufficient relief for an orientation check")
    # Fit the span from X alone so the held-out Y convention can be checked independently.
    variance = np.square(dx[keep]).sum(dtype=np.float64)
    require(variance > 0, "Need horizontal relief to fit the span")
    span = -float((actual[:, :, 0][keep] * dx[keep] / z[keep]).sum(dtype=np.float64)) / variance
    require(math.isfinite(span) and span > 0, "Invalid height scale or inverted X")

    def angle(sign):
        expected = np.dstack((-span * dx, -sign * span * dy, np.ones_like(dx)))
        cosine = (expected * actual).sum(axis=2) / (np.linalg.norm(expected, axis=2) * length)
        return float(np.degrees(np.arccos(np.clip(cosine, -1, 1))).mean())

    return {"estimatedSpanM": span, "samples": int(z.size),
            "positiveYDegrees": angle(1), "negativeYDegrees": angle(-1)}


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    for name in ("first", "repeat", "variant", "report"):
        cli.add_argument(name, type=Path)
    cli.add_argument("--metres", type=float, required=True)
    cli.add_argument("--size", type=int, choices=(1024, 2048, 4096), required=True)
    args = cli.parse_args()
    require(math.isfinite(args.metres) and args.metres > 0, "Specify a positive tile width in metres")
    require(len({path.resolve() for path in (args.first, args.repeat, args.variant)}) == 3,
            "Use separate directories for the three runs")
    require(not args.report.exists(), "Use a fresh report path")
    files, images = load(args.first, args.size, True)
    repeat, _ = load(args.repeat, args.size)
    variant, _ = load(args.variant, args.size)
    issues, ratios = [], {}
    for key, image in images.items():
        require(files[key]["name"] == repeat[key]["name"] == variant[key]["name"], "Mixed material stems")
        if files[key]["sha256"] != repeat[key]["sha256"]:
            issues.append(f"{key} changed on repeat")
        if files[key]["sha256"] == variant[key]["sha256"]:
            issues.append(f"{key} unchanged in variant")
        ratios[key] = {"x": wrap_ratio(image.swapaxes(0, 1)), "y": wrap_ratio(image)}
        if max(ratios[key].values()) > 2.5:
            issues.append(f"Inspect the {key} wrap")
    check = orientation(images["disp"], images["nor_gl"], args.metres)
    if check["positiveYDegrees"] >= min(1., check["negativeYDegrees"]):
        issues.append("Height and +Y normals disagree")
    report = {"pass": not issues, "issues": issues, "side": args.size, "widthM": args.metres,
              "first": files, "repeat": repeat, "variant": variant, "wrap": ratios, "normal": check}
    with args.report.open("x", encoding="utf-8") as output:
        json.dump(report, output, allow_nan=False, indent=2)
    print("Review required" if issues else "Fixture passed", args.report.name, *issues)
    return 1 if issues else 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except (OSError, ValueError, SyntaxError) as error:
        print("Unverified", error, file=sys.stderr)
        sys.exit(2)
