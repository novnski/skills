# Evidence for a game change

## Record a route, then observe it

Write the expected checkpoints from the brief or a reviewed reference before capture. Record the starting save, spawn, input edges and ticks, seed, build, renderer, device, internal and displayed dimensions, camera and sampling window. Run the actual game. Observe named checkpoints through a separate path such as visible state, exported telemetry or a replay reader. Keep raw evidence and settings beside each trace. Never fill missing results from the plan.

Use the same inputs and settings for matched versions. If the states diverge, identify the first divergence and compare the rest by equivalent state where possible. Label any changed conditions. Record unscripted play separately. Preserve one complete run including failure, recovery and reset. A beautiful fly-through provides no evidence of input handling.

## Optional local comparison

From the installed package run `node scripts/trace.mjs plan.json run.json` with Node 18+. The commands read two JSON files and print a report. The following tiny example demonstrates the format. Its measurements are synthetic and too few to estimate performance.

`plan.json`

```json
{
  "route":"pier-1",
  "events":["start","blocked","landed","restart"],
  "timing":{"minFrames":4,"maxP95Ms":20,"maxFrameMs":34},
  "plants":[{"id":"right-heel","start":20,"end":22,"maxSlipM":0.015,"maxGapM":0.008}]
}
```

`run.json`

```json
{
  "route":"pier-1",
  "events":["start","blocked","landed","restart"],
  "frameMs":[16,15,18,16],
  "plants":{"right-heel":[[20,0.2,0.1,0],[21,0.204,0.1,-0.002],[22,0.207,0.1,0.001]]}
}
```

- Use the same route name and exact ordered checkpoint labels, including repeats. Supply only the chosen checkpoints in the recording. Missing, extra and reordered events differ. Keep the full log separately.
- Timing is optional. Include both `timing` and `frameMs` or omit both. Supply consecutive, positive frame intervals in milliseconds, without discarding spikes. Use a meaningful minimum count and window. Nearest-rank p50, p95 and p99 use sorted observations. The worst index is zero-based in the original sequence. The worst-frame limit catches a lone hitch that p95 can miss.
- Contacts are optional. Include `plants` in both files or neither. For each unique stable plant give every integer tick from start through end, inclusive. Each row is `[tick,u,v,signedGap]` in metres after the tick. Record one marked point in a rigid support's local tangent frame with the normal coordinate measured from the intended contact surface. Resolve parent scale and motion first. Keep the basis stable through the window. A positive gap is separation and a negative gap is penetration.
- Slip is the maximum planar distance from the first sample. Gap is the signed sample with largest absolute magnitude. Compare absolute gap with the limit. The example should pass with 7 mm drift. Change the middle u coordinate to 0.24 for a 40 mm slip even though the foot returns. Separate heel and toe windows for rolling contact. Use a different test for curved or deforming ground.

Exit 0 means the supplied checks passed. Exit 1 means a recorded mismatch. Exit 2 means invalid or insufficient input. A null report section means it was omitted. The helper checks no video, provenance, landing geometry, latency or claims about hardware. Pair it with actual trajectory, collision and visual evidence.

## Check the intended seat

The route script measures drift and signed gap only. A hand held at `[0.006, 0, 0]` m for ticks 1 through 3 shows zero slip and zero gap even though it misses the intended grip by 6 mm. A 5 mm placement budget must fail.

Center the support frame on the intended seat at each tick. Observe an independent marker on the hand or foot, then enforce `maxOffsetM` separately in the host against the largest `hypot(u,v)` over the inclusive window. Record the peak tick as well as slip and signed gap. Reject missing or non-finite observations. Require every applicable limit for acceptance. Keep this check separate from the strict `trace.mjs` plan, which rejects extra fields including `maxOffsetM`.

If `make-characters` is installed, its optional C++20 `scripts/contacts.hpp` supplies `creative::contacts::observe` and `measure`. Pass a rigid seat, a world-space marker and a window with first tick, last tick, maximum slip, maximum planar offset and maximum absolute gap in metres. Check for a result before reading `passed()`. Inspect the actual grab, interruption and release in the host too.

## Report the decision

For each changed setting list the baseline, candidate, delta, measured conditions and the frame or input that made the decision. Include the weakest transition. Keep technical pass/fail, subjective preference and independent judgments separate. If comparing approaches, hold everything else fixed, preserve first attempts and report revisions separately. Do not infer reviewer independence, human testing or production readiness from an automated run.

Identify the canonical playable entry by role, build revision, relative path, digest, engine, route and launch settings. Keep the replay, technical inspection, movie and alternate builds separate. Open the named entry again and verify the first player-controlled action. Do not pick the most recently modified file as the deliverable.
