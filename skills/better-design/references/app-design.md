# Designing a working application

Use this route for repeat use, including a single app screen, a dashboard, settings, an editor and a mobile workflow. For a small change, read just the affected parts and match the product. For a new application, write a short working brief in the project's design record, normally `.interface-design/system.md`. Preserve any existing decisions. Mark web app work with a line containing exactly `Surface: app`. That line selects the application checks when the scripts run on this folder.

For substantial design, use the visual evidence process in [app-craft.md](app-craft.md). Read [navigation.md](navigation.md) before planning the shell. Decide the journey without importing a website header or a stock app layout.

## Start with a real visit

Follow one representative object or decision from arrival through action, interruption and return. Use the person's nouns. A dispatcher may need to know which departure can still be saved. A reader may want to pick up a half-finished article. The useful first view and the cost of distraction are different.

Cover the following in proportion to the work. A few sentences can be enough.

- **Context.** Platform, actual runtime and minimum version, inputs, typical window or posture, frequency, experience, access needs, existing design system and the user's binding choices. Distinguish a native app, installed web app, browser app, desktop shell and a visual prototype. Use the requested deliverable.
- **Work.** Who is doing what, on which object, with which evidence? Describe the next action, its scope and observable result. Identify the expensive mistake and how to recover. Keep a useful secondary route discoverable.
- **Structure.** What is global, what belongs to the current collection and what belongs to one selection? Decide what can change independently, what must be seen together, what can wait, how Back behaves and what survives leaving.
- **Character.** Name the visual or interaction decision someone will recognize with the logo covered. Say where it helps during ordinary use and in a changed state. A quiet tool can be very specific.
- **Adaptation.** What remains, moves, combines or becomes another route as space, input or text size changes? Say where the active item, draft, focus and scroll anchor go. Name the hardest intermediate size.
- **Proof.** Pick a normal task and a difficult case before building. State what someone should see, what changes elsewhere, and how to repeat it. Record assumptions, component choices, sample data and limits.

Do not force site word counts, font initials, reference hues, hero art, slogans, decorative variation or page-length requirements onto an app. Treat the app name and any area reserved for it as part of the layout decision. Start directly in the work. Compare the real navigation alternatives in [navigation.md](navigation.md) before committing to surrounding chrome. A short request deserves a considered workflow. Respect the requested scope. A screen request need not become a new navigation system, persistence service or redesign.

## Find the right composition

Imagine the most generic version. What would it make someone scan, remember or repeatedly open? Try a genuinely different organization of the same work before settling. Change what stays visible together, what the user acts on directly or where the result appears. Compare both at a busy moment and on return. Choose by the job, the people's habits and your visual judgment. No list of named layouts chooses for you.

Study real current interfaces in the field where possible. Look at a working state, a selected or edited state and a constrained window. Check dates and platform. A launch image may hide the hard parts. When using references, extract a relationship such as what stays aligned while content changes. Keep the user's supplied look at its intended strength.

Make the domain visible in use. A recording has duration, sound and a position in time. A translation has a source, edits and context. A queue has order and exceptions. Decide which relationships are worth screen space. A faithful representation, a precise comparison or a particularly good direct manipulation can give a product its character. Do not turn every subject into an illustrated dashboard. Preserve personality where people browse, collect, create, listen or play. For a genuinely spatial task use [motion.md](motion.md).

For a redesign, inventory usable actions first. Compare the path length, discoverability, keyboard access and information visible before and after. Removing a control is only an improvement if the remaining route is appropriate. Avoid a large welcome header, decorative statistics, fake browser chrome or empty sidebar invented to make a screenshot look like an app. Equally, resist reducing a rich tool to anonymous rows.

## Work at three scales

**The whole view.** Decide where the eye should start, what stays available and where the result appears. Reserve the best space for the work. Quiet persistent chrome when content needs attention. Navigation can be stable across screens. A full-width canvas, a narrow reading measure and a dense comparison each need a different use of extra space. Limit reading width independently of working width.

**The group.** Show ownership through alignment, proximity and surface changes. A filter belongs near what it filters. Distinguish a destination, a command, a mode, a current selection and a transient message. Separate app-wide, view and object actions. Put repeated operations within easy reach. A primary action can be local to a pane or step. Multiple legitimate routes, including menus, accelerators and context actions, should execute the same command with the same eligibility and result. Avoid redundant adjacent buttons.

**The row or control.** Design a real busy specimen at actual size. Set column edges, baselines, icon weight, label width, hit area and truncation deliberately. Preserve the part of an identifier that distinguishes adjacent entries. Reveal the full value to touch, keyboard and assistive technology. Provide room for negative values, badges, two lines of translation, empty metadata and a very long name. Use alignment and whitespace before borders. Repeated cards, rounded groups, separators and plain lists are all available when they explain membership. Avoid a panel around every label.

## Type, color and material

- Start with the product's tokens or platform text styles. Assign semantic roles for body, title, control, value, metadata and code. Use dynamic text and system symbols where native. Choose expressive type where it earns attention. Check actual glyphs, numerals, translations and wrapping. Dense can still be legible. Do not shrink everything to fit.
- Tune density to interaction. Aim for fewer eye movements in comparison work and enough separation for unreliable touch. A compact visible control can have a larger hit region. Check neighboring regions for overlap. Support user density preferences when the product has them.
- Define roles for background, grouped content, raised surfaces, separators, primary and secondary text, selection, focus, action, status and data. Platform tint, brand color, tinted neutrals and categorical series may coexist. Keep their meanings distinguishable in light, dark, increased contrast, inactive windows and selection. Do not derive an entire app from one accent by habit.
- Check simultaneous states. A selected invalid row under keyboard focus needs all three meanings. Muted text must stay readable. Use text, geometry or icons alongside meaningful color. Test disabled, pressed, pending, partially selected and read-only states. Distinguish unavailable actions from missing permissions.
- Choose elevation by containment and lifetime. Persistent content usually needs less lift than an active menu. Match native radius progression or use concentric edges where shapes nest. Check high-density hairlines, symbol alignment and actual window corners. Reserve translucency for a clear layering purpose with a readable opaque alternative.
- Use motion to preserve position, show cause or express a fitting idea. A repeated key command responds immediately. Keep a dragged object under the pointer. Allow interruption and reversal. Preserve the result when motion is reduced.

## State is part of the design

Use the actual data contract when available. Compare representative endpoint data with what is rendered before attributing discrepancies to layout. For a demo, make internally consistent local fixtures with enough variation to reveal clipping, competing priorities and outliers. Disclose inventions and simulation in the handoff. Never invent a successful external action.

Keep stable identities for records and selections. Derive dependent counts, charts, availability, detail and action eligibility from the same state. Handle disappearance of the selected object. Preserve a deliberate draft across a resize. On navigation either retain it, save it or explain the pending loss. Make saved, saving, offline, stale, rejected and conflicted distinguishable where relevant. A toast that vanishes cannot be the only record of a failed save.

Distinguish first use, a truly empty collection, no matches, no access, loading more and an unavailable service. Offer the correct recovery near the cause. Keep useful content visible during refresh and avoid surprise reordering under a hand or pointer. On failure preserve entered values, identify what succeeded and retry only what remains. Prevent accidental duplicate submission. Use Undo for safely reversible work. Explain scope and consequences before an irreversible action. Never depend on hover, drag, color or a shortcut alone.

Use [desktop.md](desktop.md), [mobile.md](mobile.md), [apple.md](apple.md), [data-apps.md](data-apps.md) and [components.md](components.md) only as relevant. Finish with [app-review.md](app-review.md).
