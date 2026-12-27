# What belongs in a portable creative library?

The useful unit of reuse is the calculation or data that must agree across consumers. A scene graph, a pressed key, a compositor attachment and a sound device are host objects. Their portable counterparts are a hierarchy, an intent, an image-space operation and a time-stamped cue. Sharing the latter lets an existing editor keep working while a native application uses the same result.

## Design decision

Use standard C++20 for reusable 3D evaluation. Keep the smallest contract that the host can apply. Store immutable assets separately from per-instance history. A versioned C interface is useful across language and binary boundaries. A standalone header is sufficient for a small numerical tool. Each example can be used without installing the complete catalog.

1. Start with a generic asset and its original implementation. Keep a real export, a difficult pose and a negative case. Move one operation behind a switch. Keep the source art, authored rigs, timeline, tests and working studio intact.
2. Expose input values, basis, units, time, stable identities and outputs. Load the same [glTF](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html) in each host. Check a [plain native consumer](../portable/hosts/native/README.md), then a [Godot GDExtension](../../skills/portable-3d/references/godot.md), and use the [Wasm and TypeScript adapter](../../skills/portable-3d/references/wasm.md) when a browser is needed.
3. Compare the math before applying the values, read the final hierarchy afterward and inspect actual images. Profile the operation and the frame separately. A failed binding leaves the working implementation available. A new engine earns a support claim through its own import, lifecycle and replay.

## All 26 original entry points

The [migration map](README.md) links the ten former names to their complete guides. This table records the reason for each decision. The final two rows describe the additional entry points.

| Starting point | Current owner | Decision and concrete check |
| --- | --- | --- |
| Better Design | `better-design` | Keep design and editorial choices independent. Inspect a native control through the host's semantics and use DOM checks only for a DOM. |
| Component Systems | `component-systems` | Keep focus, input and accessibility in native controls. Reuse theme values and test interruption in the receiving parent. |
| Icon Systems | `component-systems` | Include a distinct icon workflow. Preserve optical correction, inventory and export tests alongside the command and accessible name. |
| Data Graphics | `data-graphics` | Keep chart design and source checks. Carry units, source identity and time through the plotted telemetry and verify a corresponding scene event. |
| Make TUI | `make-tui` | Keep the shell, PTY and language conventions. A native evaluator can produce observations for a terminal without owning its focus or lifecycle. |
| Creative Director | `creative-director` | Select a lead by deliverable. Route ABI and parity problems to Portable 3D. Route the fault in a specific effect to its owner. |
| Make 3D | `make-3d` | Preserve Blender and Angelo authoring. Evaluate transformed geometry, extent, degeneracy and projected detail from supplied numbers. Verify a cold import. |
| Reconstruct 3D | `reconstruct-3d` | Keep separate because camera conventions, calibration, scale uncertainty and inferred geometry require different evidence from modeling. |
| Natural Environments | `natural-environments` | Keep terrain, vegetation and settlement connected. Check the same bank in both tile orders and at reduced and restored density. |
| Geological Modeling | `natural-environments` | Preserve the ridge, overhang, fractured wall, scan and deposit workflows. Verify the section and contact in a second angle. |
| Geospatial Worlds | `natural-environments` | Map anchors, height datums, habitat placement and sky alignment depend on the same coordinate chain. Check a known length and a cell crossing. |
| Material Realism | `material-realism` | Keep physical construction, optical response and wear distinct from a shader implementation. Test a fresh cut and compare wet and dry response under one light. |
| Cloth Dynamics | `world-dynamics` | Preserve fitting and panel guidance. Feed the same air field to cloth and water. Test attachment, shelter, pressure reversal and recovery. |
| Fluid Motion | `world-dynamics` | Retain separate flow and shoreline methods. Check a mirrored stroke, fixed-bed wave arrival, blocked receiver, foam decay and volume. |
| Make Characters | `make-characters` | Own the body, rig, garment fit, expression and deformation. Inspect the actual surface after reimport. |
| Character Motion | `make-characters` | Join rig and retargeting workflows while diagnosing them independently. A stationary hand can still be off its seat. Measure offset, slip and gap. |
| Make Games | `make-games` | Host collision is authoritative. Add approval and cancellation timing, route choices and support-relative steps. A preview cannot commit a live action. |
| Photoreal Walkthroughs | `make-games` | Keep exploration as an independent route without imposing objectives. Preserve lighting, moving reflections, spatial sound and return-trip tests. |
| Interactive 3D | `interactive-3d` | Keep camera framing, registration and picking independent from level rules. Exercise finite and infinite frusta, both depth directions and resize. |
| Real-Time Rendering | `real-time-rendering` | Keep GPU state, allocations and visibility in the renderer. Share numerical references for coverage, exposure and temporal decisions. |
| Shader Surfaces | `real-time-rendering` | Retain texture registration, procedural response and browser shader examples. Diagnose the first wrong sample before a downstream pass. |
| Render Passes | `real-time-rendering` | Preserve graph ordering, history, focus, bypass and alpha tests. Never require one graphics API to exercise the reference calculation. |
| Make Animation | `make-animation` | Preserve performance, deterministic sampling, DCC work, film and delivery. A frame, a live tick and interaction progress remain separate clocks. |
| Sprite Scenes | `make-animation` | Share exposure and ordering with animation. Track atlas bounds, pivot, stable IDs, slot reuse and overflow independently of drawing. |
| Make VFX | `make-vfx` | Keep effect integration and source plates separate from animation direction. Measure the front, edge and residual response on the receiver. |
| Make Sound | `make-sound` | Compute cues and gains in a shared runtime. Host audio owns scheduling, playback and output. A suspended graph supplies no evidence of silence. |
| New | `portable-3d` | Own the small cross-engine contract, pose sampler, stable C ABI and evidence for adapters. |
| New | `world-dynamics` | Own time-varying fields and retained environmental responses. Supply values to hosts and other disciplines without a mandatory engine or editor. |

## What the consolidation preserves

Keep the active packages independent. A game can use the C++ action evaluator alone. It can optionally consume a character contact report or audio trace. Moving the code into one mandatory framework would make small fixes depend on unrelated tools. The checked-in JavaScript, Python, WGSL and media helpers remain useful as adapters, authoring tools, existing integration paths and comparison sources.

Several neighboring workflows still merit distinct leads. A material can be judged before rendering code exists. A camera solve can fail against an independent landmark even if the art looks convincing. A VFX repair has to preserve the source and approved cut, while a new film requires performance and timeline decisions. Similar filenames do not establish that scripts can safely replace one another. The separate media exporters and inspectors retain their existing capabilities.

## Missing concepts and where to add depth

| Need | Implemented boundary | What would justify a larger subsystem |
| --- | --- | --- |
| Weather and wind | [Sample coherent air and rain](../../skills/world-dynamics/references/weather.md) at receiver positions. Integrate film depth, evaporation and overflow over time. | Snow accumulation needs temperature, phase, compaction and melt history. Test repeated freeze and thaw with a protected patch before claiming support. |
| Fabric and clothing | [Bind garment topology](../../skills/make-characters/references/wardrobe.md) separately from [pressure, support and contact](../../skills/world-dynamics/references/cloth-runtime.md). | A coat crossing itself during a fast turn needs a production solver with friction and continuous collision. Check the inside of the garment after retarget and LOD change. |
| Water | [Distinguish swell, a bounded basin and a wake](../../skills/world-dynamics/references/water-runtime.md). Supply height, direction and timing to visual and host systems. | Moving shorelines, breaking surf or flood extent need an appropriate moving-boundary or volume solver with convergence evidence. |
| Persistent worlds | [Use stable roots, halo samples and explicit seams](../../skills/natural-environments/references/portable-terrain.md). | A persistent world editor needs a change log, deterministic conflict rules for overrides, cache invalidation and navigation rebuilds. Stable face IDs alone cannot survive arbitrary remeshing. |
| Interaction and navigation | [Resolve actions once](../../skills/make-games/references/actions.md) and [replan at a closed link](../../skills/make-games/references/navigation.md). | A crowd requires agent goals, local avoidance and physically measured arrival. A graph route cannot establish clearance. |
| Rigs, attachments and time | [Capture identity, basis, ownership and reimport](../../skills/portable-3d/references/assets.md). Test an empty socket, skin or garment contact and independent actors. | Full skin blending, root-motion extraction, dynamic ragdolls and network reconciliation need their own contracts and evidence. The sample covers one rigid TRS clip. |

### Technical starting points

- [GPU Gems on wind in vegetation](https://developer.nvidia.com/gpugems/gpugems3/part-i-geometry/chapter-6-gpu-generated-procedural-wind-animations-trees) motivates response at several scales. [Lagarde's dynamic rain study](https://seblagarde.wordpress.com/2013/01/03/water-drop-2b-dynamic-rain-and-its-effects/) illustrates the distinction between precipitation and accumulated surface state.
- [XPBD](https://matthias-research.github.io/pages/publications/XPBD.pdf) describes compliance in position-based dynamics. [Bridson, Fedkiw and Anderson](https://www.cs.ubc.ca/~rbridson/docs/cloth2002.pdf) address the separate challenge of collisions, contact and friction. The small shipped panel covers a narrower class of motion.
- [GPU Gems on water](https://developer.nvidia.com/gpugems/gpugems/part-i-natural-effects/chapter-1-effective-water-simulation-physical-models) describes wave-based surface representations. [GeoClaw](https://www.clawpack.org/geoclaw) is a useful reference when the question is shallow flow over terrain.
- For integration, check [Godot's navigation ownership](https://docs.godotengine.org/en/stable/tutorials/navigation/navigation_using_navigationagents.html), [large-world precision](https://docs.godotengine.org/en/stable/tutorials/physics/large_world_coordinates.html) and the [Emscripten memory interface](https://emscripten.org/docs/porting/connecting_cpp_and_javascript/Interacting-with-code.html) against the actual host version.

The [native and adapter replays](../portable/README.md) distinguish what was exercised from future work.
