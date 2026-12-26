# A rendering pass that survives movement

## Start from a repeatable route

Turn “AAA” into an observable goal. For a rainy street, the dry timber should read differently from wet stone, the canopy should feel supported and the exit should stay recognizable while turning. Choose one corner where the current version fails. Save an approach, mid-step, turn, reversal and close crop plus continuous footage. Include the horizon and a view toward the brightest source.

Record build, device, backend, resolution **inside and after upscaling**, dynamic resolution state, quality preset, seed, weather, camera path, timing, exposure and enabled effects. Lock the comparison first. Recheck with the normal gameplay camera and adaptation afterward. Capture an unmodified baseline including cold start, then warm repeated runs with an equal resource budget. Separate shader compilation and streaming hitches from steady play. Keep gameplay and collision unchanged.

Read back the active render target. On the web distinguish CSS size, device pixel ratio, drawing buffer and any smaller offscreen target. In an engine inspect the actual scene resolution, screen percentage and presentation path. A 3840 × 2160 display presents 8,294,400 pixels. A pixel cap can lower internal resolution even at the highest preset. Record linear working range, tone map and verified display mode separately. A floating-point buffer alone cannot demonstrate HDR presentation.

## Change one cause at a time

| Pass | What to try | What would reject the change |
| --- | --- | --- |
| Shape and surface | Fix support, bevels, world scale and texel density. Separate base color, metallic, roughness and normal detail. Check masks as data. Compare dry, damp and pooled regions. | Repeating scan patches, seams, inverted relief, uniformly shiny stone or extra texture cost without a visible gain. |
| Sky and key | Match a permitted HDR environment to time of day and key direction. Compare neutral and intended lighting. Balance skylight, local bounce and practical sources. | Doubled sun, black creases, glowing corners, lost shadow contact or an unreadable route. |
| Shadows and reflections | Check near contacts and distant cascades. Compare baked, probe, screen-space or dynamic paths as supported. Test an offscreen reflector and varied roughness. | Floating props, halos, edge loss, unstable occlusion, mirror pavement or a cost spike during a turn. |
| Weather and depth | Put rain streaks, splashes and foliage motion where wind and shelter permit. Use depth-dependent haze and keep foreground contrast. | Rain indoors, obscured cues, drifting roots, flat gray distance or excessive overdraw. |
| Exposure and finish | Test bright-to-dark transitions. Assign one tone-map owner. Compare restrained bloom against off. Reserve strong focus effects for a directed camera. | Clipped signage, breathing exposure, blurred feedback or loss of detail in motion. |
| Temporal stability | Compare supported AA or upscalers at documented input/output scales. Inspect wires, hair, foliage, translucent trails and newly revealed edges. Check velocity data, jitter and history after cuts. | Ghosting, crawling, slow resolve, shimmer, double silhouettes or dependence on forced motion blur. |

Use the engine's diagnostic buffers and bypasses. If a defect remains in unlit, inspect geometry, texture or import first. If it appears only after resolve, isolate history and post effects. When one pass depends on another, document the combination and then disable each contribution. Keep a comfortable setting with optional shake and blur. Compare the result during actual movement with the controls in use.

## Isolate a moving defect

For a lighting pop or disappearing reflection, bookmark the approach with the eye transform, clipping, controls, affected room, light state, seed and exposure. After reproducing the motion, freeze noise, jitter and adaptation. Compare near-identical positions straddling the threshold, then a similar move on the same side. Repeat facing back. Check for coplanar geometry, missing casters, the reflection camera's visibility set and reset histories. Restore normal settings for the actual walk. If installed, use `real-time-rendering` for pass isolation and paired measurements.

## Profile the bottleneck

Budget milliseconds per frame as `1000 / target FPS`. At 60 FPS that is about 16.67 ms. At 30 FPS it is about 33.33 ms. Choose explicit tolerances and a hitch threshold for this project. A 60 fps offline export says nothing about live throughput.

- Record elapsed frame intervals, sample count, median, p95, p99 when meaningful, worst spike and location. Use the same sample window across runs. State VSync, cap, thermal/power conditions, recording overhead and repeats. Capture full intervals separately from simulation ticks. CPU and GPU stages overlap. Do not add thread times to estimate frame time.
- In an instrumented Unreal build try `stat unit` and the available GPU profiler or Unreal Insights. Record game, render and GPU timings where available. Pair with process and graphics memory counters, streaming pressure, draw calls and visible sections. In a browser, animation frame intervals include scheduling and display effects. Label them accordingly. Missing GPU counters stay unknown.
- Reduce internal resolution for a diagnostic run. If cost falls, inspect fill, transparencies, shadows, reflections and post. If it barely changes, check the cap, simulation, skinning, draw submission, streaming and synchronization. Restore matched settings for the final comparison. Confirm on the weakest promised device.
- Compare memory after a second traversal and unloading. Inspect texture mips and residency before increasing resolution. A 4096 square RGBA8 texture is 64 MiB before mips or compression. Doubling each side quadruples the base size. Profile actual residency and compression. Avoid raising every map to suit a close-up.

## Unreal 5.9 on Apple silicon

Use Epic's [macOS feature table](https://dev.epicgames.com/documentation/en-us/unreal-engine/macos-development-requirements-for-unreal-engine?application_version=5.9) and [groom matrix](https://dev.epicgames.com/documentation/en-us/unreal-engine/groom-platform-support-in-unreal-engine?application_version=5.9) for the selected build. Recheck on version changes. Verify Metal, shader model, project flags, built shaders and runtime logs. Record the active path, including fallback.

- Software Lumen and TSR are listed for M1 and newer. Compare against a cheaper supported lighting and AA path. Test hardware ray-traced Lumen and MegaLights only as experimental options on supported M2+ configurations.
- Nanite and Virtual Shadow Maps are listed as beta on M2+. Profile overlapping meshes, foliage, shadow invalidation and fallback geometry. Keep conventional LODs or another working fallback where needed.
- Strand grooms require M2+ and Shader Model 6 on Mac in this matrix. Compare cards or meshes before committing to strands. Inspect binding, motion and transitions in the actual build.

For an M3 Max with 36 GB unified memory, measure editor and packaged game separately. Leave headroom for the OS and other applications. Avoid pairing a demanding render with a loaded editor during a benchmark. A supported chip does not predict sustained frame rate. Keep a documented lower tier if the expensive feature misses the budget.
