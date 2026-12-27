# Controls and ownership

A beautiful pause menu fails when the press that opened it also selects the first option. Design the input path with the composition.

## One owner per action

Map physical inputs to semantic actions per player. Each layer declares whether it blocks lower layers, owns pointer capture, consumes navigation, stops simulation, changes audio, hides cursor lock or admits another local player. A full-screen map in a live match may block aiming while leaving network time running. Keep that fact visible.

Maintain a stack of screens. A layer remembers the invoking control ID, selected content ID, active tab, scroll origin, cursor or reticle ownership and the state it actually changed. On pop restore only what that layer took over. Never blindly unpause, resume audio or re-lock a cursor owned by another overlay. If the original item vanished, choose the nearest surviving semantic neighbor and announce the change. Retire stale pending hover and hold events.

| Event | State change | Verify |
| --- | --- | --- |
| Open from play | Claim the action edge, record context, choose initial focus | Opening press cannot purchase, fire or skip |
| Move or hover | Move focus and update the preview | Inventory, money and world state remain untouched |
| Confirm | Send a single ID-bound request to the authoritative owner | A repeat, late release or second device cannot duplicate the effect |
| Denied or stale | Keep the source screen with a precise reason | Explain recovery and preserve focus if still valid |
| Success | Read actual host state, update the selected record, then acknowledge | Displayed cost, count, outcome and next action agree |
| Cancel or interruption | Close the top layer or cancel only the active gesture | Return to the correct original state, including multi-level pause |
| Resume | Reconcile held inputs and require fresh edges where appropriate | No ghost attack, held drift, stuck preview or repeated sound |

## Keyboard, directional pad and stick

- Store focus by stable ID. Separate focused, highlighted, checked, selected, equipped, pending and disabled. Use shape, position, value or wording in addition to hue. Keep the focus marker above the current preview image. Test the weakest state in a screenshot with no animation.
- Give simple lists predictable vertical order and predictable wrap. In grids use explicit neighbors for meaningful exceptions. Otherwise restrict candidates to the requested half-plane, prefer overlap along the perpendicular axis, rank by primary travel and lateral miss, then use a stable tie break. Keep group exits intentional. Do not wrap across unrelated columns. Rebuild on reflow and verify all selectable items are reachable.
- Allow focus on an unavailable choice when the player needs to learn how to gain access. Suppress activation and expose a reason. Skip an inert decoration entirely. Bring the entire focus cue into the scroll viewport. A virtualized list must preserve content identity through recycling.
- Choose an initial repeat delay and subsequent rate from a real large list. Fire confirm or destructive choices only on a distinct edge. Resolve analog axis dominance and require a release threshold before changing devices on noise. Keep a toggle or digital option when a hold or chord is demanding.
- Bind actual action glyphs from the current device and current mappings. Change device hints on intentional input. A resting mouse must not reclaim focus from a gamepad. Use a text fallback for an unknown controller family. Confirm and cancel can have different physical positions across platforms.

## Quick wheel

Pick a stable reference axis and document the handedness. In screen coordinates with positive Y down, a wheel with its first item at the top and clockwise ordering can use `angle = atan2(x, -y)`. Normalize to a full turn. Round to the nearest centre angle. Place sector boundaries halfway between centres. Use signed shortest angular distance across the seam.

1. Require a meaningful deflection. Keep the centre neutral until the enter threshold is crossed. An exit threshold closer to the centre avoids chatter. Decide whether returning to neutral cancels or retains the last deliberate choice.
2. Add an angular margin around the current sector. A noisy stick crossing the boundary must not alternate confirmations. Retain unavailable slots with their reason. Changing direction should not change the identity of every other slot.
3. Distinguish press-and-hold preview with release-to-commit from toggle with explicit confirm. Never silently mix them. Decide how time passes in each mode. Show the current verb, real cost and a cancellation cue. Offer an equivalent linear picker for players who cannot sustain a radial gesture.
4. Exercise the 12 o'clock seam, an exact boundary, fast reversal, neutral release, page switch, cancellation, losing focus, disconnect and a switch to a second device. Disarm a wheel if the item set or target changes under a held pointer.

## Pointer, touch and spatial input

Use final viewport coordinates and apply scale, canvas offsets, letterboxing and Y inversion once. Hit-test the same polygon or rectangle used for drawing. Expanded hit areas must not steal a neighboring command. Resolve drag ownership at pointer-down and handle lost capture. On a tap confirm on a valid release, with a clear cancel path. Avoid hover-only information.

On touch, keep movement and aim fingers independent from a menu tap. Test edge gestures, a covered target, both hand preferences, a thumb crossing a caption and changing orientation while pressed. Offer a single-pointer path to multi-finger actions. On a tracked controller measure world-space distance and angular legibility. Check occlusion, handedness and a resting pose. A gaze cursor alone must not silently buy an item.

## Host practice

- **Godot.** Use ordinary [Control](https://docs.godotengine.org/en/stable/classes/class_control.html) nodes for focusable behavior where possible. Set focus neighbors and initial focus after the new controls enter the tree. Check [controller navigation](https://docs.godotengine.org/en/stable/tutorials/ui/gui_navigation.html) after hiding or replacing controls. A decorative layer should pass pointer input through. Keep the pause UI processing when [the scene tree is paused](https://docs.godotengine.org/en/stable/tutorials/scripting/pausing_games.html). A custom draw routine needs matching hit regions, semantic controls and accessibility information.
- **Other engines.** Use the host's native event and input systems. In Unreal verify the focus target, user index and input mode after changing the widget stack. In Unity verify the active input module and selected object on every return. With custom engines expose a semantic tree beside draw commands. Check the actual runtime and toolkit version before choosing a binding.
- **Shared C++20.** Keep normalized stick math, focus transitions, layout constraints and transaction intents as data. The host owns devices, remapping, text shaping, rasterization, menu focus, simulation and authoritative effects. Never move engine objects through a shared math interface.
- **Web games.** Preserve semantic controls where available. Test keyboard focus, actual fullscreen, pointer lock loss, scaled canvas coordinates, visibility changes, the browser's reserved gestures and gamepad reconnection. Avoid duplicating a web UI in a native build solely to reuse CSS.

See Xbox guidance on [input](https://docs.xbox.com/build/game-principles/accessibility/xag-deep-dives/xag-107-input), [navigation](https://docs.xbox.com/build/game-principles/accessibility/xag-deep-dives/xag-112-ui-navigation) and [focus](https://docs.xbox.com/build/game-principles/accessibility/xag-deep-dives/xag-113-ui-focus-handling).
