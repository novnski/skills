#!/usr/bin/env python3
"""Analyze sampled transforms, continuity and contact in an existing shot or interactive trace."""
import argparse
import json
import math
from pathlib import Path
import sys


def finite(v):
    return type(v) in (float, int) and math.isfinite(v)


def require(ok, why):
    if not ok:
        raise ValueError(why)


def vector(v, dim):
    require(isinstance(v, list) and len(v) == dim and all(map(finite, v)), "Invalid or missing position")
    return v


def dot(a, b):
    return sum(x*y for x, y in zip(a, b))


def minus(a, b):
    return [x-y for x, y in zip(a, b)]


def relative(frame, spec, dim):
    position = vector(frame["points"][spec["point"]], dim)
    space = frame["spaces"][spec["space"]]
    origin, axes = vector(space["origin"], dim), space["axes"]
    require(len(axes) == dim, "Missing basis vectors")
    for i, axis in enumerate(axes):
        vector(axis, dim)
        require(abs(dot(axis, axis)-1) < 1e-4, "Non-unit axis")
        require(all(abs(dot(axis, v)) < 1e-4 for v in axes[:i]), "Non-orthogonal axes")
    return [dot(minus(position, origin), axis) for axis in axes]


def measure(spec, frames, dim, cuts, contacts):
    a, b = spec.get("range", [0, len(frames)-1])
    require(type(a) is int and type(b) is int and 0 <= a < b < len(frames), "Invalid inclusive range")
    point = spec["point"]
    if spec["check"] == "attachment":
        require(not any(a < i <= b for i in cuts), "Split attachments at cuts")
        offset = vector(spec["offset"], dim)
        for i in range(a, b+1):
            yield i, math.dist(offset, relative(frames[i], spec, dim))
        return
    require(spec["check"] in ("speed", "velocityChange"), "Unknown check")
    previous = None
    for i in range(a+1, b+1):
        if i in cuts:
            previous = None
            continue
        first, last = frames[i-1:i+1]
        delta = minus(vector(last["points"][point], dim), vector(first["points"][point], dim))
        velocity = [d*1000/(last["ms"]-first["ms"]) for d in delta]
        if spec["check"] == "speed":
            yield i, math.hypot(*velocity)
        elif previous is not None and i-1 not in contacts:
            yield i-1, math.dist(velocity, previous)
        previous = velocity


def inspect(data):
    frames, dim = data["frames"], data["dimensions"]
    require(type(dim) is int and dim in (2, 3) and data["unit"], "Specify dimensions and units")
    require(len(frames) >= 2, "Supply two or more poses")
    times = [r["ms"] for r in frames]
    require(all(finite(t) and t >= 0 for t in times) and all(a < b for a, b in zip(times, times[1:])),
            "Times must increase")
    cuts, contacts = data.get("cuts", []), data.get("contacts", [])
    require(all(type(i) is int and 0 <= i < len(frames) for i in cuts + contacts), "Unknown cut or contact")
    rows = []
    for rule in data["checks"]:
        try:
            samples = list(measure(rule, frames, dim, cuts, contacts))
            require(samples and all(finite(value) for _, value in samples), "No comparable movement")
            index, peak = max(samples, key=lambda pair: pair[1])
            limit = rule.get("maximum")
            require(limit is None or (finite(limit) and limit >= 0), "Invalid maximum")
            first = next((i for i, val in samples if limit is not None and val > limit), None)
            rows.append({"point": rule["point"], "check": rule["check"], "samples": len(samples),
                         "peak": peak, "peakAtMs": times[index],
                         "firstFailureMs": None if first is None else times[first],
                         "status": "MEASURED" if limit is None else "PASS" if first is None else "FAIL"})
        except (KeyError, ValueError, TypeError, IndexError) as error:
            rows.append({"point": rule.get("point"), "status": "UNVERIFIED", "reason": str(error)})
    require(rows, "Supply checks")
    return rows


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("capture", type=Path)
    try:
        result = inspect(json.loads(parser.parse_args().capture.read_text()))
        print(json.dumps(result, indent=2, allow_nan=False))
        states = {r["status"] for r in result}
        sys.exit(2 if "UNVERIFIED" in states else int("FAIL" in states))
    except (ValueError, KeyError, OSError, TypeError, AttributeError, ArithmeticError) as error:
        print("Unverified:", error, file=sys.stderr)
        sys.exit(2)
