"""Compare delivery-size RGB with the photographed material plates and show 1:1 crops."""
from PIL import Image,ImageDraw
import numpy as np
import subprocess as sp

def compare(root,ff):
    frames=[('release',37,780,445),('bore',103,1260,670),('register',201,875,370),
            ('parallax',227,1000,535),('tendon',237,795,500),('transfer',262,900,405),
            ('proof',313,840,435)]
    select='+'.join(f'eq(n\\,{f})' for _,f,_,_ in frames)
    args=ff+['-threads','1','-i',str(root/'Counterform.mp4'),'-an','-vf',f'select={select},format=rgb24',
             '-fps_mode','passthrough','-threads:v','1','-f','rawvideo','-']
    cropw,croph=432,244
    sheet=Image.new('RGB',(cropw*3,(croph+24)*3),(24,26,29))
    draw=ImageDraw.Draw(sheet)
    results={}
    with sp.Popen(args,stdout=sp.PIPE) as proc:
        for i,(name,f,x,y) in enumerate(frames):
            raw=proc.stdout.read(1920*1080*3)
            assert len(raw)==1920*1080*3
            im=Image.frombytes('RGB',(1920,1080),raw)
            ref=Image.open(root/'evidence'/f'{name}-{f:03d}.png')
            difference=np.abs(np.asarray(im).astype('int16')-np.asarray(ref))
            results[f]=round(float(difference.mean()),4)
            tx,ty=cropw*(i%3),(croph+24)*(i//3)
            sheet.paste(im.crop((x,y,x+cropw,y+croph)),(tx,ty))
            draw.text((tx+6,ty+croph+4),f'{f:03d}   {name}   /   delivery pixels',fill=(221,221,214))
        assert not proc.stdout.read(1) and proc.wait()==0
    sheet.save(root/'review'/'material-details.jpg',quality=97,subsampling=0)
    return results
