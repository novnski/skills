# Counterform source replay

This source-only example recreates an original 13⅓-second spatial optical film from generated geometry, material/ink coordinates and synthesized stereo sound. The C++17 renderer has no window, GPU, network or third-party asset dependency. Python needs NumPy and Pillow; FFmpeg/FFprobe need H.264 and AAC support. The tested setup used Blender only to inspect optional posed GLB exports, not to render the film. A recent C++17 compiler, Python 3.9+, NumPy/Pillow and FFmpeg 8 are suitable starting points; check versions on the target machine.

Run these commands from this directory in a fresh environment:

```sh
python3 export.py build
python3 export.py sound
python3 export.py cut
python3 export.py film
python3 export.py samples
python3 export.py poses
ffprobe -v error -count_frames -select_streams v:0 -show_entries stream=codec_name,width,height,r_frame_rate,nb_read_frames,color_primaries,color_transfer -of json Counterform.mp4
ffmpeg -v error -xerror -i Counterform.mp4 -map 0:v:0 -map 0:a:0 -f null -
```

`cut` makes a 640 × 360 working copy. `film` renders two disjoint frame partitions with one CPU thread each at 2560 × 1440, downsamples to a 1920 × 1080 H.264/AAC MP4 at 24 fps and writes a 48 kHz stereo WAV. `samples` emits final-size color/depth pairs; `poses` exports editable GLB snapshots of important geometry. All scratch stays in `.work/`. The expected film contains 320 video frames and runs 13.333333 seconds. Inspect the film at normal speed and compare adjacent registration and transfer frames; the commands establish export correctness, not perceptual quality.

The public copy preserves the repaired geometry, ink timing and synthesized sound. It omits earlier development files. The verifier checks the shipped source against `source-sha256.json`, decodes every frame, measures audio alignment, inspects embedded geometry, checks the moment of visual registration and compares a freshly rendered frame. Run `python3 export.py verify` after all stages, or use `bash replay.sh` for the complete build and verification. Inspect `review/verification.json` afterward. If intentionally adapting the source, retain the original manifest and document your new hashes separately before comparing derivatives. Allow several gigabytes of temporary disk space.
