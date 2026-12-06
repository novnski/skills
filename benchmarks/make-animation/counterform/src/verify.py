"""Verify the encoded streams, live geometry, proof plates, timing, and provenance."""
import hashlib
import json
import struct
import subprocess as sp
import time
import wave
from datetime import datetime,timezone
from pathlib import Path
import numpy as np
from PIL import Image
from plates import strips
from material_check import compare

def sha(path):
    h=hashlib.sha256()
    with path.open('rb') as src:
        for block in iter(lambda:src.read(1024*1024),b''):h.update(block)
    return h.hexdigest()
def write(path,value):path.write_text(json.dumps(value,indent=2)+'\n')
FF=['ffmpeg','-nostdin','-hide_banner','-loglevel','error','-xerror','-cpucount','1','-filter_threads','1','-filter_complex_threads','1']
def av(path):
    return json.loads(sp.check_output(['ffprobe','-v','error','-cpucount','1','-threads','1','-show_streams','-show_format','-of','json',str(path)]))
def replay(path,destination):
    args=FF+['-readrate','1','-threads','1','-i',str(path),'-map','0:v:0','-map','0:a:0',
             '-c:v','wrapped_avframe','-threads:v','1','-c:a','pcm_s16le','-threads:a','1','-stats_period','1','-progress','pipe:1','-f','null','-']
    begin=datetime.now(timezone.utc).isoformat()
    t=time.monotonic()
    result=sp.run(args,capture_output=True,text=True,check=True)
    wall=time.monotonic()-t
    batches=[]
    for packet in result.stdout.strip().split('progress='):
        if 'frame=' not in packet:continue
        batches.append(dict(line.split('=',1) for line in packet.splitlines() if '=' in line))
    assert result.stdout.strip().endswith('progress=end') and int(batches[-1]['frame'])==320
    write(destination,{'input':path.name,'input_sha256':sha(path),'started_utc':begin,'wall_seconds':round(wall,4),
           'method':'Real-time headless FFmpeg A/V replay to null. No display or speaker playback.',
           'argv':[str(Path(a).name) if a==str(path) else a for a in args],'exit':result.returncode,
           'decoder_stderr':result.stderr,'finished':True,'progress_samples':batches})

def inspect_scene(binary,frame):
    raw=sp.check_output([str(binary),'mesh','1',str(frame)])
    nv,nt,*camera=struct.unpack_from('<II7f',raw)
    verts=np.frombuffer(raw,dtype='<f4',count=nv*8,offset=36).reshape(-1,8)
    faces=np.frombuffer(raw,dtype='<i4',count=nt*5,offset=36+nv*32).reshape(-1,5)
    def unit(v):return v/np.linalg.norm(v)
    eye,at,k=np.array(camera[:3]),np.array(camera[3:6]),camera[6]
    f=unit(at-eye);r=unit(np.cross(f,[0,0,1]));u=np.cross(r,f)
    def proj(points):
        p=points-eye;return np.column_stack((p@r,p@u))*(1920*k/(p@f))[:,None]
    # Ideal ink plane uses the aperture pupil and axes at registration, for all frames.
    origin=np.array([0.,0.,2.01]);rf=unit(origin-np.array([.91,-7.75,4.67]))
    rr=unit(np.cross(rf,[0,0,1]));ru=np.cross(rr,rf)
    errors=[];depths=[]
    for j in range(15):
        ii=np.unique(faces[(faces[:,3]==4)&(faces[:,4]==230+j),:3])
        v=verts[ii]
        ideal=origin+v[:,6,None]*rr+v[:,7,None]*ru
        errors.append(np.linalg.norm(proj(v[:,:3])-proj(ideal),axis=1))
        depths.append(float(np.mean((v[:,:3]-eye)@f)))
    err=np.concatenate(errors)
    return {'frame':frame,'p95_projection_error_px':round(float(np.percentile(err,95)),4),
        'max_projection_error_px':round(float(err.max()),4),'mean_axial_depth_per_slat':[round(d,4) for d in depths]}

def check_glb(path):
    data=path.read_bytes()
    magic,ver,length,jslen=struct.unpack_from('<4sIII',data)
    assert magic==b'glTF' and ver==2 and length==len(data)
    doc=json.loads(data[20:20+jslen]);blob=data[28+jslen:]
    assert len(blob)==doc['buffers'][0]['byteLength']
    views=doc['bufferViews'];access=doc['accessors']
    for view in views:assert view['byteOffset']+view['byteLength']<=len(blob)
    def read(i):
        a=access[i];v=views[a['bufferView']]
        count={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']]
        return np.frombuffer(blob,dtype={5125:'<u4',5126:'<f4'}[a['componentType']],offset=v['byteOffset'],count=a['count']*count).reshape(-1,count)
    ntri=0
    for m in doc['meshes']:
        for p in m['primitives']:
            pos=read(p['attributes']['POSITION']);uv=read(p['attributes']['TEXCOORD_0'])
            idx=read(p['indices']);assert idx.max()<len(pos) and np.isfinite(pos).all() and np.isfinite(uv).all()
            ntri+=len(idx)//3
    slats=sum(x['name'].startswith('Slat ') for x in doc['meshes'])
    assert slats==15
    for im in doc['images']:
        import io
        v=views[im['bufferView']];start=v['byteOffset']
        Image.open(io.BytesIO(blob[start:start+v['byteLength']])).verify()
    return {'named_parts':len(doc['meshes']),'slats':slats,'triangles':ntri,'embedded_images':len(doc['images']),'camera':doc['cameras'][0]['name'],'sha256':sha(path)}

def verify(root):
    review=root/'review';movie=root/'Counterform.mp4';wav=root/'Counterform.wav';binary=root/'.work'/'press'
    meta=av(movie)
    v,a=meta['streams']
    assert (v['codec_name'],v['width'],v['height'],v['pix_fmt'],v['sample_aspect_ratio'])==('h264',1920,1080,'yuv420p','1:1')
    assert (v['r_frame_rate'],v['avg_frame_rate'],int(v['nb_frames']))==('24/1','24/1',320)
    assert (a['codec_name'],a['channels'],a['sample_rate'])==('aac',2,'48000')
    assert abs(float(v['duration'])-320/24)<.0001 and abs(float(a['duration'])-320/24)<.0001
    assert [v[k] for k in ('color_space','color_primaries','color_transfer','color_range')]==['bt709','bt709','iec61966-2-1','tv']
    out=review/'all-frames.framemd5'
    sp.run(FF+['-y','-threads','1','-i',str(movie),'-map','0:v:0','-map','0:a:0','-c:v','rawvideo','-threads:v','1','-c:a','pcm_s16le',
               '-threads:a','1','-f','framemd5',str(out)],check=True)
    rows=[row.split(',') for row in out.read_text().splitlines() if not row.startswith('#')]
    video=[x for x in rows if int(x[0])==0];audio=[x for x in rows if int(x[0])==1]
    assert len(video)==320 and [int(r[2]) for r in video]==list(range(320)) and all(int(r[3])==1 for r in video)
    # Encoders may expose a trailing partial AAC access unit. Correlate precisely the logical PCM extent.
    enc=np.frombuffer(sp.check_output(FF+['-threads','1','-i',str(movie),'-vn','-f','s16le','-threads:a','1','-']),'<i2').reshape(-1,2)
    with wave.open(str(wav),'rb') as src:
        assert (src.getnframes(),src.getframerate(),src.getnchannels())==(640000,48000,2)
        pcm=np.frombuffer(src.readframes(640000),'<i2').reshape(-1,2)
    assert len(enc)>=len(pcm)
    correlations={}
    for f in (0,63,128,198,228,251,296,312):
        lo=2000*f;hi=min(lo+16000,len(pcm))
        correlations[f]=[round(float(np.corrcoef(pcm[lo:hi,j],enc[lo:hi,j])[0,1]),6) for j in range(2)]
    assert min(min(a) for a in correlations.values())>.93
    assert strips(movie,review,'final')==320
    reg=[inspect_scene(binary,f) for f in (191,197,201,209,218,226)]
    assert reg[2]['max_projection_error_px']<.02 and reg[-1]['p95_projection_error_px']>50
    poses={p.name:check_glb(p) for p in sorted((root/'poses').glob('*.glb'))}
    assert len(poses)==3
    samples={}
    for p in sorted((root/'evidence').glob('*-depth.png')):
        im=Image.open(p);assert im.size==(1920,1080) and im.mode.startswith('I;16')
        rgb=p.with_name(p.name.replace('-depth',''))
        color=Image.open(rgb);assert color.size==im.size and color.mode=='RGB'
        samples[p.stem]={'near':float(im.info['near']),'far':float(im.info['far']),'color_sha256':sha(rgb),'depth_sha256':sha(p)}
    assert len(samples)==7
    material_differences=compare(root,FF)
    expected=json.loads((root/'source-sha256.json').read_text())
    actual={name:sha(root/name) for name in expected}
    if not expected or expected!=actual:
        raise ValueError('Source changed since packaging. Review the edits and record a new source manifest for a derivative.')
    reference=(root/'.work'/'master-rgb.sha256')
    # An archived receipt can be checked independently after the disposable spool is removed.
    if not reference.exists():reference=review/'master-rgb.sha256'
    checksum=hashlib.sha256(sp.check_output([str(binary),'rgb','1','201','201','2560','1440'])).hexdigest()
    assert checksum==reference.read_text().strip()
    (review/'master-rgb.sha256').write_text(checksum+'\n')
    replay(movie,review/'replay.json')
    receipt={'film_sha256':sha(movie),'wav_sha256':sha(wav),'decoded_video_frames':len(video),'unique_frame_hashes':len(set(x[-1] for x in video)),
            'video_pts':'0..319, time base 1/24; duration one tick each','duration_seconds':320/24,'picture':{k:v[k] for k in
            ('codec_name','width','height','pix_fmt','r_frame_rate','sample_aspect_ratio','color_space','color_primaries','color_transfer','color_range')},
            'sound':{'codec':a['codec_name'],'sample_rate':48000,'channels':2,'logical_samples_per_channel':len(pcm),'decoded_samples_with_padding':len(enc),
            'decoded_blocks':len(audio),'wav_peak_dbfs':round(float(20*np.log10(np.max(np.abs(pcm.astype(float)))/32768)),3),
            'decoded_peak_dbfs':round(float(20*np.log10(np.max(np.abs(enc.astype(float)))/32768)),3),'L_R_correlation':round(float(np.corrcoef(pcm.T)[0,1]),4),
            'AAC_vs_WAV_correlation_at_frame':correlations},'two_stream_decode':'all-frames.framemd5','timed_replay':'replay.json',
            'geometry_registration':reg,'rerendered_frame_201_raw_RGB_sha256':checksum,'posed_geometry':poses,
            'full_size_material_depth':samples,'decoded_vs_RGB_plate_mean_absolute_8bit_difference':material_differences,
            'unchanged_provenance_files':len(actual),'decoder':sp.check_output(['ffmpeg','-version'],text=True).splitlines()[0]}
    write(review/'verification.json',receipt)
