"""Encode a silent RGB PNG sequence with PyAV and Pillow. No external program is invoked."""

import argparse
import os
import re
import tempfile
from fractions import Fraction
from pathlib import Path

import av
from PIL import Image


def require(condition, message):
    if not condition:
        raise ValueError(message)


def encode(folder, output, rate):
    require(
        rate > 0 and output.suffix.lower() == ".mp4",
        "Choose a positive rate and an MP4 destination",
    )
    require(not os.path.lexists(output), "Choose a new output path")
    files = sorted(
        (int(m[1]), p)
        for p in folder.iterdir()
        if (m := re.fullmatch(r"frame-([0-9]+)\.png", p.name))
    )
    require(files, "No frame-NNNN.png files")
    with Image.open(files[0][1]) as first:
        size = first.size
    require(
        all(d % 2 == 0 for d in size), "Render even dimensions for this 4:2:0 preset"
    )
    with tempfile.TemporaryDirectory(dir=output.parent) as tmp:
        movie = Path(tmp) / "film.mp4"
        with av.open(str(movie), "w") as mux:
            stream = mux.add_stream("libx264", rate=rate)
            stream.width, stream.height = size
            stream.pix_fmt = "yuv420p"
            stream.options = {"crf": "17"}
            for index, (number, file) in enumerate(files):
                require(
                    number == files[0][0] + index, "Missing or duplicated frame number"
                )
                with Image.open(file) as image:
                    require(
                        image.mode == "RGB"
                        and image.size == size
                        and "transparency" not in image.info
                        and not getattr(image, "is_animated", False),
                        "Use separate opaque RGB stills at the final size",
                    )
                    frame = av.VideoFrame.from_image(image)
                frame.pts = index
                frame.time_base = 1 / rate
                for packet in stream.encode(frame):
                    mux.mux(packet)
            for packet in stream.encode():
                mux.mux(packet)
        with av.open(str(movie)) as source:
            require(source.streams.video[0].codec_context.name == "h264", "Wrong codec")
            count = 0
            for frame in source.decode(video=0):
                require((frame.width, frame.height) == size, "Size changed")
                require(
                    abs(frame.pts * frame.time_base - count / rate) <= frame.time_base,
                    "Unexpected timestamp",
                )
                count += 1
            require(count == len(files), "Missing frames after decode")
        os.link(movie, output)
    print(
        f"{output.name} | {size[0]}x{size[1]} | {count} frames | {rate} fps | {float(count / rate):.6f} s"
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("folder", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--fps", type=Fraction, required=True)
    args = parser.parse_args()
    encode(args.folder, args.output, args.fps)
