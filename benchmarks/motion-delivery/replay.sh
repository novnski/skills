#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
tool=${TOOL:-"$PWD/../../skills/make-animation/scripts/export_sequence.py"}
py=${PYTHON:-python3}
d=$(mktemp -d "${TMPDIR:-/tmp}/motion-delivery.XXXXXX");cd "$d";echo "$d"
"$py" - <<'PY'
from PIL import Image,ImageDraw
from pathlib import Path
for folder,mode,size,n in [('wide source','RGB',(320,180),60),('alpha','RGBA',(320,180),24),('odd','RGBA',(321,181),6)]:
 Path(folder).mkdir()
 for i in range(n):
  im=Image.new(mode,size,(20,45,120,0) if mode=='RGBA' else (20,45,120))
  draw=ImageDraw.Draw(im)
  draw.ellipse((10+i,20,120+i,135),fill=(248,96,19,128) if mode=='RGBA' else (248,96,19))
  draw.rectangle((190,60,250,100),fill=(206,192,170,255) if mode=='RGBA' else (206,192,170))
  im.save(f'{folder}/frame-{i+1001:04d}.png')
PY
ffmpeg -v error -f lavfi -i 'sine=duration=1:frequency=440:sample_rate=48000' mix.wav
ex(){ "$py" "$tool" "$@"; }
ex 'wide source' wide.mp4 --fps 60 --size 1280x720 --fit contain --audio mix.wav
ex 'wide source' portrait.webm --fps 30 --size 360x640 --fit cover --audio mix.wav --fit-audio
ex alpha matte.mov --preset prores-alpha --fps 24000/1001
ex 'wide source' edit.mov --fps 30 --transfer bt709
ex odd odd.mkv --fps 30
reject(){ if ex "$@" 2>expected.log; then echo "Unexpected pass $*";exit 1;fi; cat expected.log | head -c 180; echo; }
reject 'wide source' wide.mp4 --fps 60
reject alpha lost.mp4 --fps 24
reject 'wide source' crop.mp4 --fps 60 --size 360x640
reject 'wide source' bad-audio.mp4 --fps 30 --audio mix.wav
mv odd/frame-1003.png saved.png
reject odd gap.mkv --fps 30
cp alpha/frame-1001.png odd/frame-1003.png
reject odd mismatch.mkv --fps 30
mv saved.png odd/frame-1003.png
head -c 35 odd/frame-1003.png > corrupt; mv corrupt odd/frame-1003.png
reject odd corrupt.mkv --fps 30
"$py" - <<'PY'
import json,subprocess as sp
from pathlib import Path
for f,codec,size,n in [('wide.mp4','h264',(1280,720),60),('portrait.webm','vp9',(360,640),60),('matte.mov','prores',(320,180),24),('edit.mov','prores',(320,180),60),('odd.mkv','ffv1',(321,181),6)]:
 r=json.loads(Path(f+'.json').read_text());s=r['decoded']['streams'][0]
 assert (s['width'],s['height'])==size and s['codec_name']==codec and r['frames']==n
 assert s['color_primaries']=='bt709' and s['color_transfer']==('bt709' if f=='edit.mov' else 'iec61966-2-1')
 if f in ['matte.mov','odd.mkv']:
  raw=sp.check_output(['ffmpeg','-v','error','-i',f,'-vf','alphaextract,format=gray','-frames:v','1','-f','rawvideo','-'])
  assert all(abs(raw[y*size[0]+x]-a)<=2 for x,y,a in [(0,0,0),(70,80,128),(210,80,255)])
for f in ['lost.mp4','crop.mp4','bad-audio.mp4','gap.mkv','mismatch.mkv','corrupt.mkv']:
 assert not Path(f).exists() and not Path(f+'.json').exists()
print('Five deliveries verified, including decoded alpha samples. Seven failure paths rejected.')
PY
