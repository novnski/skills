# Verify what the user operates

After navigating to the actual state and waiting for fonts and icons, scroll the target into view. Browser selectors identify a control and exactly one nested glyph. For a CSS-pixel box requirement use the project's own limit. A larger effective touch area can extend outside that box. Review the real boundary with input.

```js
import { inspectControls } from "./control.mjs";

const cases = [{ id: "expand", control: "[data-test=expand]", glyph: "svg", decorative: true }];
const observed = await page.evaluate(inspectControls, cases);
await saveEvidence(observed);
const button = page.getByRole("button", { name: "Show details" });
await button.focus();
await page.keyboard.press("Enter");
await expect(page.getByRole("button", { name: "Hide details" })).toBeVisible();
```

Adapt the expected name to the specific design. Some toggles keep a stable name and expose a separate pressed or expanded value. Verify actual keyboard and pointer activation, the resulting content and a second activation or dismissal. Compare with a nearby working control. The helper samples the center and four inset points. It does not inspect internal SVG paint, determine the accessible name or prove activation. A control inside a shadow root or iframe needs an adapter in that context.

For decorative art, expose the control's name once. For an informative standalone image, provide its own alternative. Do not infer the command name from a filename. Compare tooltips, menus, keyboard labels and screen-reader announcements.

For native screens, use the host's accessibility tree, actual symbol configuration, scale, weight and contrast settings. Verify the role, identifier, name and activation through the real UI test runner. Convert native points or density-independent units to display pixels only for visual comparison. Preserve platform-specific multicolor or hierarchical rendering where appropriate. For terminal glyphs, verify column width and a text alternative.

For an in-game toolbar, inspect the imported texture or vector in the shipped theme beside two neighbors. Check the smallest viewport and a larger display scale. Toggle a real command such as pinning an object, move focus away and back, then unpin it. Verify the object ID, visible state, label and input response together. Record any accessibility property the host cannot expose as unverified.
