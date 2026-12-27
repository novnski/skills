# Replay portable C++ in actual hosts

See [the measured results](verification.md) for the tested hosts, comparison errors, timings, memory and limits. The [pier walkthrough](pier.md) demonstrates how several independent headers cooperate on the same input and clock.

Run these checks from the repository root. The C++ math suite needs a C++20 compiler, a C11 compiler for the ABI consumer, and CMake 3.20 or newer. For the CLI, metrics and optional engine checks use Node 22.20 or newer. Keep generated files in a fresh directory outside this repository.

## 1. Install and check the distribution

```sh
repo="$PWD"
out="$(mktemp -d)"
(cd "$out" && npx skills@latest add "$repo" --skill '*' --agent codex --project -y)
packages="$out/.agents/skills"
node scripts/validate.mjs
node scripts/catalog-audit.mjs --skills "$packages"
```

For a source-only check use `packages="$PWD/skills"`. The [migration audit](../catalog/README.md) checks the ten merged entry points, archived metadata, original helpers, fixtures and images. Test the installed distribution again after publishing. Never build into the installed package.

## 2. Exercise the math without an engine

```sh
cmake -S benchmarks/portable -B "$out/native-build" -DSKILLS_ROOT="$packages" -DCMAKE_BUILD_TYPE=Release
cmake --build "$out/native-build" --config Release --parallel 3
ctest --test-dir "$out/native-build" -C Release --output-on-failure
node benchmarks/portable/replay.mjs "$out/native-build" "$out/native.json"
```

CMake compiles each shipped header on its own, then builds full journeys. None requires a graphics device. Use a separate build directory with `-DREPLAY_SANITIZERS=ON` for native address and undefined-behavior checks under compatible Clang or GCC builds.

| Replay | What must hold |
| --- | --- |
| [game_ui](game_ui.cpp) | A second player avoids protected sights and subtitles, changes input, previews a closed channel and sends exactly one request. |
| [pose](pose.cpp) | A second player survives release and bad input. STEP precision, negative loops and invalid cubic evaluation preserve the right pose. |
| [actions](actions.cpp), [gameplay](gameplay.cpp), [navigation](navigation.cpp) | A host decision commits once, actual supported travel produces footsteps, and a closed link changes the route. |
| [contacts](contacts.cpp), [calibration](calibration.cpp), [viewer](viewer.cpp) | Distinguish seat error from drift, measure a known extent and detect projection and picking errors. |
| [weather](weather.cpp), [water](water.cpp), [cloth](cloth.cpp) | A shower crosses a shelter. A barrier interrupts a wave. A moving support and a pressure reversal affect a panel. |
| [terrain](terrain.cpp), [materials](materials.cpp), [pier](pier.md) | Tile order preserves placements. A wet finish recovers. The same wind drives several receivers under two display cadences. |
| [audio](audio.cpp), [sprites](sprites.cpp) | Distinguish silence from missing signal. Keep sprite identity across slot reuse and cover the moving effect. |
| [daylight](daylight.cpp), [rendering](rendering.cpp) | Separate solar, sky and indirect energy. Check exposure, coverage and stale history before compositing. |

With an activated Emscripten SDK, build the same source again. The optional browser check uses an installed Playwright package and Chromium. Set `PLAYWRIGHT` to its absolute JavaScript entry file and `CHROMIUM` to an executable if they are outside the defaults.

```sh
emcmake cmake -S benchmarks/portable -B "$out/wasm-build" -DSKILLS_ROOT="$packages" -DCMAKE_BUILD_TYPE=Release
cmake --build "$out/wasm-build" --parallel 3
ctest --test-dir "$out/wasm-build" --output-on-failure
node benchmarks/portable/replay.mjs "$out/native-build" "$out/parity.json" "$out/wasm-build" --browser
```

Omit `--browser` for a Node-only Wasm comparison. The runner requires the native observations to repeat exactly, then compares finite numbers with matching field names using 1e−8 absolute plus 1e−8 relative tolerance. Individual scenes also check their own physical and logical requirements. This run measures numeric evaluation. Rendered frames need the next check.

## 3. Bind one real GLB

[Generate the kinetic indicator](hosts/fixture.mjs) once. Use the same files in each consumer. The GLB carries a meshless marker, an out-of-order hierarchy, nonuniform scale, an opposing quaternion sign, STEP scale and cubic translation. The sidecar supplies normalized arrays, digest, sample clock and capture indices. These sidecar fields are a benchmark convention. The GLB remains standard glTF 2.0.

Provide [cgltf and native tools](hosts/native/README.md), [Godot and godot-cpp](../../skills/portable-3d/references/godot.md) and the [browser toolchain](hosts/wasm/README.md) only for the targets being exercised. `WEB_DEPS` is a directory containing the browser example’s `node_modules`. The Godot runner uses a temporary project. To obtain native-side images set `GODOT_XVFB=1` on Linux with Xvfb, xauth and an OpenGL driver. Default headless Godot checks scene data only.

```sh
skill="$packages/portable-3d"
host=benchmarks/portable/hosts
node "$host/fixture.mjs" "$out/input"
CGLTF_DIR="$CGLTF_DIR" node "$host/native/run.mjs" "$out/input" "$out/native" "$skill"
GODOT="$GODOT" GODOT_CPP="$GODOT_CPP" node "$host/godot/run.mjs" "$out/input" "$out/godot" "$skill"
node "$host/wasm/run.mjs" "$out/input" "$out/web" "$skill" "$WEB_DEPS" "${CHROMIUM:?set the browser executable}"
node "$host/compare.mjs" "$out/input" "$out/native" "$out/godot" "$out/web" "$out/review"
```

When testing on separate machines, transfer the fixture and result directories unchanged. Keep all outputs separate. The native loader decodes the GLB independently with cgltf. The other hosts bind the actual imported GLB nodes and sample the normalized data through the same C ABI. The browser also loads a second scene for an independent Three.js mixer comparison. Reject malformed counts, stale data, changed bindings, incomplete poses and invalid lifetimes. Exercise reverse seeks and times immediately around a STEP key.

Open `review/comparison.json`. Compare all 141 samples, each with eight local and world matrices, and the hand-calculated marker path. The fixture tolerance is 2e−5 per element and in metres for the marker. With rendered Godot frames, open `review/inspection.html` to compare the five 960 × 600 pairs and one 360 × 480 pair offline. Foreground differs from the known clear color by more than 15 byte values in any channel. Require a nonempty moving subject, at least 98% silhouette overlap and mean absolute RGB error at most 4 on the union of the masks. These limits belong to this controlled, unlit fixture. Review real materials and lighting in the destination separately.

Each rendered host records 120 frame intervals after 15 warmup frames, without image capture in the timed section. Interpret browser animation callbacks and Godot post-draw scheduling separately. Keep CPU batches, process resident memory, reported engine allocator usage and Wasm heap capacity distinct. This benchmark cannot certify an unrelated asset, device, full game or additional engine.
