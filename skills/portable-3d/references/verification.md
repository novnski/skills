# Proving a portable change

## Set up a discriminating replay

Use a generic fixture with a moving asymmetric parent, a child pivot, an unrendered locator and an independently moving part. Put a child earlier in file order than its parent. Include an offset root, nonuniform scale, a sign-flipped rotation key, nonuniform cubic key times, and a step at an exact known instant. Pin the accepted output domain and error budget before comparing. Preserve the original asset and build profile.

| Question | Check | Failure often hidden by a single frame |
| --- | --- | --- |
| Can a new consumer use it alone? | Build and link the installed package in an empty project with the target compiler. Run native without an engine or network. | Implicit SDK, editor state or source-tree include |
| Are axes and identities correct? | Record source indices, hierarchy and local and placed world transforms. Verify a landmark by hand. | Host wrappers, swapped children, applying a parent twice |
| Is time reproducible? | Compare adjacent times around STEP, zero, end, negative loop, reverse seek and a repeated time from different histories. | Drift, stale components, duplicate cues and rounding at the boundary |
| Are consumers independent? | Hold a first pose while a second player samples another time. Drop the original asset. Reload and dispose. | Shared mutable scratch, stale instance, invalidated views |
| Is failure atomic? | Try inconsistent counts, a cycle, nonfinite input, reparented child and stale root. Test restored valid input immediately afterward. | A partial pose or a new reader stuck on corrupt state |
| Does the real host agree? | Apply locals and read actual nodes after parent propagation. Capture visible geometry at several times, normal and constrained sizes. | Correct arrays routed to the wrong object, invisible geometry, stale bounds |

Compare the source animation in an independent sampler as well as consumers sharing the library. Agreement between builds of the same algorithm can reproduce the same bug. Record maximum error by node, time and element, including the worst input, and an application-level error such as contact drift in metres. For rotations compare normalized quaternions via absolute dot or transformed axes, since q and −q represent the same pose. Keep angular and position tolerances independent.

## Capture and measure

1. Fix the input schedule, placement, camera, resolution, color transform, ambient state and backend. Start with simple unlit surfaces. Disable uncontrolled noise. Compare silhouette overlap, foreground location and color on the union of masks. Reject empty, all-background or unchanging captures. Inspect the actual images and a difficult transition at normal settings afterward.
2. Record sample cost separately from applying a pose, CPU frame submission, presented intervals, load time and GPU completion. Warm up, measure multiple batches, report counts, units, median, p95 and the slowest observed transition. Do not turn a preset timing target into a project requirement.
3. Measure process resident memory separately from allocator counters, managed heap, Wasm memory capacity and GPU allocations. Report what the tool actually measured and any transient growth during load, replacement or teardown. A flat process peak alone cannot rule out a small leak.
4. Where available compare an asset exported by the real authoring tool after the generic fixture passes. Exercise the user's first action and the trip back. Re-run the original host and authoring tests. Keep old and new paths switchable until operation-specific parity is demonstrated.

## Report only the tested surface

A successful C++ build establishes the named compiler and platform. A numeric Wasm run under Node exercises a different path from a browser loading the actual module. A headless dummy renderer can check scene transforms but cannot establish image quality. A software renderer does not predict device performance. For a new engine require an actual binding, data import, visible comparison and lifecycle test. Until then describe the proposed integration and its gaps.

Keep one compact comparison record with source digest, compiler and flags, adapter and host versions, sample times, observed errors, capture paths, measurements, original checks and unresolved cases. Preserve negative results and identify the last deployable version if a change regresses a required behavior.
