#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
PYTHON="${PYTHON:-python3}"
"$PYTHON" export.py build
"$PYTHON" export.py sound
"$PYTHON" export.py cut
"$PYTHON" export.py film
"$PYTHON" export.py samples
"$PYTHON" export.py poses
"$PYTHON" export.py verify
ffprobe -v error -count_frames -select_streams v:0 -show_entries stream=codec_name,width,height,r_frame_rate,nb_read_frames,color_primaries,color_transfer -of json Counterform.mp4
ffmpeg -v error -xerror -i Counterform.mp4 -map 0:v:0 -map 0:a:0 -f null -
