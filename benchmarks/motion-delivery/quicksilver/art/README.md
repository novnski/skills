# Quicksilver

Open `index.html` with the adjacent `source` directory in place. The instrument fills the viewport and wakes its bass voice on the first touch or keypress. It runs from local files.

## Play

| Gesture | Response |
| --- | --- |
| Tap a strand | A muted contact followed by a short bass pluck. |
| Hold and pull across the strands | The nearest strand follows the finger. Its rising harmonic and narrowing waist reveal the load. |
| Let go after a deep pull | The wire pinches apart. A knot of silver breaks into a short train of drops, the bank rises into a crown, and the wire draws itself together. |
| Sweep along the strand while pulling across it | Steer the flying metal toward that end. The strand, pull direction, distance, speed at release and pressure shape the flight, the crown and its sound. |
| Play with two fingers | Load two strands independently. Release together or stagger the strikes. |
| Hold and release **A S D F G H** | Play C2, E♭2, F2, G2, B♭2 and C3. Short keypresses stay quiet. A hold of about a second reaches the crown. **Space** plays the lowest strand. |
| Hold **Shift** when pressing a note key | Play in the upper register. On the surface, the far left register drops a fourth and the far right rises a fifth. |
| Press **R** | Play the ten-second performance with sound. Another **R** starts it again. A touch or a note key returns to live playing. |
| Press **Esc** | Damp the strings and reset the surface. |

The long axis rotates into portrait view. Reduced motion holds the idle surface still and scales down the travelling metal. A Canvas renderer handles devices with WebGL disabled.

## Replay

Open `replay.html` for the moving score. Tap once or press **Enter** to start the score from the beginning with sound. The fixed performance is `film.mp4`.

The first touch is at 0.07 s. The first bead train leaves for the right bank at 2.28 s. Both fingers load the instrument from 6.38 s, then release at 6.94 and 7.15 s. The silver lands at opposite ends, and beads rise from the two crowns. The last low note sounds at 8.84 s.

## Edit

| Source | Contents |
| --- | --- |
| `source/geometry.js` | Pool footprints, six capillary bridges, surface nets and bead geometry |
| `source/performance.js` | Tuning, finger paths, release velocity and the ten-second score |
| `source/response.js` | Necking and closure, bead flight and landing times, crown geometry and returning drops |
| `source/material.js` | Transported surface normals, studio reflections, shadow and oxide grain |
| `source/renderer.js` | Projection, WebGL composition and shadow casting from the deformed metal |
| `source/canvas.js` | Software projection, shading and triangle rasterization |
| `source/sound.js` | Fractional-delay bass strings, continuous tension tones, modal impacts and stereo synthesis |
| `source/instrument.js` | Pointer, touch, keyboard, audio activation and replay |
| `source/render.cjs` | Frame-addressable capture, synthesis and H.264/AAC encoding |

The geometry, material, texture and bass voice are developed from the supplied Quicksilver sources. The gesture score, fracture, bead trajectories, crowns and their sounds are procedural. Each strike supplies the same flight and arrival times to the picture and the sound.

## Render and verify

From the build directory containing `art/`, set `MOTION_SHELL` and `PLAYWRIGHT_PATH` to the dedicated headless shell and local Playwright installation. The tools read the artwork through a file URL with the browser offline. Graphics run through SwiftShader. FFmpeg and FFprobe use a two-thread limit.

```sh
UV_THREADPOOL_SIZE=2 node --v8-pool-size=1 art/source/render.cjs
UV_THREADPOOL_SIZE=2 node --v8-pool-size=1 art/source/check-live.cjs
UV_THREADPOOL_SIZE=2 node --v8-pool-size=1 art/source/check-film.cjs
```

The film samples frames 0–599 at 1280 × 720 and 60 fps. The two-channel synthesis uses 48,000 samples per second. The renderer streams full-resolution PNGs to FFmpeg, encodes H.264 at CRF 16 with stereo AAC at 256 kb/s, and replaces the film after encoding succeeds. Verification receipts and review images are written to the sibling `review/` directory.
