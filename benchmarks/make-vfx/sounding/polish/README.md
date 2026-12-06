# Sounding: selected polish

This source-only directory contains the selected bounded correction. Its
`source/` files edit the close copper passage and late remnant while retaining
the accepted camera, two-lobe event, original AAC packets and 245 untouched
video pictures. `preview.html` is a bare full-viewport player with no artwork
chrome. The selected film is in the public gallery, while the 1080p60 master
and complete local project remain in the lab handoff.

Run `sh ../rebuild-polished.sh` from this directory, or `sh rebuild-polished.sh` from the parent. Set `HEADLESS_SHELL` for the base build. It first
rebuilds the accepted film from the parent `source/` if necessary. Alternatively
set `SOUNDING_ACCEPTED_MASTER` to the exact accepted 0.9 master. The script
checks its SHA-256 before production, hashes the supplied master and base
source as the handoff input manifest, then renders native-size moving proofs,
the final film and diagnostic passes and runs the builder's decode, camera,
spatial, boundary and fresh-reopen checks. The original isolated production
manifest covered 62 files, including studies and passes; this source-only
handoff manifest covers only the files required to replay the film. The edited source requires C++17,
libpng, FFmpeg/FFprobe, Python 3 with NumPy and Pillow. The parent project
also needs its listed sound and Node dependencies to rebuild the accepted
film. All rendering is background CPU work. The base build uses the headless shell for playback checks.

Likely failure points are a different accepted master encode, absent build
tools or Python packages, insufficient scratch space, and source edits made
after proof frames are cached. The exact-master hash guard stops the first;
the producer's source-key receipt invalidates stale proof frames. The archive
does not imply physical accuracy of the stylized gas or optical treatment.

The corrected master is 1920×1080 at 60/1 fps for 456 distinct frames. The
source was freshly rebuilt in the isolated lab and matched twelve native PNG
frames byte for byte. The first Sounding blind panel preferred the accepted
film 4–0 over its predecessor but gave it 0/4 exhibition yes. A separate
blind polish comparison preferred this correction 3–1 on appearance and
overall, with all preferences judged marginal, and also gave it 0/4 exhibition
yes. The parent independently selected the corrected version for the gallery.
