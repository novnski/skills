# Sounding

The selected public version is the bounded **0.10 polish** in [polish/](polish/README.md). Its source and repeatable `rebuild-polished.sh` sit beside this accepted 0.9 base project. The gallery and handoff point to the polished film. The base source, film and earlier jury remain preserved because the polish reuses the accepted film's untouched sections and original AAC packets.

This source-only handoff contains the editable renderer, scene and original sound synthesis. Generated film, proof and pass links below become available after `sh render.sh`; the public gallery film is supplied separately. No private runtime home or credentials are included.

A 7.6-second effects film. A copper prominence leaves a star through its polar breach. The camera slips between the torn layers, overtakes the discharge and swings broadside. The opening becomes the waist between two much larger cavities. A blush of light runs back down one cavity, through the torn star and out along the opposite lip.

[Film · 1080p60 with stereo sound](Sounding.mp4) · [Bare browser preview](preview.html)

In the preview, click or press **Space** for playback and **R** to restart. The first click starts sound. The full camera gate fits the viewport.

## Rebuild the selected revision

Use a clean copy and set `HEADLESS_SHELL` to a dedicated Chromium headless shell executable for the base film checks. Run `sh rebuild-polished.sh` here. The selected movie appears at `polish/Sounding.mp4`. The base renderer and the later corrections are both required. Generated media links in these instructions refer to files created by the replay. The [public film](https://make-vfx-skill.novnski.chatgpt.site/projects/sounding/) is a smaller viewing encode.

A supplied master must match the original hash. A fresh local render may differ across encoders or machines. The script reports that difference and verifies the rebuilt sequence. Keep the resulting receipts.

The reopen check requires all seven native frames to match the original render byte for byte. It separately records operating-system thread samples. These can include runtime threads. Set `SOUNDING_STRICT_THREAD_LIMIT=1` to require observed samples and fail if the total exceeds two. One development replay failed the combined thread and picture assertion despite producing all seven matching images. A separate repeat sampled only one or two threads.

## Moving proofs

These 1920 × 1080, 60 fps extracts were encoded and reviewed before the full-length render. Times use the film clock and frame numbers start at zero.

| Passage | Frames | What to follow |
| --- | --- | --- |
| [Ignition](proofs/ignition.mp4) | 63–99 | The orange arch survives the unzipping pole as the blue front reaches the surrounding gas. |
| [Crossing](proofs/crossing.mp4) | 152–235 | The plume runs up the center, rolls across the camera and travels in front of a second, independently moving lip. |
| [Return](proofs/return.mp4) | 376–455 | The foreground cavity opens a sightline to the other pole. A pink-white wave runs to the far rim while the hot sectors separate. |

An earlier crossing showed a long, smooth highlight below the plume. The revised shot adds world-space convection to the stretched fuel texture, three displaced emissive strata and rolled wisps lifted from the same moving surface. The steepest part of the turn still brings several bright strands into one silhouette. Depth separation is clearest on the edges of that crossing.

## Rebuild

From the project directory, run

```sh
sh render.sh
```

The command builds the renderer and stereo master, renders the three proofs, checks their playback, renders the rest of the film, exports diagnostic passes and verifies the result. Temporary frames, the uncompressed mix and local browser profiles go under `.work/`. Allow about 3 GB of free space. The source archive can regenerate the project without the input movie.

To review the proof clips separately before a long render, run `sh render.sh proofs`, then `sh render.sh finish`. The latter reuses proof samples when the image source and frame hashes match. For a fresh movie-only render use `sh render.sh film`. Use `sh render.sh passes` to build the diagnostic images, and `sh render.sh verify` with the native frames present to repeat the checks.

For a single frame, the arguments are scene, output folder, first and last frame, stride, width, height, witness azimuth, treatment and pass. Zero azimuth follows the film camera. Treatment zero is Sounding.

```sh
sh source/build.sh
.work/render source/scene.ini .work/still 205 205 1 1920 1080 0 0 beauty
```

This edition was built on Apple Silicon with Apple Clang 21, libpng, FFmpeg/FFprobe 8.0.1 with libx264, Python 3.14 with NumPy and Pillow, and Node 25. The browser check uses the installed Chromium headless shell. Set `HEADLESS_SHELL` to its local executable on another system. The C++17 renderer runs on the CPU with the main thread and one worker. FFmpeg is set to one logical CPU, one thread per codec and one filter thread. Chromium uses software video decode and a single raster worker. Browser service and media I/O threads are managed by their runtimes.

## Edit the shot

| Source | Controls |
| --- | --- |
| [Scene settings](source/scene.ini), [camera](source/scene.hpp), [flow](source/flow.hpp) | Seed, pressure front, event clock, crossing, broadside move and remnant separation. The film evaluates the event at 0.84 material seconds per screen second. |
| [Surface](source/surface.hpp), [lace](source/lace.hpp), [gas](source/gas.hpp) | Transported fuel, perforations, surface light and the finer, world-space turbulence visible where the skin stretches. |
| [Membranes](source/membranes.hpp), [eddies](source/eddies.hpp) | Heights and temperature of the three lifted layers, ablation curls, opposing cavity shapes, shock arrival and return emission. |
| [Plume](source/plume.hpp), [ejecta](source/ejecta.hpp), [cinders](source/cinders.hpp) | Launch patches, inherited motion, gas footprints, fragment trajectories and luminous edges. |
| [Medium](source/medium.hpp), [currents](source/currents.hpp), [veil](source/veil.hpp) | Extinction, displacement and ionized gas throughout the receiving field. |
| [Sound stage](source/stage.cpp), [sound synthesis](source/audio.py) | Listener position, prominence proximity, visible fragment cues, oscillators, noise, delays and stereo movement. |
| [Production](source/production.py), [optics](source/optics.hpp) | Image gate, passes, exposure curve, bloom, H.264/AAC export and proof ranges. |

Emission accumulates in linear RGB before bloom and the display curve. The native PNGs use sRGB encoding. The MP4 uses square pixels, 8-bit 4:2:0, limited range, BT.709 primaries and matrix, and the sRGB transfer tag.

## Spatial evidence

The source, ejecta, field and depth passes share the film camera at frames 196, 316 and 436. A second camera at a fixed 66° azimuth shows the same event. The locked field pair keeps that camera and removes the stellar skin so the change to the receiver can be inspected directly.

[Source](passes/source/f0196.png) · [Ejecta](passes/ejecta/f0196.png) · [Opaque depth](passes/depth/f0196.png) · [Field](passes/field/f0196.png) · [Alternate view](passes/alternate/f0436.png) · [Locked field before](passes/field-locked/f0000.png) · [Locked field after](passes/field-locked/f0392.png)

The lens passes the opening stellar midplane between frames 158 and 159. The closest approach to the transported skin occurs at frame 231, at 0.3752 opening radii. The geometry survey includes triangles later perforated by the fuel mask. The tracked prominence parcel passes closest at frame 205. At frame 153, sampled flake centers project inside the gate at depths from 1.33 to 4.61 opening radii. [Camera survey](receipts/camera.json) · [Particle samples](receipts/spatial.json)

Depth encodes `255 / (1 + 0.34 × z)` for the first opaque hit, with clear rays black. Transparent matter is depth-tested and contributes light over that surface. The color passes include the display transform and bloom. The thin luminous sheets approximate the emitting boundaries of gas. The broader ambient medium uses depth-sliced extinction and emission.

## Production scope and provenance

This is directed art production from the user-supplied *Sounding* treatment of *Undertow*. The opening star, fuel chart, magnetic arches, veil and discharge derive from the supplied editable source. The developed geometry, textures, timing, stereo synthesis and rendering all run locally. The score uses generated oscillators, filtered noise and scene-derived cues. The supplied source and its private-study provenance carry forward. The original film, passes and source remain under `inputs/original/` in the workspace. [Input hashes](receipts/input.sha256)

## Delivery checks and limits

| Check | Observed result |
| --- | --- |
| [Final decode](receipts/film.json) | FFmpeg decoded 456 distinct pictures from the 456 native scene evaluations. Every duration was exactly 1/60 s. PTS ran from 0 to 455000 on a 1/60000 time base. H.264 High, level 4.2, 1920 × 1080. |
| [Stereo timing](receipts/film.json) | AAC-LC at 48 kHz presents 364800 stereo samples, starting at picture time zero. A raw AAC decode yields 768 additional tail-padding samples beyond the MP4 edit. Correlation against the PCM master peaked at a lag of zero samples in three windows. The encoded mix measured −15.6 LUFS integrated and −1.3 dBTP. |
| [Source reopen](receipts/reopen.json) | A clean build in a separate directory reproduced frames 80, 201–204, 322 and 443 byte for byte. Process polling at 10 ms intervals observed one or two threads in those C++ renders. |
| [Spatial passes](receipts/passes.json) | Nineteen native-size pass images were reopened and measured. The locked field changed in all four image quadrants. The opaque-depth pass retains clear rays through the perforations. |
| [Browser playback](receipts/browser.json) | The supplied headless shell played the entire film with two software video-decode threads. It reported 456 decoded frames and zero presentation drops. Click, Space and replay worked. The 1920 × 1080 video filled the viewport with controls hidden. An earlier single-thread playback reported 25 presentation drops. [Earlier run](receipts/browser-single-thread.json) |
| [Proof review](receipts/review.json) | All three short movies played through before frame zero of the full render was written. The crossing proof includes the closest approach to both the tracked prominence and the opaque skin. The original 65 input files matched their saved hashes after production. |

The checks cover this toolchain, native frame timing and one headless SDR playback environment. Review used ordered image samples, full-scale details and offscreen playback. Screen projection, independent audience response and loudspeaker translation remain untested. The optical and gas dynamics are art-directed approximations.
