#!/usr/bin/env python3
"""Build an offline comparison from real PNG render passes. Python 3.9+."""
import argparse
import base64
import hashlib
import html
import json
import math
import struct
from pathlib import Path

PASSES = ("base", "element", "response", "final")
LABELS = {
    "base": "Base or source",
    "element": "Effect or matte",
    "response": "Environment response",
    "final": "Final frame",
}
PNG = b"\x89PNG\r\n\x1a\n"


def png_info(path):
    data = path.read_bytes()
    if len(data) < 45 or data[:8] != PNG or data[12:16] != b"IHDR" or b"IEND" not in data[-20:]:
        raise ValueError("Invalid or incomplete PNG: " + str(path))
    width, height = struct.unpack(">II", data[16:24])
    if not width or not height:
        raise ValueError("Zero-sized PNG: " + str(path))
    return data, width, height


def inside(folder, value):
    if not isinstance(value, str) or not value or Path(value).is_absolute():
        raise ValueError("Pass paths must be nonempty relative PNG names")
    path = (folder / value).resolve()
    if not path.is_relative_to(folder) or path.suffix.lower() != ".png" or not path.is_file():
        raise ValueError("Pass path must name an existing PNG inside the manifest folder: " + value)
    return path


def match_conditions(frame):
    conditions = frame.get("conditions")
    if not isinstance(conditions, dict) or not all(k in frame and k in conditions for k in PASSES):
        raise ValueError("Every pass and its capture conditions are required in matched mode")
    reference = None
    for key in PASSES:
        record = conditions[key]
        if not isinstance(record, dict):
            raise ValueError("Invalid capture conditions for " + key)
        camera, crop = record.get("camera"), record.get("crop")
        if not isinstance(camera, str) or not camera.strip() or not isinstance(crop, list) or len(crop) != 4:
            raise ValueError("Expected camera pose ID and crop [x, y, width, height]")
        values = [record.get("ms"), record.get("exposure"), *crop]
        if not all(type(v) in (int, float) and math.isfinite(v) for v in values) or min(crop[2:]) <= 0:
            raise ValueError("Invalid time, exposure or crop")
        if reference is not None and reference != (camera, values):
            raise ValueError("Unmatched camera, crop, time or exposure in " + key)
        reference = (camera, values)
    return conditions["base"]


def build(manifest_path, output_dir):
    manifest_path = manifest_path.resolve()
    folder = manifest_path.parent
    document = json.loads(manifest_path.read_text(encoding="utf-8"))
    if not isinstance(document, dict) or not isinstance(document.get("frames"), list) or not document["frames"]:
        raise ValueError("Manifest needs a nonempty frames list")
    title = str(document.get("title", "Render pass review"))
    matched = document.get("matched", False)
    if type(matched) is not bool:
        raise ValueError("matched must be boolean")
    rows, receipt = [], []
    expected_size = None
    for index, frame in enumerate(document["frames"]):
        if not isinstance(frame, dict) or "final" not in frame:
            raise ValueError("Every frame needs a final PNG")
        position = frame.get("frame", frame.get("time", index))
        conditions = match_conditions(frame) if matched else None
        cell, files = {}, {}
        for key in PASSES:
            if key not in frame:
                continue
            source = inside(folder, frame[key])
            data, width, height = png_info(source)
            size = (width, height)
            if expected_size is None:
                expected_size = size
            if size != expected_size:
                raise ValueError("Pass dimensions differ at frame " + str(position))
            files[key] = {
                "name": str(source.relative_to(folder)),
                "sha256": hashlib.sha256(data).hexdigest(),
                "bytes": len(data),
                "width": width,
                "height": height,
            }
            cell[key] = "data:image/png;base64," + base64.b64encode(data).decode("ascii")
        rows.append((position, cell))
        entry = {"frame": position, "passes": files}
        if matched:
            entry["matchedConditions"] = conditions
            entry["identicalPasses"] = [[a, b] for a in PASSES for b in PASSES
                                        if a < b and files[a]["sha256"] == files[b]["sha256"]]
        receipt.append(entry)
    if output_dir.exists():
        raise ValueError("Output directory already exists: " + str(output_dir))
    output_dir.mkdir(parents=True)
    cards = []
    for position, cell in rows:
        items = []
        for key in PASSES:
            if key in cell:
                items.append('<figure><img loading="lazy" src="' + cell[key] + '" alt="' + html.escape(LABELS[key], quote=True) + '"><figcaption>' + html.escape(LABELS[key]) + '</figcaption></figure>')
            else:
                items.append('<div class="empty">' + html.escape(LABELS[key]) + '<br>not supplied</div>')
        cards.append('<section><h2>Frame ' + html.escape(str(position)) + '</h2><div class="grid">' + "".join(items) + '</div></section>')
    page = '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + html.escape(title) + '</title><style>body{margin:0;background:#111;color:#eee;font:14px system-ui}header{padding:24px 3vw;border-bottom:1px solid #444}h1{font-size:22px;margin:0 0 6px}p{margin:0;color:#aaa}section{padding:24px 3vw;border-bottom:1px solid #333}h2{font-size:15px;font-weight:500;margin:0 0 12px}.grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}figure{margin:0}img{width:100%;height:auto;display:block;background:#222}figcaption,.empty{color:#aaa;padding:7px 0}.empty{background:#222;min-height:100px;text-align:center;display:grid;place-content:center}@media(max-width:900px){.grid{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:500px){.grid{grid-template-columns:1fr}}</style><header><h1>' + html.escape(title) + '</h1><p>' + str(len(rows)) + ' sampled frames · ' + str(expected_size[0]) + '×' + str(expected_size[1]) + ' pixels · source paths and hashes in receipt.json</p></header><main>' + "".join(cards) + '</main></html>'
    (output_dir / "index.html").write_text(page, encoding="utf-8")
    result = {
        "manifest": str(manifest_path),
        "frames": receipt,
        "dimensions": list(expected_size),
        "html_sha256": hashlib.sha256(page.encode()).hexdigest(),
        "note": "This proves source files, dimensions and hashes. Visual judgment remains human or model review of the real images and full sequence.",
    }
    (output_dir / "receipt.json").write_text(json.dumps(result, indent=2) + "\n", encoding="utf-8")
    return output_dir / "index.html"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("manifest", type=Path)
    parser.add_argument("output_dir", type=Path)
    args = parser.parse_args()
    print(build(args.manifest, args.output_dir))


if __name__ == "__main__":
    main()
