# Interaction in use

Start with an action, its visible effect and the way to reverse or recover. Match the platform and host. Verify the transitions in the running target.

## Feedback and motion

Make cause and effect apparent at the speed people actually work. Give immediate feedback and distinguish pending, confirmed and failed work. Prevent accidental duplicate requests. Represent determinate progress honestly. Keep the stable parts of a loading region in place as content arrives. Test a delayed response for flashes of empty content, placeholder swaps and drifting targets during hover or selection. See the frame checks in `component-checks.md`.

Use motion to show a change of state, origin, direction or continuity when it helps. Choose timing by trying it, including rapid repeated input. Dismissal should release the person promptly. Keep keyboard operation responsive. Interrupt and reverse in flight. Check the reduced-motion path, timing of focus and the final state with animation disabled. Provide control over sustained nonessential motion. For expressive sequences see `motion.md`.

## Input and overlays

- Verify the actual hit region, including gaps in lists, neighboring targets and labels. Preserve independent controls within a row. Keep focus visible and provide alternatives to hover, swipe and drag. Reordering needs a clear insertion point, cancellation and an accessible result.
- For composite controls use the platform's keyboard, naming and state conventions. Check pointer and keyboard paths independently. With a traveling tooltip, verify that focus always describes the right trigger.
- Ask what the person must still see or use while deciding. If a second blocking surface appears, try a step in the current interaction or a route that preserves context. Keep a necessary system prompt. Test background isolation, focus containment, cancel, dismissal order, restoration and unsaved edits.
- For forms, preserve labels and paste. Signal problems when people can act on them. Verify focus and recovery after rejection, including an interrupted submit. Make destructive consequences clear and provide appropriate confirmation or undo.

## Stress the real state

Try long translations, a missing value, text enlargement, rotation, a short window, the software keyboard and the last reachable item. Check native controls, autofill, focus and selection in supported appearances. Verify deep links, history and expected persistence. Check the content under persistent surfaces. Record concrete regressions with `component-checks.md`.
