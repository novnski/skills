# Gait and planted contact

Measure cycle travel between matching plants of the same foot and divide by cycle duration to get the capture speed. A 1.4 m cycle over 0.8 s implies 1.75 m/s. Start near the authored speed. Match compatible phases between walks and runs, then vary stride and cadence within plausible ranges. Select a different clip for a large speed change. Keep a continuous phase through style or outfit changes. Separate posture, arm swing, lean and perceived weight from acceleration and stopping distance.

## Fit the steps to the terrain

1. Match rest and retarget poses, left/right chains, pelvis height, root travel, foot pivots, hand orientation and twist distribution. Compare the original and target from profile and rear at the same normalized phase. Recheck shorter legs, a taller body and restrictive clothing.
2. Tag plant windows from the performance. At heel strike remember the contact in the receiver's local coordinates. Project the target through the moving support each tick. Blend pelvis adjustment and leg IK within reach. Shift the active point for heel-to-toe roll, release at toe-off and avoid locking a swing foot. Use a separate stable window for each pivot.
3. For a ledge, find a valid face and top, approach angle, room for both hands, swept body clearance, headroom, reachable landing, slope and support stability. Reject before committing if any required query fails. Revalidate moving targets. Use local hand anchors and bounded alignment, then hand back to normal movement on a supported landing. Define a recovery for obstruction or disappearing support.
4. In Unreal, use [IK Rig and IK Retargeter](https://dev.epicgames.com/documentation/en-us/unreal-engine/ik-rig-animation-retargeting-in-unreal-engine) for chains and base-pose differences. [Pose Warping](https://dev.epicgames.com/documentation/en-us/unreal-engine/pose-warping-in-unreal-engine) can adapt orientation, stride or slope where configured. For traversal set a validated named target and a bounded root-motion montage window with [Motion Warping](https://dev.epicgames.com/documentation/en-us/unreal-engine/motion-warping-in-unreal-engine). Check actual root motion and plug-in support. Warping cannot validate occupancy.

## Compare at the same phase

Film a profile and a low three-quarter view of one complete loop, a stop on each foot, a 90° turn and a reversal. Mark first contact, full load, toe-off and the next plant on each side. Overlay the source and fitted skeletons aligned at the pelvis for pose comparison. Use a stationary camera and the moving support's own frame for drift. Recentring each frame would hide root errors.

Compare the worst tangential drift and signed gap by foot and phase. Check the contact immediately before and after each transition at normal speed. Repeat on a step and a translating or rotating surface if the shot needs it. For a playable route also test actual control, collision and rejected moves with `make-games` when available.

## Diagnose a slide by the first bad sample

- **Both feet drift on the source loop.** Check travel per cycle, scene units and whether the root was removed. Compare against distance actually traversed, not requested velocity. Test a full stop against a wall.
- **Only the retargeted side slips.** Check scale, chain axes and neutral pose, toe pivot, pelvis offset and ground height. Compare the same event times, including the load-bearing phase. A probe measured from a foot bone can move legitimately as the heel rises.
- **A transition pops.** Compare phase, plant weights, root orientation and remaining velocities immediately before and after the switch. Check rapid reversal, interruption and recovery. Do not carry a stale plant target across teleport, loss of support or respawn.
- **The moving platform carries the foot correctly but the step counter fires.** Measure travel relative to the platform. Separate transport from self-propelled gait and synchronize footsteps to accepted contact.
- **An offline clip works but the level fails.** Check simulation order and camera interpolation. Log input, accepted capsule transform, pose, post-IK contacts and displayed result at the same tick. Test a live approach in addition to the deterministic clip.

> Walk, brake, turn and climb one low step, then reject a higher one. Keep the controller speed fixed and retain the same side camera through the seam. Compare foot slip and input-to-motion latency across two body heights. Show what fails if the support moves.
