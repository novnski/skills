#!/usr/bin/env python3
"""Inspect PCM locally. Optional FFmpeg and ffprobe support encoded media."""
import argparse
from array import array
from contextlib import contextmanager
from itertools import zip_longest
import json
import math
import re
from pathlib import Path
import subprocess
import sys
import wave


def number(value):
    return type(value) in (int, float) and math.isfinite(value)


def require(condition, message):
    if not condition:
        raise ValueError(message)


def file_name(value):
    path = Path(value).resolve()
    require(path.is_file(), "Expected a local media file")
    return str(path)


def probe(path, selector, fields):
    return json.loads(subprocess.check_output([
        "ffprobe", "-v", "error", "-protocol_whitelist", "file,pipe", "-select_streams", selector,
        "-show_entries", "stream=" + fields, "-of", "json", path
    ]))["streams"]


@contextmanager
def decoded(path, use_ffmpeg):
    if not use_ffmpeg:
        with wave.open(path, "rb") as src:
            rate, channels, size = src.getframerate(), src.getnchannels(), src.getsampwidth()
            require(size in (1, 2, 3, 4) and src.getcomptype() == "NONE", "Expected integer PCM")
            pos = 0

            def read(count):
                nonlocal pos
                raw = src.readframes(count)
                step = size * channels
                require(len(raw) % step == 0, "Truncated PCM frame")
                pos += len(raw) // step
                if not raw:
                    require(pos == src.getnframes(), "Truncated PCM stream")
                    return []
                if size == 1:
                    return [(n - 128) / 128 for n in raw]
                scale = 1 << (size * 8 - 1)
                return [int.from_bytes(raw[i:i+size], "little", signed=True) / scale
                        for i in range(0, len(raw), size)]
            yield rate, channels, None, read, 1 - 1 / (1 << (size * 8 - 1))
        return
    streams = probe(path, "a:0", "sample_rate,channels,channel_layout")
    require(len(streams) == 1, "Missing first audio stream")
    rate, channels = int(streams[0]["sample_rate"]), streams[0]["channels"]
    with subprocess.Popen([
        "ffmpeg", "-nostdin", "-v", "error", "-xerror", "-protocol_whitelist", "file,pipe",
        "-i", path, "-map", "0:a:0", "-f", "f32le", "pipe:1"
    ], stdout=subprocess.PIPE) as proc:
        def read(count):
            raw = proc.stdout.read(count * channels * 4)
            require(len(raw) % (channels * 4) == 0, "Truncated decoded audio")
            samples = array("f", raw)
            if sys.byteorder != "little":
                samples.byteswap()
            return samples
        try:
            yield rate, channels, streams[0].get("channel_layout"), read, 1.0
            require(proc.wait() == 0, "Audio decoder failed")
        finally:
            if proc.poll() is None:
                proc.terminate()


def packets(path):
    # Stream packet fingerprints. No transcode or intermediate media.
    with subprocess.Popen([
        "ffprobe", "-v", "error", "-protocol_whitelist", "file,pipe", "-select_streams", "v:0",
        "-show_packets", "-show_data_hash", "sha256", "-show_entries", "packet=pts_time,data_hash",
        "-of", "compact=p=0:nk=0", path
    ], text=True, stdout=subprocess.PIPE) as proc:
        try:
            pending = {}
            for line in proc.stdout:
                fields = dict(part.split("=", 1) for part in line.strip().split("|") if "=" in part)
                if "pts_time" in fields:
                    require(not pending, "Missing picture packet hash")
                    pending = fields
                if "data_hash" in fields:
                    require("pts_time" in pending and fields["data_hash"].startswith("SHA256:"),
                            "Missing picture timestamp or hash")
                    t = float(pending["pts_time"])
                    require(math.isfinite(t), "Missing picture timestamp")
                    yield t, fields["data_hash"]
                    pending = {}
            require(not pending and proc.wait() == 0, "Picture probe failed")
        finally:
            if proc.poll() is None:
                proc.terminate()


def picture(a, b, tolerance_ms):
    left, right = packets(a), packets(b)
    count = 0
    try:
        for index, (p, q) in enumerate(zip_longest(left, right)):
            if p is None or q is None or p[1] != q[1] or abs(p[0] - q[0]) * 1000 > tolerance_ms:
                return {"status": "DIFFERENT", "firstPacket": index}
            count += 1
    finally:
        left.close()
        right.close()
    require(count, "No picture packets to verify")
    return {"status": "MATCH", "packets": count}


def loudness(path):
    proc = subprocess.run([
        "ffmpeg", "-nostdin", "-hide_banner", "-nostats", "-xerror", "-protocol_whitelist", "file,pipe",
        "-i", path, "-map", "0:a:0", "-af", "ebur128=framelog=verbose:peak=true", "-f", "null", "-"
    ], stderr=subprocess.PIPE, text=True, check=True)
    data = proc.stderr.rsplit("Summary:", 1)
    require(len(data) == 2, "Missing EBU R128 summary")
    results = {}
    for code, key in (("I", "integratedLUFS"), ("LRA", "rangeLU"), ("Peak", "truePeakDb")):
        found = re.search(r"^\s*" + code + r":\s*([+-]?(?:\d+(?:\.\d+)?|inf))\s", data[1], re.M)
        require(found, "Missing EBU R128 field " + code)
        raw = float(found.group(1))
        results[key] = raw if math.isfinite(raw) else None
    return results


def analyse(args):
    spec = json.loads(Path(args.sheet).read_text()) if args.sheet else {}
    require(isinstance(spec, dict), "Expected a JSON object")
    allowed = {"rate", "channels", "layout", "windows", "maxPeak", "minRms", "minFoldRatio",
               "minLUFS", "maxLUFS", "maxTruePeakDb", "maxFullScaleSamples"}
    require(not set(spec) - allowed, "Unknown sheet fields: " + ", ".join(sorted(set(spec) - allowed)))
    for key in ("rate", "channels"):
        require(key not in spec or (type(spec[key]) is int and spec[key] > 0), "Invalid " + key)
    require("layout" not in spec or (isinstance(spec["layout"], str) and spec["layout"]), "Invalid layout")
    windows = spec.get("windows", [])
    require(isinstance(windows, list), "Expected a windows array")
    ids = set()
    for w in windows:
        require(isinstance(w, dict) and isinstance(w.get("id"), str) and w["id"]
                and w["id"] not in ids, "Expected unique window IDs")
        ids.add(w["id"])
        require(all(number(w.get(k)) for k in ("fromMs", "toMs", "threshold")) and
                0 <= w["fromMs"] < w["toMs"] and w["threshold"] > 0, "Invalid window")
        require(w.get("kind") in ("cue", "quiet"), "Expected cue or quiet")
        if w["kind"] == "cue":
            require(all(number(w.get(k)) for k in ("atMs", "toleranceMs")) and
                    w["fromMs"] <= w["atMs"] < w["toMs"] and w["toleranceMs"] >= 0, "Invalid cue times")
    path = file_name(args.media)
    hits = {name: None for name in ids}
    pending = sorted(windows, key=lambda w: w["fromMs"], reverse=True)
    active = {}
    with decoded(path, args.ffmpeg) as (rate, channels, layout, read, rail):
        require(0 < rate <= 768000 and 0 < channels <= 64, "Invalid channel count or sample rate")
        peak = [0.0] * channels
        power = [0.0] * channels
        full_scale = frames = 0
        mono = 0.0
        while True:
            batch = read(4096)
            if not batch:
                break
            for i in range(0, len(batch), channels):
                frame = batch[i:i+channels]
                mixed = 0.0
                level = 0.0
                for c, v in enumerate(frame):
                    require(math.isfinite(v), "Non-finite sample")
                    peak[c] = max(peak[c], abs(v))
                    level = max(level, abs(v))
                    full_scale += int(v >= rail or v <= -1)
                    power[c] += v * v
                    mixed += v
                mono += (mixed / channels) ** 2
                t = 1000 * frames / rate
                while pending and pending[-1]["fromMs"] <= t:
                    window = pending.pop()
                    active[window["id"]] = window
                if active:
                    for name, window in tuple(active.items()):
                        if t >= window["toMs"]:
                            del active[name]
                        elif level >= window["threshold"]:
                            hits[name] = t
                            del active[name]
                frames += 1
    require(frames, "No decoded samples")
    duration = 1000 * frames / rate
    rms = [math.sqrt(x / frames) for x in power]
    down = math.sqrt(mono / frames)
    checks = []
    for key, observed in (("channels", channels), ("rate", rate), ("layout", layout)):
        if key in spec:
            checks.append({"id": key, "observed": observed, "status": "UNVERIFIED" if observed is None
                           else "PASS" if observed == spec[key] else "FAIL"})
    for key, observed, lower in (("maxPeak", max(peak), False), ("minRms", max(rms), True),
                                 ("maxFullScaleSamples", full_scale, False),
                                 ("minFoldRatio", down / max(rms) if max(rms) else None, True)):
        if key in spec:
            limit = spec[key]
            require(number(limit) and limit >= 0, "Invalid level limit")
            ok = observed is not None and (observed >= limit if lower else observed <= limit)
            checks.append({"id": key, "observed": observed, "status": "UNVERIFIED" if observed is None
                           else "PASS" if ok else "FAIL"})
    for w in windows:
        t = hits[w["id"]]
        row = {"id": w["id"], "firstSignalMs": t}
        if w["toMs"] > duration + 1e-6:
            row["status"] = "UNVERIFIED"
        elif w["kind"] == "quiet":
            row["status"] = "PASS" if t is None else "FAIL"
        else:
            row["offsetMs"] = None if t is None else t - w["atMs"]
            row["status"] = "PASS" if t is not None and abs(row["offsetMs"]) <= w["toleranceMs"] else "FAIL"
        checks.append(row)
    metering = None
    if args.loudness:
        metering = loudness(path)
    for key, reading, lower in (("minLUFS", "integratedLUFS", True), ("maxLUFS", "integratedLUFS", False),
                                ("maxTruePeakDb", "truePeakDb", False)):
        if key in spec:
            require(number(spec[key]), "Invalid " + key)
            value = metering[reading] if metering else None
            match = value is not None and (value >= spec[key] if lower else value <= spec[key])
            checks.append({"id": key, "observed": value, "status": "UNVERIFIED" if value is None
                           else "PASS" if match else "FAIL"})
    if args.sheet:
        require(checks, "The sheet specifies no supported checks")
    result = dict(rate=rate, channels=channels, layout=layout, durationMs=duration,
                  peak=peak, rms=rms, monoMeanRms=down, fullScaleSamples=full_scale, checks=checks)
    if metering:
        result["loudness"] = metering
    if args.picture:
        require(number(args.pts_ms) and args.pts_ms >= 0, "Invalid PTS tolerance")
        result["picture"] = picture(file_name(args.picture), path, args.pts_ms)
    return result


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("media")
    parser.add_argument("--ffmpeg", action="store_true", help="Decode the first audio stream using FFmpeg")
    parser.add_argument("--loudness", action="store_true", help="Measure integrated loudness, range and true peak via FFmpeg")
    parser.add_argument("--sheet", help="JSON expectations, in milliseconds from first decoded audio sample")
    parser.add_argument("--picture", help="Approved original for exact encoded video packet and PTS comparison")
    parser.add_argument("--pts-ms", type=float, default=0.01)
    try:
        result = analyse(parser.parse_args())
        print(json.dumps(result, indent=2, allow_nan=False))
        statuses = {r["status"] for r in result["checks"]}
        sys.exit(2 if "UNVERIFIED" in statuses else int("FAIL" in statuses or result.get("picture", {}).get("status") == "DIFFERENT"))
    except (OSError, ValueError, KeyError, TypeError, wave.Error, EOFError, subprocess.SubprocessError) as exc:
        print("Unverified:", exc, file=sys.stderr)
        sys.exit(2)
