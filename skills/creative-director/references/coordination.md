# Working across disciplines

## Assign one lead

Choose by what the person will receive. A launch site leads with interface design even when the product is three-dimensional. A film of that product leads with animation. An interactive material experiment leads with effects. A terminal instrument leads with the character grid, keyboard and shell contract.

Use the installed skill names below through normal skill discovery. A reference filename is relative to the named skill. Read its entry point first and open only the relevant routes. Never recursively invoke Creative Director or repeat an exploration already completed for the same brief.

| Decision | Specialist | Evidence to carry forward |
| --- | --- | --- |
| Visitor path, composition, accessibility and host behavior | `better-design` | Task, active state, constrained view, outcome and return |
| Staging, camera, timing, edits and sound cues | `make-animation` | The defining action, its clock, the critical intermediate pose and the ending |
| Material, light, simulation and compositing | `make-vfx` | Source, receiver, layer comparison, cost and fallback |
| Input, cell layout and scriptable output | `make-tui` | Real terminal transcript, focused item, resize and restored shell state |

Most work needs only one route. Add another when you can name a decision the lead cannot resolve alone. If two skills cover the same craft guide, read it once. For missing specialists use the host toolchain and the checks below. Disclose an unavailable capability when it affects the result. Do not install packages or change delivery medium merely to complete the roster.

## Select an implementation

A person asking for an individual technique can start with its skill directly. For mixed work use the lead's existing study. Decide what the technique must prove before opening its skill. Copy only relevant helpers into the project's own source tree, following the host's conventions. A shipped project must remain usable without the agent's skill directory.

| Problem encountered | Skill to open | What it supplies | What to check at the join |
| --- | --- | --- | --- |
| The same control needs to work across views or themes | `component-systems` | Semantic tokens, scoped variables, keyboard activation | Focus, chosen value and visible content agree in both parents |
| A part has to stay visible and selectable during a move | `interactive-3d` | Bounds fit, viewport coordinates and demand rendering | The same part is hit after a crop or camera change |
| Many marks move independently | `sprite-scenes` | Stable pooling, seeded motion, exposure bounds | Overlap order survives recycling and edges retain their trails |
| A surface responds to a gesture or light | `shader-surfaces` | Image registration and a replaceable WebGL material | A known point still matches the original image at zero strength |
| The response should outlive the gesture | `fluid-motion` | Projected velocity, dye transport and decay | The wake follows the source and dissipates on the chosen clock |
| The final scene needs an optical treatment | `render-passes` | Alternating targets, highlight extraction and blur weights | The effect adds a visible contribution without a second display transform |

Avoid reloading shared guidance twice. `make-animation` and `make-vfx` both carry the essential production notes. For a technical problem open the relevant implementation guide once. Keep measurements with the host review and judge visual choices in their actual setting.

For example, a visitor tuning a synthesizer may need to hear a change while the matching physical knob turns. Choose one normalized value shared by the accessible control, sound engine and model. Pick the actual knob in the displayed viewport. Convert a drag to the same value a key press changes. Have both routes update one parameter and invalidate the view. Check the audible response and knob position after interrupting the camera move. If a flat instrument already makes this easier to play, keep that version. A shader, a simulation and a finishing pass need their own reasons to enter the piece.

## Agree on what crosses between disciplines

For a substantial collaboration keep one short production note. Include only the parts that can disagree.

- **Output.** Audience, target device or aspect, deliverable and the one quality to preserve. A standalone piece fills its frame. An embedded piece respects the interface that owns it.
- **State and time.** Name the source of truth and what drives progress. A gesture, a scroll position and a film frame are different clocks. Give each moving property one writer. Define interruption, replay, reverse and the settled state. Drive picture and sound from the same event.
- **Space.** Identify the subject across the transition. Agree on coordinates, units, camera, pivot, depth and any conversion between device pixels, layout and scene coordinates. Recompute after resizing or changing crop.
- **Appearance and cost.** Decide where lighting, transparency, color conversion and final compositing occur. Agree on what can be simplified on slower hardware and what must stay readable or operable.

## Prove one complete moment

Build the smallest piece that connects the disciplines before finishing all the assets. For example, in a field guide, selecting a location could carry a contour into a cross-section. The interface owns the selected location and Back. The animation follows that same contour into depth. An optional material pass distinguishes strata. Disable the effect and confirm the same location and values remain identifiable. Reverse halfway, resize, and try a different location.

Review the joins in the actual output. A technically correct shader may hide an action. A beautiful camera move can break spatial continuity. A smoother transition may delay input. Compare with the simplest working version, isolate the failing layer, repair it and repeat the affected journey. For a rendered film, inspect the actual decoded file and audio. For a terminal, verify the real program and its output after interruption. Keep only the evidence needed to reproduce the decision.
