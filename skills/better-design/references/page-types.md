# By Kind of Interface

Use the route in `SKILL.md` that fits the surface. This file adds what quality looks like, and what usually goes wrong, for common kinds of interface. Read the section that matches the task. Many projects combine several.

## Marketing and landing pages

Register: expression.

**What to show depends on what is being sold.** Decide this before the layout.

| The subject is | Lead with | Not with |
|---|---|---|
| Software | The real interface doing its job, at a size where it can be read | An abstract illustration, or a tilted screenshot too small to read |
| A physical product | The product itself, large and whole, from more than one angle | A mood image with the product somewhere in it |
| A service where people are hired (a clinic, a firm, a studio, a trade) | The people, the work they have done, how it goes and what it costs | An effect that delays the practical answer |
| A place people go (a cafe, a shop, a hotel, a gym) | Photographs of the place, what it offers, the hours and the address | Anything that delays the hours and the address |

Depth, lighting and movement can suit any field. Decide from the brief and the experience they give this visitor. See `motion.md` when the request or the idea calls for them. Keep practical information easy to reach.

When no photographs were supplied, do not fill the gap with a drawing for decoration. Software still shows its interface. Show a product accurately and identify any stand-in at handover. For a place or service show the work in a useful drawing, render or demonstration. Bring the facts that decide a visit forward.

**How the first screen is arranged.** A generated landing page opens the same way almost every time: a small uppercase label, a two-line headline that ends in a full stop, a button beside a text link, and a picture on the right. Measured in November 2026 on 38 well-known sites and 9 generated test pages:

| First screen | Real sites | Generated pages |
|---|---|---|
| Text on the left, picture on the right | 5 of 38 | 8 of 9 |
| An uppercase or wide-tracked label above the headline | 3 of 38 | 8 of 9 |
| A headline that ends in a full stop | 9 of 38 | 9 of 9 |

What the 38 real first screens did instead varied: no arrangement was on more than 11 of them. An earlier version of this file listed the arrangements with their counts, and every generated page then came out as one of the listed ones. So the arrangement is not chosen from a stock. It is taken from the subject: from how a real thing in its field is laid out, as the brief's First screen line records. Write the choice on the brief's First screen line, and build that. `scripts/look.mjs` fails a first screen that comes out as the split or carries the uppercase label.

- Build the page from what the visitor needs to know, in the order they need it: what is this, is it for me, why should I believe it, what does it cost, what do I do next. A section exists to answer one of those. Cut sections that answer nothing, and do not follow the stock sequence because it is the sequence.
- The first screen says what the product is in plain words, shows it, and offers one next step. After five seconds a visitor should be able to say what it does.
- One primary call to action. A second is fine when it serves a different readiness ("See pricing" beside "Start free").
- Show the product: the real interface built in HTML and CSS, a real screenshot the user supplied, real output, a working demo. An abstract illustration of productivity shows nothing.
- Let each section's layout follow its content. A comparison is a table, a process is a sequence, a single claim is a large statement, a quote is a quote. Sections that all share one construction blur together.
- Explain a few features in depth with a visual each, in place of twelve with an icon each.
- Proof must be real. With none supplied, leave it out: a page without testimonials beats a page with invented ones.
- Pricing: plans comparable at a glance, what the price is per, and one plan highlighted only when there is a reason.
- Decide movement with `navigation.md`. A dedicated navigation surface is optional. Repeat an action at the end only when the reading journey earns it.
- Section spacing is generous and varies. Text width stays capped however wide the screen.
- On a phone, the headline fits without shrinking to nothing and the primary action is visible early.
- Give the largest first-screen image priority (`fetchpriority="high"`) and lazy-load what is below the fold.

## Working applications

Use `app-design.md`, `navigation.md` and the relevant platform guide. For dashboards, editors and tables see `data-apps.md`. Application review follows `app-review.md`. A product does not inherit the surrounding site's navigation or promotional composition.

## Forms and flows

Register: utility.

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

Register: utility, or expression for editorial pieces.

- The text column is the design: 60–75 characters wide, 17–20px body, line height 1.6–1.7, generous space between paragraphs.
- A clear heading hierarchy, with more space above each heading than below it.
- Links are underlined.
- Code blocks: monospace, slightly smaller than body, horizontal scroll in place of wrapping, a copy button, a syntax theme drawn from the palette.
- Figures have captions, and some may break out wider than the text column.
- For documentation, test finding a topic from outside the collection and continuing from a deep link. Choose the routes that the collection size, reading order and lookup habits justify. See `navigation.md`.
- Wide tables scroll inside their own container on small screens.
- Pull quotes, drop caps and side notes belong to the editorial register only.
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

Register: between.

- The product image is the design: large, consistent in aspect ratio and background, with a gallery and zoom.
- Product card: image, name, price, one cue for variants. Equal heights, few badges.
- Product page: price, variant choice and the add-to-cart action high on the page on mobile, with delivery and returns facts near the button.
- Filtering and sorting work on a phone, usually in a sheet. Show result counts and make applied filters visible and removable.
- The cart is editable and shows the full cost early, including delivery and tax.
- Never invent urgency or proof: no fake countdowns, stock warnings or ratings.
- Checkout follows the forms section.

## Portfolio, personal and brand sites

Register: the most expressive.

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
