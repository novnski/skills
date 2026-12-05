# Questions by task

Use these for coverage. Invent the composition independently.

## Public sites

What is worth experiencing here? What must someone know before they act? Make the identity, material and next useful step understandable together. Where facts matter, keep costs, availability, location, terms and contact routes easy to find. Verify actual links and forms. Publish only supportable claims. With sparse source material, invest in something meaningful to show. Decide whether photography, illustration, interaction, language or another medium serves it best.

Give the actual largest early media priority when appropriate. Defer expensive offscreen work. Respect keyboard navigation, zoom and the user's motion preferences. Check the opening, a transition, the most practical destination and the way back.

## Working applications

Use `app-design.md`, `navigation.md` and the relevant platform guide. For dashboards, editors and tables see `data-apps.md`. Application review follows `app-review.md`. A product does not inherit the surrounding site's navigation or promotional composition.

## Forms and flows

- One column. Labels above fields. Field width hints at the expected length of the answer.
- Ask for less. Mark the optional fields when most are required.
- Group related fields under headings with space between groups. Split long forms into steps and show progress.
- Use the right `type`, `inputmode` and `autocomplete`, and let pasting work.
- Validate on blur or on submit, never on each keystroke. Put the message beside the field, say how to fix it, keep what was typed, and move focus to the first error on submit.
- State requirements, such as password rules, before the person types, and offer a show-password toggle.
- The primary button names the outcome and sits at the end of the form, aligned with the fields. A disabled button with no explanation is a dead end, so prefer an enabled one that validates on press.
- On submit the button shows progress and prevents a second submission. Success is confirmed clearly, with the next step.
- Checkout and sign-up: remove distracting navigation and show a summary of what is being agreed to.
- On mobile use readable inputs, generous targets and the right keyboard. Check that the action is reachable without covering fields or errors.

## Long-form content: articles, documentation, blogs

- The text column is the design: 60–75 characters wide, 17–20px body, line height 1.6–1.7, generous space between paragraphs.
- A clear heading hierarchy, with more space above each heading than below it.
- Links are underlined.
- Code blocks: monospace, slightly smaller than body, horizontal scroll in place of wrapping, a copy button, a syntax theme drawn from the palette.
- Figures have captions, and some may break out wider than the text column.
- For documentation, test finding a topic from outside the collection and continuing from a deep link. Choose the routes that the collection size, reading order and lookup habits justify. See `navigation.md`.
- Wide tables scroll inside their own container on small screens.
- Use editorial devices when they improve reading or give the material a fitting voice.
- Readers expect a dark theme on documentation. Check code blocks in both themes.

## Tables and charts

**Tables**

- Text left-aligned, numbers right-aligned with tabular figures and a consistent number of decimals. Headers align with their columns and are quieter than the data.
- Faint row dividers or generous row spacing. No heavy grid. Zebra striping only for wide, dense tables.
- Units go in the header, not in every cell. One date format throughout.
- Status is text with a color mark, never color alone.
- Sticky header on long tables, a hover state when rows are clickable, row actions at the end, visible sort indicators.
- Long values truncate, with the full value available.
- Loading and empty states exist.
- On small screens: keep the priority columns, scroll horizontally with the first column pinned, or turn simple rows into stacked items.

**Charts**

- The chart type follows the question: bars for comparison, a line for a trend, a stacked bar for parts of a whole. Avoid pies beyond three or four slices.
- Bar axes start at zero.
- Label series directly where possible, in place of a legend.
- Mute gridlines and axes so the data is the darkest thing on the chart.
- One highlight color against neutrals, unless categories truly need telling apart. A categorical palette must stay distinguishable for color-blind viewers.
- Format numbers with separators and units.
- No 3D, no decorative gradient fills, no dual axes unless unavoidable.
- A tooltip on hover, and a text or table alternative.
- A single large number with its context (period, comparison, direction) often says more than a chart.

## Commerce

- The product image is the design: large, consistent in aspect ratio and background, with a gallery and zoom.
- Product card: image, name, price, one cue for variants. Equal heights, few badges.
- Product page: price, variant choice and the add-to-cart action high on the page on mobile, with delivery and returns facts near the button.
- Filtering and sorting work on a phone, usually in a sheet. Show result counts and make applied filters visible and removable.
- The cart is editable and shows the full cost early, including delivery and tax.
- Never invent urgency or proof: no fake countdowns, stock warnings or ratings.
- Checkout follows the forms section.

## Portfolio, personal and brand sites

- The work or the voice is the content. Lead with it, at scale.
- One strong idea in type and layout. Avoid the template structure of hero, about, skill bars, project cards and contact form.
- A project page says what it was, what you did and what came of it, with large images and a layout that can vary by project.
- Skip skill percentage bars, the waving-hand greeting, and walls of technology logos.
- Pages are fast, and contact is obvious.

## Small windows and touch

- Read `navigation.md` and, for an app, `mobile.md`. Recompose around what must stay reachable or comparable. A smaller screen does not imply any particular edge, bar, column count or presentation.
- Preserve safe areas, text scaling and usable target separation. On the web consider `env(safe-area-inset-*)` and dynamic viewport units. Check the actual keyboard, browser controls and last reachable item.
- Every essential gesture or hover action needs a discoverable alternative. Test keyboard and pointer on touch-capable devices too.
- Keep effects light. Verify cost on representative devices.

## A single component

- Inside a project, build from the host system's tokens. As a standalone piece, expose its own tokens as custom properties.
- Cover every state and size it needs, and both short and very long content.
- Use logical properties (`padding-inline`, `margin-block`) so it works in right-to-left layouts.
- For composite widgets (tabs, menus, comboboxes), follow the keyboard and ARIA pattern in the WAI-ARIA Authoring Practices.
- Demonstrate it in a realistic container, with its states shown side by side.
