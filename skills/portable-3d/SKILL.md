---
name: portable-3d
description: "Design, port or verify reusable C++20 math and data for interactive 3D assets across engines. Use for a renderer-independent game library, GLB/glTF playback, poses and sockets, host bindings, versioned C ABI, Godot C++ GDExtension, WebAssembly with TypeScript, or matching results across native and browser targets. Keep single-host art, graphics, input, audio and physics in the chosen host."
license: MIT
metadata:
  author: novnski
  version: "0.1.0"
---

# Portable 3D

Start with the observable result. Can two hosts load the same asset, ask for the same moment, and agree where the end of its moving arm is? Preserve existing authoring tools, assets, exports, reference images and tests. Start a migration with one opt-in operation. Keep a known working path until the new one proves equivalent for that operation.

## Choose who owns each decision

| Portable C++20 | Host or tool |
| --- | --- |
| Immutable descriptions, validated buffers, curves, hierarchy and per-instance state | File access, decoding or cooking into that contract, engine objects and their lifetimes |
| A sample at an absolute time, or a step from previous state and explicit inputs | Actual clock, input, pause, interpolation between ticks and thread scheduling |
| Poses, world queries, exposure samples, constraint targets and cue intent | Rendering, skinning, scene updates, device audio, collisions and authoritative physics |
| Reproducible parameter changes, generation seeds, snapshots and invalidation rules | Editor controls, network, persistence, GPU resources and platform policy |

For a new reusable path keep the core buildable without the engine, renderer, browser, scripting runtime or graphics SDK. Choose Godot GDExtension first for an open native target. When the browser is required, build that same core with Emscripten and expose it through TypeScript. Respect a selected engine, language or existing native pipeline. A working website or DCC tool can remain an editor. A task limited to one control or one offline shot rarely requires a library migration.

## Build one vertical slice

1. Inspect the current public API and one real user action. Record what must survive, the first coupling to remove, failure cases and the rollback path. Identify the build and exact hosts available to test.
2. Define units, basis, stable IDs, update order and memory lifetime. Read [references/contract.md](references/contract.md) for a working example. `scripts/pose.h` declares its C ABI. `scripts/pose.cpp` implements the shared TRS sampler. Use an existing evaluator if it already meets the contract.
3. Decide what the importer preserves. Read [references/assets.md](references/assets.md) before converting a GLB, binding a skeleton, transferring a socket, designing a sidecar or replacing a live asset. Keep application state separate from pure pose preview.
4. Exercise the numeric path natively before wiring the host. For Godot use [references/godot.md](references/godot.md). For a browser host use [references/wasm.md](references/wasm.md) and the optional `scripts/pose.ts` binding. For a different engine adapt the same data and require its own evidence.
5. Read [references/verification.md](references/verification.md) for the replay, performance and migration checks. Confirm actual bound transforms and the rendered result separately. Record backend, build, supported asset subset and untested limitations. Preserve the old behavior if a required check fails.

## Keep the task focused

A pose, field or material can be implemented in isolation. Copy the relevant helper into the host project under its normal build and attribution rules. Keep the original immutable. Other useful installed skills include `make-characters` for skin and contact, `make-games` for interactions and traversal, `world-dynamics` for environmental simulation and `real-time-rendering` for the image. None is a runtime dependency.

For a plan, leave a boundary diagram or mapping and an executable acceptance scenario. For a build, provide the native entry point, target adapter, versioned data, repeatable replay and measured limits. Do not turn an untested future host into a compatibility claim.
