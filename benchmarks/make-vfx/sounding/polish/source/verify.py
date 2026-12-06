"""Decode the deliverables, verify the conform, inspect spatial evidence."""
import argparse
import ctypes
import struct
import sys
from fractions import Fraction
import hashlib
import json
from pathlib import Path
import shutil
import subprocess
import tempfile
import time

import numpy as np
from PIL import Image

from export import CACHE, FF, MASTER, PROOFS, READ, TMP, digest, frame, run

def probe(path,*opts):
    return json.loads(subprocess.check_output(["ffprobe","-v","error","-cpucount","1",
        "-threads","1",*opts,"-of","json",str(path)]))

def ffdata(p,args):
    return subprocess.check_output([*FF,"-xerror",*READ,"-err_detect","explode","-i",str(p),*args])

def frame_hashes(p):
    rows=ffdata(p,["-map","0:v:0","-an","-fps_mode","passthrough","-threads","1",
                "-f","framehash","-hash","sha256","-"]).decode().splitlines()
    return [r.rsplit(",",1)[1].strip() for r in rows if r and r[0]!="#"]

def pcm(p):
    return ffdata(p,["-map","0:a:0","-vn","-threads","1","-c:a","pcm_f32le","-f","f32le","-"])

def save(name,record):
    Path("receipts",name+".json").write_text(json.dumps(record,indent=2)+"\n")

def media(p,count,width=1920):
    streams=probe(p,"-show_streams")["streams"]
    v,a=streams
    assert (v["codec_name"],v["width"],v["height"],v["pix_fmt"])==("h264",width,1080,"yuv420p")
    assert v["r_frame_rate"]==v["avg_frame_rate"]=="60/1"
    assert v["color_space"]==v["color_primaries"]=="bt709" and v["color_range"]=="tv"
    assert v["color_transfer"]=="iec61966-2-1" and v["sample_aspect_ratio"]=="1:1"
    assert (a["codec_name"],a["sample_rate"],a["channels"],a["channel_layout"])==("aac","48000",2,"stereo")
    assert a["start_pts"]==v["start_pts"]==0
    dur=Fraction(count,60)
    assert int(v["duration_ts"])*Fraction(v["time_base"])==dur
    assert int(a["duration_ts"])*Fraction(a["time_base"])==dur
    frames=probe(p,"-select_streams","v:0","-show_frames","-show_entries","frame=pts,duration")["frames"]
    assert len(frames)==count
    tb=Fraction(v["time_base"])
    for i,f in enumerate(frames):
        assert f["pts"]*tb==Fraction(i,60) and f["duration"]*tb==Fraction(1,60),(i,f)
    hashes=frame_hashes(p)
    assert len(set(hashes))==len(hashes)==count
    return {"file":str(p),"sha256":digest(p),"size":[width,1080],"codec":v["codec_name"],
            "profile":v["profile"],"decoded_distinct_frames":count,"fps":60,
            "first_pts":frames[0]["pts"],"last_pts":frames[-1]["pts"],"time_base":str(tb),
            "each_frame_duration":"1/60","duration_seconds":float(dur),
            "color":[v["color_primaries"],v["color_transfer"],v["color_range"]],
            "audio":[a["codec_name"],a["sample_rate"],a["channel_layout"]],
            "audio_start_sample":0,"audio_presentation_samples":count*800,
            "ordered_picture_sha256":hashlib.sha256("".join(hashes).encode()).hexdigest()},hashes

def proofs():
    records=[]
    ref=np.frombuffer(pcm(MASTER),"<f4").reshape(-1,2)
    for name,a,b in PROOFS:
        for variant in ("before","after","beside"):
            p=Path("proofs",f"{name}-{variant}.mp4")
            rec,_=media(p,b-a+1,3840 if variant=="beside" else 1920)
            sound=np.frombuffer(pcm(p),"<f4").reshape(-1,2)[:(b-a+1)*800]
            source=ref[a*800:(b+1)*800]
            rec["audio_corr_by_channel"]=[float(np.corrcoef(sound[:,i],source[:,i])[0,1]) for i in (0,1)]
            assert min(rec["audio_corr_by_channel"])>.98
            records.append(rec)
    save("proofs",records)

def inputs():
    manifest=Path("receipts/input.sha256").read_text().splitlines()
    for row in manifest:
        sha,path=row.split(maxsplit=1)
        assert digest(path)==sha,path
    expected={row.split(maxsplit=1)[1] for row in manifest}
    assert expected=={str(p) for p in Path("inputs/original").rglob("*") if p.is_file()}
    return len(manifest)

def film():
    p=Path("Sounding.mp4")
    rec,hashes=media(p,456)
    old=frame_hashes(MASTER)
    kept=[*range(0,60),*range(178,363)]
    assert all(old[n]==hashes[n] for n in kept)
    rec["frame_exact_stream_copy_intervals"]=[[0,59],[178,362]]
    rec["frame_exact_stream_copied_count"]=len(kept)
    audio=pcm(p)
    assert audio==pcm(MASTER)
    def packets(path):
        return probe(path,"-select_streams","a:0","-show_packets","-show_data_hash","sha256",
                     "-show_entries","packet=pts,dts,duration,data_hash,side_data_list")["packets"]
    pa=packets(p)
    assert pa==packets(MASTER)
    rec["audio_packet_count"]=len(pa)
    rec["audio_packet_hashes_and_timestamps_identical_to_input"]=True
    rec["decoded_stereo_pcm_sha256"]=hashlib.sha256(audio).hexdigest()
    rec["raw_stereo_samples_including_aac_padding"]=len(audio)//8
    rec["input_files_sha256_verified"]=inputs()
    save("film",rec)

def conform():
    records={}
    with tempfile.TemporaryDirectory(dir=TMP,prefix="compare-") as scratch:
        for name,a,b in PROOFS:
            # Compare the same approved picture and its immediate temporal
            # neighbors. H.264 prediction context differs between the full
            # master and an independently encoded short proof.
            samples={}
            for delta in (-1,0,1):
                first=max(a,-delta)
                last=min(b,455-delta)
                stats=Path(scratch)/f"{name}-{delta}.log"
                compare=(f"[0:v]trim=start_frame={first+delta}:end_frame={last+delta+1},setpts=PTS-STARTPTS[cut];"
                         f"[1:v]trim=start_frame={first-a}:end_frame={last-a+1},setpts=PTS-STARTPTS[proof];"
                         f"[cut][proof]psnr=stats_file={stats}:shortest=1[out]")
                run(FF+READ+["-i","Sounding.mp4"]+READ+["-i",Path("proofs")/(name+"-after.mp4"),
                        "-filter_complex",compare,"-map","[out]","-an","-threads","1","-f","null","-"])
                for n,line in enumerate(stats.read_text().splitlines(),first):
                    fields=dict(pair.split(":") for pair in line.split())
                    samples.setdefault(n,{})[delta]=float(fields["psnr_y"])
            assert set(samples)==set(range(a,b+1))
            rows=[]
            for n,candidates in sorted(samples.items()):
                assert max(candidates,key=candidates.get)==0,(n,candidates)
                rows.append({"frame":n,"matched_luma_psnr_db":candidates[0],
                             "previous_luma_psnr_db":candidates.get(-1),"next_luma_psnr_db":candidates.get(1)})
            records[name]={"same_frame_best_match_count":len(rows),
                           "minimum_luma_psnr_db":min(r["matched_luma_psnr_db"] for r in rows),"frame_matches":rows}
    save("conform",records)

def tiny_frames(mov):
    raw=ffdata(mov,["-an","-vf","scale=320:180:flags=area,format=gray",
                    "-fps_mode","passthrough","-threads","1","-f","rawvideo","-"])
    return np.frombuffer(raw,np.uint8).reshape(-1,180,320).astype(np.float32)

def boundaries():
    old=tiny_frames(MASTER)
    new=tiny_frames("Sounding.mp4")
    assert len(old)==len(new)==456
    cuts=[60,97,116,119,139,143,168,178,363,375]
    record={}
    for n in cuts:
        rows=[]
        for i in range(n-3,n+4):
            od=float(np.abs(old[i]-old[i-1]).mean())
            nd=float(np.abs(new[i]-new[i-1]).mean())
            err=[float(np.abs(old[k]-new[i]).mean()) for k in (i-1,i,i+1)]
            rows.append({"frame":i,"parent_step":round(od,3),"polish_step":round(nd,3),
                         "parent_matching_time_difference":round(err[1],3),
                         "closest_parent_local_frame":i-1+int(np.argmin(err))})
            assert nd>0 and max(.1,od)*2.25+1.0>nd,(i,od,nd)
        record[str(n)]=rows
    ramps={}
    for a,b in [(94,117),(140,170),(360,377)]:
        measured=[]
        for i in range(a,b+1):
            old_step=float(np.abs(old[i]-old[i-1]).mean())
            new_step=float(np.abs(new[i]-new[i-1]).mean())
            measured.append([i,round(old_step,4),round(new_step,4)])
            assert 0<new_step<2.25*max(.1,old_step)+1,(i,old_step,new_step)
        ramps[f"{a}-{b}"]=measured
    save("boundaries",{"ramp_columns":["frame","parent_adjacent_delta","polish_adjacent_delta"],
                       "every_frame_in_transition_windows":ramps,"measurement":"Mean absolute 8-bit luma difference between consecutive decoded pictures, 320 x 180 area sample.","cuts":record})

def reopen():
    # Rebuild in a separate, empty project. The verification render cannot use
    # the running executable, proof images or frame cache from the main build.
    with tempfile.TemporaryDirectory(dir=TMP,prefix="reopen-") as scratch:
        root=Path(scratch).resolve()
        dst=root/"source";dst.mkdir()
        for path in [*Path("source").glob("*.hpp"),Path("source/render.cpp"),Path("source/build.sh"),Path("source/scene.ini")]:
            shutil.copy2(path,dst/path.name)
        subprocess.run(["sh","source/build.sh"],cwd=root,check=True)
        lib=ctypes.CDLL("/usr/lib/libproc.dylib") if sys.platform=="darwin" else None
        results={}; bounds=[]
        for a,b in [(96,97),(127,130),(167,168),(363,364),(454,455)]:
            cmd=[".work/render","source/scene.ini","new",str(a),str(b),"1","1920","1080","0","0","beauty"]
            proc=subprocess.Popen(cmd,cwd=root)
            peak=0
            while proc.poll() is None:
                if sys.platform=="darwin":
                    buf=ctypes.create_string_buffer(96)
                    if lib.proc_pidinfo(proc.pid,4,0,ctypes.byref(buf),96)==96:
                        peak=max(peak,struct.unpack_from("=i",buf.raw,84)[0])
                elif sys.platform.startswith("linux"):
                    try:peak=max(peak,len(list(Path(f"/proc/{proc.pid}/task").iterdir())))
                    except FileNotFoundError:pass
                time.sleep(.012)
            assert proc.returncode==0
            if peak:bounds.append(peak)
            for i in range(a,b+1):
                name=f"f{i:04}.png"
                check=digest(root/"new"/name)
                assert check==digest(frame(i)),i
                results[str(i)]=check
        assert not bounds or max(bounds)<=2
        save("reopen",{"fresh_separate_build":True,"matching_native_png_sha256":results,
             "polled_render_thread_maxima":bounds})

def camera():
    with tempfile.TemporaryDirectory(dir=TMP,prefix="camera-") as scratch:
        output=Path(scratch)/"survey"
        tracks=[]
        for src in (Path("inputs/original/source"),Path("source")):
            run(["sh","source/build.sh","camera",src,output])
            tracks.append(subprocess.check_output([str(output),str(src/"scene.ini")]))
        assert tracks[0]==tracks[1]
        lines=tracks[1].decode().splitlines()
        z=[float.fromhex(line.split()[5]) for line in lines]
        assert len(z)==456
        crossing=next(i for i in range(1,456) if z[i]<0<=z[i-1])
        save("camera",{"identical_camera_samples":len(z),"identical_fields":["scene clock","focal length",
                       "position","tracked forward vector","right vector","up vector"],
                       "first_frame_beyond_original_midplane":crossing,
                       "ordered_camera_sample_sha256":hashlib.sha256(tracks[1]).hexdigest()})

def spatial():
    records={}
    for p in sorted(Path("passes").glob("*/*.png")):
        with Image.open(p) as im:
            arr=np.asarray(im)
            assert im.size==(1920,1080) and np.max(arr)>np.min(arr)
            item={"sha256":digest(p),"range":[int(arr.min()),int(arr.max())],"size":list(im.size)}
            if p.parent.name.endswith("depth"):
                assert np.array_equal(arr[:,:,0],arr[:,:,2])
                item["opaque_fraction"]=float((arr[:,:,0]>0).mean())
            records[str(p)]=item
    changes={}
    for kind in ("depth","alternate","field"):
        for n in (129,455):
            name=f"f{n:04}.png"
            a=np.asarray(Image.open(Path("passes")/("input-"+kind)/name)).astype(np.int16)
            b=np.asarray(Image.open(Path("passes")/kind/name)).astype(np.int16)
            changes[f"{kind}/{n}"]={"fraction_pixels_different":float(np.mean(np.any(a!=b,axis=2))),
                                "mean_absolute_8bit_rgb_difference":float(np.abs(a-b).mean())}
    assert changes["depth/129"]["fraction_pixels_different"]>.01
    assert changes["depth/455"]["fraction_pixels_different"]>.03
    assert changes["field/455"]["mean_absolute_8bit_rgb_difference"]>.05
    assert changes["field/129"]["mean_absolute_8bit_rgb_difference"]==0
    save("spatial",{"files":records,"same_frame_vs_original_geometry":changes})

if __name__=="__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("task",choices=["proofs","film","boundaries","reopen","spatial","inputs","camera","conform"])
    task=parser.parse_args().task
    globals()[task]()
