---
name: make-animation
description: "Create, direct, edit or review animation for interfaces, games, drawn work, stop motion, 3D scenes, motion graphics, code-rendered films and documentary explainers. Use for first-person films, staging, camera, timing, playback and finding single-frame flashes or flicker. For retargeting or grip contacts on a rig use character-motion. For a visual phenomenon use an effects workflow."
license: MIT
metadata:
  author: novnski
  version: "0.15.3"
---

# Make Animation

Define what changes, who notices, the clock and the ending. Respect supplied direction, format, accessibility and host behavior. A focused repair stays within its shot or state. For a review give timecoded or state-specific findings and change source only when asked.

A standalone piece fills its frame or viewport with the artwork. Keep host chrome, player controls, explanatory labels and diagnostics outside the picture unless they are intrinsic to the requested subject. An existing app or website that the user asks to animate remains the subject. Preserve its contract.

## Choose the next decision

When supporting another lead, use the existing direction and open only the guide for the unresolved motion problem. Keep one clock, coordinate system, camera relationship and color interpretation. Read shared craft material once. Use `references/core.md` for general staging and timing decisions.

- Input, scroll, transitions, native or game behavior and interruption use `references/interactive.md`. For browser implementation see `references/production-web.md`. For filmed references, poster handoffs, seeking and frame sequences use `references/web-media.md`.
- Pose language, exposures, drawing, vector, puppet, stop motion or 2.5D use `references/drawn.md`. Preserve editable layers and distinguish physical capture from imitation.
- A 3D scene or engine clip uses `references/spatial.md`. For Blender, Angelo and MoonRay handoffs read `references/production-3d.md`. Check contact, pivots, camera and playback in the target.
- For moving clothing, flags and sails, use `cloth-dynamics` if installed. For surfaces that all look plastic use `material-realism` if available. Recheck folds, attached marks and reflections under the shot's actual movement and light.
- When the camera reveals a landscape or shoreline, use `natural-environments` if installed. Preview the move once without the hero. Check that near and distant ridges separate, banks meet the water and wind and wakes agree with the action.
- Motion graphics, kinetic type, filmed demos, data and video edits use `references/editorial.md`. Preserve readable labels and correct values between states.
- For a named motion style, translate it into movement and a rejection test with `references/motion-styles.md`. Keep the chosen style when it is specified.
- For a code-rendered film, first-person take or reusable documentary shot use `references/film-production.md`. Check the gaze, support and sound against one clock. Rehearse weight transfers at the final cadence.

## Direct original work

For a substantial 3D sequence from a single brief, study real motion and make reversible creative calls within the given direction. Time a demanding final frame and budget for the full render, encode and playback. Get a low-cost cut working end to end. Spend most of the creative time comparing, correcting and replaying.

For a substantial new standalone work, use `references/production.md` and the relevant `references/production-2d.md` or `references/production-3d.md` before detailed asset work. Test distinct rough actions. For open expressive work use `references/spectacle.md` to choose an unfamiliar causal turn. An exhibition-scale piece needs its moving concept checkpoint before expensive rendering. Let the material and emotion suggest the subject.

For an **open 2D showcase**, compare at least three short bare moving studies of the same decisive beat. Vary construction, perspective, rhythm and motion language. If figure scale, staging and construction stay the same behind new effects, rebuild the alternatives. Preserve and anonymize the clips. Follow `references/style-selection.md` and stop before full treatment for the separate blind review. Use only authorized independent reviewers with saved ballots. If unavailable, hand off the studies as pending. Allow every option to fail. Keep an explicit style or narrow repair intact.

## Resolve specific problems

Use `references/physical-craft.md` for anatomy, weight, momentum and contact, `references/particles-fields.md` for fields, fluids and trails, `references/light-materials.md` for texture, light and shading, `references/cinematography.md` for lens, camera, sound and rhythm, or `references/environments.md` for scenery and spatial continuity.

Use the relevant installed specialist for a specific boundary. `make-characters` owns a deforming asset and `character-motion` a performance transferred onto its rig. Keep shot timing and the final edit here. `better-design` owns the interface, `make-vfx` the effect, `sprite-scenes` batching, `interactive-3d` camera input, `data-graphics` data integrity and `make-sound` the audible response. Keep the event and its sound synchronized.

Check uncertain movement before rendering with `references/continuity.md` and `scripts/path_check.py`. For rough pose review use `scripts/blocking_pass.py` as described in the 3D production guide.

## Deliver and verify

Treat the first complete 3D cut as a draft. Watch once for the performance, then follow a background feature across adjacent frames. Compare native-size crops with the reference. Repair the most distracting mismatch. If a planted object still slides after timing changes, revisit its constraints or rebuild the contact. When authorized and available, give a fresh reviewer the cut and intended effect without suggesting the fault. Otherwise review again yourself and say so. Take another pass through the entire cut after critique. Check the decoded master for defects that first appear at full resolution.

Choose the host's tools or the requested software. For alternatives see `references/platforms.md`. Check actual versions and consult `references/sources.md` when research is needed. Honor dimensions, rational frame rate, duration, codec, container, color, alpha, sound and editable handoff. For a new film or sequence read `references/export.md`. Use `scripts/export_sequence.py` for supported sequence encodes and `scripts/cut_check.py` to compare with an approved edit.

Follow `references/verification.md`. Watch the decoded result or operate the final interaction, inspect intermediate states and the ending, correct the weakest concrete issue and repeat the affected journey. For an elusive pop use `scripts/inspect_motion.py` with `--scan` to find candidate intervals, then `--frame` and `--crop` for native pixels. State any stand-ins and unverified conditions.

## Optional speech rehearsal

For a browser talking character see [TalkingHead](https://github.com/met4citizen/TalkingHead). Check `npm view @met4citizen/talkinghead@1.8.2 dependencies` first. Its Three ^0.186 dependency favors a separate WebGL preview when production uses a different revision. Install that scoped version with the preview's package manager. Import the named TalkingHead class, supply a visible container and use showAvatar with a permitted local GLB carrying the expected visemes. After a user gesture, use speakAudio with an authorized AudioBuffer and the documented timing fields. Check a lip closure, silence, interrupt and resume against the source waveform. Keep external speech services off unless requested. A clip on an existing face rig can use its own morph curves instead.
