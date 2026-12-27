"""Encode an already timed SDR PNG sequence. Needs Python 3.9+, ffmpeg and ffprobe."""

import argparse
import hashlib
import json
import os
import re
import shutil
import struct
import subprocess
import sys
import tempfile
from fractions import Fraction
from pathlib import Path

# Suffix, encoder, expected codec, output pixel format, audio encoder, expected audio codec.
FORMATS = {
    "h264": (".mp4", "libx264", "h264", "yuv420p", "aac", "aac"),
    "vp9": (".webm", "libvpx-vp9", "vp9", "yuv420p", "libvorbis", "vorbis"),
    "prores": (".mov", "prores_ks", "prores", "yuv422p10le", "pcm_s24le", "pcm_s24le"),
    "prores-alpha": (
        ".mov",
        "prores_ks",
        "prores",
        "yuva444p10le",
        "pcm_s24le",
        "pcm_s24le",
    ),
    "ffv1": (".mkv", "ffv1", "ffv1", "bgra", "pcm_s24le", "pcm_s24le"),
}


def require(ok, message):
    if not ok:
        raise ValueError(message)


def run(*cmd):
    r = subprocess.run(cmd, capture_output=True, check=False)
    require(
        r.returncode == 0 and not r.stderr.strip(),
        r.stderr.decode(errors="replace")[-1500:] or "Media command failed",
    )
    return r.stdout


def digest(file):
    h = hashlib.sha256()
    with file.open("rb") as stream:
        for block in iter(lambda: stream.read(1024 * 1024), b""):
            h.update(block)
    return h.hexdigest()


def sequence(folder, pattern):
    match = re.fullmatch(r"([^%/]*?)%0([1-9][0-9]?)d([^%/]*[.]png)", pattern)
    require(
        match is not None, "Use one numbered filename pattern such as frame-%04d.png"
    )
    prefix, _digits, suffix = match.groups()
    rx = re.compile(re.escape(prefix) + r"([0-9]+)" + re.escape(suffix))
    files = sorted(
        (int(m[1]), p) for p in folder.iterdir() if (m := rx.fullmatch(p.name))
    )
    require(files, "No matching PNG files")
    first = files[0][0]
    shape = None
    h = hashlib.sha256()
    for i, (n, p) in enumerate(files):
        require(
            n == first + i and p.name == pattern % n,
            f"Missing, duplicate or misnumbered frame near {p.name}",
        )
        with p.open("rb") as stream:
            head = stream.read(26)
        require(
            head[:8] == b"\x89PNG\r\n\x1a\n"
            and head[12:16] == b"IHDR"
            and len(head) == 26,
            f"Invalid PNG {p.name}",
        )
        current = struct.unpack(">IIBB", head[16:])
        require(
            current[2] == 8 and current[3] in (2, 6),
            "Use display-ready 8-bit RGB or straight RGBA PNGs. Convert other masters separately.",
        )
        with p.open("rb") as chunks:
            chunks.seek(8)
            while True:
                header = chunks.read(8)
                require(len(header) == 8, f"Incomplete PNG {p.name}")
                length, kind = struct.unpack(">I4s", header)
                if kind == b"IDAT":
                    break
                require(
                    kind not in (b"tRNS", b"acTL"),
                    "Expand transparency to RGBA and use one still per file",
                )
                chunks.seek(length + 4, 1)
        if shape is None:
            shape = current
        require(current == shape, f"Frame dimensions or channels changed at {p.name}")
        h.update((p.name + " " + digest(p) + "\n").encode())
    return first, len(files), shape, h.hexdigest()


def probe(file, frames=False):
    fields = "stream=index,codec_type,codec_name,pix_fmt,width,height,time_base,start_time,duration,color_space,color_transfer,color_primaries,sample_rate,channels:format=duration"
    opts = []
    if frames:
        fields += ":frame=best_effort_timestamp"
        opts = ["-select_streams", "V:0"]
    return json.loads(
        run(
            "ffprobe",
            "-v",
            "error",
            "-protocol_whitelist",
            "file",
            *opts,
            "-show_entries",
            fields,
            "-of",
            "json",
            file,
        )
    )


def encode(a):
    folder = a.frames.resolve()
    target = a.output.absolute()
    receipt = target.with_name(target.name + ".json")
    require(
        not os.path.lexists(target) and not os.path.lexists(receipt),
        "Choose a new movie and receipt path",
    )
    require(
        all(shutil.which(t) for t in ("ffmpeg", "ffprobe")),
        "Install ffmpeg and ffprobe or use a native exporter",
    )
    rate = Fraction(a.fps)
    require(rate > 0, "Frame rate must be positive")
    first, count, (sw, sh, _, channels), source_hash = sequence(folder, a.pattern)
    duration = float(count / rate)
    fmt = a.preset or {
        ".mp4": "h264",
        ".webm": "vp9",
        ".mov": "prores",
        ".mkv": "ffv1",
    }.get(target.suffix.lower())
    require(
        fmt in FORMATS,
        "Choose a supported preset or use the destination's own exporter",
    )
    ext, encoder, codec, pix, aenc, acodec = FORMATS[fmt]
    require(target.suffix.lower() == ext, f"{fmt} expects {ext}")
    alpha = fmt in ("prores-alpha", "ffv1")
    require(
        channels != 6 or alpha or a.discard_alpha,
        "RGBA input. Preserve alpha or explicitly discard it after checking the RGB composite.",
    )
    require(fmt != "prores-alpha" or channels == 6, "Alpha delivery needs RGBA frames")
    w, h = sw, sh
    if a.size:
        require(re.fullmatch(r"[1-9]\d*x[1-9]\d*", a.size), "Use WIDTHxHEIGHT")
        w, h = map(int, a.size.split("x"))
    require(
        (w, h) == (sw, sh) or a.fit,
        "Render the requested size or explicitly choose --fit contain or cover",
    )
    if fmt in ("h264", "vp9"):
        require(
            w % 2 == h % 2 == 0,
            "This 4:2:0 preset requires even width and height. Choose the dimensions deliberately.",
        )
    if fmt == "prores":
        require(w % 2 == 0, "This 4:2:2 preset requires even width")
    filters = []
    if (w, h) != (sw, sh):
        ratio = "decrease" if a.fit == "contain" else "increase"
        filters.extend(
            [
                "format=rgba",
                f"scale={w}:{h}:force_original_aspect_ratio={ratio}:flags=lanczos",
            ]
        )
        filters.append(
            f"pad={w}:{h}:(ow-iw)/2:(oh-ih)/2:color=black@0"
            if a.fit == "contain"
            else f"crop={w}:{h}"
        )
    if fmt != "ffv1":
        filters.append("scale=out_color_matrix=bt709:out_range=tv")
    filters.extend(["setsar=1", "format=" + pix])
    matrix = "gbr" if fmt == "ffv1" else "bt709"
    levels = "full" if fmt == "ffv1" else "limited"
    filters.append(
        f"setparams=range={levels}:color_primaries=bt709:color_trc={a.transfer}:colorspace={matrix}"
    )
    target.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=target.parent) as tmp:
        movie = Path(tmp) / ("render" + ext)
        cmd = [
            "ffmpeg",
            "-nostdin",
            "-v",
            "error",
            "-xerror",
            "-protocol_whitelist",
            "file",
            "-f",
            "image2",
            "-framerate",
            str(rate),
            "-start_number",
            str(first),
            "-i",
            str(folder).replace("%", "%%") + "/" + a.pattern,
        ]
        audio_hash = None
        if a.audio:
            audio = a.audio.resolve()
            info = probe(audio)
            tracks = [s for s in info["streams"] if s["codec_type"] == "audio"]
            require(tracks, "No audio track")
            length = tracks[0].get("duration", info["format"].get("duration"))
            require(
                a.fit_audio
                or (
                    length
                    and abs(float(length) - duration) <= max(0.001, 0.5 / float(rate))
                ),
                "Audio duration differs. Align the mix first or allow end padding/trimming with --fit-audio.",
            )
            audio_hash = digest(audio)
            cmd += ["-protocol_whitelist", "file", "-i", str(audio)]
        cmd += [
            "-map",
            "0:V:0",
            "-vf",
            ",".join(filters),
            "-fps_mode",
            "passthrough",
            "-c:v",
            encoder,
            "-pix_fmt",
            pix,
            "-color_primaries",
            "bt709",
            "-color_trc",
            a.transfer,
        ]
        if fmt != "ffv1":
            cmd += ["-colorspace", "bt709", "-color_range", "tv"]
        if fmt == "h264":
            trc = 13 if a.transfer == "iec61966-2-1" else 1
            cmd += [
                "-crf",
                "17",
                "-movflags",
                "+faststart+write_colr",
                "-x264-params",
                f"colorprim=1:transfer={trc}:colormatrix=1",
            ]
        if fmt == "vp9":
            cmd += ["-crf", "22", "-b:v", "0"]
            if a.audio:
                available = run("ffmpeg", "-hide_banner", "-v", "error", "-encoders")
                audio_encoders = {
                    line.split()[1]
                    for line in available.splitlines()
                    if line.lstrip().startswith(b"A") and len(line.split()) > 1
                }
                if b"libvorbis" not in audio_encoders:
                    require(
                        b"libopus" in audio_encoders,
                        "WebM audio requires an FFmpeg build with libvorbis or libopus",
                    )
                    aenc, acodec = "libopus", "opus"
                    print("Using Opus for WebM audio because libvorbis is unavailable.")
        if fmt.startswith("prores"):
            cmd += [
                "-profile:v",
                "4" if alpha else "3",
                "-movflags",
                "+write_colr",
                "-bsf:v",
                f"prores_metadata=color_primaries=1:color_trc={13 if a.transfer == 'iec61966-2-1' else 1}:colorspace=1",
            ]
        if a.audio:
            cmd += [
                "-map",
                "1:a:0",
                "-af",
                f"asetpts=PTS-STARTPTS,apad,atrim=duration={duration:.12f}",
                "-c:a",
                aenc,
            ]
        cmd += ["-map_metadata", "-1", str(movie)]
        run(*cmd)
        result = probe(movie)
        video = probe(movie, True)
        stream = video["streams"][0]
        require(
            (stream["codec_name"], stream["width"], stream["height"]) == (codec, w, h),
            "Unexpected codec or dimensions",
        )
        require(
            (
                stream.get("color_primaries"),
                stream.get("color_transfer"),
                stream.get("color_space"),
            )
            == ("bt709", a.transfer, matrix),
            "Decoded color labels differ. Check your encoder, container and display pipeline.",
        )
        if alpha and channels == 6:
            require(
                stream["pix_fmt"].startswith(("yuva", "bgra", "rgba", "gbrap")),
                "Output lost its alpha channel",
            )
        times = [
            Fraction(f["best_effort_timestamp"]) * Fraction(stream["time_base"])
            for f in video["frames"]
        ]
        require(len(times) == count, "Decoded frame count differs")
        tick = Fraction(stream["time_base"])
        require(
            all(times[i] > times[i - 1] for i in range(1, count)),
            "Non-increasing presentation times",
        )
        error = max(abs(t - times[0] - i / rate) for i, t in enumerate(times))
        require(error <= tick, "Decoded timestamps differ from the requested rate")
        require(
            abs(float(result["format"]["duration"]) - duration)
            <= max(float(tick) * 2, 0.025),
            "Unexpected container duration",
        )
        if a.audio:
            require(
                any(x.get("codec_name") == acodec for x in result["streams"]),
                "Unexpected audio codec",
            )
            run(
                "ffmpeg",
                "-nostdin",
                "-v",
                "error",
                "-xerror",
                "-i",
                movie,
                "-map",
                "0:a:0",
                "-f",
                "null",
                "-",
            )
            samples = json.loads(
                run(
                    "ffprobe",
                    "-v",
                    "error",
                    "-select_streams",
                    "a:0",
                    "-show_entries",
                    "stream=sample_rate:frame=nb_samples",
                    "-of",
                    "json",
                    movie,
                )
            )
            hz = int(samples["streams"][0]["sample_rate"])
            decoded_audio_seconds = (
                sum(int(f["nb_samples"]) for f in samples["frames"]) / hz
            )
            require(
                abs(decoded_audio_seconds - duration) <= max(0.025, 2048 / hz),
                "Unexpected decoded audio length",
            )
        report = {
            "decoded_audio_seconds": decoded_audio_seconds if a.audio else None,
            "file": target.name,
            "sha256": digest(movie),
            "sequence_sha256": source_hash,
            "first": first,
            "frames": count,
            "rate": str(rate),
            "seconds": duration,
            "max_timing_error_seconds": float(error),
            "audio_sha256": audio_hash,
            "settings": {
                k: str(v)
                for k, v in vars(a).items()
                if k not in ("frames", "output", "audio")
            },
            "decoded": result,
        }
        record = Path(tmp) / "receipt.json"
        record.write_text(json.dumps(report, indent=2) + "\n", encoding="utf8")
        os.link(movie, target)
        try:
            os.link(record, receipt)
        except OSError:
            target.unlink()
            raise
    print(f"{target} | {w}x{h} | {count} frames at {rate} fps | {duration:.6f} s")


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("frames", type=Path)
    p.add_argument("output", type=Path)
    p.add_argument(
        "--fps",
        required=True,
        help="Source and delivery rate, e.g. 30, 60 or 24000/1001",
    )
    p.add_argument("--pattern", default="frame-%04d.png")
    p.add_argument("--size", help="WIDTHxHEIGHT. Defaults to the render dimensions.")
    p.add_argument(
        "--fit",
        choices=["contain", "cover"],
        help="Explicitly pad or crop a different aspect ratio",
    )
    p.add_argument(
        "--preset",
        choices=FORMATS,
        help="Defaults by extension. MOV defaults to opaque ProRes HQ.",
    )
    p.add_argument(
        "--transfer",
        choices=["bt709", "iec61966-2-1"],
        default="iec61966-2-1",
        help="Label the existing RGB transfer. No HDR or display transform.",
    )
    p.add_argument(
        "--discard-alpha",
        action="store_true",
        help="Drop alpha, without compositing. Supply finished opaque RGB for normal viewing.",
    )
    p.add_argument(
        "--audio", type=Path, help="Aligned local mix starting at the first picture"
    )
    p.add_argument(
        "--fit-audio",
        action="store_true",
        help="Permit padding with silence or trimming at the end",
    )
    encode(p.parse_args())


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, KeyError, ZeroDivisionError) as exc:
        sys.exit(f"Export failed: {exc}")
