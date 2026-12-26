# From a playable decision to a small game

## Find the loop

Describe a player intention, the information available before committing, two plausible actions, the cost of each and what can be learned from failure. For a puzzle, the scarce resource may be space. For an exploration game it may be attention. A sandbox can reward a surprising combination instead of declaring victory. Keep the intended genre and pace.

Example: a tide keeper can take a safe ridge or cross exposed stepping stones. The bell and wet marks predict the rising water. A mistimed crossing washes the player to a lower pier with a way back. The same waterline that explains the hazard becomes the tool for lifting a final float. Test whether someone can predict this from the world without an explanation.

- Build a graybox that supports launch, one meaningful action, a state change, resolution and another attempt. Put visual variety behind this check. For an existing game isolate the reported segment and preserve the rest.
- Make a small state table for ambiguous cases. Include current state, allowed input, guard, effect, next state and what gets reset. Test simultaneous success and failure, repeated use and input on the transition tick. Award once. Use a safe disposable save for checkpoints.
- Teach the verb in safety, vary one constraint, then combine familiar rules in a new situation. Change route, consequence or timing before adding collectibles. Compare a cautious and a confident playthrough. Remove time spent waiting with no choice unless it serves the experience.

## Connect the controls

Map physical inputs to actions. Separate held motion from press and release edges. Preserve short taps between simulation ticks, consume them once, and clear stale holds on focus loss, disconnect or pause. Normalize diagonals where appropriate. Check analog dead zones, remapping, touch reach and simultaneous actions on the supported devices. Pause must have a working way out. Avoid a first action hidden behind an unexplained capture of the pointer.

Use the engine's physics clock. If implementing one, step at a fixed interval, cap catch-up after stalls, define what happens to excess elapsed time and interpolate presentation separately. Keep timers and acceleration in seconds. Compare at two refresh rates and after a long pause. Avoid integrating a second time during render. For reproducibility record input edges at simulation ticks, random seeds and reset state. Check drift before relying on deterministic replay.

Instrument the sequence from sampled input to simulation change, first visible pose and confirmed outcome. Those are distinct latencies. Shorten avoidable delay before adding feedback. For a precision action, try a small, explicitly timed input buffer or late grace window. Record a just-early, just-late and clearly invalid press. Cancel buffered actions on incompatible states. Never let a held key retrigger a single-use interaction accidentally.

## Design a place to play

Block the camera, collision and character together. Let sightlines reveal the goal before a fork. Give routes different risk, effort or information. At each landing show room to stop, turn and recover. Test going the wrong way, entering from the side and backtracking after a world change. Use visual landmarks at decision points, a quieter resting area and a distinct read for interactive surfaces. Keep decoration and particles out of critical silhouettes.

Let feedback follow authoritative events. An accepted step moves the player, compresses the body and makes a sound on the right surface. A blocked step needs a different cue. Try each with sound off and with reduced motion. Preserve warnings without relying on hue alone. Keep critical text legible at the smallest viewport. Avoid forced camera roll, excessive shake and unavoidable blur. Verify mute, sensitivity and assist settings survive a restart if promised.

Drive footfalls and optional head motion from confirmed plants or distance traveled **after** collision, relative to the support. Exclude transport by a platform, teleports and airborne time. Hold forward against a wall, slide along it, step onto a moving surface and resume after a pause. No extra step should fire while stationary. Listen for a destination cue through an opening and after turning away. A camera rail cannot verify that input, collision and sound agree.

Share the physical state behind a signature interaction. Sample the same water height and time for a drifting object, its wake and the surface under it. A curling wave can have several heights above one point, so use an appropriate surface or a documented simpler collision model. For breakable scenery, check that collision changes with the break, debris settles or expires, old shadows disappear and restart restores the intact state.

For simple autonomous characters, define what they sense, what they want, how long a decision persists and what releases it. An attendant notices a blocked aisle, yields, waits for clearance and returns to work. Test with two blockers, an interruption during the turn and a missing path. Avoid an endless oscillation between goals.

## Integrate and test

Keep level, character, rendering, UI and sound on one agreed world scale, clock and event vocabulary. Record which code owns player state and how systems subscribe and detach. Build a thin working version before polishing subsystems. A course input replay, live keyboard session and scripted fly-through answer different questions.

Start a clean run, attempt an invalid action, recover, finish and restart twice. Check restored timers, camera, inputs, checkpoints, entities and subscriptions. Try a different path and pause during the most fragile transition. In a packaged build also check cold loading, offline assets where promised and reopening. Report observed difficulty separately from personal preference. If no first-time player tried the build, say so.
