"""Headless 1080p60 production. Each render uses one worker and the caller."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import subprocess
import tempfile

ROOT = Path(__file__).resolve().parents[1]
os.chdir(ROOT)
W, H, FPS, COUNT = 1920, 1080, 60, 456
WORK = Path(".work")
FRAMES = WORK / "film"
PROOFS = [("ignition", 63, 99), ("crossing", 152, 235), ("return", 376, 455)]
FF = ["ffmpeg", "-hide_banner", "-nostdin", "-y", "-loglevel", "error", "-cpucount", "1",
      "-filter_threads", "1", "-filter_complex_threads", "1"]
os.environ.update(OMP_NUM_THREADS="1", OPENBLAS_NUM_THREADS="1", VECLIB_MAXIMUM_THREADS="1",
                  TMPDIR=str(ROOT / WORK / "tmp"))
for folder in [WORK/"tmp", FRAMES, Path("proofs"), Path("passes"),Path("receipts")]:
    folder.mkdir(parents=True, exist_ok=True)

def image_source_digest():
    digest=hashlib.sha256()
    paths=[*Path("source").glob("*.hpp"),Path("source/render.cpp"),Path("source/scene.ini")]
    for p in sorted(paths):
        digest.update(p.name.encode()+b"\0"+p.read_bytes())
    return digest.hexdigest()

def render(folder, start, end, angle=0, kind="beauty", stride=1):
    subprocess.run([".work/render", "source/scene.ini", str(folder), str(start), str(end), str(stride),
                    str(W), str(H), str(angle), "0", kind],check=True)

def encode(name,start,end):
    length=end-start+1
    cmd=FF+["-hwaccel","none","-threads","1","-framerate","60","-start_number",str(start),
            "-i",str(FRAMES/"f%04d.png")]
    cmd+=["-threads","1","-ss",str(start/FPS),"-t",str(length/FPS),"-i",str(WORK/"mix.wav")]
    cmd+=["-map","0:v:0","-map","1:a:0","-c:a","aac","-threads:a","1","-b:a","320k"]
    cmd+=["-t",str(length/FPS),"-vf","scale=out_color_matrix=bt709:out_range=tv,format=yuv420p,setsar=1",
          "-c:v","libx264","-threads:v","1","-x264-params","threads=1:lookahead-threads=1:sync-lookahead=0",
          "-preset","medium","-crf","15","-g","60","-video_track_timescale","60000","-movie_timescale","240000",
          "-colorspace","bt709","-color_trc","iec61966-2-1","-color_primaries","bt709","-color_range","tv",
          "-movflags","+faststart"]
    # Publish only after the muxer has written the trailer and moved the index.
    with tempfile.TemporaryDirectory(dir=WORK/"tmp",prefix="encode-") as scratch:
        output=Path(scratch)/"picture.mp4"
        subprocess.run(cmd+[str(output)],check=True)
        output.replace(name)

def sequence_digest(paths):
    digest=hashlib.sha256()
    for path in paths:
        digest.update(hashlib.sha256(path.read_bytes()).digest())
    return digest.hexdigest()

def finish():
    manifest=Path("receipts/proof-frames.json")
    records=json.loads(manifest.read_text()) if manifest.exists() else {}
    source_matches=records.get("image_source_sha256")==image_source_digest()
    first=0
    for _,a,b in PROOFS:
        if first<a:
            render(FRAMES,first,a-1)
        imgs=[FRAMES/f"f{i:04}.png" for i in range(a,b+1)]
        record=records.get(f"{a}-{b}",{})
        intact=source_matches and all(p.is_file() for p in imgs) and sequence_digest(imgs)==record.get("sequence_sha256")
        if not intact:
            render(FRAMES,a,b)
        first=b+1
    if first<COUNT:
        render(FRAMES,first,COUNT-1)
    encode("Sounding.mp4",0,COUNT-1)

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("task",choices=["proofs","finish","film","passes"])
    task=parser.parse_args().task
    if task=="proofs":
        for name,a,b in PROOFS:
            render(FRAMES,a,b)
            encode(Path("proofs")/(name+".mp4"),a,b)
    elif task=="finish":
        finish()
    elif task=="film":
        render(FRAMES,0,COUNT-1)
        encode("Sounding.mp4",0,COUNT-1)
    else:
        for kind in ["depth","field","ejecta","source"]:
            render(Path("passes")/kind,196,436,0,kind,120)
        render(Path("passes/alternate"),76,436,66,"beauty",120)
        render(Path("passes/field-locked"),0,392,66,"field",196)

if __name__=="__main__":main()
