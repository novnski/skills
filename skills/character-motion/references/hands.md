# A hand that takes and releases a load

## Choose the owner of each motion

| Situation | Retain | Adapt and verify |
| --- | --- | --- |
| Approved reach, new grip | Body, arm IK and wrist target | Layer only finger chains. Add optional wrist rotation once. Check that the forearm and root did not move. |
| Authored two-hand performance | Shared clock, reference object path, relative hand timing and scale keys | Fit the interaction root to the scene. Rebuild the wrist and finger targets on the destination. |
| Live prop or moving rail | Physics or animation authoritative for each interval | Define contact events, transfer ownership once, cancel on interruption and restore a valid state on release. |

Use a permitted clip or author an original grip. Establish one object-local contact frame for the palm and a distinct contact target for each important pad. Verify scale with the actual grip diameter, contact normal, origin and thumb opposition. Hold the prop at the real camera distance. Inspect the underside from a diagnostic camera. Keep contact planning separate from shading and cloth.

## Stage the action

1. **Approach.** Let the shoulder, elbow and forearm orient the palm. Keep fingers clear until the hand reaches the object. Vary pre-shape by object size. Test a miss and an interrupted reach.
2. **Catch and close.** Establish the first contact and close the remaining digits around the handle. Check the thumb web and fingertips for crossing the far wall. A stylus can leave the page while the hand stays closed. Measure nib contact and grip as separate windows.
3. **Load.** Transfer weight through wrist, elbow and stance. Preserve local compression keys or a corrective shape when the rig supports them. At attachment record the object's local transform as inverse(handWorld) × propWorld. Reapply the same offset after the switch. Both hands follow one object, never two competing parents.
4. **Slip or adjust.** If intentional, move the target along the receiver or split the hold into stable intervals. For a deforming rope follow the correct local section. Do not report that motion as accidental sliding.
5. **Release.** End the constraint once. Preserve the final world pose and an appropriate linear and angular velocity when returning to physics. Open fingers in time for separation. Check the previous, switching and following frames and one repeated or canceled interaction. Verify that no stale attachment survives a reset.

## Optional Handcraft route

The upstream [Handcraft library](https://github.com/kevintngo/handcraft) describes sided 60 fps tracks. Verify the chosen release and [notices](https://github.com/kevintngo/handcraft/blob/main/NOTICE). Inspect the [joint masks](https://github.com/kevintngo/handcraft/blob/main/library/bindings.json), [event windows](https://github.com/kevintngo/handcraft/blob/main/library/catalog.json) and [prop dimensions](https://github.com/kevintngo/handcraft/blob/main/library/objects.json). Match millimetres to scene units. Suffixes indicate side, but joint axes still need inspection.

Inspect the host's existing motion library before adding another copy. Some Angelo builds include a local Handcraft bank. Check its rate, clip IDs, side tracks, recorded source revision and contact windows against the selected upstream release. Finger tracks alone cannot supply a full synchronized prop performance. The published bindings use local xyzw quaternions and metres, while the catalog gives canonical wrist-frame positions in millimetres. Map the thumb base and palm normal per side before transferring a left-hand pose.

**Example timing.** In the published `Line` finger layer the index pad's zero-based inclusive contact runs from frame 60 to 111 at 60 fps. With no trim or retiming, that is 1.00 to 1.85 seconds. At 24 fps the integer samples inside that interval are 24 through 44 inclusive. Add the destination start frame. Retain subframe event times when supported and inspect the neighboring samples on both sides. For a trim or speed change, subtract the source trim time and divide the remaining seconds by playback speed before converting. Loop duration and last sample time differ when endpoints are duplicated.

- In Blender import a [full interaction](https://github.com/kevintngo/handcraft/blob/main/library/interactions.md) at its source rate before resampling. Retain the reference object or use its transforms as targets. Also check the interaction-specific markers when they differ from those of the finger layer. A baked response does not implement live physical coupling.
- In the [Unreal 5.9 package](https://github.com/kevintngo/handcraft/blob/main/unreal/README.md), full interactions use the supplied skeleton. For an existing arm use the body pose as the base, optional wrist layer at the mapped hand and a per-bone blend at each finger base including descendants. Align clocks and retarget unfamiliar chains before fitting arm IK. Verify a terminal finger's compression axis when transferring scale keys.
- Inspect both sides, a narrow and a thick handle, first-person near clipping, the peak loaded wrist and finger pads, the release event and another attempt. Report the worst error by pad, frame and prop size. Verify actual collision before describing an attachment as successful.

> Keep the arm IK, fit only the fingers to a moving trolley handle and test 32 and 48 mm diameters. Show the thumb and index pad from below during closure. Release early on the return trip. Give me the largest drift, the release-frame jump and the state after a fresh attempt.

## If Angelo already supplies the motion bank

1. Inspect a copy with `angelo --file rig.blend --no-daemon tools`. Check the local action schemas for `hand_motion_catalog` and `hand_motion_apply` via `angelo_agent_capabilities`. Confirm the selected clip, available sides and scene clock. A listed clip alone does not show that the rig can play it.
2. Locate the named armature with `angelo_inspect_scene`. Confirm the hand and thumb deform chains, palm direction and active action. In a background batch, inspect the scene and read that armature with `angelo_scene_object` immediately before `angelo_scene_program`. Bind the observed target in the same worker. Handles and revisions from a separate process can be stale. Stop on an ambiguous name or a changed document.
3. Write a **new** file. On builds supporting these options, try `NLA_LAYER` on one side with `include_wrist` and `clear_existing` false. Set the hand bone, thumb base and palm normal from this rig. Inspect the inner operation result for the target, affected joint count, scene rate, strip bounds, masked channels, clamping and any settling step. A heavily clamped joint warrants a side view and a check of its rest axes.
4. Reopen the output independently. Compare the evaluated pads and wrist through the full strip. With the 60 fps example above and a start at frame 1, inspect 60, 61, 112 and 113 around the index interval. Check whether the last pose actually releases. If the prop and contact samples are absent, report finger transfer only.
5. Replay with the layer enabled, muted, then restored, each time from the same verified base pose. Compare the evaluated mesh at the same loaded frame. Muting the only strip in the middle of a grip can leave unkeyed joints at their last values. If the result seems unchanged, check the initial matrices or use a freshly reopened base before diagnosing a missing layer.
