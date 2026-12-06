#!/usr/bin/env python3
"""Windowless, sequential CPU export. Run from any working directory."""
import os
from pathlib import Path
import subprocess as sp
import sys
from concurrent.futures import ThreadPoolExecutor
import json,hashlib
ROOT=Path(__file__).resolve().parent
SRC=ROOT/'src'
WORK=ROOT/'.work'
WORK.mkdir(exist_ok=True)
os.environ['TMPDIR']=str(WORK)
for k in ['OMP_NUM_THREADS','OPENBLAS_NUM_THREADS','MKL_NUM_THREADS','VECLIB_MAXIMUM_THREADS','NUMEXPR_NUM_THREADS']:
    os.environ[k]='1'
sys.dont_write_bytecode=True
sys.path.insert(0,str(SRC))
from PIL import Image
from PIL.PngImagePlugin import PngInfo
import numpy as np
from sound import score,FRAMES

FF=['ffmpeg','-nostdin','-hide_banner','-loglevel','error','-y','-cpucount','1','-filter_threads','1','-filter_complex_threads','1']
BIN=WORK/'press'
WAV=ROOT/'Counterform.wav'
MOV=ROOT/'Counterform.mp4'
DRAFT=ROOT/'review'/'complete-cut.mp4'
POSES=[('release',37),('bore',103),('register',201),('parallax',227),('tendon',237),('transfer',262),('proof',313)]
def build():
    files=list(SRC.glob('*.hpp'))+[SRC/'render.cpp']
    if BIN.exists() and BIN.stat().st_mtime>=max(f.stat().st_mtime for f in files):return
    comp=[os.environ.get('CXX','c++')]
    sdk=Path('/Library/Developer/CommandLineTools/SDKs/MacOSX.sdk')
    if sys.platform=='darwin' and sdk.exists() and 'CXX' not in os.environ:
        comp=['/Library/Developer/CommandLineTools/usr/bin/clang++','-isysroot',str(sdk)]
    sp.run(comp+['-std=c++17','-O3','-ffp-contract=off',str(SRC/'render.cpp'),'-o',str(BIN)],check=True)
def render(op,first,last,w,h,output):
    sp.run([str(BIN),op,'1',str(first),str(last),str(w),str(h)],stdout=output,check=True)
def encode(raw,path,w,h,outw,outh):
    tmp=WORK/(path.stem+'-encode.mp4')
    sp.run(FF+['-f','rawvideo','-threads','1','-pix_fmt','rgb24','-video_size',f'{w}x{h}','-framerate','24','-i',str(raw),
        '-threads','1','-i',str(WAV),'-map','0:v:0','-map','1:a:0',
        '-vf',f'scale={outw}:{outh}:flags=lanczos+accurate_rnd:out_color_matrix=bt709:out_range=tv,format=yuv420p,setsar=1',
        '-c:v','libx264','-preset','fast','-crf','15','-threads:v','1','-x264-params','threads=1:lookahead_threads=1:sync-lookahead=0',
        '-bsf:v','h264_metadata=colour_primaries=1:transfer_characteristics=13:matrix_coefficients=1:video_full_range_flag=0',
        '-colorspace','bt709','-color_primaries','bt709','-color_trc','iec61966-2-1','-color_range','tv',
        '-c:a','aac','-b:a','288k','-threads:a','1','-movie_timescale','48000',
        '-movflags','+faststart+write_colr',str(tmp)],check=True)
    path.parent.mkdir(exist_ok=True);os.replace(tmp,path)
def film(rough):
    score(WAV)
    w,h=(640,360) if rough else (2560,1440)
    raw=WORK/('draft.rgb' if rough else 'master.rgb')
    # Two nonoverlapping writes to a pre-sized spool, one single-thread renderer
    # per range. The encoder starts after both render workers have exited.
    stride=w*h*3
    with raw.open('wb') as out:out.truncate(stride*FRAMES)
    def span(first,last):
        with raw.open('r+b',buffering=0) as out:
            out.seek(first*stride)
            render('rgb',first,last,w,h,out)
    with ThreadPoolExecutor(max_workers=2) as pool:
        futures=[pool.submit(span,0,159),pool.submit(span,160,319)]
        for job in futures:job.result()
    with raw.open('rb') as out:
        out.seek(201*stride)
        digest=hashlib.sha256(out.read(stride)).hexdigest()
    (WORK/('rough-rgb.sha256' if rough else 'master-rgb.sha256')).write_text(digest+'\n')
    encode(raw,DRAFT if rough else MOV,w,h,640 if rough else 1920,360 if rough else 1080)
    raw.unlink()
    if rough:
        from plates import strips
        strips(DRAFT,ROOT/'review','cut')
def samples():
    for key,f in POSES:
        base=ROOT/'evidence'/f'{key}-{f:03}'
        base.parent.mkdir(exist_ok=True)
        def frame(op,w,h):
            return sp.check_output([str(BIN),op,'1',str(f),str(f),str(w),str(h)])
        # This is the material RGB frame before YUV conversion. Depth is independently sampled at final size.
        im=Image.frombytes('RGB',(2560,1440),frame('rgb',2560,1440))
        im.resize((1920,1080),Image.Resampling.LANCZOS).save(str(base)+'.png',compress_level=4)
        z=np.frombuffer(frame('depth',1920,1080),dtype='<f4').reshape(1080,1920)
        near,far=float(z.min()),float(z.max())
        info=PngInfo()
        info.add_text('near',str(near));info.add_text('far',str(far))
        info.add_text('quantity','Camera-axis depth in scene units. z = far - gray/65535*(far-near).')
        Image.fromarray(np.uint16(np.rint((far-z)*(65535/(far-near))))).save(str(base)+'-depth.png',pnginfo=info,compress_level=4)
def poses():
    from poses import export
    for key,f in POSES:
        if key in ('bore','register','tendon'):export(BIN,ROOT,key,1,f)
def main():
    import argparse
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('step',choices=['all','build','cut','film','sound','samples','poses','verify','replay'])
    step=p.parse_args().step
    build()
    if step in ('cut','all'):film(True)
    if step in ('film','all'):film(False)
    if step=='sound':score(WAV)
    if step in ('samples','all'):samples()
    if step in ('poses','all'):poses()
    if step in ('verify','replay','all'):
        from verify import verify,replay
        if step=='replay':replay(MOV,ROOT/'review'/'replay.json')
        else:verify(ROOT)
if __name__=='__main__':main()
