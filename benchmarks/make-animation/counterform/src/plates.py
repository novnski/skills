"""Windowless temporal inspection sheets from decoded RGB. Frame zero is first."""
from PIL import Image,ImageDraw,ImageFont
import subprocess as sp
from pathlib import Path

def strips(movie,out,prefix):
    out.mkdir(exist_ok=True)
    w,h=320,180
    ff=['ffmpeg','-nostdin','-loglevel','error','-cpucount','1','-threads','1','-filter_threads','1','-i',str(movie),'-an',
        '-vf',f'scale={w}:{h}:flags=area','-pix_fmt','rgb24','-threads:v','1','-f','rawvideo','-']
    raw=sp.check_output(ff)
    n=len(raw)//(w*h*3)
    def strip(name,indices,columns):
        rows=(len(indices)+columns-1)//columns
        sheet=Image.new('RGB',(columns*w,rows*(h+20)),(24,26,29))
        draw=ImageDraw.Draw(sheet)
        for pos,index in enumerate(indices):
            a=index*w*h*3
            fr=Image.frombytes('RGB',(w,h),raw[a:a+w*h*3])
            x,y=(pos%columns)*w,(pos//columns)*(h+20)
            sheet.paste(fr,(x,y));draw.text((x+6,y+h+2),f'{index:03d}    {index/24:.3f} s',fill=(222,222,215))
        sheet.save(out/f'{prefix}-{name}.jpg',quality=94,subsampling=0)
    strip('sequence',[0,15,27,37,51,62,63,80,95,103,117,127,128,147,165,180,191,201,218,227,232,240,247,254,262,273,287,301,313,n-1],5)
    strip('arrival',list(range(186,203)),4)
    strip('departure',list(range(202,219)),4)
    strip('tendon',[225,228,231,234,237,240,243,246,249,252,255,258],4)
    if prefix=='final':
        pages=out/'exposures'
        pages.mkdir(exist_ok=True)
        for first in range(0,n,80):
            sheet=Image.new('RGB',(8*192,10*124),(24,26,29))
            draw=ImageDraw.Draw(sheet)
            for index in range(first,min(n,first+80)):
                pos=index-first; x,y=192*(pos%8),124*(pos//8); a=index*w*h*3
                im=Image.frombytes('RGB',(w,h),raw[a:a+w*h*3])
                sheet.paste(im.resize((192,108),Image.Resampling.LANCZOS),(x,y))
                draw.text((x+4,y+108),str(index),fill=(221,221,214))
            sheet.save(pages/f'{first:03}-{min(n-1,first+79):03}.jpg',quality=91)
    return n
