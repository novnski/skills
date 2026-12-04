# Review an application in use

A still can expose weak hierarchy. It cannot show whether a draft survives Back, a route can be found, or a shortcut changes the right item. Verify the real surface. Keep evidence proportional to the task.

## Before building

Write the critical journey, likely failure cases and expected outcomes. Choose realistic data and an observable result. For an existing app record the current path and preserve useful capabilities. For native work identify the actual build target, SDK, runtime, test device and available inspector. A browser mockup of a native request is a different deliverable. Never switch silently.

## Exercise the work

1. **Arrive.** Inspect a normal busy view at actual size. Is the next operation clear? Is the active context identifiable with the name covered? Does the layout support this material? Compare with the project's strongest real screen when available.
2. **Navigate.** Enter through a secondary route. Find the primary job and a less frequent one without relying on the creator's explanation. Change scope, go deeper, dismiss, go Back and return. Check location, focus and retained state. Try the trip without the persistent furniture. Keep it where it earns its space or is expected by the host. See [navigation.md](navigation.md).
3. **Act.** Perform the main task with real controls. Confirm a changed result in every dependent place. Try a second input method, an ineligible operation, cancellation, invalid input and recovery. Reload or relaunch when persistence is expected. Use safe local fixtures or an authorized test environment for consequential actions. Never submit real external effects merely to prove the UI.
4. **Interrupt.** Resize across a layout change with a selection or draft active. Rotate, background and return where applicable. Test the last row behind chrome, slow loading, stale results, empty data and rejected writes where relevant. Chain the transitions too. Follow a secondary route, change the filter and selection, resize and return. Verify the current context rather than an older history entry. Try a shortcut that opens an editor and inspect the saved value after reload. Create a second ordinary record to catch invalid generated labels. Verify against the data source before diagnosing rendering.
5. **Read.** Check dark and light appearances where supported, high contrast, reduced motion, larger text, long translations and color-independent state. Inspect accessible names, roles, values, reading order and announcements. Use an actual screen reader when available. Try Tab, arrows, Escape, Return, focus restoration and visible keyboard operation. Check focus under persistent UI and after window changes. Never infer full accessibility from labels alone.
6. **Judge.** Use the real comparison in [app-craft.md](app-craft.md). Reject a polished presentation that still lacks a credible working surface. Compare the working, changed and recovery states together. Look at alignment, material, surface hierarchy, content density, response time and personality. Is the design still good while doing the work? Does every destination or command have a reason for its location and persistence? Across projects, compare routes with names covered. Within one product, protect consistency.

## Browser and web shells

Use the real running route. For new web app work put `Surface: app` in `.interface-design/system.md` at the project root. Pass `--app` explicitly for a URL, a compiled folder without that record, a single file elsewhere, a mixed project or an existing app without the marker. It selects application review instead of website composition checks. It does not install a component system. Use a recent Node and Chromium. No package installation is needed for these scripts.

```sh
node <skill>/scripts/check.mjs <folder-or-built-css> --app
node <skill>/scripts/look.mjs <served-url-or-static-folder> --app --out <review-directory>
```

- The source scan covers CSS and supported static markup only. Give it actual compiled CSS when relevant. Inspect framework code, theme configuration, native views and runtime states separately. Interpret generated utility or vendor declarations in context. A lack of inspectable CSS means no source result. Record this honestly.
- The browser opens the standard desktop, tablet and phone sizes. App mode adds live wide → split → short touch → wide captures, a dark preference with reduced motion, forced colors, a short-height viewport, exposed accessibility tree names and a keyboard sample. Inspect `report.json`, `app-*.png` and ordinary captures. The environment may request an appearance the app does not implement. Confirm the rendered result. Very tall pages and pinned or nested regions need additional captures.
- A reload during resize, small rectangles, unregistered custom elements and potential focus covering need investigation. An event listener on an ancestor cannot establish that a particular action works. Verify contrast on gradients, translucency and layered content at rest and during interaction. Completely transparent app text is listed under `widths[].stateDependent` when measured outside the motion pass. Reveal it using the intended input, measure it again and confirm an equivalent route without hover. Fix any essential information that never becomes visible. The script never chooses a workflow or presses arbitrary app actions. Use the project's E2E tools to exercise them. Test real browser zoom and the actual keyboard separately.
- For an authored scene add `--motion` and use [motion.md](motion.md). Only for a requested WebMCP registration check use `--probe-bridge` on a local test page and [ui-sdk.md](ui-sdk.md). This explicitly simulated check cannot prove real host access or action coverage.
- For desktop shells run the packaged window too. Check menu integration, resizing, accelerators, focus, external links and reopening. Browser behavior alone is partial evidence.

## Native verification

Use the project's build, lint and UI test commands. Exercise controls in the actual executable on a supported device, simulator, emulator or desktop. Capture only the app under test. A preview is useful for iteration. Mark preview-only and in-process evidence, including where they cannot exercise real window management, input, OS dialogs or restoration. Never run web-only lint as certification of Swift, Kotlin, Flutter, React Native or native desktop UI.

- **Apple.** Build the intended scheme with the installed SDK. Record deployment floor separately. Use the app's XCUITest or equivalent UI path. Check compact and expanded scenes, text sizes, accessibility inspector, keyboard, light/dark, Reduce Transparency, Increase Contrast and Reduce Motion as relevant. For glass inspect real moving content under the control. For compatibility verify the oldest supported runtime when available. A successful availability compile alone is insufficient.
- **Android.** Build the correct variant. Use device or emulator UI checks, Compose semantics or the project's instrumentation. Exercise phone and larger window, IME, Back and cancellation, inset handling, recreation, dark/dynamic color, font scale and accessibility. Test a real fold or posture change when targeted.
- **Desktop.** Run at the actual minimum and a wide working size. Check active and inactive windows, keyboard-only selection, menu commands, scale, overflow and restoration. Verify platform-specific title bar behavior and preferences on each target claimed.
- **Cross-platform.** Verify each supported renderer independently when available. Identify the engine, OS and input actually used. Do not change a person's system settings, accounts or files for a test. Prefer isolated profiles and test devices.

## Handoff

Save a short Review in the design record. Include the request, platform and constraints, navigation rationale, component and material decisions, sample data or simulated effects, tested build and conditions, steps, expected and observed state, screenshots or recordings and limitations. Preserve the initial issue when a comparison matters. Keep private data out of shared artifacts. Summarize actual results and any remaining issue to the user. A command with zero failures does not replace a visual and behavioral judgment.
