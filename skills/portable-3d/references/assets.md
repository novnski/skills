# Asset identity, coordinates and live edits

## Separate the authoring file, interchange and runtime

Keep the editable source, compatible GLB, derivation recipe and original tests. Treat an engine import as a derived representation. Pin the input revision and checksum with any normalized sidecar. Review the [glTF 2.0 specification](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html) for the features actually used. A parser and a visual importer can support different subsets.

1. Inventory scenes, parent links, transforms, primitive attributes, skins, animations, optional extensions, empty anchors and resources. Validate before dereferencing offsets or allocating buffers. Resolve external resources only under the application's path, origin and size policy. Inspect unsupported required extensions. Never let a missing animation path silently become a static “success”.
2. Keep source node indices stable **within the exact asset revision**. Separate index, semantic ID, display name and host handle. An importer can add wrappers, merge nodes, turn indices into bones, omit empties or sanitize names. Construct a table from importer metadata or explicit export IDs. If names are the only mapping, verify uniqueness, parents, expected pose and a separate landmark. An unresolvable required node is a failed binding.
3. Store authoring units, reference frame, expected forward axis, pivot, revision, supported clip list, sockets and proxy relationships. A compact sidecar can carry an integer schema version, source digest, length units, node tags and event tracks. Keep visual assets usable without the sidecar when possible. Refuse incompatible major versions and unknown required features. Preserve unknown optional fields on an editor round trip.
4. Validate decoded data as a whole before publication. Check affine and finite values, unique writers per channel, parent ranges and cycles, monotonic key times, counts and strides. Reject unsupported sparse or compressed inputs unless the adapter actually decodes them. An animation sampler expects decoded numbers in accessor order. Binary packing, quantization and endianness belong to the loader.

## One transform convention

The sample uses right-handed metres, +Y up, radians, camera looking down −Z, XYZW unit quaternions and column vectors. Specify an asset's own front and a socket's local axis separately. A light, a face and a camera may have different forward directions. Matrices are column-major, with translation at 12, 13, 14. Local = T × R × S. World = parentWorld × local. Apply local results once to bound nodes. Apply an outer placement only when asking for a positioned instance's world landmark.

When moving between source and destination bases use `M_target = B × M_source × inverse(B)`. Convert positions, normals, tangents, winding under reflection, angular directions and bind transforms consistently. Translation units change once. A transposed layout can appear correct for identity poses. Test an off-axis light or marker on a child of a rotated, nonuniformly scaled parent. A world transform can contain shear even when its source locals are pure TRS. Preserve the matrix where decomposing it would lose information. Reject an unsupported matrix-only node, or adapt it explicitly before packing the sample API.

For a skinned mesh map each joint index through the asset's skin table to a source node, then to the actual skeleton bone. In a common mesh-local convention the skin matrix is `inverse(meshWorld) × jointWorld × inverseBind`. Confirm what the importer already applies. Compare a bent elbow and its mesh vertex against a known rest pose. If a host exposes a pose relative to its skeleton, include the skeleton placement exactly once. The included evaluator does not perform this skinning step.

## One owner of motion

- **Absolute preview.** Supply a time and calculate an idempotent pose. Scrub backward without sending live audio, physics or interaction events. Rebuild untargeted components from authored rest on a clip change. A looping interval is half-open. Hold endpoints deliberately for nonlooping playback.
- **Fixed-step simulation.** Advance an explicit integer tick using input snapshots and the host's previous query results. Define an overload and catch-up policy. Interpolate only for presentation. For a seek restore a snapshot and replay the same inputs, or reset from a known state. Sampling a pose at a future instant cannot restore cloth or wetness history.
- **Live interactions.** The core can request an action with a stable instance and occurrence ID. The host validates ownership and applies the actual change once. Distinguish request, grant, denial, cancellation, expiry and release. If seeking skips several markers, specify which should fire. Pause and resume must not manufacture a second contact. Keep sound and particles consumers of the event.
- **Root ownership.** Either the host consumes a requested root delta through its controller and returns actual displacement, or the clip drives the root for an explicitly authored segment. Do not apply the same travel through the parent and child. Reset interpolation after teleporting or changing support.

## Reimport without losing a working instance

Prepare the new asset and mappings away from live readers. Match semantic IDs explicitly across revisions. Verify the root owner and every parent before touching any target. Assign only after the whole pose is ready on the thread that owns the scene. Use a generation counter to discard stale async work. If a socket vanishes or the edited rig fails, keep the previous working instance and explain the mismatch.

Store undoable source edits independently of transient renderer state. Test one renamed visible part, an unchanged semantic tag, a duplicate tag, a removed socket, an old pending request and an undo. Apply the same camera and time before and after reimport. Release old handles only after the last player, request and renderer resource has let go.
