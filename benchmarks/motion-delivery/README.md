# Movie delivery examples

Choose the requested application, editable format and playback target first. A film can come from a renderer, drawing package, compositing graph, editor, game engine, Python program or browser. Keep source timing and editable layers until delivery is approved. A screen recording of an editor is rarely a suitable movie master.

## Choose a path that runs on the recipient’s system

- For drawn frames, masks, cutouts and procedural textures, [Pillow](https://pillow.readthedocs.io/en/stable/reference/ImageDraw.html) and [NumPy](https://numpy.org/doc/stable/user/basics.broadcasting.html) can run without a desktop application. Work in arrays for dense fields. Supersample high-contrast moving edges and check the downsampled result through time.
- For tracking, lens calibration and image processing, consider OpenCV. Preserve frame timestamps separately when reading video and check channel order before passing images to an RGB library.
- For mathematical diagrams and explanatory motion, [Manim](https://docs.manim.community/en/stable/) provides a scene timeline. Check its renderer, font and optional LaTeX requirements before committing to it.
- For clip assembly, timing, overlays and sound, [MoviePy](https://zulko.github.io/moviepy/getting_started/updating_to_v2.html) and [PyAV](https://pyav.org/docs/stable/overview/installation.html) offer different levels of control. Check the installed major version. MoviePy 1 examples can fail on 2.
- Use Blender for real spatial staging, rigs, simulation and rendering when available. Render a short background proof before a full image sequence. In a supplied Houdini, Maya, After Effects, Nuke, Resolve, Unreal or other project, preserve its native editability and use its own supported export path. A Python render can deliver pictures but cannot promise an equivalent editable project.
- Browser delivery suits web integration and interaction. For an offline film, evaluate each frame at its exact time and encode the sequence. Keep the webpage, controls and debugging labels out of the pictures.

Check what is installed and usable. Test an actual round trip, including codec support. Use a project environment for optional packages. Do not silently replace an explicitly requested tool, native format or delivery spec. If the target cannot be produced locally, preserve the best editable intermediate and identify the exact missing dependency.

## Set the clock before producing frames

For a rate p/q, sample frame i at i × q/p seconds from the chosen origin. A six-second 60 fps shot contains 360 pictures indexed 0 through 359. For 30 fps, render 180 pictures over the same action. Changing the rate tag on those 180 pictures to 60 halves the duration. Preserve intentional held drawings. For fractional rates agree on the integer frame count and resulting end time. Align sound to that same clock.

Render the requested pixel dimensions and aspect at source. Recompose for a different aspect when the subject would be cut off. If the user leaves format open, a conventional opaque SDR viewing copy is H.264 in MP4. Retain alpha, HDR, wide gamut, deep data, source passes, edit handles or an image sequence when the downstream job requires them. Check the receiving application. Never silently round dimensions, flatten a matte or bake a display transform twice.

## Numbered frames with a local encoder

Both skills include the same optional export script. It takes consecutive, equally sized, display-ready 8-bit RGB or straight RGBA PNGs. The default pattern is frame-%04d.png. It needs Python 3.9 or newer and recent ffmpeg and ffprobe executables with the chosen codecs. Run from a checkout of this repository.

```sh
tool=skills/make-animation/scripts/export_sequence.py
python3 "$tool" frames film.mp4 --size 1920x1080 --fps 60 --audio mix.wav
python3 "$tool" portrait reel.webm --size 1080x1920 --fps 30
python3 "$tool" transparent overlay.mov --preset prores-alpha --fps 24000/1001
python3 "$tool" archive lossless.mkv --fps 25
```

MOV defaults to ProRes HQ. Transparent ProRes uses 4444. WebM uses VP9 with optional Vorbis or Opus audio. MKV uses FFV1. The transfer option labels an existing sRGB or BT.709 transfer. It cannot perform a scene-to-display transform. Keep high-bit-depth or scene-linear work in its original pipeline. The explicit fit options permit padding or cropping. For transparent edges render at delivery size and inspect over light and dark backgrounds. The JSON receipt records source hashes, decoded stream details and timing checks. Verify sound sync, motion, framing and color perceptually as well.

## Silent MP4 without system encoder commands

The optional example here uses [PyAV binary wheels](https://pyav.org/docs/stable/overview/installation.html), which can include FFmpeg libraries. It launches no external encoder. Wheel and codec availability vary. It expects opaque RGB frames at final size, even dimensions and a new output name. It does not mix audio or manage color. For precise color delivery, use a managed export and verify in the destination viewer.

```sh
uv run --no-project --with av --with Pillow python benchmarks/motion-delivery/encode_with_pyav.py frames movie.mp4 --fps 30000/1001
```

Alternatively install av and Pillow into the project's Python environment. The script sets each frame's presentation time, flushes delayed encoder packets, reopens the movie and checks the whole decode. The development check used PyAV 19.0.2 and Pillow 13.0.0 with an empty executable search path inside the encoding process. Independent ffprobe readback returned 60 frames at 30000/1001 fps, or 2.002 seconds.

## Reproduce the delivery checks

Run the shell script below with Bash, Python 3.9+ with Pillow, and recent FFmpeg tools. Set PYTHON to the environment's Python executable if needed. It creates an isolated temporary directory, prints the path and retains the test media and receipts. The synthetic frames test encoding contracts only.

```sh
bash benchmarks/motion-delivery/replay.sh
```

The replay also inspects the exported wide movie and a lossless copy with an intentional one-frame flash. It checks that the scan finds that frame, extracts its neighbors, preserves the source cadence and does not mistake the clean control for the flash. Set `INSPECTOR` to test an independently installed Make Animation inspector.

## Original production examples

- [Molt](molt/) uses instanced geometry, a moving field and a surface coverage check. Its source explains how contact and the second transformation changed after review.
- [Quicksilver](quicksilver/) couples plucked liquid strands, traveling droplets, crowns and synthesized bass. It includes the request and the later direction.
- [Comparison notes](comparisons.md) distinguish fresh builds, guided revisions, preferences and exhibition judgments.

These are optional examples outside the installed packages. Their visual language belongs to each project.
