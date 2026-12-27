# Choose what motion gives the visitor

For routine feedback use `interaction.md`. Keep any requested medium and actual capability intact. A scroll-driven reveal must follow the visitor both ways. A request to turn an object over requires the views and controls to do it. If a requested capability is unavailable, explain the gap.

## Compare the action with a still

Start at the moment someone learns or accomplishes something. A product may become understandable through playing it. An archive may need a comparison. A precise still may make an argument more clearly than movement. Keep the choice of form, location and timing open. Could a different subject use the exact same spin or reveal unchanged? Look for a cause in this subject before investing in the effect.

For an ambitious moving piece, put the most consequential transition through real input at a wide and a narrow size. Compare the opening, an intermediate state, the outcome and the return. Temporarily cover the explanation. What can someone now see or do? Revisit a weak choice with the same material. For frequent actions, repeat and interrupt at working speed. Shorten anything that delays the next action.

When matching a motion reference, distinguish what changes with time, scroll and input. Preserve the intended relationship and responsive behavior. Use `make-animation` for shot analysis and timing when available. Keep the interface, reading order and fallback under the host's control.

## Choose the least costly medium that preserves the idea

| What the person can see or do | Start here | Change course when |
| --- | --- | --- |
| One decisive viewpoint | Art-directed photo, illustration or offline render | A hidden surface, transition or choice matters |
| Shallow depth, shifting occlusion, responsive type | Separate planes, CSS transforms, SVG masks or a vector state machine | A turn reveals a side that was never drawn |
| A directed shot with difficult light, fur, fluid or glass | Film with a still from the same shot | The visitor needs precise reversible control |
| A bounded path through known views | Seekable short film, sparse registered poses or a window of decoded frames | Seeking lags, decoded memory grows, or options multiply |
| Independent viewpoints, materials, assembly, simulation or play | A real model viewer or a custom live scene | The useful views turn out to be fixed, or a smaller hybrid gives the same result |

For web delivery use `rendering.md` and for browser timelines, scene libraries and image registration use `cinematic-web.md`. When useful, `interactive-3d` handles an operable object, `make-animation` handles moving sprites and `real-time-rendering` handles a changing material. A single live part can sit within a still. Use the simplest combination that preserves the experience.

## Protect the task in the target app

Keep useful content and controls available while media loads. Respect motion preferences before starting optional work and on changes. Give the user a way to pause persistent movement, reach essential information and operate the same action without a gesture. Preserve selection, focus and the return path across interruption.

For a native or game interface, use the actual host clock, accessibility controls and frame capture. Try the transition, interrupt it just before the first valid frame, retry and reverse halfway. Background and resume the app, change the window size or orientation, then leave and reopen the view. Inspect a normal run, reduced motion and a failed asset load. Check that the selected object, focused control and next input agree. For a shared model see `piece.md`. Keep the following web checks specific to browser surfaces.

## Protect a web page

Start with readable HTML, a correctly sized still and a working primary action. Keep them until a real enhanced frame has painted. Restore them on load, decode, context or playback failure. Preserve choices, focus and scroll position. On missing geometry give equivalent views and text for essential details. Hide controls that genuinely cannot work in the fallback. Decorative media ignores pointers and assistive technology. Meaningful state and instructions have accessible names and DOM equivalents.

Keep native scroll, zoom, deep links and back navigation. Reserve vertical touch travel for the page. Give meaningful drags a keyboard and single-pointer alternative such as named views, a slider or step controls. Do not depend on hover, sound or device tilt. Keep focus visible through pinned scenes. Moving content must never cover the active control. No surprise audio. Caption meaningful speech and convey essential visual information in text.

Check reduced motion **before** requesting optional assets and listen for changes. Stop travel, parallax, autoplay, inertia and long pinned distances. Show a good still or ordered views with the same information and immediate user-controlled changes. A CSS duration reset alone leaves script loops running. Offer pause, stop or hide for persistent automatic movement alongside content, especially beyond five seconds. Respect pause after returning to the tab. Avoid flashing. Prefer a quiet path under data saving or weak rendering, with deliberate opt-in where useful. Never assume that a phone implies low capability.

## Verify browser motion

Use `node scripts/look.mjs <folder-or-url> --motion --out <review-folder>` with Chromium and Node 18+. Open the intermediate captures and the failure and reduced-motion reloads. Inspect blocked paths and use a quoted `'--motion-block=*/frames/*'` for custom sequences. Keep a poster outside the blocked set. Check the real contrast of initially hidden text at the stops marked `reviewContrast`. Simulate worker, embed and WebGPU failure separately.

For a separately fetched WebAssembly module, add `'--motion-block=*.wasm*'` to that command and check the report for the actual blocked request. The failure sample also disables WebGL and blocks selected media and model URLs. Isolate module startup failure in a host test, including embedded modules if used. Retry and verify that a single renderer and input handler remain active.

The report samples document scroll. Exercise the actual trigger, including timed, nested or drag input. Stop midway, reverse, resize, follow a deep link and return. On a short phone check text, wrapping, controls and focus between intended stops. For a handoff withhold the incoming asset and inspect consecutive frames on cold start and reversal. The old view must remain usable until the new picture paints. Verify the same selection, saved state, accessibility value and next action.

Compare normal and reduced transfers, first usable picture, responsiveness and idle work. Request totals cover completed transfers. Verify the critical moment on representative hardware. Save private capture paths, input steps, asset origins and limitations. Distinguish simulated conditions from real devices.

## References to study by question

- How does a subject persist while copy changes? Compare MotionSites' [scroll film](https://www.motionsites.ai/lesson/build-scroll-animated-website-with-ai), [pointer tracking](https://www.motionsites.ai/lesson/cursor-tracking-website-with-motionsites) and [actual model](https://www.motionsites.ai/lesson/build-3d-scroll-animated-website-with-ai). The [gallery](https://www.motionsites.ai/3d-websites) shows previews. Respect its [terms](https://www.motionsites.ai/terms).
- How little has to be live? Study the illustrated model, flat scenery and photography in [De Bijenkorf](https://dogstudio.co/cases/de-bijenkorf/). For spatial explanation inside ordinary reading, try [Mechanical Watch](https://ciechanow.ski/mechanical-watch/). For expressive motion with a literary subject see [David Whyte](https://immersive-g.com/projects/david-whyte-experience/).
- What must remain operable? See W3C on [drag alternatives](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html), [automatic motion](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html) and [interaction animation](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html).
