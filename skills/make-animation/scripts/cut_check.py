#!/usr/bin/env python3
"""Flag possible frame slips and substituted holds against a locked edit. No encoding."""
import argparse
from contextlib import contextmanager
from collections import deque
import json
import math
from pathlib import Path
import subprocess
import sys


def require(valid, reason):
    if not valid:
        raise ValueError(reason)


def times(path):
    require(path.is_file(), "Expected a local video")
    data = subprocess.check_output([
        "ffprobe", "-v", "error", "-protocol_whitelist", "file,pipe", "-select_streams", "v:0",
        "-show_entries", "frame=best_effort_timestamp_time", "-of", "json", str(path.resolve())
    ])
    pts = [float(f["best_effort_timestamp_time"]) for f in json.loads(data)["frames"]]
    require(len(pts) > 1 and all(map(math.isfinite, pts)) and all(a < b for a, b in zip(pts, pts[1:])),
            "Missing or unordered frame times")
    return pts


@contextmanager
def decoded(path):
    with subprocess.Popen([
        "ffmpeg", "-v", "error", "-xerror", "-nostdin", "-protocol_whitelist", "file,pipe", "-i", str(path.resolve()),
        "-map", "0:v:0", "-vf", "scale=96:54:flags=area,format=gray",
        "-fps_mode", "passthrough", "-f", "rawvideo", "pipe:1"
    ], stdout=subprocess.PIPE) as proc:
        def frames():
            while True:
                buf = proc.stdout.read(96*54)
                if not buf:
                    require(proc.wait() == 0, "Video decoder failed")
                    return
                require(len(buf) == 96*54, "Partial frame")
                yield buf
        try:
            yield frames()
        finally:
            if proc.poll() is None:
                proc.terminate()


def difference(a, b):
    return sum(abs(x-y) for x, y in zip(a, b)) / len(a)


def compare(a, b, margin, tolerance):
    ta, tb = times(a), times(b)
    require(len(ta) == len(tb), "Different frame counts. Check edit boundaries before comparing.")
    require(all(math.isfinite(v) and v >= 0 for v in (margin, tolerance)), "Bad tolerance")
    flags = []
    maximum = (-1, None)
    with decoded(a) as ref, decoded(b) as got:
        window = deque([None, next(ref, None), next(ref, None)], maxlen=3)
        previous = None
        for i in range(len(ta)):
            frame = next(got, None)
            before, center, after = window
            require(center is not None and frame is not None, "Incomplete decode")
            error = difference(center, frame)
            if error > maximum[0]:
                maximum = (error, i)
            issues = []
            near = [(difference(f, frame), offset) for f, offset in [(before, -1), (after, 1)] if f is not None]
            if near and min(near)[0] + margin < error:
                issues.append("Closer to reference frame " + str(i + min(near)[1]))
            if previous is not None and difference(previous, frame) < 0.1 and difference(before, center) > margin:
                issues.append("Held during source movement")
            if abs(tb[i] - ta[i])*1000 > tolerance:
                issues.append("Different presentation time")
            if issues:
                flags.append({"index": i, "referenceMs": ta[i]*1000, "actualMs": tb[i]*1000, "reasons": issues})
            previous = frame
            window.append(next(ref, None))
        require(window[1] is None and next(got, None) is None, "Decoded length differs from timestamps")
    return {"frames": len(ta), "largestMeanLumaDifference": maximum[0], "worstFrame": maximum[1],
            "status": "REVIEW" if flags else "MEASURED", "flags": flags}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("reference", type=Path)
    parser.add_argument("candidate", type=Path)
    parser.add_argument("--margin", type=float, default=1.0, help="Mean 8-bit luma difference for inspection")
    parser.add_argument("--time-ms", type=float, default=1.0)
    args = parser.parse_args()
    try:
        print(json.dumps(compare(args.reference, args.candidate, args.margin, args.time_ms), indent=2))
    except (KeyError, OSError, TypeError, ValueError, subprocess.SubprocessError) as exc:
        print("Unverified:", exc, file=sys.stderr)
        sys.exit(2)
