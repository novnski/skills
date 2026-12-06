"""Recompile in a fresh directory, reopen the scene and match seven native frames, including a consecutive run."""
from pathlib import Path
import collections
import ctypes
import hashlib
import json
import os
import shutil
import struct
import subprocess
import sys
import tempfile
import time

root=Path(__file__).resolve().parents[1]
work=root/".work"
fresh=Path(tempfile.mkdtemp(prefix="reopen-",dir=work/"tmp"))
shutil.copytree(root/"source",fresh/"source")
subprocess.run(["sh","source/build.sh"],cwd=fresh,check=True)
segments=[(80,443,121),(202,204,1)]
commands=[]
counts=collections.Counter()
lib=ctypes.CDLL("/usr/lib/libproc.dylib") if sys.platform=="darwin" else None
with (work/"reopen.log").open("w") as out:
    for first,last,step in segments:
        cmd=[".work/render","source/scene.ini","image",str(first),str(last),str(step),"1920","1080","0","0","beauty"]
        commands.append(cmd)
        job=subprocess.Popen(cmd,cwd=fresh,stdout=out,stderr=subprocess.STDOUT)
        while job.poll() is None:
            n=0
            if lib:
                buf=ctypes.create_string_buffer(96)
                if lib.proc_pidinfo(job.pid,4,0,ctypes.byref(buf),96)==96:
                    n=struct.unpack_from("=i",buf.raw,84)[0]
            elif sys.platform.startswith("linux"):
                try:n=len(list(Path(f"/proc/{job.pid}/task").iterdir()))
                except FileNotFoundError:pass
            if n:counts[n]+=1
            time.sleep(.01)
        assert job.returncode==0
hashes={}
for f in sorted((fresh/"image").glob("*.png")):
    d=hashlib.sha256(f.read_bytes()).hexdigest()
    if hashlib.sha256((work/"film"/f.name).read_bytes()).hexdigest()!=d:
        raise RuntimeError(f"Reopened frame differs: {f.name}")
    hashes[f.name]=d
expected={f"f{n:04d}.png" for n in (80,201,202,203,204,322,443)}
if hashes.keys()!=expected:
    raise RuntimeError(f"Unexpected native frame set: {sorted(hashes)}")
report={"fresh_build":True,"commands":commands,"identical_sha256":hashes,"thread_poll_interval_ms":10,
        "sampled_process_thread_counts":counts,"max_sampled_threads":max(counts) if counts else None}
(root/"receipts/reopen.json").write_text(json.dumps(report,indent=2)+"\n")
print(json.dumps(report))

# Process-wide samples can include runtime threads beyond the renderer workers.
# Keep that resource measurement separate from the native-picture comparison.
if counts and max(counts)>2:
    print(f"Resource warning: sampled up to {max(counts)} process threads.",file=sys.stderr)
if os.environ.get("SOUNDING_STRICT_THREAD_LIMIT")=="1" and (not counts or max(counts)>2):
    raise RuntimeError("Could not verify the optional two-thread process limit")
