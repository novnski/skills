# Measure a held point on a rigid receiver

Use the **same physical contact point** throughout a stable interval. A heel rolling onto a toe needs two intervals. For sliding or soft contacts, use the intended time-varying trajectory or a surface test. A fixed socket is inappropriate for changing contact geometry.

Place one marker at the actual pad or sole. Drive it with the deforming part or a verified attachment. Place an independent target at the intended seat on the prop or support. Point its local +Z along the outward normal. Set scene units. Sample after animation and IK. Do not parent both markers to the same controller just to force zero error. Check neighboring frames before and after the hold, including approach and release.

## Blender or Angelo

On a saved copy, prepare a small JSON plan. The numbers here illustrate a rigid test with a 3 mm slip budget, 5 mm seating budget and 2 mm gap budget. Set the actual budgets from physical clearances and camera scale before measuring.

```json
{"windows":[
  {"id":"index-pad","marker":"Pad","target":"Seat","start":4,"end":10,
   "maxSlipM":0.003,"maxOffsetM":0.005,"maxGapM":0.002}
]}
```

Set `DCC` to the Blender or Angelo application binary that accepts background arguments. The `angelo` typed client has a separate command interface.

```sh
"$DCC" -b --factory-startup --disable-autoexec --python-exit-code 2 grip.blend --python scripts/contact_track.py -- plan.json observations.json
```

The helper measures both evaluated origins in world space, projecting their difference onto the target's normalized X, Y and Z axes. Rotating or translating the receiver carries the measurement frame with it. Axes must remain orthogonal with positive handedness. Use a separate rigid marker frame for a scaled or mirrored mesh. Each row contains the inclusive integer frame, u, v and signed gap in metres.

- **Offset** is the planar distance to the intended seat. A steady but misplaced grip can fail this test.
- **Slip** is the greatest planar displacement from the first seat sample. A bad middle frame can fail even when the endpoints match.
- **Gap** is the signed normal distance with largest magnitude. Positive means separation. Negative means passage through the target plane, subject to the chosen normal. It does not prove whole-mesh intersection.

Use a new destination. Check exit 0 and the fresh passing report together. An over-budget run writes the failed report and exits nonzero. Missing markers, unsupported transforms or invalid data cannot establish a result. The tool restores the frame and does not save the scene. Verify scale, active constraints and bindings separately, especially when auto-run scripts are disabled.

For gameplay use the support after the simulation step and the rendered character separately. Compare the same frame in both. A displayed pose can lag the simulation. Check world position, facing and velocity at the frame of any ownership transfer. Measure live responsiveness from input independently of an offline contact analysis.
