# Use a browser for a bare interactive stage

Use this when the deliverable itself is interactive artwork or the existing project is a browser experience. The browser is a rendering and input surface. For a standalone animation, start with the moving stage filling the intended viewport. Gesture, pointer and keyboard can act directly on the subject. Keep instructions in a README or separate accessible route, and keep visible buttons, labels, sliders, headers and player controls out of the captured art unless the subject explicitly requires them. When the user asks to animate an existing website or app interface, that interface is the subject and should be preserved.

## Choose a renderer for the action

Keep the host stack. For a crowd or burst, group images by sampling needs. Keep static frame data separate from changing transforms. Recycle expired slots without changing translucent draw order. Derive filter bounds from silhouette and travel during exposure. See [Sprite Scenes](sprite-scenes.md) for a bounded pool, replay seed and trail bounds. Inspect the same strike with filters disabled.

For camera travel and occlusion, frame the extreme poses and project the focal point through the actual camera. Use `interactive-3d` for perspective fitting, viewport-relative picking and idle scheduling. Let one frame hook own the camera. Suspend orbit damping during a directed move, transfer the current pose and target on interruption, and verify that the first user movement continues from the visible pose.

Map interactive time to input and offline time to frame index. Keep both paths calling the same pose function where possible. Test an irregular jump and a return to the same point. Reset simulation history when needed and release owned textures, listeners and timers on teardown.

Use `web-media.md` for a filmed source, reversible playback or frame sequence. Keep the story and intended timing stable when changing delivery technique.

## Block and verify

Block the subject at entry, during the defining input, at consequence and on return before adding styling. Mark the actual canvas, SVG or scenic root with a stable selector. A full-height `main` or background does not prove that the animation fills the frame. Measure the stage itself at desktop and phone sizes. For a user-requested full-viewport animation, a stage intersection under roughly 80% of viewport area is a triage signal that calls for visual review and usually a new composition. Purposeful negative space inside a full-sized stage is valid. The metric cannot certify artistic use of the area.

```js
const stage = document.querySelector('[data-animation-stage]')
const r = stage.getBoundingClientRect()
const width = Math.max(0, Math.min(r.right, innerWidth) - Math.max(r.left, 0))
const height = Math.max(0, Math.min(r.bottom, innerHeight) - Math.max(r.top, 0))
const visibleCoverage = width * height / (innerWidth * innerHeight)
```

Run the measurement in a real headless browser after the renderer paints, at entry, action and payoff. Capture screenshots with animation allowed and record input timing. Compare meaningful pixels and subject state, not only the position of a small control. Test a held gesture forward and backward, rapid interruption, keyboard and touch, reduced motion, hidden-tab return and the actual light-device fallback. If the outcome only changes inside a card while the surrounding page stays static, return to the stage plan. Do not fix it with a crop or a fullscreen button that hides the original composition.

For DOM/WebGL hybrids, share one input snapshot, frame clock and coordinate mapping across layers. If a physical subject crosses between stages, preserve its identity, position and velocity through the handoff. Pause hidden work and measure actual long frames and GPU cost on representative devices. A screenshot or offline capture cannot prove real-time performance. [The Spark](https://tympanus.net/codrops/2026/01/09/the-spark-engineering-an-immersive-story-first-web-experience/), [Chasing the Moment](https://tympanus.net/codrops/2026/10/12/chasing-the-moment/) and [Yichen Xie's field](https://tympanus.net/codrops/2026/10/06/yichen-xie-portfolio/) document different stage and input approaches. Study their causes and limits without copying their visuals.
