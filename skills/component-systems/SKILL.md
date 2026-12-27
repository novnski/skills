---
name: component-systems
description: "Create, extend or audit reusable controls, design tokens and icon systems for web, native and game interfaces. Use for UI primitives, component theming, keyboard behavior, animated selection, focus and accessibility states. Also use for a single missing glyph, an icon family, original SVGs, native symbols, toolbar semantics, optical alignment, light and dark variants, or icon export checks at shipping sizes."
license: MIT
metadata:
  author: novnski
  version: "0.3.0"
---

# Component Systems

Start with an actual consumer and the element's job. Keep the host's native semantics and interaction conventions. For a symbol alone follow the icon route. For a control with a custom glyph check both the artwork and the behavior.

## Create or repair icons

Use `references/icon-systems.md` to match a single glyph, extend a family or review exports. Read `references/construction.md` for geometry, optical corrections, directionality and state variants. Keep an editable master. Use `scripts/inventory.py` with Python 3.9+ to compare local SVGs against a specimen at shipping sizes.

Read `references/host.md` to check the actual symbol, command and accessible name in its parent. Use `scripts/control.mjs` for browser measurements or the target's own UI tools for a native control. Operate the command and return. A glyph-only fix can stop here.

## Build the primitive

A change of view within one context may need tabs. A change of URL may need links. A mutually exclusive input may need radios. Extract only behavior or styling that another instance should share.

1. Separate the value, the action that changes it and purely visual state. Give selection, dismissal, focus restoration and pending work one owner each. Use stable IDs. Reject impossible combinations at the boundary. Let the parent own layout, content and navigation.
2. Trace the existing control in its most demanding parent. Write down what changes between rest, hover, focus, press, selected, pending, error and disabled where applicable. Preserve a focus cue independent of selection and a non-color cue for meaningful changes. Let density change spacing without shrinking the hit area below platform needs.
3. Map raw values to semantic roles and then to component slots. Keep an existing host theme system. For a small token set in a JavaScript project or build step, copy `scripts/tokens.mjs` into the project. Pass trusted local values. It resolves whole-value aliases, rejects broken references and returns a flat table per appearance. Export the table to a native theme adapter or emit scoped CSS variables.

```js
import { resolveTheme, variables } from "./tokens.mjs";
const base = { ink: "#172033", paper: "#fff", label: "{ink}", "tab-text": "{label}" };
const light = resolveTheme(base);
const dark = resolveTheme(base, { ink: "#edf1fa", paper: "#172033" });
const css = variables(".chooser", light) + variables(".chooser[data-dark]", dark);
```

For web tabs use the [ARIA tabs examples](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/) to select manual or automatic activation. Keep the host primitive in charge when it already handles keyboard events. In a plain DOM project without that behavior, copy `scripts/tabs.mjs` and import `bindTabs`. Supply a labelled tablist of button tabs with unique IDs and `aria-controls` pointing at labelled tabpanels. For a slow panel call `const detach = bindTabs(list, { manual: true })` after mounting. Handle the emitted `tabchange` on the list. Call `detach()` before unmount or rebinding after a structural change. Test arrows, activation and focus after remount.

For a moving selection mark, measure the previous and next selected bounds in the same local space. Move the mark from its current painted pose, even mid-flight. Let the content settle independently. Remeasure after font changes, wrapping and resize. Snap under reduced motion.

**Judge what deserves a rule.** Remove a decorative cue temporarily and check whether the state or grouping is still clear. Measure the relationships that carry meaning. Keep deliberate optical offsets and independent surfaces when they improve the result. For geometry, modal recovery, transient state checks, native adapters and reusable E2E examples read `references/verification.md`.

## Check usage across parents

For repeated controls and state drift use `scripts/inventory.mjs` with the observations described in `references/verification.md`. Use `better-design` for a rendered interaction trace when available. Preserve the host's state and activation conventions.

## Review in context

Use two instances on one screen. Change one by pointer, then operate the other by keyboard. Check reverse navigation, disabled items, return focus after dismissal, long translated text, large type and both appearances. Confirm the accessible name, selected value and visible panel agree. If a common rule breaks a parent, narrow the rule before creating a variant.
