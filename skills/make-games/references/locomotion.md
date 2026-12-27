# Movement that stays under control

## Establish the contract first

Inspect world axes, units, actual body and capsule dimensions, floor queries, stepping limits, gravity, pose hierarchy, camera and the engine's movement owner. Draw one tick from input through accepted motion, pose, contact and camera. Follow the host's update order.

- **In place.** Movement code accelerates and sweeps the capsule. Use actual support-relative velocity to drive direction, cadence and stride. A character pushing against a wall should stop running through it.
- **Root motion.** Extract the intended transform once, let collision constrain it and reconcile the mesh with the accepted displacement. Preserve vertical motion only in the states that own it. Prevent double movement, snapback and momentum loss on exit.
- **Mixed.** For a special move, define the exact window where authority changes, what happens on interruption and which velocity returns to the controller. Check pause, blocked movement and camera handoff inside the window.

Determine the authored speed from the travel between matching plants divided by elapsed seconds. Drive the blend from accepted travel relative to the support. Log this separately from requested input and absolute world speed. A stationary passenger on a lift should keep a standing pose. A blocked runner should decelerate even with the stick held forward.

For first-person timing use [support-relative footfalls](footfalls.md) after the host resolves a tick. For a visible hand or foot verify [absolute seating as well as slip](evidence.md#check-the-intended-seat).

## Keep traversal decisions in the game

Classify the obstacle from actual collision queries. Validate the approach, top, reachable contact points, landing area, slope, headroom and swept body clearance before committing. Reject a blocked or unreachable destination. Revalidate moving supports, store anchors in receiver coordinates and handle a disappearing platform. Hand back to the normal movement owner without adding root travel twice.

For a working rig that skates, loses a grip or changes limb length during a blend, use `make-characters` when installed. Otherwise map the two rest poses and chains, match gait phase and stride to accepted motion, then check each planted point in its supporting surface's coordinates from first contact through release. For a reference fit reserve a second view. In Unreal separate chain retargeting, pose adjustment and target-specific root warping. None replaces the game's clearance test.

## The short course

Start, accelerate, walk, run, sprint, brake, crouch, plant a 90° turn and reverse 180°. Try stairs, a slope, a low vault, a climb, a gap and an obstructed landing where supported. Straddle the actual clearance limit on either side. Repeat diagonally and at a standstill. Test a moving support, a low ceiling, loss of input and a camera obstruction. Keep a profile witness and a gameplay camera.

Log input-to-movement ticks, achieved versus requested displacement, maximum planted drift, signed floor gap, hand-to-target error, collision and landing outcomes, camera clipping and frame intervals. Compare matching routes at the same speed. Save both the successful and rejected case. Inspect the transition between clips, where a good loop most often fails.
