"""Sounding, directed repair. Frame ranges are inclusive and zero based."""
import argparse
import hashlib
import json
import os
import shutil
from pathlib import Path
import subprocess
import tempfile

ROOT = Path(__file__).resolve().parents[1]
os.chdir(ROOT)
CACHE = Path(".work/film")
TMP = Path(".work/tmp")
MASTER = Path("inputs/original/Sounding.mp4")
PROOFS = [("passage", 119, 139), ("return", 375, 455)]
FF = ["ffmpeg", "-nostdin", "-hide_banner", "-v", "error", "-y", "-cpucount", "1",
      "-filter_threads", "1", "-filter_complex_threads", "1"]
READ = ["-hwaccel", "none", "-threads", "1"]
H264 = ["-c:v", "libx264", "-threads:v", "1", "-x264-params",
        "threads=1:lookahead-threads=1:sync-lookahead=0", "-preset", "medium",
        "-crf", "15", "-g", "60", "-pix_fmt", "yuv420p",
        "-colorspace", "bt709", "-color_trc", "iec61966-2-1",
        "-color_primaries", "bt709", "-color_range", "tv"]
MUX = ["-video_track_timescale", "60000", "-movie_timescale", "240000", "-movflags", "+faststart"]
RGB_TO_TV = "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p,setsar=1"
VUI = ["-bsf:v","h264_metadata=colour_primaries=1:transfer_characteristics=13:matrix_coefficients=1:video_full_range_flag=0"]
STEREO = ["-c:a", "aac", "-threads:a", "1", "-b:a", "320k"]

def run(args):
    subprocess.run([str(x) for x in args], check=True)

def digest(path):
    with Path(path).open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()

def image_key():
    h = hashlib.sha256()
    for p in sorted([*Path("source").glob("*.hpp"), Path("source/render.cpp"), Path("source/scene.ini")]):
        h.update(p.name.encode() + bytes([0]) + p.read_bytes())
    return h.hexdigest()

def frame(n):
    return CACHE / f"f{n:04d}.png"

def render(folder, start, end, angle=0, kind="beauty", stride=1, binary=".work/render"):
    run([binary, "source/scene.ini", folder, start, end, stride, 1920, 1080, angle, 0, kind])

def pngs(start):
    return READ + ["-framerate", "60", "-start_number", str(start), "-i", CACHE / "f%04d.png"]

def publish(cmd, dest):
    with tempfile.TemporaryDirectory(dir=TMP) as scratch:
        tmp = Path(scratch)/"export.mp4"
        run(cmd + MUX + [tmp])
        tmp.replace(dest)

def proofs():
    source_key = image_key()
    hashes = {}
    for name,a,b in PROOFS:
        render(CACHE, a, b)
        before = Path("proofs") / (name + "-before.mp4")
        after = Path("proofs") / (name + "-after.mp4")
        # Each video edit and audio edit start at the same original sample.
        duration = ["-t", str((b-a+1)/60)]
        audio = ["-map", "1:a:0", "-af",
                 f"atrim=start_sample={a*800}:end_sample={(b+1)*800},asetpts=PTS-STARTPTS"]
        publish(FF + READ + ["-i", MASTER] + READ + ["-i", MASTER,"-map", "0:v:0"] + audio +
                ["-vf", f"trim=start_frame={a}:end_frame={b+1},setpts=PTS-STARTPTS"] +
                duration + H264 + STEREO, before)
        publish(FF + pngs(a) + READ + ["-i",MASTER,"-map", "0:v:0"] + audio +
                ["-vf", RGB_TO_TV] + duration + H264 + STEREO, after)
        publish(FF + READ + ["-i", before] + READ + ["-i", after, "-filter_complex",
                "[0:v][1:v]hstack=inputs=2:shortest=1,setparams=range=limited:color_primaries=bt709:color_trc=iec61966-2-1:colorspace=bt709[v]", "-map", "[v]", "-map", "1:a:0"] +
                H264 + VUI + ["-c:a","copy"], Path("proofs")/(name+"-beside.mp4"))
        hashes.update({str(n):digest(frame(n)) for n in range(a,b+1)})
    if image_key()!=source_key:
        raise RuntimeError("Image source changed during proof rendering")
    Path("receipts/proof-frames.json").write_text(json.dumps(
        {"source_sha256":source_key,"frames":hashes}, indent=2)+"\n")

def edit_gop(start, end, target):
    # One encoder sees the complete closed replacement section. Fresh images
    # from the proof are reusable only for the exact reviewed source.
    records = json.loads(Path("receipts/proof-frames.json").read_text())
    valid = records["frames"] if records["source_sha256"] == image_key() else {}
    first = start
    for n in range(start,end+2):
        reuse = n<=end and str(n) in valid and frame(n).is_file() and digest(frame(n))==valid[str(n)]
        if reuse or n>end:
            if first<n:
                render(CACHE, first, n-1)
            first=n+1
    publish(FF + pngs(start) + ["-frames:v",str(end-start+1),"-vf",RGB_TO_TV,
            "-an"] + H264, target)

def finish():
    # Cut the original video at its random access samples. The long accepted
    # breakthrough and reverse between the two repairs are stream-copied.
    with tempfile.TemporaryDirectory(dir=TMP, prefix="conform-") as parent:
        d=Path(parent)
        run(FF + READ + ["-i",MASTER,"-map","0:v:0","-c:v","copy","-an","-f","segment",
            "-segment_frames","60,178,363","-segment_format","mp4","-reset_timestamps","1",
            d/"old%02d.mp4"])
        parts=[d/"old00.mp4",d/"near.mp4",d/"old02.mp4",d/"late.mp4"]
        edit_gop(60,177,parts[1])
        edit_gop(363,455,parts[3])
        # The demuxer preserves the B-picture decoding order of each cut.
        # Durations are specified on the original 60 Hz timeline.
        listing=d/"edits.txt"
        listing.write_text("".join(f"file '{p.name}'\nduration {n/60:.12f}\n" for p,n in
                                   zip(parts,[60,118,185,93])))
        publish(FF + ["-f","concat","-safe","1","-threads","1","-i",listing] + READ +
                ["-i",MASTER,"-map","0:v:0","-map","1:a:0","-c","copy"], "Sounding.mp4")

def passes():
    for kind,angle in [("depth",0),("alternate",66),("field",66)]:
        for n in (129,375,415,455):
            render(Path("passes")/kind,n,n,angle,"beauty" if kind=="alternate" else kind)
    for n in (129,455):
        render(Path("passes/source"),n,n,0,"source")
    # Build the supplied reference in scratch space. It is never built in-place.
    with tempfile.TemporaryDirectory(dir=TMP,prefix="parent-scene-") as scratch:
        project=Path(scratch).resolve()
        dst=project/"source";dst.mkdir()
        old=Path("inputs/original/source")
        for path in [*old.glob("*.hpp"),old/"render.cpp"]:
            shutil.copy2(path,dst/path.name)
        shutil.copy2(Path("source/build.sh"),dst/"build.sh")
        subprocess.run(["sh","source/build.sh"],cwd=project,check=True)
        for kind,angle in [("depth",0),("alternate",66),("field",66)]:
            for n in (129,455):
                render(Path("passes")/("input-"+kind),n,n,angle,"beauty" if kind=="alternate" else kind,
                       binary=project/".work/render")

if __name__=="__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("mode",choices=["proofs","finish","passes"])
    mode=parser.parse_args().mode
    for d in (TMP,CACHE,Path("proofs"),Path("receipts")):
        d.mkdir(parents=True,exist_ok=True)
    {"proofs":proofs,"finish":finish,"passes":passes}[mode]()
