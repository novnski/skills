"""Inspect a small north-up ESRI ASCII elevation grid in metres. Python 3.9+."""

import argparse
import json
import math
import tempfile
from collections import Counter, deque
from hashlib import sha256
from pathlib import Path

EDGES = ("north", "east", "south", "west")
END = ("ocean", "to_ocean", "boundary", "gap", "flat", "pit")
CARDINAL = ((-1, 0), (0, 1), (1, 0), (0, -1))
NEIGHBORS = CARDINAL + ((-1, 1), (1, 1), (1, -1), (-1, -1))


def read_grid(data):
    lines = iter(data.decode("utf-8-sig").splitlines())
    info = {}
    for _ in range(6):
        name, value = next(lines, "").split()
        info[name.lower()] = value
    axis = "center" if "xllcenter" in info else "corner"
    expected = {
        "ncols",
        "nrows",
        "cellsize",
        "nodata_value",
        "xll" + axis,
        "yll" + axis,
    }
    if set(info) != expected or not all(math.isfinite(float(v)) for v in info.values()):
        raise ValueError(
            "Use six finite header fields and matching center or corner origins"
        )
    w, h, size = int(info["ncols"]), int(info["nrows"]), float(info["cellsize"])
    if w < 2 or h < 2 or size <= 0 or not math.isfinite(size * size * w * h):
        raise ValueError(
            "Expected a grid at least 2 × 2 with a positive metric cell size"
        )
    missing = float(info["nodata_value"])
    z = []
    for r, line in enumerate(lines):
        if not line.strip():
            continue
        row = list(map(float, line.split()))
        if len(row) != w or not all(map(math.isfinite, row)):
            raise ValueError(f"Invalid sample or row width at data row {r + 1}")
        z.extend(None if a == missing else a for a in row)
    if len(z) != w * h or all(a is None for a in z):
        raise ValueError("Incorrect row count or no valid elevation")
    info["nodata_value"] = "-9999"
    return info, w, h, size, z


def adjacent(i, w, h, steps):
    r, c = divmod(i, w)
    for dy, dx in steps:
        if 0 <= r + dy < h and 0 <= c + dx < w:
            yield i + dy * w + dx, dy, dx


def flood(z, w, h, level, edges):
    wet = bytearray(len(z))
    if level is None:
        return wet
    borders = {
        "north": range(w),
        "east": range(w - 1, w * h, w),
        "south": range((h - 1) * w, h * w),
        "west": range(0, h * w, w),
    }
    todo = deque()

    def visit(i):
        if not wet[i] and z[i] is not None and z[i] <= level:
            wet[i] = 1
            todo.append(i)

    for edge in edges:
        for i in borders[edge]:
            visit(i)
    while todo:
        for j, _, _ in adjacent(todo.popleft(), w, h, CARDINAL):
            visit(j)
    return wet


def gradient(a, b, height, size):
    if a is not None and b is not None:
        return (b - a) / (2 * size)
    if a is not None:
        return (height - a) / size
    if b is not None:
        return (b - height) / size
    return None


def fields(z, w, h, size, wet, level):
    n = len(z)
    slope, aspect, area, end, lower = ([None] * n for _ in range(5))
    land = []
    direction = [None] * n
    compass = dict(zip(NEIGHBORS, (1, 3, 5, 7, 2, 4, 6, 8)))
    for i, height in enumerate(z):
        if height is None:
            continue
        r, c = divmod(i, w)
        x0, x1 = (z[i - 1] if c else None), (z[i + 1] if c < w - 1 else None)
        y0, y1 = (z[i + w] if r < h - 1 else None), (z[i - w] if r else None)

        east = gradient(x0, x1, height, size)
        north = gradient(y0, y1, height, size)
        if east is not None and north is not None:
            slope[i] = math.degrees(math.atan(math.hypot(east, north)))
            if east or north:
                aspect[i] = math.degrees(math.atan2(-east, -north)) % 360
        if wet[i]:
            end[i] = 0
            continue
        land.append(i)
        area[i] = 1
        direction[i] = 0
        best = 0
        flat = gap = False
        for j, dy, dx in adjacent(i, w, h, NEIGHBORS):
            if z[j] is None:
                gap = True
                continue
            if dx and dy and (wet[j] or z[i + dx] is None or z[i + dy * w] is None):
                continue
            neighbor = level if wet[j] else z[j]
            flat |= neighbor == height
            grade = (height - neighbor) / (math.sqrt(2) if dx and dy else 1)
            if grade > best:
                best, lower[i] = grade, j
                direction[i] = compass[dy, dx]
        if lower[i] is None:
            edge = r in (0, h - 1) or c in (0, w - 1)
            end[i] = 2 if edge else 3 if gap else 4 if flat else 5

    land.sort(key=z.__getitem__, reverse=True)
    outlets = Counter()
    for i in land:
        j = lower[i]
        if j is not None and not wet[j]:
            area[j] += area[i]
        else:
            if j is not None:
                end[i] = 1
            outlets[END[end[i]]] += 1
    for i in reversed(land):
        if end[i] is None:
            end[i] = end[lower[i]]
    totals = Counter(END[end[i]] for i in land)
    area_m2 = [a * size * size if a is not None else None for a in area]
    sea = [wet[i] if a is not None else None for i, a in enumerate(z)]
    result = {
        "land_cells": len(land),
        "ocean_cells": sum(wet),
        "missing_cells": z.count(None),
        "land_at_or_below_level": sum(z[i] <= level for i in land)
        if level is not None
        else None,
        "termination_cells": dict(outlets),
        "land_cells_by_destination": dict(totals),
        "largest_contributing_area_m2": max((area_m2[i] for i in land), default=0),
    }
    return result, {
        "slope_deg": slope,
        "aspect_deg": aspect,
        "area_m2": area_m2,
        "direction": direction,
        "ocean": sea,
        "destination": end,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("grid", type=Path)
    parser.add_argument(
        "output", type=Path, help="New directory under an existing parent"
    )
    parser.add_argument(
        "--sea-level", type=float, help="Elevation of standing sea in grid metres"
    )
    parser.add_argument(
        "--sea-edge",
        action="append",
        choices=EDGES,
        help="Open boundary, repeat as needed. Defaults to all edges with --sea-level.",
    )
    args = parser.parse_args()
    if args.sea_edge and args.sea_level is None:
        parser.error("--sea-edge needs --sea-level")
    if args.sea_level is not None and not math.isfinite(args.sea_level):
        parser.error("Expected a finite sea level")
    if args.output.exists() or args.output.is_symlink():
        parser.error("Choose a new output directory")
    data = args.grid.read_bytes()
    info, w, h, size, z = read_grid(data)
    edges = sorted(set(args.sea_edge or EDGES)) if args.sea_level is not None else []
    wet = flood(z, w, h, args.sea_level, edges)
    summary, maps = fields(z, w, h, size, wet, args.sea_level)
    summary.update(
        source_sha256=sha256(data).hexdigest(),
        cols=w,
        rows=h,
        cell_m=size,
        sea_level_m=args.sea_level,
        sea_edges=edges,
        destination_codes=dict(enumerate(END)),
    )
    header = "".join(f"{k} {v}\n" for k, v in info.items())
    report = json.dumps(summary, indent=2, allow_nan=False)
    with tempfile.TemporaryDirectory(dir=args.output.parent) as tmp:
        stage = Path(tmp) / "fields"
        stage.mkdir()
        for name, values in maps.items():
            with (stage / (name + ".asc")).open("w", encoding="utf-8") as f:
                f.write(header)
                for i in range(0, w * h, w):
                    f.write(
                        " ".join(
                            "-9999" if x is None else f"{x:.12g}"
                            for x in values[i : i + w]
                        )
                        + "\n"
                    )
        (stage / "report.json").write_text(report + "\n", encoding="utf-8")
        if args.output.exists() or args.output.is_symlink():
            raise FileExistsError(args.output)
        stage.rename(args.output)
    print(report)


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, OverflowError) as exc:
        raise SystemExit(f"Cannot analyze terrain: {exc}")
