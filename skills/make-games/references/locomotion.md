# Movement that stays under control

## Establish the contract first

Inspect world axes, units, actual body and capsule dimensions, floor queries, stepping limits, gravity, pose hierarchy, camera and the engine's movement owner. Draw one tick from input through accepted motion, pose, contact and camera. Follow the host's update order.

- **In place.** Movement code accelerates and sweeps the capsule. Use actual support-relative velocity to drive direction, cadence and stride. A character pushing against a wall should stop running through it.
- **Root motion.** Extract the intended transform once, let collision constrain it and reconcile the mesh with the accepted displacement. Preserve vertical motion only in the states that own it. Prevent double movement, snapback and momentum loss on exit.
- **Mixed.** For a special move, define the exact window where authority changes, what happens on interruption and which velocity returns to the controller. Check pause, blocked movement and camera handoff inside the window.

Measure cycle travel between matching plants of the same foot and divide by cycle duration to get the capture speed. A 1.4 m cycle over 0.8 s implies 1.75 m/s. Start near the authored speed. Match compatible phases between walks and runs, then vary stride and cadence within plausible ranges. Select a different clip for a large speed change. Keep a continuous phase through style or outfit changes. Separate posture, arm swing, lean and perceived weight from acceleration and stopping distance.

## Use reference motion as evidence

Begin with one permitted existing clip. For a new reference use an original character or authorized performer, visible feet and hands, a marked floor, known rate, clean side and front views plus a held-back view if available. Match the same performance and timestamps. Two independently generated runs can disagree even when described identically. Mark occlusion and uncertain depth. Track pelvis travel, joint arcs, foot strikes, toe-off, leading gaze and contact beats. Solve a consistent skeleton, correct anatomy and ground it in 3D. Compare a withheld view and a moving camera. A fitting-view silhouette can hide severe errors. Once a view guided corrections, it is no longer independent.

If [Motion Lab](https://patch.gg/blendi/motion-lab) is already available and reviewed, check the motion and asset notices first. Use its documented `node export.cjs list` to identify an available library, then `node export.cjs game <name> <fresh-directory>` with real arguments. Inspect the GLB in Blender or Angelo, isolate one action, check units, axes, samples and travel, then bake one clip for the destination. Compare with a stock clip at matching speed. A live video generator is unnecessary.

For a compatible Three.js host, [Stride](https://patch.gg/jakey/stride) illustrates a fitted controller. Check its actual revision and notices. Use a loaded skeleton, explicit mapping for unusual bones and a single visible avatar. Its documented convention uses metres, seconds and Y up. Attach once with `attachStride`, provide solids or floor queries, update once per tick, and dispose on removal. Choose built-in **or** host-owned input and camera. Persist handling and style settings for replay. Confirm who handles large falls, voids and moving platforms. Transfer the technique into another engine using that engine's native movement system.

## Retarget and make contact

1. Match rest and retarget poses, left/right chains, pelvis height, root travel, foot pivots, hand orientation and twist distribution. Compare the original and target from profile and rear at the same normalized phase. Recheck shorter legs, a taller body and restrictive clothing.
2. Tag plant windows from the performance. At heel strike remember the contact in the receiver's local coordinates. Project the target through the moving support each tick. Blend pelvis adjustment and leg IK within reach. Shift the active point for heel-to-toe roll, release at toe-off and avoid locking a swing foot. Use a separate stable window for each pivot.
3. For a ledge, find a valid face and top, approach angle, room for both hands, swept body clearance, headroom, reachable landing, slope and support stability. Reject before committing if any required query fails. Revalidate moving targets. Use local hand anchors and bounded alignment, then hand back to normal movement on a supported landing. Define a recovery for obstruction or disappearing support.
4. In Unreal, use [IK Rig and IK Retargeter](https://dev.epicgames.com/documentation/en-us/unreal-engine/ik-rig-animation-retargeting-in-unreal-engine) for chains and base-pose differences. [Pose Warping](https://dev.epicgames.com/documentation/en-us/unreal-engine/pose-warping-in-unreal-engine) can adapt orientation, stride or slope where configured. For traversal set a validated named target and a bounded root-motion montage window with [Motion Warping](https://dev.epicgames.com/documentation/en-us/unreal-engine/motion-warping-in-unreal-engine). Check actual root motion and plug-in support. Warping cannot validate occupancy.

## The short course

Start, accelerate, walk, run, sprint, brake, crouch, plant a 90° turn and reverse 180°. Try stairs, a slope, a low vault, a climb, a gap and an obstructed landing where supported. Straddle the actual clearance limit on either side. Repeat diagonally and at a standstill. Test a moving support, a low ceiling, loss of input and a camera obstruction. Keep a profile witness and a gameplay camera.

Log input-to-movement ticks, achieved versus requested displacement, maximum planted drift, signed floor gap, hand-to-target error, collision and landing outcomes, camera clipping and frame intervals. Compare matching routes at the same speed. Save both the successful and rejected case. Inspect the transition between clips, where a good loop most often fails.
