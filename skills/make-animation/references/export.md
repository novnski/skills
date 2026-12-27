# Export and verify the actual media

Specify width, height, pixel aspect, rational frames per second, frame count and intended duration. Sample motion by frame index divided by the exact rate. A 120-frame film at 60000/1001 fps lasts 2.002 seconds. Decide whether a requested duration means exact wall time or a whole frame count, and state rounding. Keep a continuous numbered sequence with the correct first index. Inspect an early, middle, adjacent transition and last frame before encoding.

Choose the container and codec for the actual destination. H.264 MP4 is a common opaque viewing file. VP9 WebM can carry alpha in supported players. ProRes 4444 MOV carries edit-friendly alpha. ProRes HQ MOV is opaque. FFV1 MKV can be a lossless intermediate. PNG or EXR sequences preserve separate frame editing and passes. The optional `scripts/export_sequence.py` accepts display-ready SDR 8-bit RGB or straight RGBA PNG frames. It never silently retimes, flattens or treats them as HDR. It rejects size mismatch unless `--fit contain` or `--fit cover` is explicitly chosen. These are delivery choices, not visual direction.

```sh
python3 scripts/export_sequence.py frames film.mp4 --fps 24 --size 1280x720
python3 scripts/export_sequence.py frames film.mp4 --fps 60000/1001 --size 1920x1080 --audio mix.wav --fit-audio
python3 scripts/export_sequence.py alpha-frames overlay.mov --fps 30 --preset prores-alpha
```

For WebM with audio, the helper uses VP9 with Vorbis when FFmpeg includes `libvorbis`, otherwise Opus via `libopus`. Check the receipt's decoded audio codec and the destination player. If a specific codec is required, use a compatible build or the destination's own exporter. Silent WebM needs neither audio encoder.

The helper requires Python 3.9 or later plus current FFmpeg and FFprobe on PATH. It writes a JSON receipt only after full decode and stream checks. `--pattern` selects another consecutive naming scheme. `--fit-audio` explicitly permits end padding or trimming. Without it, align the audio mix to the picture first. Keep the first audible event on the intended frame. Do not use `-shortest` casually. In a 60000/1001 test, a two-second cue and 120 PNG frames lost the last picture frame under `-shortest`, while an encode without it preserved all 120 over 2.002 seconds. See `scripts/inspect_motion.py` for optional decoded frame intervals and boundary samples.

A transfer label does not transform pixels. The helper's default sRGB transfer or optional `--transfer bt709` labels the already prepared SDR values. Check source interpretation, working space, output tags and the intended player's appearance. For alpha, decode a sample over light and dark backdrops and inspect partially transparent edges. For audio, check start, end, channels, peak and synchronization by listening when possible. FFprobe should read the exact size, rational rate, frame count, codec, pixel format, alpha support, color tags, duration and audio. A file that exists or a command with exit zero does not prove the picture or mix is correct.

If FFmpeg CLI is unavailable but a Python environment can install packages, PyAV and Pillow are a tested package-only route for a silent H.264 MP4 at 30000/1001 fps. PyAV wheels bundle FFmpeg libraries, so this still relies on an encoder library. Confirm the output with PyAV decode and check licensing/deployment. Use a native DCC or editor export when its project and delivery contract require that format.
