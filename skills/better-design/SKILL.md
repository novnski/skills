---
name: better-design
description: "Use to design, implement or review websites, apps, dashboards, navigation and UI components on web or native platforms. Develop original art direction from research and the brief. Verify rendered work, interaction and component geometry, including SwiftUI, Android and desktop UI. Includes game websites and launchers. For an in-game HUD, menu or map use make-game-ui."
license: MIT
metadata:
  author: novnski
  version: "1.26.0"
---

# Better Design

Use this workflow for websites, native and web applications, dashboards, launchers and studio tools. For the interface inside a playable game use `make-game-ui` when installed. In a browser game, separate the surrounding page from the controls, overlays and menus the player actually uses in play.

Honor the brief and the host product. For **original design with open direction**, use `references/briefs.md` before choosing a shared layout. Render at least two alternatives based on different ideas. Reuse qualifying studies from `creative-director`. For a supplied design or focused change, preserve what works.

**Before selecting**, compare the first meaningful change as well as the opening. Point to a difference in what someone can discover or do beyond the required steps. Two treatments of one sequence count as one idea. Replace a duplicate before committing to production. Keep a familiar pattern when it serves a real need.

Read `references/shared.md` and only the route you need. For mixed projects choose per surface and test the crossing. In review mode report findings within scope.

- Match a supplied design or change existing work with `references/supplied-material.md`. For a component use `references/components.md`. For reusable primitives and theme adapters, use `component-systems` when available.
- For sites read `references/web-pages.md`. Use `references/requests.md` for sparse briefs and `references/page-types.md` for task coverage. Use `references/showpiece.md` for ambitious launches.
- For hands-on experiences on any platform use `references/piece.md`. For a product that embeds a 3D view, keep selection, focus and navigation coherent across the view and the surrounding interface.
- For apps read `references/app-design.md`. Use `references/app-craft.md` for product comparisons and `references/app-review.md` for working states. Consult `references/desktop.md`, `references/mobile.md`, `references/apple.md` or `references/data-apps.md` as needed.
- For specific decisions see `references/navigation.md`, `references/interaction.md`, `references/color.md`, `references/typography.md`, `references/copy.md`, `references/reasoning.md` for visual detail, `references/tokens.md` for reuse or `references/ui-sdk.md` for UI SDK. For motion decisions use `references/motion.md`, for web delivery `references/rendering.md`, and for GSAP, ThreeUI or DOM-linked effects `references/cinematic-web.md`.

For a reported issue, bind feedback to the state, gesture or frame that exposes it. Read `references/interaction-proof.md` for interruptions, motion cost, contrast through a change or repeated repairs. Collect a trace with the host test using `scripts/behavior.mjs` in a browser or native observations on the target. Use `scripts/interaction.mjs` for matching traces and `scripts/changes.mjs` on saved captures.

Keep the host task and layout in charge. For a mixed experience, reuse the selected study. Open only the needed specialist if available. Use `make-animation` for choreography, `make-vfx` for effects direction, `interactive-3d` for a working model or `real-time-rendering` for a material shader. For a missing glyph use `component-systems`, for a chart use `data-graphics` and for audible feedback use `make-sound`. Keep the interface usable if an enhancement fails.

For a repeatable web comparison, reuse the host's [Playwright snapshot runner](https://playwright.dev/docs/test-snapshots) if present. Wait for the intended data and fonts, use a fixed viewport and `expect(page).toHaveScreenshot()`, then run the return action at a narrower width. Review differences before replacing any baseline. For two existing captures use `node scripts/compare.mjs reference.png build.png --out pair.html` from this skill.

Before handoff follow `references/self-review.md`. Inspect the final render, exercise the main action and return, fix the weakest concrete issue and recheck. Use `references/component-checks.md` for measurements and `references/patterns.md` for repeated layouts. Without peers, consult `references/repetition.png` only after drafting your own alternatives. Run tools directly to keep their source out of context.
