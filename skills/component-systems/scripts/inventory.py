#!/usr/bin/env python3
"""Read plain local SVG icons. Optional self-contained inspection sheet, no browser."""
import argparse
import base64
from collections import Counter
import hashlib
import html
import json
from pathlib import Path
import re
import math
import sys
from xml.etree import ElementTree as ET

SVG = "http://www.w3.org/2000/svg"
ET.register_namespace("", SVG)
SHAPES = {"path", "rect", "ellipse", "circle", "line", "polyline", "polygon"}
TAGS = SHAPES | {"svg", "title", "desc", "g", "defs", "clipPath", "mask", "linearGradient",
                 "radialGradient", "stop", "symbol", "use"}
REF = re.compile(r"#[A-Za-z0-9_:.+-]+")
URL = re.compile(r"url\(\s*['\"]?(#[A-Za-z0-9_:.+-]+)['\"]?\s*\)", re.I)


def local(name):
    return name.rsplit("}", 1)[-1]


def get_box(text):
    values = [float(v) for v in re.split(r"[,\s]+", text.strip()) if v]
    if len(values) != 4 or not all(math.isfinite(n) for n in values) or min(values[2:]) <= 0:
        raise ValueError("Missing or invalid viewBox")
    return values


def inspect(path):
    if not path.is_file() or path.is_symlink() or path.suffix.lower() != ".svg":
        raise ValueError("Use a regular .svg file")
    if path.stat().st_size > 2 * 1024 * 1024:
        raise ValueError("Review this large artwork separately")
    raw = path.read_bytes()
    text = raw.decode("utf-8-sig")
    if re.search(r"<!DOCTYPE|<!ENTITY|<\?xml-stylesheet", text, re.I):
        raise ValueError("Use plain SVG without declarations or stylesheets")
    root = ET.fromstring(text)
    if root.tag not in ("svg", "{" + SVG + "}svg"):
        raise ValueError("Expected an SVG root")
    units = get_box(root.get("viewBox", ""))
    ids, refs, strokes, paints = [], set(), set(), set()
    count = 0
    review = set()
    for item in root.iter():
        tag = local(item.tag)
        if tag not in TAGS or (item.tag.startswith("{") and not item.tag.startswith("{" + SVG + "}")):
            raise ValueError("Unsupported SVG element " + tag)
        if item is not root and tag == "svg":
            raise ValueError("Flatten nested SVGs before comparison")
        if "id" in item.attrib:
            ids.append(item.attrib["id"])
        if tag in SHAPES:
            count += 1
            if tag == "path" and not item.get("d", "").strip():
                raise ValueError("Empty path")
        if tag in ("clipPath", "mask", "use") or "transform" in item.attrib:
            review.add("Inspect transformed, clipped or reused geometry at actual size")
        for attr, value in item.attrib.items():
            name = local(attr).lower()
            val = value.strip()
            if name.startswith("on") or name in ("style", "base", "src") or "\\" in val or "/*" in val:
                raise ValueError("Use inert presentation attributes only")
            if name == "href":
                if not REF.fullmatch(val):
                    raise ValueError("External references are unsupported")
                refs.add(val[1:])
            if re.search(r"url\s*\(", val, re.I):
                match = URL.fullmatch(val)
                if not match:
                    raise ValueError("Only a simple local paint or mask reference is supported")
                refs.add(match[1][1:])
            if name in ("fill", "stroke", "color", "stop-color"):
                paints.add(val)
            if name == "stroke-width":
                strokes.add(val)
            if name == "class" or "var(" in val:
                review.add("Review with the host CSS")
    if not count:
        raise ValueError("No local geometry")
    if len(ids) != len(set(ids)):
        raise ValueError("Duplicate IDs inside one SVG")
    missing = sorted(refs - set(ids))
    if missing:
        raise ValueError("Unresolved IDs " + ", ".join(missing))
    if not paints:
        review.add("Implicit paint depends on the wrapper")
    elif not any(p.lower() == "currentcolor" for p in paints):
        review.add("Check fixed paint against each host background")
    return root, {"name": path.stem, "sha256": hashlib.sha256(raw).hexdigest(), "viewBox": units,
                  "geometryCount": count, "strokeWidths": sorted(strokes), "paints": sorted(paints),
                  "ids": sorted(ids), "review": sorted(review)}


def uri(root, ink, size):
    # Embed only reserialized image data. Never place imported SVG markup in the DOM.
    root.set("width", str(size))
    root.set("height", str(size))
    if not root.tag.startswith("{"):
        root.set("xmlns", SVG)
    if "color" not in root.attrib:
        root.set("color", ink)
        data = ET.tostring(root, encoding="utf-8")
        del root.attrib["color"]
    else:
        data = ET.tostring(root, encoding="utf-8")
    return "data:image/svg+xml;base64," + base64.b64encode(data).decode("ascii")


def sheet(entries, sizes):
    body = ['<!doctype html><html lang="en"><meta charset="utf-8">',
            '<meta name="viewport" content="width=device-width, initial-scale=1">',
            '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; img-src data:; style-src \'unsafe-inline\'">',
            '<title>Icon family review</title><style>',
            'body{font:16px/1.45 system-ui;margin:2rem}section{display:flex;flex-wrap:wrap;gap:1em;padding:1em}',
            'figure{margin:0;text-align:center;min-width:6em;max-width:100%;overflow-wrap:anywhere}',
            'figcaption{font-size:.82rem}img{vertical-align:middle}h2{font-size:1.1rem}span{display:block}',
            '</style><h1>Icon family review</h1><p>The first glyph is the comparison specimen. ',
            'Check openings, optical weight and recognition at 100% zoom. Verify actual forced colors in the host.</p>']
    for size in sizes:
        for label, paper, ink in [("Light", "#fff", "#1c2230"), ("Dark", "#16191f", "#edf1fa"),
                                  ("High contrast sample", "#000", "#ff0")]:
            body.append(f'<h2>{size}px · {label}</h2><section style="background:{paper};color:{ink}">')
            for root, row in entries:
                title = html.escape(row["name"])
                src = uri(root, ink, size)
                body.append(f'<figure><img alt="" width="{size}" height="{size}" src="{src}">'
                            f'<figcaption>{title}</figcaption></figure>')
            body.append("</section>")
    body.append("</html>")
    return "".join(body)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("icons", nargs="+", type=Path)
    parser.add_argument("--sizes", default="16,20,24,32", help="Actual host sizes in CSS pixels")
    parser.add_argument("--sheet", type=Path, help="New private HTML file")
    args = parser.parse_args()
    sizes = list(dict.fromkeys(map(int, args.sizes.split(","))))
    if not sizes or len(sizes) > 12 or not all(1 <= n <= 512 for n in sizes):
        raise ValueError("Use 1–12 sizes from 1 to 512")
    entries, invalid = [], []
    for path in args.icons:
        try:
            entries.append(inspect(path))
        except (OSError, UnicodeError, ValueError, ET.ParseError) as exc:
            invalid.append({"name": path.name, "error": str(exc)})
    names = Counter(row["name"].casefold() for _, row in entries)
    shared = Counter(ident for _, row in entries for ident in row["ids"])
    for _, row in entries:
        for key in ("viewBox", "strokeWidths"):
            if row[key] != entries[0][1][key]:
                row["review"].append("Compare " + key + " with the specimen")
    collisions = [n for n, total in names.items() if total > 1]
    print(json.dumps({"icons": [row for _, row in entries], "duplicateNames": collisions,
                      "inlineIdRisks": [i for i, n in shared.items() if n > 1], "invalid": invalid}, indent=2))
    if invalid:
        return 2
    if args.sheet:
        if args.sheet.suffix.lower() != ".html":
            raise ValueError("Choose an HTML filename")
        with args.sheet.open("x", encoding="utf-8") as dest:
            dest.write(sheet(entries, sizes))
    return int(bool(collisions))


if __name__ == "__main__":
    try:
        sys.exit(main())
    except (ValueError, OSError) as exc:
        print("Unverified:", exc, file=sys.stderr)
        sys.exit(2)
