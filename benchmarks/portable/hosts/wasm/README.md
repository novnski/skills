# Browser replay

## Failure plan

1. Compile the installed sampler and type-check its adapter with the actual Three.js client. Fail on missing exports, an incompatible ABI, bad counts, an integer that wraps on conversion or a non-finite value.
2. Import the actual GLB twice. Match every node by source index, check its identity and parent, include the empty anchor, and reject duplicate or stale mappings before a single matrix changes.
3. Release the asset with two players alive. Sample both independently. Check reset, invalid time preserving the previous pose, seeking backward, clamp, loop, forced Wasm memory growth and repeated disposal. Never read through a released player.
4. At every fixture time compare the scene's actual local and world transforms with the sampler and a separate Three.js mixer reading the GLB. Fail on non-finite values, length mismatches, errors above 0.00002 per matrix element or missing motion. Record the applied matrices in source order for the other hosts.
5. Render the matched frames and inspect the subject, motion, margins and a narrow view. Keep timing and heap measurements separate from correctness. Reserved Wasm bytes are neither live allocation counts nor browser memory. Software WebGL captures do not establish GPU performance or WebGPU support.
6. In a separate pass render at 960 × 600 from real animation callbacks. Fail on a lost WebGL context, a stalled replay, a missing callback interval or a non-finite timestamp. Observe cadence and heap capacity without imposing a frame-rate threshold.

## Run from the repository root

Use Node 22.20+ and an activated Emscripten SDK with `em++` on PATH. The fourth argument points at a directory containing `node_modules/`. Use an existing compatible directory or provision an isolated one. The final argument is an optional path to a compatible headless Chromium executable. Without it, Playwright needs its matching Chromium installed.

```sh
WORK=$(mktemp -d)
npm install --prefix "$WORK" --no-save typescript@5.9.3 esbuild@0.25.12 \
  three@0.172.0 @types/three@0.172.0 playwright@1.66.1
"$WORK/node_modules/.bin/playwright" install chromium --only-shell
node benchmarks/portable/hosts/fixture.mjs "$WORK/input"
node benchmarks/portable/hosts/wasm/run.mjs "$WORK/input" "$WORK/web" \
  skills/portable-3d "$WORK"
```

The runner builds in a fresh subdirectory of the output folder. Playwright fulfills requests from a fixed local file list. No development server or foreground window is needed. Inspect `result.json`, the five `frame-N.png` stills and `narrow.png`. A failed run leaves build intermediates for diagnosis. Use a fresh output path for each run.

The timing section reports the median of nine batch means in microseconds after 256 warmup steps. Each batch seeks through 2,048 timestamps. `sample` measures the Wasm call alone. `sampleApplyWorld` adds buffer and mapping validation, local writes and propagation. `mixerSeekWorld` resets an independent action, wraps the time, seeks and propagates. The operations differ. None of them includes rendering, transfer to the GPU or screenshots.

The separate `render` pass uses 15 warmup frames, then samples, applies and draws the clip at 121 scheduled times from 0 to 2 seconds in 1/60-second steps. The 120 entries in `intervalsUsec` are actual differences between consecutive `requestAnimationFrame` timestamps in microseconds. The summary uses nearest-rank percentiles. These intervals include browser scheduling and do not measure GPU completion or physical display refresh. No PNGs are encoded during the pass. Compare `heapBytes.beforeRender` and `heapBytes.afterRender` for Wasm capacity changes. A 45-second watchdog bounds the full browser replay.
