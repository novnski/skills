"""Summarize camera-space particle samples used by the sound stage."""
from pathlib import Path
import json
import numpy as np
root=Path(__file__).resolve().parents[1]
p=np.genfromtxt(root/".work"/"cinders.csv",delimiter=",",names=True)
stage=np.genfromtxt(root/".work"/"stage.csv",delimiter=",",names=True)
i=int(np.argmin(stage["plume_distance"]))
rows=[]
for frame in [153,166,178,206,220]:
    a=p[p["frame"]==frame]
    near=a[np.argmin(a["depth"])]
    far=a[np.argmax(a["depth"])]
    rows.append({"frame":frame,"screen_gate_candidates":len(a),"near_flake_id":int(near["id"]),"near_z":float(near["depth"]),
                 "far_flake_id":int(far["id"]),"far_z":float(far["depth"])})
out={"units":"Opening stellar radii. Projected center inside the gate, 0.1 < camera z < 6, every third flake; opaque occlusion is resolved separately by the beauty renderer.",
     "depth_samples":rows,"closest_tracked_prominence_parcel":{"frame":i,"camera_distance":float(stage["plume_distance"][i])}}
(root/"receipts/spatial.json").write_text(json.dumps(out,indent=2)+"\n")
