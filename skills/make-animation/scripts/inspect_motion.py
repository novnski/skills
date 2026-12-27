"""Inspect a short local movie with Python 3.9+, ffmpeg and ffprobe on PATH."""

import argparse
import collections
import hashlib
import html
import json
import os
import shutil
import statistics
import subprocess
import sys
import tempfile
from fractions import Fraction
from pathlib import Path


def run(*args):
    result = subprocess.run(args, capture_output=True, check=False)
    if result.returncode or result.stderr.strip():
        raise ValueError(
            result.stderr.decode(errors="replace")[-1400:] or f"{args[0]} failed"
        )
    return result.stdout


def digest(path):
    h = hashlib.sha256()
    with path.open("rb") as f:
        for block in iter(lambda: f.read(1024 * 1024), b""):
            h.update(block)
    return h.hexdigest()


def spans(values):
    start = 0
    for end in range(1, len(values) + 1):
        if end == len(values) or values[end] != values[start]:
            if end - start > 1:
                yield [start, end - 1]
            start = end


def peak_cell(before, current, after, cols, rows, threshold):
    """Find the strongest local impulse in either grid, allowing for some motion."""
    cells = cols * rows
    best, location = 0, 0
    for j, (a, b, c) in enumerate(zip(before, current, after)):
        # Outside the neighbors' range, discount an already changing region.
        if abs(b - a) < threshold:
            continue
        score = (abs(2 * b - a - c) - 2 * abs(a - c)) / 2
        if score < threshold or score <= best:
            continue
        # A moving edge may already be one cell away in either neighbor.
        # Keep the search on the same channel, including at image borders.
        row, col = divmod(j % cells, cols)
        start, stop = j - min(col, 1), j + 1 + min(cols - 1 - col, 1)
        for shift in range(-min(row, 1), min(rows - 1 - row, 1) + 1):
            offset = shift * cols
            near = (
                before[start + offset : stop + offset]
                + after[start + offset : stop + offset]
            )
            score = min(score, b - max(near) if b > a else min(near) - b)
        if score > best:
            best, location = score, j
    if best < threshold:
        return None
    row, col = divmod(location % cells, cols)
    return {
        "score": best,
        "signal": "luma" if location < cells else "edge",
        "cell": [col, row],
        "values": [before[location], current[location], after[location]],
    }


def scan_impulses(ff, count, threshold):
    """Rank one-frame changes on a fixed grid, retaining only three decoded samples."""
    cols, rows = 48, 32
    cells = cols * rows
    # Find edges before shrinking so a loss of texture can survive spatial averaging.
    shrink = f"scale={cols}:{rows}:flags=area"
    filters = (
        f"format=gray,split[light][edges];[light]{shrink}[a];"
        f"[edges]sobel=scale=0.25,{shrink}[b];[a][b]vstack"
    )
    cmd = [
        *ff,
        "-vf",
        filters,
        "-fps_mode",
        "passthrough",
        "-pix_fmt",
        "gray",
        "-f",
        "rawvideo",
        "-",
    ]
    ranked = []
    with (
        tempfile.TemporaryFile() as errors,
        subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=errors) as proc,
    ):
        before = current = None
        decoded = 0
        try:
            while True:
                after = proc.stdout.read(2 * cells)
                if not after:
                    break
                if len(after) != 2 * cells:
                    raise ValueError("Incomplete frame during motion scan")
                if before is not None:
                    peak = peak_cell(before, current, after, cols, rows, threshold)
                    if peak:
                        ranked.append({"frame": decoded - 1, **peak})
                before, current = current, after
                decoded += 1
        finally:
            proc.stdout.close()
        status = proc.wait()
        errors.seek(0)
        error = errors.read(1400)
        if status or error or decoded != count:
            raise ValueError(
                error.decode(errors="replace")
                or f"Motion scan failed ({decoded}/{count} frames, exit {status})"
            )
    selected = []
    for item in sorted(ranked, key=lambda v: -v["score"]):
        if all(abs(item["frame"] - other["frame"]) > 2 for other in selected):
            selected.append(item)
            if len(selected) == 8:
                break
    return {
        "grid": [cols, rows],
        "threshold": threshold,
        "frames_decoded": decoded,
        "above_threshold": len(ranked),
        "candidates": selected,
    }


def inspect(src, out, args):
    probe = ["ffprobe", "-v", "error", "-protocol_whitelist", "file"]
    meta = json.loads(
        run(
            *probe,
            "-show_entries",
            "stream=index,codec_type,codec_name,width,height,pix_fmt,avg_frame_rate,r_frame_rate,time_base,start_time,duration,color_range,color_space,color_transfer,color_primaries,sample_rate,channels:format=duration",
            "-of",
            "json",
            src,
        )
    )
    videos = json.loads(
        run(
            *probe,
            "-select_streams",
            "V:0",
            "-show_entries",
            "stream=index,time_base:frame=best_effort_timestamp,duration",
            "-of",
            "json",
            src,
        )
    )
    frames = videos.get("frames", [])
    if not frames or not videos.get("streams"):
        raise ValueError("No decodable video frames")
    timebase = Fraction(videos["streams"][0]["time_base"])
    ticks = [f.get("best_effort_timestamp") for f in frames]
    gaps = [
        (b - a if a is not None and b is not None else None)
        for a, b in ((ticks[i - 1], ticks[i]) for i in range(1, len(ticks)))
    ]
    positive = [d for d in gaps if d is not None and d > 0]
    typical = statistics.median(positive) if positive else None
    unusual = [
        i + 1
        for i, d in enumerate(gaps)
        if d is None or d <= 0 or (typical and d > typical * 1.5)
    ]
    ff = [
        "ffmpeg",
        "-nostdin",
        "-v",
        "error",
        "-xerror",
        "-protocol_whitelist",
        "file",
        "-i",
        src,
        "-map",
        "0:V:0",
        "-an",
        "-sn",
        "-dn",
    ]
    raw = run(
        *ff, "-fps_mode", "passthrough", "-c:v", "rawvideo", "-f", "framehash", "-"
    ).decode()
    hashes = [
        line.rsplit(",", 1)[-1].strip()
        for line in raw.splitlines()
        if line and not line.startswith("#")
    ]
    n = len(frames)
    if len(hashes) != n:
        raise ValueError(
            f"Decode count mismatch ({len(hashes)} hashes for {n} timestamps)"
        )
    holds = list(spans(hashes))
    chosen = {round(i * (n - 1) / (args.samples - 1)) for i in range(args.samples)}
    for i in args.frame:
        if not 0 <= i < n:
            raise ValueError(f"Frame {i} outside 0 through {n - 1}")
    scan = scan_impulses(ff, n, args.scan) if args.scan is not None else None
    suspects = {row["frame"]: row for row in scan["candidates"]} if scan else {}
    for i in [0, n - 1, *args.frame, *unusual[:4], *suspects]:
        chosen.update(j for j in (i - 1, i, i + 1) if 0 <= j < n)
    chosen = sorted(chosen)
    select = "+".join(f"eq(n\\,{i})" for i in chosen)
    preview = "scale=480:360:force_original_aspect_ratio=decrease,setsar=1"
    outputs = {"frame": preview}
    if args.alpha:
        outputs["alpha"] = "alphaextract," + preview
    if args.crop:
        x, y, w, h = args.crop
        # FFmpeg clamps invalid origins. First require the whole requested extent
        # from (0, 0). Convert before cutting to preserve odd chroma coordinates.
        outputs["crop"] = (
            f"format=rgba,crop={x + w}:{y + h}:0:0:exact=1,"
            f"crop={w}:{h}:{x}:{y}:exact=1,setsar=1"
        )
    for prefix, filters in outputs.items():
        vf = f"select='{select}',{filters}"
        run(
            *ff,
            "-vf",
            vf,
            "-fps_mode",
            "passthrough",
            "-start_number",
            "0",
            out / (prefix + "-%04d.png"),
        )
        if len(list(out.glob(prefix + "-*.png"))) != len(chosen):
            raise ValueError("Incomplete sample extraction")

    def seconds(t):
        return None if t is None else float(t * timebase)

    report = {
        "file": src.name,
        "sha256": digest(src),
        "streams": meta["streams"],
        "container": meta.get("format"),
        "selected_stream": videos["streams"][0]["index"],
        "time_base": str(timebase),
        "frame_count": n,
        "presentation_ticks": ticks,
        "duration_ticks": [f.get("duration") for f in frames],
        "interval_histogram_ticks": dict(collections.Counter(str(g) for g in gaps)),
        "inspect_intervals_ending_at": unusual,
        "missing_timestamps": ticks.count(None),
        "decoded_sha256": hashes,
        "equal_runs_inclusive": holds,
        "equal_endpoints": hashes[0] == hashes[-1] if n > 1 else None,
        "sampled_indices": chosen,
        "alpha_samples": args.alpha,
    }
    if scan:
        report["scan"] = scan
    if args.crop:
        report["crop"] = {"x": x, "y": y, "width": w, "height": h}
    (out / "report.json").write_text(
        json.dumps(report, indent=2) + "\n", encoding="utf8"
    )
    figures = []
    for k, i in enumerate(chosen):
        t = seconds(ticks[i])
        stamp = "unknown time" if t is None else f"{t:.6f} s"
        matte = f'<img alt="Alpha" src="alpha-{k:04d}.png">' if args.alpha else ""
        detail = ""
        if args.crop:
            detail = (
                f'<div class="detail"><a href="crop-{k:04d}.png">'
                f'<img alt="Detail of frame {i}" src="crop-{k:04d}.png"></a></div>'
            )
        marker = label = ""
        if i in suspects:
            row = suspects[i]
            x, y = row["cell"]
            cols, rows = scan["grid"]
            marker = (
                f'<span class="mark" aria-hidden="true" style="left:{100 * x / cols}%;'
                f'top:{100 * y / rows}%;width:{100 / cols}%;height:{100 / rows}%"></span>'
            )
            label = f" · {row['signal']} peak {row['score']:g} at cell ({x}, {y})"
        figures.append(
            f'<figure id="f{i}"><div class="image"><img alt="Frame {i}" '
            f'src="frame-{k:04d}.png">{marker}</div>{matte}{detail}'
            f"<figcaption>Frame {i} · {stamp}{label}</figcaption></figure>"
        )
    note = (
        "Indices start at zero in presentation order. Times use the source presentation clock. "
        "The report flags unknown, non-increasing and unusually long intervals (over 1.5 times the median positive interval). "
        "Holds, uneven spacing and matching endpoints may be intentional. Equality compares decoded pixels exactly. "
        "Compression can hide a hold. Samples are viewing aids and may differ in color, pixel aspect or alpha from a managed player. "
        "Inspect actual playback, sound, edges and the loop transition separately."
    )
    if args.crop:
        note += (
            f" Each preview includes a {w} × {h} detail at ({x}, {y}) from the top left. "
            "Scroll wide details or open a detail to inspect the unscaled PNG."
        )
    summary = ""
    help_text = f"<p>{note}</p>"
    if scan:
        links = " · ".join(f'<a href="#f{i}">Frame {i}</a>' for i in suspects)
        hits = scan["above_threshold"]
        if n < 3:
            links = "At least three frames are needed to compare neighbors."
        elif not hits:
            links = (
                "No peaks reached the threshold. Gradual flicker can still be present."
            )
        else:
            noun = "frame" if hits == 1 else "frames"
            links = f"{hits} {noun} reached the threshold. Inspect {links}."
        summary = f"<section><h2>Full-rate scan</h2><p>{links}</p></section>"
        help_text = (
            f"<details><summary>How to read the results</summary><p>The threshold is {scan['threshold']} "
            "on a 48 × 32 grid. The links show up to eight separated peaks, strongest first. "
            "Marks locate changes in brightness or detail. Check motion, cuts and intended cues "
            f"before treating a peak as a defect.</p><p>{note}</p></details><br>"
        )
    (out / "index.html").write_text(
        '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
        "<title>Motion inspection</title><style>body{font:1rem/1.5 system-ui;margin:3%;background:#17191d;color:#fff}a{color:#a9d3ff}p{max-width:74ch}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,20rem),1fr));gap:1rem}figure{margin:0;min-width:0}img{width:100%;background:repeating-conic-gradient(#444 0 25%,#777 0 50%) 0/20px 20px}"
        ".detail{overflow:auto;margin:.5rem 0}.detail img{display:block;width:auto}"
        ".image{position:relative}.image img{display:block}.mark{position:absolute;outline:2px solid #ffcc45;box-shadow:0 0 0 3px #222}"
        "figure:target{outline:2px solid #ffcc45;scroll-margin:2rem}h1{overflow-wrap:anywhere}section a{white-space:nowrap}</style>"
        f'<h1>{html.escape(src.name)}</h1><p>{n} frames · {len(holds)} exact hold runs · {len(unusual)} timing flags · <a href="report.json">Full timing and hashes</a></p>{summary}{help_text}<main>'
        + "".join(figures)
        + "</main></html>",
        encoding="utf8",
    )
    return n


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("movie", type=Path)
    parser.add_argument(
        "output", type=Path, help="New directory for HTML, PNGs and JSON"
    )
    parser.add_argument(
        "--frame",
        type=int,
        action="append",
        default=[],
        help="Also sample this zero-based frame and neighbors. Repeat as needed.",
    )
    parser.add_argument(
        "--crop",
        type=int,
        nargs=4,
        metavar=("X", "Y", "WIDTH", "HEIGHT"),
        help="Also extract an unscaled rectangle from each sample in decoded pixels from top left.",
    )
    parser.add_argument(
        "--samples", type=int, default=12, choices=range(2, 49), metavar="2..48"
    )
    parser.add_argument(
        "--scan",
        type=int,
        nargs="?",
        const=32,
        choices=range(1, 256),
        metavar="THRESHOLD",
        help="Also scan every frame for local brightness and edge impulses (1–255, default 32).",
    )
    parser.add_argument(
        "--alpha",
        action="store_true",
        help="Also show the decoded alpha channel. Requires an alpha-capable source and decoder.",
    )
    a = parser.parse_args()
    if a.crop:
        x, y, w, h = a.crop
        if min(x, y) < 0 or min(w, h) < 1:
            parser.error(
                "Use nonnegative crop coordinates and positive width and height"
            )
    src = a.movie.resolve()
    dest = a.output.absolute()
    if not src.is_file() or os.path.lexists(dest):
        parser.error("Use an existing local movie and a new output directory")
    if not all(shutil.which(x) for x in ("ffmpeg", "ffprobe")):
        parser.error("This optional inspection needs ffmpeg and ffprobe on PATH")
    dest.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=dest.parent) as temp:
        stage = Path(temp) / "review"
        stage.mkdir()
        n = inspect(src, stage, a)
        if os.path.lexists(dest):
            raise FileExistsError(dest)
        stage.rename(dest)
    print(f"{n} frames. Open {dest / 'index.html'}")


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, KeyError) as exc:
        sys.exit(f"Inspection failed: {exc}")
