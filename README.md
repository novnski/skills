# Skills

Nineteen creative skills for coding agents. Start with **Creative Director** for an open brief, or choose a specialist for a specific job. Each package follows the [Agent Skills format](https://agentskills.io/) and works independently.

[Choose a skill](#available-skills) · [Example prompts](#how-to-use-the-skills) · [Best practices](#best-practices) · [Compare saved work](#compare-saved-work) · [Browse the catalog](https://skills.novnski.chatgpt.site/)

For shared 3D behavior, start with [portable C++20](#portable-3d). The first native example uses Godot GDExtension. The browser example runs the same sampler through WebAssembly and TypeScript. Keep existing editors, sites, games and media tools in their chosen environment. [See the measured results](benchmarks/portable/verification.md), [read the design decisions](benchmarks/catalog/alignment.md) or [find a former skill](benchmarks/catalog/README.md).

For external libraries, see [how to choose a resource](skills/creative-director/references/resource-selection.md), including nine 3D tools, compatible hosts and what to test. Packages remain independently installable.

## Install the full collection

From your project root, use Node.js 22.20 or later and the [skills CLI](https://github.com/vercel-labs/skills). This command installs all 19 skills for Codex and Antigravity in the current project.

```sh
npx skills@latest add novnski/skills --skill '*' --agent codex antigravity --project -y
```

Keep the quotes around `'*'` so the shell passes it to the CLI. The `-y` flag accepts the installation without a confirmation prompt. The installer can update existing copies, so preserve any local customizations first.

- **One agent.** Replace `--agent codex antigravity` with `--agent codex`, `--agent antigravity` or `--agent claude-code`.
- **Other agents.** Use `npx skills@latest add novnski/skills --skill '*'` to select clients interactively. Use `--all` only if you want every skill for every supported agent.
- **Every project.** Replace `--project` with `--global`. Choose one scope if you want to avoid keeping two versions of the same skill.
- **One package.** Use `npx skills@latest add novnski/skills --skill better-design`. Installing Creative Director alone gives you its selection workflow. Install the full collection for the specialist guides and code.

### Verify and update

```sh
# List the skills installed in this project
npx skills@latest list

# See what this repository offers without installing it
npx skills@latest add novnski/skills --list

# Check for changes, then update the project packages from this repository
npx skills@latest check --project --source novnski/skills
npx skills@latest update --project --source novnski/skills
```

For a global installation use `list -g` and replace `--project` with `--global` in the update commands. To include newly added skills, repeat the full installation command. If your agent was already open, start a fresh session in the project and check its skill picker. Codex and Antigravity can share the project's `.agents/skills` directory. Seeing a package in the install list confirms it is on disk. To check which skills the agent used for a task, ask for the names and the work each contributed.

For an unpublished local checkout use `npx skills@latest add . --list` and `npx skills@latest add . --skill world-dynamics`. The [migration guide](benchmarks/catalog/README.md) maps ten former package names to their new owners. Install the replacement before removing an older copy. Check for local edits first. Old installation names are not aliases.

## How to use the skills

Name the skill in plain language or use your client's skill picker. The examples below use Codex's `$skill-name` syntax. You only need to call the lead skill.

**Get a recommendation before building**

> Use $creative-director to explore two ways for visitors to compare restored photographs with the originals. Explain what visitors do first, what changes and which direction you recommend. Stop before implementation.

**Build a complete experience**

> Use $creative-director to build a browser exhibit for our bird recordings. Visitors should be able to recognize a call, find its habitat and replay it on a phone. Use our recordings and site components. Choose the visual direction, implement it, then verify the listening journey and a silent fallback.

**Finish a 3D project from one brief**

> Use $make-games to build an original harbor game where I bring a ferry alongside a moving pontoon. Choose the weather and camera. Study real arrivals, get docking and retry working early, then spend most of the time playing and refining it. Check the rope, distant trees and water across consecutive frames. Rebuild the weakest part if small changes stall. Revisit the whole game after critique, play the packaged build and tell me what still looks wrong.

The [3D review guide](skills/creative-director/references/3d-review.md) adapts [Alex Albert’s prompt](https://x.com/alexalbert__/status/2135109365401309225) for editable scenes, games, walkthroughs and films. Start with the specialist that makes your deliverable. If you want a fresh subagent to critique the draft, authorize that separately in the brief.

**Improve one part of an existing product**

> Use $component-systems to fix the tabs that shift when the active label gets bold. Preserve the current theme and keyboard behavior. Check long labels, focus and switching back.

**Review a finished build**

> Use $better-design to review the existing checkout on desktop and phone. Try an invalid entry, correct it and return to the basket. Report the most consequential issues with evidence. Do not edit the code.

### Best practices

1. **Describe the task and the constraint that matters.** Give the audience, real content, intended outcome and target device. Say what is fixed and where the agent has creative freedom.
2. **Choose how far to go.** Ask for concepts, a build or a review. Include limits on generation, deployment, external services and which files may change.
3. **Use specialists selectively.** A working control might only need Component Systems. A launch might benefit from Interactive 3D if inspecting or using the object is central. Installing every skill leaves those decisions open.
4. **Compare the experience.** Keep the same content in each study. Look at what visitors do first, the hardest intermediate state and how they finish. A new font or camera angle can hide an identical interaction.
5. **Ask for evidence.** Inspect real captures at the intended size and a constrained size. Exercise the main action, interruption, recovery and relevant accessibility settings. Treat visual signals as questions to inspect. Keep project-specific checks with the project.

## Available skills

| Package | What it does | Explore |
| --- | --- | --- |
| [`creative-director`](skills/creative-director) | Develops and selects creative concepts, then coordinates the specialists needed to deliver them. | [Choosing a direction](skills/creative-director/references/selection.md) · [Working across disciplines](skills/creative-director/references/coordination.md) |
| [`portable-3d`](skills/portable-3d) | Builds one C++20 evaluator with a C boundary and separate native and web adapters. | [Core contract](skills/portable-3d/references/contract.md) · [Godot](skills/portable-3d/references/godot.md) · [Wasm](skills/portable-3d/references/wasm.md) |
| [`make-3d`](skills/make-3d) | Models, lights and verifies editable props, characters and environments. | [World building](skills/make-3d/references/worlds.md) · [Example briefs](skills/make-3d/references/prompts.md) |
| [`reconstruct-3d`](skills/reconstruct-3d) | Recovers usable cameras, geometry or view-dependent scenes from images and depth. | [Camera checks](skills/reconstruct-3d/references/capture.md) · [Mesh and splat delivery](skills/reconstruct-3d/references/representations.md) |
| [`natural-environments`](skills/natural-environments) | Builds terrain, mapped districts, cliffs, water margins, habitats and settlements. | [Terrain and roots](skills/natural-environments/references/portable-terrain.md) · [Geography](skills/natural-environments/references/geospatial-worlds.md) · [Geology](skills/natural-environments/references/geological-modeling.md) |
| [`world-dynamics`](skills/world-dynamics) | Samples wind and rain, updates fabric, transports dye and propagates shallow waves. | [Weather](skills/world-dynamics/references/weather.md) · [Cloth](skills/world-dynamics/references/cloth-runtime.md) · [Water](skills/world-dynamics/references/water-runtime.md) |
| [`material-realism`](skills/material-realism) | Matches interiors, cut edges, optical response, physical weight, weathering and use. | [Material families](skills/material-realism/references/families.md) · [Light response](skills/material-realism/references/response.md) |
| [`make-characters`](skills/make-characters) | Creates bodies, clothing and rigs, retargets motion and tests support and hand contacts. | [Bind](skills/make-characters/references/rig.md) · [Motion](skills/make-characters/references/character-motion.md) · [Contact](skills/make-characters/references/measure.md) |
| [`make-game-ui`](skills/make-game-ui) | Art-directs and tests HUDs, menus, maps and controller navigation inside a game. | [Screen atlas](skills/make-game-ui/references/atlas.md) · [Red Dead Redemption 2 study](skills/make-game-ui/references/red-dead.md) |
| [`make-games`](skills/make-games) | Builds playable loops and first-person walkthroughs with explicit movement and interaction rules. | [Actions](skills/make-games/references/actions.md) · [Navigation](skills/make-games/references/navigation.md) · [Walkthroughs](skills/make-games/references/photoreal-walkthroughs.md) |
| [`interactive-3d`](skills/interactive-3d) | Fits cameras, maps pointers, checks selection and hands control back to the viewer. | [Portable math](skills/interactive-3d/references/viewer.md) · [Registration](skills/interactive-3d/references/registration.md) |
| [`real-time-rendering`](skills/real-time-rendering) | Designs live lighting, materials, visibility, compositing and render passes. | [Optics](skills/real-time-rendering/references/optics.md) · [Surfaces](skills/real-time-rendering/references/shader-surfaces.md) · [Passes](skills/real-time-rendering/references/render-passes.md) |
| [`make-animation`](skills/make-animation) | Directs and builds 2D, 3D, interactive and filmed motion, including timing, performance, camera and delivery. | [Skill guide](https://make-animation-skill.novnski.chatgpt.site/guide/) · [Example gallery](https://make-animation-skill.novnski.chatgpt.site/) |
| [`make-vfx`](skills/make-vfx) | Creates and integrates visual effects, from interactive shaders and particles to simulations, invisible repairs and compositing. | [Skill guide](https://make-vfx-skill.novnski.chatgpt.site/guide/) · [Example gallery](https://make-vfx-skill.novnski.chatgpt.site/) |
| [`make-sound`](skills/make-sound) | Designs instruments, Foley and mixes with explicit timing, playback and silence checks. | [Cue data](skills/make-sound/references/native.md) · [Browser audio](skills/make-sound/references/interaction.md) · [Mix](skills/make-sound/references/mix.md) |
| [`better-design`](skills/better-design) | Designs and reviews websites, desktop and mobile apps, dashboards, navigation, Liquid Glass and interactive 3D. | [Skill guide](https://better-design-skill.novnski.chatgpt.site/) · [Example gallery](https://better-design-skill.novnski.chatgpt.site/examples/) |
| [`component-systems`](skills/component-systems) | Builds reusable controls, icon families and themes across web and native applications. | [Control checks](skills/component-systems/references/verification.md) · [Icons](skills/component-systems/references/icon-systems.md) |
| [`data-graphics`](skills/data-graphics) | Builds explanatory figures and verifies the values in each representation. | [Choosing marks](skills/data-graphics/references/encoding.md) · [Data checks](skills/data-graphics/references/evidence.md) |
| [`make-tui`](skills/make-tui) | Builds standalone CLIs and interactive terminal apps, including tools for existing websites, APIs and projects. | [Skill guide](https://make-tui-skill.novnski.chatgpt.site/guide/) · [Example gallery](https://make-tui-skill.novnski.chatgpt.site/) |

## Creative Director

[Creative Director](skills/creative-director/SKILL.md) handles concept selection itself. For production work, **any of the eighteen specialists can lead**. It chooses by the deliverable or the specific failure, reads that skill first and brings in another only for an unresolved decision. The [selection guide](skills/creative-director/references/selection.md) covers fair comparisons. The [coordination guide](skills/creative-director/references/coordination.md) covers overlapping tasks and what to verify across them.

| Request | Lead | Reason |
| --- | --- | --- |
| Share a prop animation across native and browser builds | Portable 3D | Host bindings should agree on the position of the same socket. |
| Build a product page with a selectable model | Better Design | The page owns the visitor journey. Interactive 3D can handle selection. |
| Fix a model whose selected part moves away from the pointer | Interactive 3D | The repair concerns camera and input coordinates. |
| Recover the ferry terminal cameras from a photo set | Reconstruct 3D | A held-out landmark tests registration. |
| Place the terminal, roads and water on a surveyed site | Natural Environments | A common origin and height datum keep the shoreline aligned. |
| Break up a smooth cliff behind a moving subject | Natural Environments | A ledge reveals its underside as the camera moves, with an exposed scar and supported rubble below. |
| Give the inlet a believable coast and a lived-in landing | Natural Environments | The valley shape, wave exposure, plants and routes explain where people could land. |
| Build a ferry terminal kit with working doors | Make 3D | The geometry, pivots and reusable parts must survive export. |
| Separate varnished timber, worn brass and red paint | Material Realism | Move one broad light over all three and inspect a cut or chipped edge. |
| Refill the sail after a turn | World Dynamics | The yard stays attached while the belly changes sides and the loose edge settles. |
| Fit the keeper's jacket and preserve the animated blink | Make Characters | The bound asset and expressions must survive a new import. |
| Retarget the keeper's hand to the moving rail | Make Characters | The contact must hold through the weight transfer. |
| Build a photorealistic first-person tour of the ferry terminal after rain | Make Games | The wet deck, shaded cabin and engine sound must agree as the visitor walks back. |
| Fix the reflected pier disappearing at the cabin door | Real-Time Rendering | The main and mirrored cameras have different visibility. |
| Choose a berth on the in-game chart and return to steering | Make Game UI | Chart, focus and feedback must agree with the ship’s actual clearance. |
| Fix a character getting stuck boarding the ferry | Make Games | The collision, motion and recovery must work during play. |
| Make an ink wake continue after the finger lifts | World Dynamics | The field must carry the gesture over time. |
| Sync footfalls with the approved cut | Make Sound | The contact events are known. The timing and sound still need work. |
| Complete the missing toolbar symbols | Component Systems | The new drawings need to match existing glyphs in use. |
| Explain why a rate changes after filtering | Data Graphics | The population, denominator and visible marks have to agree. |
| Find a halo introduced by a blur pass | Real-Time Rendering | Compare the image and alpha before and after the pass. |

A single agent can use these skills in one session. Calling Creative Director does not install the other packages or start additional agents.

For a difficult choice, use the [decision guide](skills/creative-director/references/decisions.md). Show the moment that makes each contender distinctive, the condition that could reverse the choice and what the winning direction contributes. If someone reports a problem, revisit the exact point in the experience. Check a neighboring state after the change. Store any comparison history outside a fresh build.

## Portable 3D

Use [Portable 3D](skills/portable-3d/SKILL.md) for a reusable interactive library or a migration from a single engine. [The C++20 example](skills/portable-3d/references/contract.md) needs only a C++20 compiler. It evaluates glTF-style transforms behind a C API. The host loads the actual file, binds nodes and owns the clock, input, rendering, physics, sound and scene lifetime. The [integration replay](benchmarks/portable/README.md) adds optional engine tooling.

```sh
npx skills@latest add novnski/skills --skill portable-3d
```

> Use $portable-3d to keep my working editor and move one animated assembly to a shared C++ core. Load the GLB in Godot first and the browser through Wasm. Verify the last child and its socket after a reverse seek, moving the parent and reloading the file.

## Make 3D

The [portable geometry checks](skills/make-3d/references/geometry.md) measure the evaluated result once the host supplies its mesh and transforms.

Use [Make 3D](skills/make-3d/SKILL.md) for an editable prop, modular world or still. It covers [modeling and UVs](skills/make-3d/references/modeling.md), [supporting figures](skills/make-3d/references/characters.md), [lighting and camera](skills/make-3d/references/look.md) and [asset exchange](skills/make-3d/references/delivery.md). Use the project's authoring tools and intended importer. The contact check runs inside Blender or a compatible Angelo build. The optional [surface and light study](skills/make-3d/references/surface-study.md) uses the Blender 5.3 compositor API to isolate diffuse indirect light in Cycles.

See [Blender and Angelo workflows](skills/make-3d/references/hosts.md) for interactive control, background checks and transferring a project. The [20-repository analysis](benchmarks/3d-games/repository-study.md) links the source revisions to specific decisions. The [two-host replay](benchmarks/3d-games/README.md#map-and-camera-handoff) exercises the installed packages.

For seeded PBR variations and editable masonry masks, see the [MapSynth workflow](skills/make-3d/references/matsynth.md) and [material benchmark](benchmarks/3d-games/matsynth.md). The optional [Python helper](skills/make-3d/scripts/seed_preset.py) writes a variant of a MapSynth or legacy Matsynth preset and reports its hash. The generator is a separate Rust tool. Keep one approved bake for all levels of detail.

```sh
npx skills@latest add novnski/skills --skill make-3d
```

> Use $make-3d to make a folding market sign. Keep the width editable. Show the hinge halfway open and prove the feet still touch after changing the width. Reopen the exported model and measure it.

## Reconstruct 3D

Use the [C++ camera replay](skills/reconstruct-3d/references/calibration.md) for reprojection and scale checks without a DCC installation.

Use [Reconstruct 3D](skills/reconstruct-3d/SKILL.md) for a [single photographed object](skills/reconstruct-3d/references/objects.md), a calibrated scene, scan repair or splat handoff. The optional [camera importer](skills/reconstruct-3d/scripts/cameras.py) uses Blender or Angelo's bundled Python to check a supplied solve. Running inference requires the selected solver and its own compatible hardware and model rights.

```sh
npx skills@latest add novnski/skills --skill reconstruct-3d
```

> Recover the workshop from these overlapping photographs. Keep a doorway measurement for scale and reserve a different measurement for verification. Show which parts of the back wall are inferred.

## Natural Environments

For a reusable world, start with [C++ terrain and population](skills/natural-environments/references/portable-terrain.md). Keep the terrain seed and planting sites independent of the renderer.

Use [Natural Environments](skills/natural-environments/SKILL.md) for a believable landscape or a setting that feels unfinished behind a strong subject. Start with the processes that formed the place. Follow water and debris downhill, choose regionally plausible vegetation and wildlife, and show how people adapted to the ground. Use [rooted vegetation](skills/natural-environments/references/root-sites.md) for area-weighted placement and wind. The optional [WGSL shoreline helper](skills/natural-environments/scripts/shore-contact.wgsl) handles directional impact masks and fading coverage inside a host shader. The optional [terrain check](skills/natural-environments/references/terrain-fields.md) takes a north-up metric ASCII elevation grid and needs Python 3.9+ with no extra packages.

```sh
npx skills@latest add novnski/skills --skill natural-environments
```

> Keep my boat and camera. Give the pass a glacial history and a sheltered landing. Show how the valley continues below the water, where loose rock accumulates and what changes when the tide drops. Review the background once without the boat.

### Geospatial Worlds

Use [Geospatial Worlds](skills/natural-environments/references/geospatial-worlds.md) for mapped places, reproducible natural environments and [sky alignment](skills/natural-environments/references/atmosphere.md). Its [small-area importer](skills/natural-environments/scripts/local_map.py) reads a documented GeoJSON subset in Blender or Angelo with no downloads. Supply a known origin and elevations. Full GIS datasets and procedural generators need their own compatible tools.

> Build two adjacent riverfront blocks from this extract. Keep mapped buildings separate from planted trees. Check the bridge elevation, a known distance and the shadow of a north-facing wall.

### Geological Modeling

Use [Geological Modeling](skills/natural-environments/references/geological-modeling.md) when a cliff needs believable volume. Establish the entire divide and its drainage first, then carry the structure through the upper wall, broken slopes and submerged foot. Test one section from two angles and inspect the full range in motion. For distant mountains use the [relief grid and ridge guide](skills/natural-environments/references/distant-ridges.md). The [offline wall workflow](skills/natural-environments/references/wall-workflow.md) includes a runnable Node.js example, OBJ export, Three.js integration and triangle-level shoreline queries. The [integration guide](skills/natural-environments/references/integration.md) covers a manual workflow, an optional Node.js 22+ Poly Haven asset helper and a pinned Three.js example. Downloads require network access. No external package is needed for the manual workflow.

> Preserve the camera and the river. Model one undercut where the wall turns, trace a broken slab downhill and check the opening in clay before restoring the wet stone and fog.

## World Dynamics

Use [World Dynamics](skills/world-dynamics/SKILL.md) to connect one spatial weather field to moving fabric, retained flow and water. The [wind and rainfall sampler](skills/world-dynamics/references/weather.md), [panel solver](skills/world-dynamics/references/cloth-runtime.md) and [water queries](skills/world-dynamics/references/water-runtime.md) use C++20. The [pier replay](benchmarks/portable/pier.md) combines exposed and sheltered fabric, water, vegetation and material response.

```sh
npx skills@latest add novnski/skills --skill world-dynamics
```

> Send a gust across the pier. Check when the exposed flag moves, why the covered cloth barely stirs, where the first wave arrives and what stays dark after the rain stops.

### Cloth Dynamics

Use [Cloth Dynamics](skills/world-dynamics/references/cloth-dynamics.md) for clothing, sails, flags, drapes and fabric contact. Use the production solver where available or try the optional [small JavaScript proxy](skills/world-dynamics/scripts/panel.mjs) with a triangulated rest mesh, constraint links and anchors. It has no package dependencies. Verify the detailed surface in motion after transferring the deformation.

> Keep my existing rig. Let the jacket lag behind a turn, bunch at the elbow and settle after the hand returns. Check inside the sleeve at the fastest frame.

### Fluid Motion

Use [Fluid Motion](skills/world-dynamics/references/fluid-motion.md) when an action should leave a wake. The dye solver returns velocity and dye arrays. The separate [shore-wave module](skills/world-dynamics/references/shore-waves.md) propagates surface motion across a fixed bed and transports foam. Run `node skills/world-dynamics/scripts/wave-report.mjs` to check its behavior. Supply a fixed tick and a way to display or sample the field. The guide also covers moving a larger field to GPU textures. A [stroke fixture](skills/world-dynamics/examples/stroke.json) and [replay helpers](skills/world-dynamics/scripts/replay.mjs) compare direction, decay and wall behavior in physical units.

## Material Realism

Use the [native material response](skills/material-realism/references/portable.md) to check how a cut, coating or water film changes under a moving light.

Use [Material Realism](skills/material-realism/SKILL.md) when different objects all look like glossy plastic. Follow the stock through its thickness, distinguish surface treatments from damage and check the object after changing light and viewpoint. The optional [WGSL helpers](skills/material-realism/scripts/response.wgsl) provide a reference for direct lighting, soft woven response and timber coordinates in a custom WebGPU renderer.

```sh
npx skills@latest add novnski/skills --skill material-realism
```

> Keep this boat's silhouette. Make the planks, sawn ends, joints, worn finish, braid and metal fittings read as different materials at the same exposure. Show what gets wet and what stays protected.

## Make Characters

Test the [portable contact measurements](skills/make-characters/references/measure.md) against a moving support before diagnosing the render mesh.

Use [Make Characters](skills/make-characters/SKILL.md) for the editable body, deformation, wardrobe, groom and skeletal export. Work in the existing authoring tool and the actual destination. Its optional [skin and morph checker](skills/make-characters/scripts/check_skin.py) runs in Blender or compatible Angelo. The [tool guide](skills/make-characters/references/tools.md) distinguishes generator code, asset rights, platform limits and small integration checks. No character generator is required.

```sh
npx skills@latest add novnski/skills --skill make-characters
```

> Use $make-characters to fit this coat to my keeper. Preserve the existing skeleton, reach overhead and show that the blink still plays after reimport.

### Character Motion

Use [Character Motion](skills/make-characters/references/character-motion.md) for movement on a rig, gait, hand layers, IK and prop transfer. Supply the rig and an authorized performance or intended action. The optional [contact measurement](skills/make-characters/references/measure.md) reads marked origins in Blender or Angelo. Check live game response separately.

> Use $make-characters to keep the courier's hand on a moving rail. Preserve the arm reach, test two grips and show the worst fingertip drift before release.

## Make Games

Install both skills once, then ask for a game with `$make-games` alone. It automatically uses [Make Game UI](skills/make-game-ui/SKILL.md) from the first player decision through playtesting, even if the brief never mentions an interface. A HUD-free game can communicate through the world itself.

The native guides cover [interaction approval and cancellation](skills/make-games/references/actions.md), [navigation](skills/make-games/references/navigation.md), [footfalls](skills/make-games/references/footfalls.md) and a [daylight study](skills/make-games/references/daylight-native.md).

Use [Make Games](skills/make-games/SKILL.md) for an original playable build or a repair to [gameplay](skills/make-games/references/play.md), movement, [asset integration](skills/make-games/references/integration.md) or [real-time rendering](skills/make-games/references/rendering.md). Supply the project toolchain and a runnable target. The optional [route checker](skills/make-games/references/evidence.md) reads recorded events, frame intervals and contacts with Node.js 18 or later. The checker runs locally without an engine, asset downloads or a paid service.

```sh
npx skills@latest add novnski/skills --skill make-games make-game-ui
```

> Use $make-games to build a short game about keeping a lighthouse lit as the tide rises. Let me risk a shortcut, miss it, recover and try again. Verify the controls and compare frame times on the return trip.

The [replay kit](benchmarks/3d-games) covers a small Blender scene, a keyboard puzzle, [character contact](benchmarks/3d-games/characters.md) and [light through a doorway](benchmarks/3d-games/lighting.md). The [source map](benchmarks/3d-games/sources.md) traces the production methods and their limits. For photographic targets follow the [visual benchmark](benchmarks/3d-games/realism.md), [reference-led art workflow](skills/make-3d/references/realism.md) and [native game checks](skills/make-games/references/fidelity.md). Report visual quality, playability and performance separately.

### Photoreal Walkthroughs

Use [Photoreal Walkthroughs](skills/make-games/references/photoreal-walkthroughs.md) when the experience is exploring a place on foot. It turns the techniques in the [Afterlight article](https://developers.openai.com/blog/building-afterlight-with-astra) into an original [walkthrough brief](skills/make-games/references/route.md), then connects [materials and water](skills/make-games/references/surfaces.md) with [movement and spatial sound](skills/make-games/references/presence.md). Use the target engine and device for live checks. The optional [courtyard lighting example](skills/make-games/references/daylight.md#run-a-courtyard-study) runs with Node.js and no extra packages.

> Use $make-games to build a glasshouse after rain in the browser. Give me a playable room early. Show how green light reaches the shelf, then follow a roof bar across a puddle and check the return trip with sound.

## Make Game UI

[![Soundings shows the radio menu over a coastal rescue scene](.github/assets/game-ui/02-radio.webp)](benchmarks/game-ui)

Use [Make Game UI](skills/make-game-ui/SKILL.md) for the interface a player operates inside the game. It covers [art direction](skills/make-game-ui/references/art-direction.md), [live HUDs](skills/make-game-ui/references/hud.md), [menu flows](skills/make-game-ui/references/screens.md), [input](skills/make-game-ui/references/controls.md) and [reading under pressure](skills/make-game-ui/references/readability.md). Keep Better Design for websites, apps, launchers and dashboards. Make Games owns the playable loop. The optional [C++20 helper](skills/make-game-ui/references/runtime.md) covers offset viewports, protected HUD regions, focus and radial selection.

[Nine design trials](skills/make-game-ui/references/decisions.md) pair developer accounts and published game behavior with a concrete exercise. The optional [contrast check](skills/make-game-ui/references/measurement.md) uses Node 22.20+ and three aligned PNG captures to locate weak lettering in the rendered scene. The [atlas](skills/make-game-ui/references/atlas.md) contains 186 annotated frames across 162 games, 39 interface tasks and 16 visual styles. Use the linked images for study. No game art is distributed with the skill. From the installed folder, use Node 18+ to search the notes offline with `node scripts/atlas.mjs --style horror --task inventory` or `node scripts/atlas.mjs RDR2 --task hud`. [Play Soundings in Godot](benchmarks/game-ui) to compare a chart, a radio list and a steering display using the same rescue calls. See the [comparison of eleven existing skills](benchmarks/game-ui/comparison.md) and [acceptance cases](benchmarks/game-ui/acceptance.md).

```sh
npx skills@latest add novnski/skills --skill make-game-ui
```

> Use $make-game-ui to repair the inventory and pause flow of my exploration game. Keep its sober atmosphere. Compare an object-led approach with a compact list using the same items. Try the controller, an occupied slot, larger text, a subtitle and a return to play. Show the strongest decision and the weakest remaining moment.

## Interactive 3D

Start with the [C++20 camera and ray helper](skills/interactive-3d/references/viewer.md) for a shared viewer. Feed it the active viewport and actual camera transform. Recheck the selected landmark at different aspect ratios.

Use [Interactive 3D](skills/interactive-3d/SKILL.md) to frame a moving object, map pointer hits and hand control between a camera move and the user. Supply the scene bounds, camera and renderer. The optional browser clock uses animation frames and page visibility. For scroll-driven camera changes, see [scene handoffs](skills/interactive-3d/references/scroll-scenes.md). The [registration guide](skills/interactive-3d/references/registration.md) covers matching actual hit locations with projected landmarks, occlusion and idle redraws.

## Real-Time Rendering

Begin with the [portable numerical probes](skills/real-time-rendering/references/optics.md) when a surface or pass must match across backends.

Use [Real-Time Rendering](skills/real-time-rendering/SKILL.md) for a renderer or a visible lighting failure in a native or browser project. Start with the [host pipeline](skills/real-time-rendering/references/pipeline.md). The optional [view comparator](skills/real-time-rendering/scripts/view-pair.mjs) accepts captured RGBA buffers in a browser or Node.js with no extra packages. Live profiling requires the intended build and device.

Use the [weather guide](skills/real-time-rendering/references/weather.md) to follow one storm through the sky, cloud shadows, wet surfaces, reflections and sound. Measure the transition as well as the settled scene.

```sh
npx skills@latest add novnski/skills --skill real-time-rendering
```

> Use $real-time-rendering to reproduce the flash as I back through this doorway. Compare direct light, bounce and reflections at a locked exposure and recheck the repaired crossing in both directions.

### Shader Surfaces

Use [Shader Surfaces](skills/real-time-rendering/references/shader-surfaces.md) to keep a texture and its material response registered to an image. The supplied image plane needs a WebGL 2 canvas and a decoded image permitted for texture upload. The host controls timing and fallback visibility. Use [material diagnostics](skills/real-time-rendering/references/material.md) to inspect layers and compare named regions under fixed lighting.

### Render Passes

Use [Render Passes](skills/real-time-rendering/references/render-passes.md) when a finish needs several samples or intermediate images. Supply a renderer that can allocate two targets, draw fullscreen passes and present a texture. The module coordinates their lifetimes and includes blur weights and a highlight function. The [pass checks](skills/real-time-rendering/references/diagnosis.md) cover buffer ownership, history resets, the output transform and composited edges.

For a focus pull or a trail behind a moving edge, use [focus and history checks](skills/real-time-rendering/references/focus-history.md) with the optional GLSL helpers for signed blur radius and previous-view depth.

## Make Sound

For a shared runtime use [portable cues and signal checks](skills/make-sound/references/native.md) and leave playback with the host.

Use [Make Sound](skills/make-sound/SKILL.md) for interactive audio, Foley, cue timing and film mixes. Its [Web Audio helpers](skills/make-sound/scripts/audio.mjs) and [event verifier](skills/make-sound/scripts/cues.mjs) work without a sound service. The [mix analyzer](skills/make-sound/scripts/mix.py) uses Python 3.9+ for ordinary integer PCM WAV files. Install FFmpeg and ffprobe only for the optional encoded-media and picture checks. A level meter cannot judge whether a mix feels right.

When a project needs new clips, Make Sound recommends the optional **@Sound** plugin on GPT models for effects, ambience, instrumental music and speech. You can also specify existing recordings or local synthesis.

> Use $make-sound to make the four switches in this exhibit sound distinct but related. Keep the mute control. Check rapid repeats, interrupted input and the sound after leaving the page.

## Component Systems

Use [Component Systems](skills/component-systems/SKILL.md) to make a control work across parents and appearances. The [verification guide](skills/component-systems/references/verification.md) covers optical alignment, geometry, focus, loading, native adapters and replaying interactions. The token resolver works in a modern JavaScript runtime. The keyboard adapter requires a labelled browser tablist, button tabs and panels. Native projects can use the same state and token model with platform controls. Use the [inventory checker](skills/component-systems/scripts/inventory.mjs) to compare state coverage and changes under a matched scope.

### Icon Systems

Use [Icon Systems](skills/component-systems/references/icon-systems.md) to draw an original missing glyph or reconcile a whole family. [Inventory SVGs](skills/component-systems/scripts/inventory.py) with Python 3.9+, compare a calibration specimen at shipping sizes, then [check the actual controls](skills/component-systems/scripts/control.mjs) with the project's E2E tools.

> Use $component-systems to add a pin and unpin pair to the existing toolbar. Show them beside the current icons at 16 and 24 pixels and verify keyboard activation and names in both states.

## Data Graphics

Use [Data Graphics](skills/data-graphics/SKILL.md) to design a chart, report or figure. A [series helper](skills/data-graphics/scripts/series.mjs) preserves gaps, isolated points and stable keys. [Verify source rows](skills/data-graphics/scripts/verify.py) using Python 3.9+ and independent observations from marks, tables and exports. The [browser reader](skills/data-graphics/scripts/marks.mjs) handles calibrated SVG circles. Adapt the observation step for native or custom drawing. The calculation and visual review remain separate.

> Use $data-graphics to compare the monthly attendance rates for these venues. Show missing months as gaps. Filter one venue out, restore it and check that the chart, table and exported totals still agree.

## Better Design

![Nine first screens built with the skill: a coffee shop, a music festival, a museum exhibition, a synthesizer launch, a bike repair shop, an accountancy, scheduling software, API documentation and a dispatch dashboard](.github/assets/better-design-examples.jpg)

Nine first screens built by a coding agent with this skill, each from a prompt of a few paragraphs. Every brand and all content are invented.

![Six first screens, each built from the one-line prompt printed under it: a coffee roaster, a jazz festival, a cat fishing game, a wedding photographer's portfolio, a candle shop and a gym membership dashboard](.github/assets/better-design-one-line.jpg)

A short prompt is enough. Each of these six came from the one line under it. The skill has the agent decide what the line left open (a name, a place, real prices and hours) and list it as made up when it hands the page over.

These images show earlier experiments. Independent generations can differ, even with identical wording.

**How it works**

Better Design installs as one skill. Its short entry point routes a job to shared principles, website composition or application craft, optional depth and motion, and a private [self-review](skills/better-design/references/self-review.md). A mixed project uses the appropriate method on each surface. The builder checks actual behavior, fixes the weakest actionable issue and keeps review evidence outside the interface.

Start with the person, the job and the actual surface. A page selling software and the workspace someone opens every morning need different design decisions. The skill follows the user's brief, the host platform and the product's established system.

- **[Navigation](skills/better-design/references/navigation.md)** follows the actual trip. Trace what someone needs to reach, where they might arrive and how they get back. Decide which routes deserve persistent space. Some experiences need no dedicated navigation. Preserve familiar conventions where they help.
- **[Applications](skills/better-design/references/app-design.md)** start with real work, state and recovery. The skill covers [desktop windows](skills/better-design/references/desktop.md), [mobile and adaptive layouts](skills/better-design/references/mobile.md), [data-heavy dashboards](skills/better-design/references/data-apps.md) and [classic Apple UI and Liquid Glass](skills/better-design/references/apple.md) on iOS, iPadOS and macOS. The work and platform guide the composition, type and materials.
- **[Websites and interactive pieces](skills/better-design/references/web-pages.md)** start from their subject. For open projects the builder researches real references, compares rendered alternatives and chooses the composition by eye and by use. The brief and content determine whether the experience needs navigation, a repeated action or a footer.
- **[Supplied material](skills/better-design/references/supplied-material.md)** guides work from an existing product, design frame or screenshot. Match the intended state, reuse the actual implementation where appropriate and check a neighboring use. Local assets and source are enough.
- **[Components](skills/better-design/references/components.md)** follow the user and project. The agent can choose shadcn/ui, UI SDK, native controls or another suitable system. No library or agent bridge is required. When requested, [UI SDK integration](skills/better-design/references/ui-sdk.md) has its own verification steps.

**Creative studies and final verification**

For an open brief, ask what each study lets someone discover and when. Keep required actions and outcomes fixed. If the alternatives change only the crop, type or styling, keep the stronger treatment and try a different premise. The [direction guide](skills/better-design/references/briefs.md) gives the agent a way to compare equally usable proposals. A focused repair or supplied design stays within the existing direction.

For a static site, compare rough drafts and check the finished export with these commands. Use separate private output folders for studies and the final review.

```sh
node skills/better-design/scripts/look.mjs ./draft-a --study --out ./review/a
node skills/better-design/scripts/look.mjs ./draft-b --study --out ./review/b
node skills/better-design/scripts/structure.mjs ./review/a ./review/b --out ./review/options.html
node skills/better-design/scripts/finish.mjs ./dist --out ./review/final
node skills/better-design/scripts/finish.mjs ./dist --out ./review/final --verify
```

Read the [comparison guide](skills/better-design/references/patterns.md) alongside the captures. A width warning means the layout used a different CSS viewport than requested. That capture is excluded from the measurements. Similar placement or matching later outlines are prompts to compare the actual interaction. A shared endpoint may be exactly what the brief requires.

Use the same options on both final commands. Add `--motion` for animation or WebGL, `--app` for software and `--components rules.json` for project checks. Review the screenshots and test the actual task before handoff. Each attempt has its own folder under the output path. The final command checks whether the local built files, options and evidence still match the last run. A failure exits 1. Missing, incomplete or stale evidence exits 2. For a running server use the browser workflow below. No stop hook is installed.

To reproduce the [end-to-end study and verification checks](benchmarks/better-design/finish.mjs), run `node benchmarks/better-design/finish.mjs <new-output-directory>`.

**Reviewing applications**

For substantial app work, the [visual review method](skills/better-design/references/app-craft.md) starts with actual working views of comparable shipping products. Judge the active task, visual finish and return journey at a matching scale. Compare discoverability, movement and room for the work when choosing between navigation options.

To compare two local screenshots privately, run `node skills/better-design/scripts/compare.mjs reference.png build.png --out /tmp/comparison.html`. When logical widths are known, add them in order with `--widths 390,390`. Open the new file locally. It links to the original images and includes their file paths.

For a web app, run the following from this checkout. Replace the paths and URL with the actual project and running route.

```sh
node skills/better-design/scripts/check.mjs ./project --app
node skills/better-design/scripts/look.mjs http://localhost:3000/ --app --out ./review
```

Always pass `--app` when checking a web app URL. For folder targets, a line containing `Surface: app` in the project's `.interface-design/system.md` also selects this route. The browser samples window resizing, a short touch viewport, appearance preferences, accessibility names and keyboard focus. Inspect the saved states, operate the real controls and check recovery. All web reviews record navigation evidence without prescribing a bar.

For native apps, build and exercise the actual target. The [application review guide](skills/better-design/references/app-review.md) explains which states and evidence to keep. Browser checks cannot verify native interaction or rendering.

**Reviewing a rendered interface**

The browser check includes 80 design signals spanning typography, copy, hierarchy, visual treatments, navigation, accessibility, data and motion. Open `review.html` for specific examples, suggested follow-up checks and grayscale or blur previews. Use `node skills/better-design/scripts/audit.mjs ./review` for a compact summary. Append an ID such as `repeatedCards` for locations. A repeated pattern calls for judgment. The report separates it from implementation failures and unsampled cases.

For consumers of older reports, use `audit` and `widths.desktop.structure.opening` in place of `habits` and `widths.desktop.firstScreen`. In `sceneColors`, `dominant` names the largest hue family and `share` measures it. Read `families` for individual colors. The former green-only review flag is retired. The `displayFace` signal now compares repeated heading faces with body text across typefaces. Native snapshots can set `bodyFontFamily` alongside heading roles and font families.

The [browser benchmark](benchmarks/better-design/audit.mjs) exercises the signals in deliberately flawed and clean fixtures. Run `node benchmarks/better-design/audit.mjs <new-output-directory>`. For a separate [interaction benchmark](benchmarks/better-design/journey.mjs), use a project with Playwright Core and Chromium. Run `node benchmarks/better-design/journey.mjs <new-output-directory>` with `PLAYWRIGHT_CORE` pointing to its module entry and `CHROME` to the executable if needed. These optional benchmark tools are separate from the installed skill.

**Checking components across platforms**

Use [component checks](skills/better-design/references/component-checks.md) when the project has measurable requirements. Keep the project's expectations separate from the adapter that observes the rendered UI. The same checks cover bounds, alignment, insets, nested circular corners and custom measurements. The browser also records borders, padding, colors, gradients, badge markers and modal layers. Visual preferences stay with the designer.

```sh
node skills/better-design/scripts/look.mjs ./site --components rules.json --out ./review
node skills/better-design/scripts/measure.mjs ./review/phone-components.json rules.json
```

For transient states use the [recorded interaction checks](skills/component-systems/references/verification.md#checks-that-need-more-than-a-snapshot). They catch empty-state flashes and successive loading placeholders, track neighboring controls through hover or selection, and verify that isolated chart values have visible markers. Run `node benchmarks/better-design/behavior.mjs <new-output-directory>` with the same Playwright Core and Chromium settings as the interaction benchmark.

A native test can supply its own snapshot in matching units. Use `audit.mjs snapshot.json` for the applicable subset of signals. Use `measure.mjs after.json rules.json --before before.json` for project-specific checks across two states. The [repeatable example](benchmarks/better-design/run.mjs) renders working and deliberately broken components. From this checkout run `node benchmarks/better-design/run.mjs <new-output-directory>` with Chromium installed. Add `--swift` on macOS with SwiftUI or `--java` with JDK 21. The offscreen examples exercise layout and measurement. Test focus, interaction and restoration in the actual app.

For transient defects, [record the action](skills/better-design/references/interaction-proof.md) and inspect the first divergent frame. [Component inventory](skills/component-systems/scripts/inventory.mjs) compares like states in different parents. [Saved capture analysis](skills/better-design/scripts/changes.mjs) highlights weak contrast during transitions and persistent issues across matched repairs.

**Motion and 3D**

The [cinematic web guide](skills/better-design/references/cinematic-web.md) covers optional GSAP timelines and ThreeUI Community effects, responsive behavior, cleanup and fallback testing. The agent honors explicit requests and uses its own judgment on open briefs. It can choose a still, layered artwork, a directed film, a sequence of rendered views or a live model. The [motion guide](skills/better-design/references/motion.md) covers art direction, input and fallback behavior. The [rendering guide](skills/better-design/references/rendering.md) covers web integration. See [web media](skills/make-animation/references/web-media.md) for film encoding and frame seeking, or [model delivery](skills/interactive-3d/references/delivery.md) for asset preparation, camera fitting and export.

For a moving page, run `node skills/better-design/scripts/look.mjs <project-folder> --motion` from this checkout. Inspect the desktop and phone sequences, including the extra 320 × 568 stops, and the reduced-motion and failure captures. Use the actual controls too. The report records what the browser sampled and which requests it blocked. Add a quoted `'--motion-block=*/frames/*'` to simulate a missing image sequence. The skill requires no subscription or particular 3D engine.

**What it needs**

- Node.js 18 or later for the scripts. Use a supported Node release for development. The scripts have no package dependencies.
- Any Chromium-based browser for `look.mjs`: Chrome, Chromium, Edge, or one that Playwright or Puppeteer downloaded. Set `CHROME=/path/to/browser` to choose one.

**What is inside**

The [entry point](skills/better-design/SKILL.md) routes to focused [guides](skills/better-design/references/) and dependency-free [browser and source tools](skills/better-design/scripts/). Native work needs the target project's normal development tools.

**Reviewing safely**

Use the local preview only on trusted project folders. Keep private design notes and captures outside anything you publish. The checker limits its own temporary file server to the selected tree and excludes hidden paths and its review folder. Other servers have their own behavior.

The [color guide](skills/better-design/references/color.md) covers palette selection, emphasis and legibility. The browser records colors across the rendered scene. A particular hue does not trigger a failure.

**Limits worth knowing**

After running `look.mjs` on website studies, use `node skills/better-design/scripts/structure.mjs review-a review-b --out comparison.html` to compare screenshots and approximate structure at desktop and phone sizes. Keep the HTML beside its review folders. Compare the opening, intermediate view and ending. The tool prints pairwise overlap as JSON and lists the closest outlines for visual review. The percentages describe approximate coverage of the same regions by the same kinds of content. When there is no other work to compare against, the skill includes [six examples of repeated structure](skills/better-design/references/repetition.png) for the final review. The sketches suppress names, imagery and color so repeated composition is easier to see.

The checks sample a rendered state and flag likely problems. They cannot decide whether navigation belongs, a screen feels distinctive, an interaction works end to end or an app is accessible. Inspect actual states and test real journeys. Independent builds can still converge on the same idea. Compare across a set when prior examples are available.

## Make TUI

[![Six terminal apps made with Make TUI, including an aquarium, drum machine, mini golf, Slack and Discord clients, and a mechanical orrery](.github/assets/make-tui-examples.jpg)](https://make-tui-skill.novnski.chatgpt.site/)

[Browse the terminal projects](https://make-tui-skill.novnski.chatgpt.site/), [try the drum machine](https://make-tui-skill.novnski.chatgpt.site/projects/beat/?tab=play) or [read the guide](https://make-tui-skill.novnski.chatgpt.site/guide/).

Give the agent a task, a website URL, an installed app or a source project. Ask for a scriptable command, an interactive terminal interface, or both. The skill helps the agent find a usable backend, design commands and keyboard interactions, and check the result through the real entry point. Website support depends on the interfaces and access available.

```sh
npx skills@latest add novnski/skills --skill make-tui
```

Try “Make a CLI for this project so I can export jobs as JSON” or “Build a terminal browser for my archive and let me use the same selections from scripts.”

The [terminal component guide](skills/make-tui/references/components.md) adapts Better Design to the character grid. It covers focus, layout, color, wording, compact states and visual review. The [visual review](skills/make-tui/references/visual-review.md), [illustrated comparison](skills/make-tui/references/comparison.png) and [finishing guide](skills/make-tui/references/finish.md) show how to compare working designs without losing useful controls. For an open brief, Make TUI can develop alternatives from the task alone, critique the rendered results and check the revised design against the original interaction. Its optional [comparison helper](skills/make-tui/scripts/compare.py) assembles matched PNG or terminal captures in an offline HTML file. Make TUI works independently.

The [multilingual text guide](skills/make-tui/references/text.md) covers input, editing, terminal widths, mixed writing directions and exact readback. The [text fixture helper](skills/make-tui/scripts/text_cases.py) supplies portable examples and checks exact UTF-8 results. The [editor journey generator](skills/make-tui/scripts/text_journeys.py) turns a working interaction into 17 input, resize and deletion checks. For familiar app recreations, the [adapter guide](skills/make-tui/references/adapters.md) covers navigation and product identity. The separate [benchmark prompts](benchmarks/make-tui) include offline Slack and Discord exercises.

The skill works across stacks. Its [TypeScript guide](skills/make-tui/references/tui-sdk.md) covers Vercel Labs tui and optional native builds. The optional [terminal replay helper](skills/make-tui/references/verification.md) uses Python 3.9+ and modern tmux on Unix. Projects can use their own test tools.

Use the [terminal evidence guide](skills/make-tui/references/verification.md#compare-the-same-fixture-across-capabilities) to compare facts, order and focus across different widths and capabilities. The [matrix checker](skills/make-tui/scripts/matrix.py) reads existing observations.

## Make Animation

Use the [C++ sprite pool](skills/make-animation/scripts/sprites.hpp) to keep lifetime, pivot and draw order stable across hosts.

[Explore the films and interactive work](https://make-animation-skill.novnski.chatgpt.site/) · [Read the skill](skills/make-animation/SKILL.md) · [See the benchmarks](benchmarks/make-animation)

```sh
npx skills@latest add novnski/skills --skill make-animation
```

Give the agent a subject, an existing scene or a reference performance. It can plan the motion, develop contrasting moving studies, stage the camera, refine timing and contact, and verify the delivered sequence. A standalone film fills its frame. If you ask for motion in an existing interface, the agent works inside that interface.

Try “Animate an impossible object suspended from a chain. The chain fails.” For a specific handoff, add the editable format, duration, dimensions, rate and sound requirements.

The [motion studies](skills/make-animation/references/motion-styles.md) translate 20 style directions into movement and review criteria. The [film production guide](skills/make-animation/references/film-production.md) covers code-rendered sequences, camera continuity and reusable documentary shots.

To inspect a flickering detail in a film or gameplay recording, both Make Animation and Make VFX include a [motion inspector](skills/make-animation/references/verification.md#inspect-one-detail-across-frames). It can place the same unscaled region below each sampled frame. Use Python 3.9+ with FFmpeg and FFprobe.

Make Animation also offers an optional [full-rate scan](skills/make-animation/references/verification.md#locate-a-flash-when-the-frame-is-unknown). Use `--scan` to locate brief changes in brightness or texture, then inspect the linked frames against the action and intended cues. The [first-person rehearsal](skills/make-animation/references/film-production.md#rehearse-a-first-person-take) pairs the final lens with a side view of weight transfer.

For screen recordings and product films, the [editorial guide](skills/make-animation/references/editorial.md) covers frame budgets, crop trials, visual continuity, captions and audio cues. For interactive pieces, the [web production guide](skills/make-animation/references/production-web.md) covers renderer choice and event timing.

### Sprite Scenes

Use [Sprite Scenes](skills/make-animation/references/sprite-scenes.md) for animated marks, atlas sprites and bursts. Supply a ticker and drawing functions. The pool, seed and bounds calculations work in plain JavaScript without a canvas or GPU. The [atlas and lifetime checks](skills/make-animation/scripts/atlas.mjs) cover trimmed pivots, edge extrusion and the draw order of recycled objects.

## Make VFX

The [C++ effects sampler](skills/make-vfx/scripts/effects.hpp) separates timing and source response from the host render passes.

[Explore the effects](https://make-vfx-skill.novnski.chatgpt.site/) · [Read the skill](skills/make-vfx/SKILL.md) · [See the benchmarks](benchmarks/make-vfx)

```sh
npx skills@latest add novnski/skills --skill make-vfx
```

Describe what sets the effect in motion, or supply a shot to repair. The skill covers graphic and spatial effects, particles, shaders, materials, lighting, simulation, tracking and compositing. A quiet reflection and a stellar rupture need different tests. Inspect the affected surfaces, temporal continuity and the result after the event.

Try “Make a full-screen instrument where my fingertip plays a pool of liquid metal like a bass string.” [Play Quicksilver](https://make-animation-skill.novnski.chatgpt.site/media/quicksilver/index.html) or [explore Molt](https://make-vfx-skill.novnski.chatgpt.site/media/molt/index.html).

The [web effects guide](skills/make-vfx/references/web-toolbox.md) shows how to connect a gesture to a material, a persistent wake or a compositing pass. It includes checks for each boundary and a way to compare the result with the effect disabled.

For a moving attachment, [check the recorded trajectory](skills/make-vfx/references/continuity.md) in the receiver's coordinates. [Matched layers](skills/make-vfx/references/finish.md#match-the-captures) let you check whether the apparent change came from an effect or from a different crop, time or camera.

### Using the motion skills together

Each package works independently. Use both for a shot that combines choreography and effects. They share guidance on [physical motion](skills/make-animation/references/physical-craft.md), [particles and simulation](skills/make-vfx/references/particles-fields.md), [shading and light](skills/make-vfx/references/light-materials.md), [cinematography](skills/make-animation/references/cinematography.md) and [environments](skills/make-animation/references/environments.md).

For an approved edit, use the [continuity checks](skills/make-animation/references/continuity.md) to inspect measured movement, compare adjacent frames and locate possible timing slips. Bring in Make Sound when the audio itself needs design or repair.

The required software depends on the requested output. An agent can use available Python packages, Blender, a browser renderer, an engine or a native editor. Proprietary applications, plugins and compatible hardware must be available for workflows that depend on them. The optional movie helpers use Python 3.9+ and recent FFmpeg and ffprobe executables. The [delivery examples](benchmarks/motion-delivery) include a PyAV and Pillow alternative, reproducible export checks and the source of two interactive pieces.

The galleries are curated and include directed revisions. [Comparison notes](benchmarks/motion-delivery/comparisons.md) distinguish first attempts from later art direction, record split votes and explain the limits of model reviews. A project’s prompt and build details are on its notes page, separate from the artwork.

## Compare saved work

For one design decision, [Creative Director’s decision guide](skills/creative-director/references/decisions.md) shows how to trace feedback to a moment, record a reference and explain the winning tradeoff. Compare the selected result with the strongest alternative and with its key idea removed.

For comparisons across jobs, keep the records outside the builder's context. The [offline review guide](benchmarks/creative-review/README.md) describes how to document skill availability, actual contribution, user outcomes, visual assessment and cost separately. The [review tool](scripts/review.mjs) reads those records locally and flags repeated optional choices, including representation, first action, motif, typography and color. It starts no new model jobs.

## Repository layout

```
skills/
└── <skill-name>/
    ├── SKILL.md       required: frontmatter with name and description, then the instructions
    ├── agents/        optional: client discovery metadata
    ├── references/    optional: documents the agent reads when it needs them
    ├── examples/      optional: reusable input fixtures
    └── scripts/       optional: tools the agent runs
```

Each folder under `skills/` is one skill, and the folder name is the skill's name. When adding or renaming a specialist, update the [lead table](skills/creative-director/SKILL.md#choose-a-lead) with its task and verification step. Run `node scripts/validate.mjs` to check package format and routing coverage.

## License

[MIT](LICENSE)
