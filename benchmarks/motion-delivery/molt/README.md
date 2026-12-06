# Molt

Open art/index.html locally. Move the pointer across the surface, drag on touch, or use the arrow keys. Click, tap or press Space to launch a wave. P toggles the clock. With reduced motion enabled, input switches between still arrangements. The WebGL 2 scene has no visible interface. A browser without WebGL 2 plays the companion movie instead. Keep the three media/code dependencies beside the page.

## How the motion is made

A deforming spatial curve carries a local frame. Successive rings support overlapping curved, pointed plates, fine spines, a hotter interior and independent strands. Each plate is actual instanced triangular geometry with its own orientation, fold, length and release weight. The fragment stage combines facet and smoothed normals, orientation-dependent highlights, fine ridges and emissive seams. Several reduced-resolution buffers scatter light into adjacent dark regions. The color change follows the reformation of the body.

The pointer acts in projected space. A fading series of disturbances lifts nearby plates and displaces the inner field less aggressively. A tap sends a delayed radial impulse through different depths. Individual pieces roll, drift and return while the underlying curve changes. Sparks have persistent identities and lifetimes. This is an authored procedural response, without a collision solver. The lighting and defocus cues are stylized.

The first study blew out the interior during the burst. The second reduced bloom and retained dark boundaries. The third added grazing ridges, changed the particle focus response and let input shift the view. The last gave the second resting form a different topology in projection and a cooler response. Earlier evidence remains in the private lab.

## Replay

Use a local Node runtime, playwright-core, a Chromium headless shell with WebGL 2, recent FFmpeg and Python with NumPy and SciPy. Set PLAYWRIGHT_PATH to the absolute module folder and MOTION_SHELL to the dedicated headless executable. Use an empty frames directory and a new export destination for a fresh run.

```sh
W=2560 H=1440 FPS=60 END=720 node capture.cjs frames
python3 sound.py
bash finish.sh
node verify.cjs
```

The capture evaluates a repeatable pointer and two pressure events at exact time samples. It renders offline and downsamples to 1920 by 1080. Encoded cadence does not establish real-time device performance. The stereo soundtrack is synthesized for the film. The interactive work is silent.

## Provenance

Original, parent-directed work in the joint animation and visual effects project. I consulted the two development packages and made the concept, geometry, shaders, interaction, revisions and sound directly. This was a directed experiment. There was no single generative user prompt or independent unaided comparison. The later jury brief describes the intended experience for evaluators. It is not the original creation transcript. No stock footage, external images or sampled recordings are used.

## Contact revision

The first piece responded to a click anywhere with a full rupture. Four independent model reviewers all identified that disconnect. The revision preserves a coverage mask in the alpha channel of the geometry pass. The tap samples a small region of actual rendered material. Empty-space taps no longer trigger a global change. The first rupture expands outward. The next pulls material into a tighter, cooler fold. The movie follows a predetermined gesture path. Its two recorded impact positions were checked against the surface.

Three of four fresh model reviewers preferred the revision in a blind comparison. Two voted to exhibit it. The original had been explicitly selected as a quality reference by the project owner. This example documents a creative decision and an observable interaction fix. It is separate from the controlled skill comparisons.

The source checkout includes the poster. Run the capture and sound steps to generate the movie for the non-WebGL fallback. Move the existing poster aside before running finish.sh. Create the evidence directory before verification. Run `node contact.cjs` for the additional empty-space, direct-contact and recorded-position checks.
