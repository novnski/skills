#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
test "$(find frames -name 'frame-*.png' | wc -l | tr -d ' ')" = 720
ffmpeg -v error -nostdin -n -threads 2 -framerate 60 -i frames/frame-%04d.png -i score.wav -filter_threads 2 -vf 'scale=1920:1080:flags=lanczos:out_color_matrix=bt709:out_range=tv,format=yuv420p,setparams=range=limited:color_primaries=bt709:color_trc=iec61966-2-1:colorspace=bt709' -c:v libx264 -threads 2 -preset medium -crf 17 -x264-params colorprim=1:transfer=13:colormatrix=1 -fps_mode passthrough -c:a aac -b:a 224k -movflags +faststart+write_colr art/film.mp4
ffmpeg -v error -nostdin -n -ss 2.45 -i art/film.mp4 -frames:v 1 -q:v 2 art/poster.jpg
