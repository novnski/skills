---
name: better-design
description: "Use for building, restyling or reviewing anything people see or operate in an interface. Covers websites, landing pages, desktop and mobile apps, dashboards, forms, editors, navigation, components and design systems. Includes classic native UI, iOS, iPadOS and macOS Liquid Glass, Android and Material, responsive web apps, optional shadcn/ui or UI SDK, and 3D or motion when requested or fitting. Use to improve usability, hierarchy, typography, color, spacing, originality, accessibility and dark mode. Choose the design and navigation from the actual task, platform and content. Verify the rendered result and real interactions."
license: MIT
metadata:
  author: novnski
  version: "1.16.0"
---

# Better Design

Decide what someone is here to do, what deserves attention and what they will recognize about this particular experience. Build it precisely. Look at the result and use it.

## Before choosing a layout

**For an application, start with real software.** Read `references/app-craft.md` before drawing anything. Inspect comparable shipping interfaces, including a state where someone is doing the work. Design that state first. Judge the result against those products at the same scale. A functional demo that looks like a page promoting a tool is unfinished. In a new app, never invent cover art, scenic banners or decorative illustrations for ordinary records to give the screen personality. The dominant visual should be material the person actually uses. Respect genuine media, a supplied identity or an explicit art request.

Read the request, existing interface, platform, components, tokens, real material and project conventions. A supplied reference or explicit choice binds. Match an existing product where it works. Preserve useful actions and familiar routes. For a small change, limit the process and the change to what it affects. For a review report findings in impact order and edit only if requested.

**Decide navigation independently for this experience.** Read `references/navigation.md` before placing persistent controls or choosing a shell. Trace a real trip from entry to destination or action and back. Decide what, if anything, needs to stay available throughout it. A page can work beautifully without a navigation bar. An app opens into the work and keeps the orientation, switching and commands its users actually need. Do not carry a website masthead into an app, or replace it reflexively with the same app shell everywhere. No component, word count or menu of layouts makes this choice. Use your own taste, the subject, frequency, input and platform. Keep learned conventions where they help. For new open work, build the working version **without a dedicated brand strip first**. Place every essential route and action in that version. In an app, do not add a website masthead above the workspace. Keep real system chrome and useful shared commands. On any surface, give a separate navigation region space only when it improves an actual trip or is part of the requested identity. Compare rendered alternatives with equal functionality. When both work equally well, keep the one that gives the space to the work or content. Verify finding, leaving and returning at wide and narrow sizes.

## Choose the route by what the person does

**Working application.** For desktop and mobile software, web apps, dashboards, editors, settings, native screens and repeated tasks, follow the application method below. This includes a single screen. A beautiful consumer app can be expressive. A quiet professional app still deserves a particular identity.

**Website or standalone experience.** For sites, landing pages, editorial and commerce pages, campaigns, documentation and standalone showpieces or interactive pieces, read `references/web-pages.md` and follow its complete method, brief, appropriate references and checks. Its numbered sections and counts apply to this route. Its selection rules for website composition, fonts and accents never decide navigation or an application's layout. A site about software uses the site route. The software itself uses the app route. In mixed work apply each to its own surface.

**Component or design system.** Follow the consuming surface. Inspect real callers, variants, tokens, interaction contracts and accessibility. Check the component at its smallest and busiest use, inside the actual hierarchy. Reuse the host system and avoid inventing a surrounding page.

## Application method

1. For new or redesigned apps read `references/app-craft.md` first. Inspect actual recent shipping product screens at working size and in a changed state. Start in the middle of the task. A website with its header removed still fails if the user is looking at a presentation of a tool. Read `references/app-design.md` for the working brief. Decide what must remain visible together, what changes independently and what survives interruption. Choose the organization that makes the next operation clear. Try it with a busy example. Let a meaningful detail of the subject shape the composition or interaction. Avoid both generic dashboard furniture and lifeless simplification.
2. Read only the applicable guides below. Check current platform documentation and the versions the project actually uses. Native work uses real native controls and runtime evidence. Use a web approximation only when that is the intended deliverable. Identify it clearly at handover.
3. For new work write a short brief in the project's design record, normally `.interface-design/system.md`. Include the job, platform, binding choices, navigation decision, visual idea, adaptation, hard state and verification plan. For web applications put `Surface: app` on its own line. Keep the process light for targeted changes. Infer reasonable details on short prompts and disclose inventions. Ask only when missing information materially changes the result.
4. Build the route through its changed and recovery states. Give the primary work the best space. Respect system type, density, semantics, window behavior and input. Keep commands consistent across their legitimate access points. Distinguish location, selection, focus, mode, saved state and urgency. Preserve work through resize and return. Test real data where available.
5. Put rendered opening and in-use captures beside comparable shipping products. Identify and fix the largest gap in workflow and visual finish. Read `references/app-review.md`. Run the target build and appropriate checks. Exercise the task, inspect actual rendered states and correct failures. Save reproducible evidence. For native apps use platform tools. Browser-only checks do not apply to native code. Never substitute a passing source scan for looking at and using the result.

### Application guides

- `references/desktop.md` for window structure, selection, editing, menus, keyboard, pointer, resizing, Windows, Linux and desktop shells.
- `references/mobile.md` for touch, safe areas, the keyboard, interruption, adaptive layouts, Android, Material, cross-platform and mobile web.
- `references/apple.md` for classic and contemporary iOS, iPadOS and macOS, Liquid Glass, migration, accessibility, SwiftUI, UIKit and AppKit. Use with the appropriate desktop or mobile guide.
- `references/data-apps.md` for monitoring, operational queues, data exploration, dashboards, grids, charts, filtering, bulk actions, editing and state integrity.

## Choices shared by both routes

**Components.** Read `references/components.md` when choosing or extending controls. Respect user and project choices. For suitable React projects consider shadcn/ui. For compatible web behavior or optional agent operation consider UI SDK. They can work together. Native HTML, another library or the platform toolkit can be the best choice. No particular component system, navigation widget or agent bridge is mandatory. Read `references/ui-sdk.md` when using that integration.

**Depth and motion.** Honor explicit requests, including stillness. On open work consider where a change over time or viewpoint could reveal, delight or enable something specific. Choose freely, including keeping the stronger still. Read `references/motion.md` for direction, choreography and verification and `references/rendering.md` for assets, implementation and cost.

**Accessibility and craft.** Use meaningful structure, readable contrast, scalable text, named controls, visible focus and alternatives to color, sound, drag and hover. Respect platform settings. Handle loading, empty, denied, error and overflow where they arise. Check the hardest intermediate frame or width. Keep private or invented facts out of production claims.

## Browser tools

Run from the skill directory or use absolute script paths. No npm packages are required by the scripts. For an app add `--app` to both commands, or declare `Surface: app` in the target folder's design record. Use the flag for URLs or compiled output outside that folder. A mixed project should be checked one surface at a time.

- `node scripts/check.mjs <web-folder-or-css>` reviews inspectable styles and markup. Website work also uses its `--letters` option as described in the site guide.
- `node scripts/look.mjs <static-folder-or-url> --out <review-folder>` opens Chromium, captures three widths and reports rendered findings. The application path uses `scripts/app.mjs` for additional workspace, resize, appearance, accessibility tree and focus samples. For sites `scripts/habits.mjs` checks recurring visual patterns and `scripts/palette.mjs` measures screenshot color.
- `node scripts/compare.mjs <reference-image> <build-image> --out <new-private-file.html>` creates a local side-by-side inspection view. When both logical widths are known, supply them with `--widths 390,390` or their actual values. Keep reference material and the private file outside the shipped project.
- Add `--motion` to `look.mjs` for the forward, reverse, reduced and unavailable-enhancement captures in `scripts/motion.mjs`. Only for a requested browser integration, `--probe-bridge` tests registration against a stand-in. Independently exercise the real action.

## Additional website references

Use `references/requests.md` and `references/briefs.md` when interpreting and testing the site brief. Read `references/page-types.md` for its kind, `references/showpiece.md` for an expressive launch or campaign and `references/piece.md` for one interactive object. Use `references/typography.md`, `references/color.md` and `references/tokens.md` for website styling, `references/copy.md` for interface wording, `references/interaction.md` for web interaction details, `references/reasoning.md` for design rationale and `references/patterns.md` for the final review of generic patterns.

## Hand over

State what was built or found, how to use it, the important decisions and how to verify them. Include the design record and evidence paths, actual test conditions, assumptions, placeholders, remaining issues and anything unverified. Do not claim observations you did not make.
