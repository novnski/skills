# Portable 3D verification

This run used the [55ce44c catalog](https://github.com/novnski/skills/commit/55ce44c2f13b737cf1abf68b811ea7b1e008a81f). The [replay instructions](README.md) build the fixtures outside the repository. These are observations on one set of machines and one diagnostic asset. Use a representative project asset and target hardware before setting a release budget.

## Scope

| Consumer | What ran |
| --- | --- |
| macOS arm64 | Apple Clang 21, C11 client linked with the C++20 evaluator, CMake Release, standalone header builds and separate address and undefined-behavior sanitizer runs |
| Ubuntu 24.04 arm64 VM | GCC 13.3.0 on three virtual CPUs, the same numerical suite and a fresh cgltf native reader |
| Godot 4.8 GDExtension | macOS headless transform checks, Linux X11 with Xvfb, OpenGL compatibility and Mesa llvmpipe. Both used [godot-cpp at 7d69bf2](https://github.com/godotengine/godot-cpp/tree/7d69bf214ce5f4bd2a75ce9047f606bdd536e679). |
| WebAssembly | Emscripten 7.0.5, Node 24 and headless Chromium 159.0.8154.6. The TypeScript 5.9 client used Three.js r172 with software WebGL 2. |

A new install from GitHub contained 18 packages and 335 files. The executable flags and content matched the remote tree. The [preservation check](../catalog/README.md) covered 300 earlier files, including 75 unchanged helpers, two input fixtures, two images and all ten migrated entry workflows.

## Numerical journeys

All 17 journeys completed on both native hosts, Node/Wasm and Chromium/Wasm. They emitted 128 numeric fields per consumer. The largest absolute difference between the two native builds was 2.41 × 10⁻¹³. The largest observed difference from the Mac native build in Node or Chromium was 1.01 × 10⁻¹³ or less. These maxima summarize numbers in different units. Per-journey checks establish the actual acceptance criteria. All 17 native journeys also passed under the sanitizers.

| What the replay challenged | Observed result |
| --- | --- |
| An exposed and sheltered panel on the same moving pier | 0.582 and 0.101 m maximum hem travel, 21 anchored reeds, 4.76 mm peak heave |
| A rain interval and recovery | 0.40 mm intercepted, 0.11 mm runoff and 0.29 mm evaporated |
| A shallow-water pulse | Arrival at 3.028 s, zero signal beyond a closed barrier, relative volume drift below 5 × 10⁻¹⁶ |
| A mirrored flow impulse | Maximum dye and velocity differences below 3 × 10⁻¹⁵ after correcting the low wall. The [water guide](../../skills/world-dynamics/references/water-runtime.md) records the small difference from the preserved JavaScript baseline. |
| Light cloth under high wind | An unstable 120 Hz step was rejected before publication. The 20 g/m² free panel at 10 m/s advanced 9.184 m over one second using the smaller 480 Hz steps. |
| Accepted travel | 15 contacts over 9 m and 57 scheduled contacts across 19 input rates. A stationary lateral hand error of 6 mm was detected separately from slip. |
| Geometry and view registration | The controlled replay detected a 5 px offset and exercised 2,880 finite and infinite projection rays. |

These are controlled approximations. There was no interactive weather rendering, garment collision certification, physical audio latency measurement or claim of a general-purpose physics solver.

## One asset across three interfaces

The [fixture generator](hosts/fixture.mjs) produced a 60,384-byte GLB with 3,604 triangles, eight nodes and one two-second clip. SHA-256 was `da48beb5b55a83d8a6fb126b80f325e1166a26fd0e8135548c4d0d1a95e72599`. Khronos glTF Validator 2.0.0-dev.3.10 reported zero errors and zero warnings. The informational empty node is the intended marker.

The native reader parsed the actual file with [cgltf 1.15](https://github.com/jkuhlmann/cgltf/tree/360db1a95480fe102ae9c69b27c5d101167ff5ba). Both scene adapters checked the hierarchy and applied local transforms on the imported nodes. Each run recorded 141 instants including exact keys, times immediately to either side of a STEP, negative loops and reverse seeks. At each instant we compared all 16 components of every local and world transform. The largest Godot world difference was 2.39 × 10⁻⁷ or less. The browser world difference was below 1.40 × 10⁻⁷. The independent Three.js mixer comparison was below 1.21 × 10⁻⁷. The maximum distance from the analytic tip path stayed below 0.00000025 m.

One integration issue appeared only with a real import. Godot replaced temporary mesh nodes. The final adapter resolves source-index paths against the generated scene and validates parents before applying any transform. It rejects a stale binding. A retained browser view also survived a forced Wasm memory growth by reacquiring the current buffer.

### Rendered evidence

| Time | Pixels | Silhouette intersection / union | Mean RGB error, byte values |
| --- | --- | ---: | ---: |
| 0.0 s | 960 × 600 | 99.968% | 0.2072 |
| 0.5 s | 960 × 600 | 99.962% | 0.2239 |
| 1.0 s | 960 × 600 | 99.957% | 0.2034 |
| 1.5 s | 960 × 600 | 99.942% | 0.2370 |
| 2.0 s | 960 × 600 | 99.947% | 0.2410 |
| 0.5 s | 360 × 480 | 99.823% | 0.3614 |

The Linux Godot and browser captures use unlit colors. Inspect the optional local `inspection.html` produced by [compare.mjs](hosts/compare.mjs). The comparison tests registration and pose. It says nothing about parity for lighting, skins, transparency, physics or audio. The headless macOS Godot check produced no frames.

### Cost and memory

- **Native CPU.** Across 200 warmed batches of 141 samples, the median and p95 of batch means were 0.255 and 0.259 µs per sample on the Mac, 0.238 and 0.286 µs in the Linux VM. Process peak RSS before and after timed sampling stayed at 2,162,688 and 5,324,800 bytes respectively. A high-water mark alone cannot rule out a small leak.
- **Host work.** The Godot script, dispatch, validation, sampling and transform writes averaged 1.30 µs on the Mac and 1.60 µs on Linux over 4,096 calls. The browser median was 0.39 µs for Wasm sampling alone and 2.15 µs including validation, application and world updates. These paths do different work.
- **Frames.** Over 120 intervals after 15 warmup frames, browser animation callbacks had median 16.7 ms and p95 16.8 ms. Linux Godot post-draw intervals were 3.936 and 4.326 ms. The Linux software driver could not enable VSync. These are different scheduling mechanisms and do not measure GPU completion or establish a relative speedup.
- **Memory.** Wasm heap capacity remained 16,908,288 bytes during timed sampling and drawing. A separate intentional growth reached 20,316,160 bytes. Godot's static allocator reported peaks of 46,747,849 bytes headless and 66,259,278 bytes rendered, with samples retained for comparison. Static allocator counters, process RSS and Wasm capacity measure different things.

The examples exercise macOS and Linux arm64 and the named browser. No Unity, Unreal, mobile, Windows, console, WebGPU or physical GPU performance claim follows from this run.
