# Skills

Open-source skills by [novnski](https://github.com/novnski) for Codex, Claude Code, Cursor and other coding agents. Each package in [`skills/`](skills/) follows the [Agent Skills format](https://agentskills.io/) and contains a `SKILL.md` instruction file, plus any references or scripts the agent needs.

**[Browse the skills catalog](https://skills.novnski.chatgpt.site/)** to search by task, find a package’s install command and open its guide.

## Available skills

| Package | What it does | Explore |
| --- | --- | --- |
| [`better-design`](skills/better-design) | Designs and reviews websites, desktop and mobile apps, dashboards, navigation, Liquid Glass and interactive 3D. | [Skill guide](https://better-design-skill.novnski.chatgpt.site/) · [Example gallery](https://better-design-skill.novnski.chatgpt.site/examples/) |
| [`make-tui`](skills/make-tui) | Builds standalone CLIs and interactive terminal apps, including tools for existing websites, APIs and projects. | [Skill guide](https://make-tui-skill.novnski.chatgpt.site/guide/) · [Example gallery](https://make-tui-skill.novnski.chatgpt.site/) |
| [`make-animation`](skills/make-animation) | Directs and builds 2D, 3D, interactive and filmed motion, including timing, performance, camera and delivery. | [Skill guide](https://make-animation-skill.novnski.chatgpt.site/guide/) · [Example gallery](https://make-animation-skill.novnski.chatgpt.site/) |
| [`make-vfx`](skills/make-vfx) | Creates and integrates visual effects, from interactive shaders and particles to simulations, invisible repairs and compositing. | [Skill guide](https://make-vfx-skill.novnski.chatgpt.site/guide/) · [Example gallery](https://make-vfx-skill.novnski.chatgpt.site/) |

## Install

From your project, list the available packages with the [`skills` CLI](https://github.com/vercel-labs/skills).

```bash
npx skills@latest add novnski/skills --list
```

To install a single skill, pass its package name with `--skill`. This example installs Better Design.

```bash
npx skills@latest add novnski/skills --skill better-design
```

The CLI asks which agents to install to. Add `-g` to install for every project, or `-a codex` to name the agent up front.

```bash
# Install every skill
npx skills@latest add novnski/skills

# Update installed skills later
npx skills@latest update
```

The CLI needs Node.js 22.20 or later.

## Better Design

![Nine first screens built with the skill: a coffee shop, a music festival, a museum exhibition, a synthesizer launch, a bike repair shop, an accountancy, scheduling software, API documentation and a dispatch dashboard](.github/assets/better-design-examples.jpg)

Nine first screens built by a coding agent with this skill, each from a prompt of a few paragraphs. Every brand and all content are invented.

![Six first screens, each built from the one-line prompt printed under it: a coffee roaster, a jazz festival, a cat fishing game, a wedding photographer's portfolio, a candle shop and a gym membership dashboard](.github/assets/better-design-one-line.jpg)

A short prompt is enough. Each of these six came from the one line under it. The skill has the agent decide what the line left open (a name, a place, real prices and hours) and list it as made up when it hands the page over.

These images show earlier experiments. Independent generations can differ, even with identical wording.

**How it works**

Better Design installs as one skill. Its short entry point routes a job to shared principles, website composition or application craft, optional depth and motion, and a private [self-review](skills/better-design/references/self-review.md). A mixed project uses the appropriate method on each surface. The builder checks real behavior, rates only what it can verify, fixes the weakest actionable issue and records the result outside the interface.

Start with the person, the job and the actual surface. A page selling software and the workspace someone opens every morning need different design decisions. The skill follows the user's brief, the host platform and the product's established system.

- **[Navigation](skills/better-design/references/navigation.md)** comes before layout. Trace what someone needs to reach, where they might arrive and how they get back. Decide which routes deserve persistent space. Some experiences need no dedicated navigation. Preserve familiar conventions where they help.
- **[Applications](skills/better-design/references/app-design.md)** start with real work, state and recovery. The skill covers [desktop windows](skills/better-design/references/desktop.md), [mobile and adaptive layouts](skills/better-design/references/mobile.md), [data-heavy dashboards](skills/better-design/references/data-apps.md) and [classic Apple UI and Liquid Glass](skills/better-design/references/apple.md) on iOS, iPadOS and macOS. The work and platform guide the composition, type and materials.
- **[Websites and interactive pieces](skills/better-design/references/web-pages.md)** start from their subject. For open projects the builder compares rendered alternatives and chooses by eye. The user’s words no longer select a layout, hue or set of font initials.
- **[Supplied material](skills/better-design/references/supplied-material.md)** guides work from an existing product, design frame or screenshot. Match the intended state, reuse the actual implementation where appropriate and check a neighboring use. Local assets and source are enough.
- **[Components](skills/better-design/references/components.md)** follow the user and project. The agent can choose shadcn/ui, UI SDK, native controls or another suitable system. No library or agent bridge is required. When requested, [UI SDK integration](skills/better-design/references/ui-sdk.md) has its own verification steps.

**Reviewing applications**

For substantial app work, the [visual review method](skills/better-design/references/app-craft.md) starts with actual working views of comparable shipping products. Judge the active task, visual finish and return journey at a matching scale. The agent builds the integrated navigation version first and keeps a dedicated region when it demonstrably improves the experience.

To compare two local screenshots privately, run `node skills/better-design/scripts/compare.mjs reference.png build.png --out /tmp/comparison.html`. When logical widths are known, add them in order with `--widths 390,390`. Open the new file locally. It links to the original images and includes their file paths.

For a web app, run the following from this checkout. Replace the paths and URL with the actual project and running route.

```sh
node skills/better-design/scripts/check.mjs ./project --app
node skills/better-design/scripts/look.mjs http://localhost:3000/ --app --out ./review
```

Always pass `--app` when checking a web app URL. For folder targets, a line containing `Surface: app` in the project's `.interface-design/system.md` also selects this route. The browser samples window resizing, a short touch viewport, appearance preferences, accessibility names and keyboard focus. Inspect the saved states, operate the real controls and check recovery. All web reviews record navigation evidence without prescribing a bar.

For native apps, build and exercise the actual target. The [application review guide](skills/better-design/references/app-review.md) explains which states and evidence to keep. Browser checks cannot verify native interaction or rendering.

**Motion and 3D**

The agent honors explicit requests and uses its own judgment on open briefs. It can choose a still, layered artwork, a directed film, a sequence of rendered views or a live model. The [motion guide](skills/better-design/references/motion.md) covers art direction, input and fallback behavior. The [rendering guide](skills/better-design/references/rendering.md) covers making assets, choosing a runtime and measuring cost.

For a moving page, run `node skills/better-design/scripts/look.mjs <project-folder> --motion` from this checkout. Inspect the desktop and phone sequences, including the extra 320 × 568 stops, and the reduced-motion and failure captures. Use the actual controls too. The report records what the browser sampled and which requests it blocked. Add a quoted `'--motion-block=*/frames/*'` to simulate a missing image sequence. The skill requires no subscription or particular 3D engine.

**What it needs**

- Node.js 18 or later for the scripts. Use a supported Node release for development. The scripts have no package dependencies.
- Any Chromium-based browser for `look.mjs`: Chrome, Chromium, Edge, or one that Playwright or Puppeteer downloaded. Set `CHROME=/path/to/browser` to choose one.

**What is inside**

The [entry point](skills/better-design/SKILL.md) routes to focused [guides](skills/better-design/references/) and dependency-free [browser and source tools](skills/better-design/scripts/). Native work needs the target project's normal development tools.

**Reviewing safely**

Use the local preview only on trusted project folders. Keep private design notes and captures outside anything you publish. The checker limits its own temporary file server to the selected tree and excludes hidden paths and its review folder. Other servers have their own behavior.

The [color guide](skills/better-design/references/color.md) discourages repeated default palettes, including a green cast in generated imagery. The browser tool flags large green or teal areas for visual inspection. Preserve the user’s colors, accurate subjects and necessary states. Use `--allow-green` for a reviewed exception.

**Limits worth knowing**

After running `look.mjs` on website studies, use `node skills/better-design/scripts/structure.mjs review-a review-b --out comparison.html` to compare screenshots and approximate structure at desktop and phone sizes. Keep the HTML beside its review folders. When there is no other work to compare against, the skill includes [six examples of repeated structure](skills/better-design/references/repetition.png) for the final review. The sketches suppress names, imagery and color so repeated composition is easier to see.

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

## Make Animation

[Explore the films and interactive work](https://make-animation-skill.novnski.chatgpt.site/) · [Read the skill](skills/make-animation/SKILL.md) · [See the benchmarks](benchmarks/make-animation)

```sh
npx skills@latest add novnski/skills --skill make-animation
```

Give the agent a subject, an existing scene or a reference performance. It can plan the motion, develop contrasting moving studies, stage the camera, refine timing and contact, and verify the delivered sequence. A standalone film fills its frame. If you ask for motion in an existing interface, the agent works inside that interface.

Try “Animate an impossible object suspended from a chain. The chain fails.” For a specific handoff, add the editable format, duration, dimensions, rate and sound requirements.

## Make VFX

[Explore the effects](https://make-vfx-skill.novnski.chatgpt.site/) · [Read the skill](skills/make-vfx/SKILL.md) · [See the benchmarks](benchmarks/make-vfx)

```sh
npx skills@latest add novnski/skills --skill make-vfx
```

Describe what sets the effect in motion, or supply a shot to repair. The skill covers graphic and spatial effects, particles, shaders, materials, lighting, simulation, tracking and compositing. A quiet reflection and a stellar rupture need different tests. Inspect the affected surfaces, temporal continuity and the result after the event.

Try “Make a full-screen instrument where my fingertip plays a pool of liquid metal like a bass string.” [Play Quicksilver](https://make-animation-skill.novnski.chatgpt.site/media/quicksilver/index.html) or [explore Molt](https://make-vfx-skill.novnski.chatgpt.site/media/molt/index.html).

### Using the motion skills together

Each package works independently. Use both for a shot that combines choreography and effects. They share guidance on [physical motion](skills/make-animation/references/physical-craft.md), [particles and simulation](skills/make-vfx/references/particles-fields.md), [shading and light](skills/make-vfx/references/light-materials.md), [cinematography](skills/make-animation/references/cinematography.md) and [environments](skills/make-animation/references/environments.md).

The required software depends on the requested output. An agent can use available Python packages, Blender, a browser renderer, an engine or a native editor. Proprietary applications, plugins and compatible hardware must be available for workflows that depend on them. The optional movie helpers use Python 3.9+ and recent FFmpeg and ffprobe executables. The [delivery examples](benchmarks/motion-delivery) include a PyAV and Pillow alternative, reproducible export checks and the source of two interactive pieces.

The galleries are curated and include directed revisions. [Comparison notes](benchmarks/motion-delivery/comparisons.md) distinguish first attempts from later art direction, record split votes and explain the limits of model reviews. A project’s prompt and build details are on its notes page, separate from the artwork.

## Repository layout

```
skills/
└── <skill-name>/
    ├── SKILL.md       required: frontmatter with name and description, then the instructions
    ├── references/    optional: documents the agent reads when it needs them
    └── scripts/       optional: tools the agent runs
```

Each folder under `skills/` is one skill, and the folder name is the skill's name. `node scripts/validate.mjs` checks every skill against the format; it runs on every push.

## License

[MIT](LICENSE)
