---
name: character-motion
description: "Create, retarget or troubleshoot skeletal performances on an existing rig. Use for video-to-rig fitting, gait and locomotion clips, animation blending, planted turns, foot sliding, hand IK, finger layers, grip, prop transfer or traversal contacts. Use a character authoring workflow for skinning and a game workflow for controller rules."
license: MIT
metadata:
  author: novnski
  version: "0.2.1"
---

# Character Motion

Identify the action, what supports the body, when weight transfers and who controls the root or prop at each moment. Keep the existing rig, approved timing and collision authority unless the observed defect requires changing them. For review only, report the joint, frame, receiver and earliest mismatch.

## Isolate the failure

1. Compare the source clip, a manually posed target, the retargeted action and the playing destination. A collapsing sleeve under a manual bend points to the bind. Correct motion in isolation but failure under input points to update order, movement authority or collision.
2. Record units, handedness, axes, rest and retarget poses, clip rate, sample range, root delta, prop origin and intended contact intervals. Pick a profile witness, the actual camera and an unused angle. Keep the same event clock across layers.
3. For reference motion, uncertain depth, chain mapping and baking read `references/retarget.md`. For speed matching, foot plants, turns, stairs and traversal read `references/gait.md`. For hand shape, prop interaction and release read `references/hands.md`.
4. For error in the receiver's coordinates read `references/measure.md`. The optional `scripts/contact_track.py` samples marked anchors over whole contact windows in Blender or Angelo. Use the target's own live observations for gameplay.

For a text-driven motion source such as Kimodo, use the constraint and import procedure in `references/retarget.md`. Inspect the converted rig in the target Blender or Angelo build before retiming.

## Inspect the transition

Inspect approach, first support, peak load, release and recovery at normal speed and frame by frame. Recheck short and tall body proportions or a changed prop where reuse is intended. Preserve a deliberate stylized cadence, but verify what holds the body up on each exposure. Inspect the loop seam and interrupt a blend before it settles. Capture both a working case and a rejected reach or landing.

Deliver the motion, rig mapping, event times and edits, source and destination evidence, measured worst frame and unresolved defects. A fitted view alone cannot establish depth. A playable controller needs independent input, collision and recovery checks. A delivered shot needs review through the final camera and edit.

> Adapt the supplied walk to the shorter keeper without changing the host's speed. Turn on a sloping pier, reach for a moving rail and release early. Show the heel and thumb error at the worst frame, include the rejected reach and replay the export from a second angle.

## Optional avatar runtime

[VerseEngine three-avatar](https://github.com/VerseEngine/three-avatar) provides an avatar controller. Inspect `npm view @verseengine/three-avatar@1.0.2 dependencies`. This release depends on Three ^0.153.0 and VRM 2. Keep it in a compatible legacy app or a scratch project with `npm install --save-exact @verseengine/three-avatar@1.0.2 three@0.153.0 @pixiv/three-vrm@2.0.1`. The broad VRM 2 range also admits 2.1.3, which expects Three ^0.164.1. Verify a single version with `npm ls three`. Import preLoadAnimationData and createAvatar from the scoped package. Supply a licensed idle and walk clip map, await preload, pass the avatar bytes, renderer, first-person flag, container and collision options to createAvatar as documented. Attach avatar.object3D and call avatar.tick once per frame in seconds. Check scale, floor contact and the transition to idle. Avoid downgrading a newer host. Retarget the clips onto the existing rig instead.
