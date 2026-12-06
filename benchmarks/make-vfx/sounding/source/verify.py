"""Check decoding, frame times, sample alignment, passes, source and input integrity."""
import hashlib
import json
from fractions import Fraction
from pathlib import Path
import subprocess
import sys
import wave
import numpy as np
from PIL import Image
from production import FF, FRAMES, ROOT, WORK, COUNT, PROOFS

def sha(p):
    return hashlib.sha256(Path(p).read_bytes()).hexdigest()

def probe(p,*opts):
    return json.loads(subprocess.check_output(["ffprobe","-v","error","-cpucount","1","-threads","1",
                                              *opts,"-of","json",str(p)]))

def correlation(a,b):
    return float(np.corrcoef(a,b)[0,1])

def check(p,start,count):
    streams=probe(p,"-show_streams")["streams"]
    assert len(streams)==2
    video,sound=streams
    assert (video["codec_name"],video["width"],video["height"],video["pix_fmt"])==("h264",1920,1080,"yuv420p")
    assert video["sample_aspect_ratio"]=="1:1" and video["display_aspect_ratio"]=="16:9"
    assert (video["color_space"],video["color_primaries"],video["color_transfer"],video["color_range"])==("bt709","bt709","iec61966-2-1","tv")
    assert video["r_frame_rate"]==video["avg_frame_rate"]=="60/1"
    frames=probe(p,"-select_streams","v:0","-show_frames","-show_entries","frame=pts,duration")["frames"]
    tb=Fraction(video["time_base"])
    assert len(frames)==count and int(video["duration_ts"])*tb==Fraction(count,60)
    for i,f in enumerate(frames):
        assert int(f["pts"])*tb==Fraction(i,60) and int(f["duration"])*tb==Fraction(1,60)
    dec=FF+["-xerror","-hwaccel","none","-threads","1","-err_detect","explode","-i",str(p)]
    data=subprocess.check_output(dec+["-map","0:v:0","-an","-fps_mode","passthrough","-f","framehash",
                                      "-hash","sha256","-threads","1","-"]).decode()
    hashes=[r.split(",")[-1].strip() for r in data.splitlines() if r and not r.startswith("#")]
    assert len(set(hashes))==len(hashes)==count
    assert sound["codec_name"]=="aac" and sound["channels"]==2 and sound["channel_layout"]=="stereo"
    assert sound["sample_rate"]=="48000" and sound["start_pts"]==video["start_pts"]==0
    samples=count*800
    assert int(sound["duration_ts"])*Fraction(sound["time_base"])==Fraction(samples,48000)
    raw=subprocess.check_output(dec+["-map","0:a:0","-vn","-threads","1","-c:a","pcm_f32le","-f","f32le","-"])
    audio=np.frombuffer(raw,"<f4").reshape(-1,2)
    assert len(audio)>=samples
    with wave.open(str(WORK/"mix.wav"),"rb") as master:
        master.setpos(start*800)
        ref=np.frombuffer(master.readframes(samples),"<i2").reshape(-1,2)/32768.
    trimmed=audio[:samples]
    channel_corr=[correlation(trimmed[:,c],ref[:,c]) for c in range(2)]
    assert min(channel_corr)>.97 and np.max(np.abs(trimmed))<1
    # Search plus or minus 1024 samples around the PCM alignment, three windows.
    offsets=[]
    for mid in np.linspace(4000,samples-4300,3,dtype=int):
        part=ref[mid:mid+2048,0]; near=trimmed[mid-1024:mid+3072,0]
        xc=np.correlate(near,part,mode="valid")
        offsets.append({"master_sample":int(start*800+mid),"best_lag_samples":int(np.argmax(xc))-1024})
    assert all(abs(m["best_lag_samples"])<=2 for m in offsets)
    native=[sha(FRAMES/f"f{i:04}.png") for i in range(start,start+count)]
    assert len(set(native))==count
    return {"file":str(p),"sha256":sha(p),"video":{"codec":video["codec_name"],"format":video["pix_fmt"],
             "size":[1920,1080],"rate":video["r_frame_rate"],"average_rate":video["avg_frame_rate"],"time_base":str(tb),
             "exact_frame_interval":"1/60","decoded_frames":count,"distinct_native_pngs":len(set(native)),
             "distinct_decoded_hashes":len(set(hashes)),"first_pts":frames[0]["pts"],"last_pts":frames[-1]["pts"],
             "duration_seconds":str(Fraction(count,60)),"hash_of_ordered_decoded_hashes":hashlib.sha256("".join(hashes).encode()).hexdigest(),
             "range":video["color_range"],"matrix":video["color_space"],"transfer":video["color_transfer"]},
             "audio":{"codec":"aac","layout":"stereo","sample_rate":48000,"stream_start_sample":sound["start_pts"],
             "presentation_samples":samples,"raw_decoder_samples":len(audio),"padding_beyond_edit":len(audio)-samples,
             "peak":float(np.max(np.abs(trimmed))),"rms":np.sqrt(np.mean(trimmed**2,axis=0)).tolist(),
             "master_correlation_by_channel":channel_corr,"timing_windows":offsets}}

def pass_checks():
    records={}
    for p in sorted(Path("passes").glob("*/*.png")):
        with Image.open(p) as im:
            assert im.size==(1920,1080)
            value=np.asarray(im)
            assert int(value.max())>int(value.min())
            records[str(p)]={"sha256":sha(p),"range":[int(value.min()),int(value.max())],"size":im.size}
            if p.parent.name=="depth":
                assert (value[:,:,0]==value[:,:,2]).all()
                records[str(p)]["opaque_coverage"]=float(np.mean(value[:,:,0]>0))
    assert len(records)==19 and len({v["sha256"] for v in records.values()})==len(records)
    initial=np.asarray(Image.open("passes/field-locked/f0000.png"),dtype="float32")
    spent=np.asarray(Image.open("passes/field-locked/f0392.png"),dtype="float32")
    diff=np.mean(np.abs(initial-spent),axis=2)
    quadrants=[float(np.mean(diff[y:y+540,x:x+960])) for y in [0,540] for x in [0,960]]
    assert min(quadrants)>5
    records["locked_field_mean_abs_rgb_change_8bit_quadrants"]=quadrants
    Path("receipts/passes.json").write_text(json.dumps(records,indent=2)+"\n")

if __name__=="__main__":
    if "proofs" in sys.argv:
        res=[check(Path("proofs")/(name+".mp4"),start,end-start+1) for name,start,end in PROOFS]
        Path("receipts/proofs.json").write_text(json.dumps(res,indent=2)+"\n")
    else:
        res=check(Path("Sounding.mp4"),0,COUNT)
        if Path("inputs/original").is_dir() and Path("receipts/input.sha256").is_file():
            checked=0
            for row in Path("receipts/input.sha256").read_text().splitlines():
                digest,path=row.split(maxsplit=1)
                assert sha(path)==digest
                checked+=1
            res["supplied_input_files_verified"]=checked
        Path("receipts/film.json").write_text(json.dumps(res,indent=2)+"\n")
        pass_checks()
    print("Verified",len(res) if isinstance(res,list) else res["video"]["decoded_frames"])
