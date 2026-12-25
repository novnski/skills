# Dashboards, tables and operational work

For a data figure, cross-view encoding or independent value audit, use `data-graphics` when available. Keep selection, query and recovery with the host. Pair the same source row with each mark, table entry, detail and exported value before and after reordering and filtering. Confirm denominator, time window and missing values.

Start with one decision. Name the person, scope, time horizon, evidence and next action. Ask what they compare, which exception deserves interruption and what they need after choosing it. Design a busy state with competing signals before the empty one.

## Choose what belongs together

A monitoring view may need several simultaneous signals and a durable alert timeline. An analyst may need one large plot with interchangeable breakdowns and a table of exact values. An operator may need only the queue and a decision surface. An editor may need source, revision and selected context visible together. These needs can coexist. Derive the arrangement from the cost of switching and remembering. A summary earns space if it changes what someone does next. No prescribed metric count, sidebar, card grid or chart assortment.

Quiet repeated labels. Align related values, units and time boundaries. Spend emphasis on the deciding difference. When a value changes, distinguish previous and current in the accessible name as well as visually. A strike through the old value can otherwise sound like two adjacent numbers. Show normal work convincingly, with enough ordinary records to make exceptions stand out. Keep the next command, responsible owner and consequences near the relevant record. When people act on exceptions all day, design the return to the next item as carefully as the first inspection.

## Make the data trustworthy

- Name the population, unit, interval, aggregation, comparison baseline, timezone and last successful refresh where ambiguity matters. Show a partial period as partial. Distinguish a relative change from percentage points. Define favorable direction by the domain. Round consistently and keep access to precision.
- Treat zero, missing, withheld, incomplete, stale and unavailable as different. Preserve context during refresh. Announce meaningful changes without continually interrupting reading. Avoid resorting the row beneath a pointer. Offer a way to see incoming items when appropriate.
- Validate visible aggregates, detail and exports against the same query or fixture. Verify representative live responses before blaming the UI for missing or odd values. Respect authorization and privacy. If the task is local or fictional, use deterministic irregular data and state its limits. Never mix invented and real figures without a clear distinction.
- Exercise boundaries such as midnight, daylight changes, ties, sparse categories, negative values, outliers, unknown owners, long identifiers, deleted objects, access changes, no matches and a failed page of results.

## Filtering, searching and drilling down

Expose the active scope where it affects interpretation. Separate page filters from local filters and make independent time ranges obvious. Show how to clear one restriction or reset the view. Preserve query, sort, range, selection and scroll position through detail and Back. Encode shareable state in the product's routing model when appropriate and safe. Never put sensitive search values in a shared URL by default.

If selecting a metric changes a plot, make the selector operable and its state visible. Carry the relevant scope into detail. Keep a way back to the original question. Cancel or ignore late responses. A rapid A → B → A sequence, refresh during editing and a failed retry are useful tests. Keep a previous result visibly stale until replaced. Do not briefly show an empty result as if it were final.

## Rows, grids and selection

- Use a semantic table for comparisons with names, captions where useful, column and row headers, explicit sort direction and actual buttons or links. Use a grid widget only when the job benefits from cell navigation, editing, ranges or a comparable interaction model. Implement its keyboard contract, focus ownership and editing boundaries. See the [WAI grid pattern](https://www.w3.org/WAI/ARIA/apg/patterns/grid/) and [React Aria Table](https://react-aria.adobe.com/Table).
- Align numbers on a common edge. Use tabular figures where precision matters. Align comparable text and preserve a stable row height where it helps scanning. Allow growth for large type. Keep an unambiguous identifier accessible. Pin an identifying edge or header only when it helps. Check overlapping sticky layers and the final row at zoom.
- Make selection independent of hover and keyboard focus. Distinguish all visible, current page, all matches and exclusions. Show the affected count, hidden selections and mixed or ineligible states. Define behavior after refiltering, paging and failure. Confirm consequential scope. Keep failed items selected for retry when safe. Handle partial success without reapplying successful operations.
- Inline editors need clear commit, cancel, validation, focus return and conflict behavior. Separate draft from saved value. Keep parallel views consistent. Never let a global shortcut fire through text entry or IME composition. For shared work show the affected version and a recovery path on conflict.
- On phones decide which fields settle the common question and which belong in detail. Preserve field labels and actions. Keep true comparisons aligned, possibly in one deliberately scrollable region with an identifying edge. Do not turn every row into a tall stack that destroys comparison. Test the width just before the layout changes.
- Paginate or virtualize when measured volume warrants it. Use stable IDs and restore the active row even if recycled. Preserve accessible names, row indices and totals where known. Verify focus, search, selection and export across unloaded data. A virtualized viewport is a partial sample.

## Charts and dashboards

Choose the representation that answers the question. Compare magnitudes on a common baseline, show change across ordered time, and use distributions or small multiples when averages conceal variation. Use a table or sentence when it answers better. Avoid decorative three-dimensional distortion and unrelated dual axes. Start magnitude bars at zero. Label any intentional nonzero range where it changes interpretation. Show gaps and uncertainty honestly. Test a one-value series and an isolated zero between gaps. Each real observation needs a visible mark even when no line can connect to it. Use `isolatedPoints` in `component-checks.md`.

Label directly when possible. Use consistent series identities and scales for comparisons. Choose categorical, sequential or diverging palettes according to meaning. Reserve status semantics and distinguish categories with text, position, pattern or shape. Check contrast on dark backgrounds and inside selection. Provide a concise takeaway, units and access to the underlying values or an equivalent accessible representation. Hover tooltips need keyboard and touch equivalents. Avoid a tab stop for every point in a long series.

For configurable dashboards, keep editing distinct from viewing. Show pending changes, preserve meaningful grouping on resize, allow keyboard movement in addition to dragging, and explain whether changes are personal or shared. Test hidden and reordered panels after reopening.

## Study the tradeoff

Try filtering [Plausible's live demo](https://plausible.io/plausible.io). Compare the chart and table in [Our World in Data](https://ourworldindata.org/grapher/life-expectancy). Examine how [Grafana](https://grafana.com/whats-new/2026-04-08-dynamic-dashboards-is-now-generally-available/) handles independent sections and how [Vercel](https://vercel.com/changelog/dashboard-navigation-redesign-rollout) changes scope. These products prioritize different relationships. Use [components.md](components.md) for tooling and [app-review.md](app-review.md) for proof.
