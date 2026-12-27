---
name: component-systems
description: "Use when creating or adapting reusable UI primitives, theming a component family, or connecting animated controls to keyboard, focus and accessibility states on web or native platforms."
license: MIT
metadata:
  author: novnski
  version: "0.2.1"
---

# Component Systems

Start with an actual consumer and the element's job. A change of view within one context may need tabs. A change of URL may need links. A mutually exclusive input may need radios. Keep the host's native semantics and interaction conventions. Extract only behavior or styling that another instance should share.

## Build the primitive

1. Separate the value, the action that changes it and purely visual state. Give selection, dismissal, focus restoration and pending work one owner each. Use stable IDs. Reject impossible combinations at the boundary. Let the parent own layout, content and navigation.
2. Trace the existing control in its most demanding parent. Write down what changes between rest, hover, focus, press, selected, pending, error and disabled where applicable. Preserve a focus cue independent of selection and a non-color cue for meaningful changes. Let density change spacing without shrinking the hit area below platform needs.
3. Map raw values to semantic roles and then to component slots. For a small token set copy `scripts/tokens.mjs` into the project. Pass trusted local values. It resolves whole-value aliases, rejects broken references and returns a flat table per appearance. Use the table in native theme adapters or emit scoped CSS variables.

```js
import { resolveTheme, variables } from "./tokens.mjs";
const base = { ink: "#172033", paper: "#fff", label: "{ink}", "tab-text": "{label}" };
const light = resolveTheme(base);
const dark = resolveTheme(base, { ink: "#edf1fa", paper: "#172033" });
const css = variables(".chooser", light) + variables(".chooser[data-dark]", dark);
```

For web tabs without existing keyboard behavior, copy `scripts/tabs.mjs` and call `const detach = bindTabs(list, { manual: true })`. Supply a labelled tablist of button tabs with unique IDs and `aria-controls` pointing at labelled tabpanels. Use manual activation when switching is expensive. Handle the emitted `tabchange` on the list. Call `detach()` before unmount or rebinding after a structural change. Keep the host primitive in charge when it already handles these events.

For a moving selection mark, measure the previous and next selected bounds in the same local space. Move the mark from its current painted pose, even mid-flight. Let the content settle independently. Remeasure after font changes, wrapping and resize. Snap under reduced motion.

**Judge what deserves a rule.** Remove a decorative cue temporarily and check whether the state or grouping is still clear. Measure the relationships that carry meaning. Keep deliberate optical offsets and independent surfaces when they improve the result. For geometry, modal recovery, transient state checks, native adapters and reusable E2E examples read `references/verification.md`.

## Check usage across parents

For repeated controls and state drift use `scripts/inventory.mjs` with the observations described in `references/verification.md`. Use `icon-systems` for a missing glyph or family and `better-design` for a rendered interaction trace when available. Preserve the host's state and activation conventions.

## Review in context

Use two instances on one screen. Change one by pointer, then operate the other by keyboard. Check reverse navigation, disabled items, return focus after dismissal, long translated text, large type and both appearances. Confirm the accessible name, selected value and visible panel agree. If a common rule breaks a parent, narrow the rule before creating a variant.

For keyboard tabs, use the [ARIA tabs examples](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/) to select manual or automatic activation. In a plain DOM project import bindTabs from the bundled `scripts/tabs.mjs` and bind the rendered tablist with `{ manual: true }` for a slow panel. Test arrows, activation and focus after remount. Use the existing component library's handlers when it already owns the control.
