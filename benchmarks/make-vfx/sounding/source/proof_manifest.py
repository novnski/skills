import hashlib
import json
from pathlib import Path
from production import FRAMES,PROOFS,image_source_digest,sequence_digest

result={"image_source_sha256":image_source_digest()}
for name,a,b in PROOFS:
    clip=Path("proofs")/(name+".mp4")
    native=sequence_digest(FRAMES/f"f{i:04}.png" for i in range(a,b+1))
    result[f"{a}-{b}"]={"clip":str(clip),"sequence_sha256":native,
                         "clip_sha256":hashlib.sha256(clip.read_bytes()).hexdigest()}
Path("receipts/proof-frames.json").write_text(json.dumps(result,indent=2)+"\n")
