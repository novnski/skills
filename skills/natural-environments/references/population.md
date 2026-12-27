# Reproducible population

## Establish the scene contract

An environment generator is useful when a repeatable distribution, coverage or multiple variations are required. Start with a seed, area, season, camera envelope, terrain resolution and mask revisions. Fix the paths and clearances the audience will use. Keep landmark edits as overrides keyed to stable features.

The pinned [Infinigen environment](https://github.com/princeton-vl/infinigen/blob/3a33ea7191a9cece395eb572ee6136643b3c2a80/pyproject.toml) specifies Python 3.11 and bpy 4.2 for its Python package. Its [installation routes](https://github.com/princeton-vl/infinigen/blob/3a33ea7191a9cece395eb572ee6136643b3c2a80/docs/source/Installation.md) distinguish that package from running scripts in Blender. Its platform matrix lists CPU terrain on Apple silicon and CUDA terrain on Linux. The full-scene export guide specifies USDC and warns about animated content. Keep the pinned generator dependencies out of a newer host's Python. A user who wants the look of a forest may only need the native procedure below.

## Build in either host

1. **Layout.** Save a cheap terrain and path network. Make distances meaningful in metres. Preserve water flow, exposed ridges and the route at eye height. Check a reverse camera before committing to framing.
2. **Eligibility.** Generate named fields for slope, altitude, water proximity, shade, soil and forbidden zones. Compose a weight per species. For a reed bed, restrict to a shore band, remove steep banks and subtract paths. Inspect the weight alone. Clamp invalid values. Use surface area when sampling triangles so remeshing does not concentrate plants.
3. **Distribution.** In Geometry Nodes use point distribution with a minimum spacing appropriate to mature size. Feed selection separately from density. Pick instances from a collection with a stable index and world-space seed. Align roots to support, limit tilt for upright species, and separate height variation from wind. Use a different seed per layer derived from stable cell coordinates. A neighboring edit must not reshuffle the entire landscape.
4. **Edges.** Generate a halo at least as large as the widest exclusion radius. Resolve shared candidates with deterministic priority and keep each stem in one owning cell. Trim after spacing. Check gaps, doubles and suspended roots at the boundary.
5. **Detail.** Use near, middle and far groups driven by projected coverage. The [scatter implementation](https://github.com/princeton-vl/infinigen/blob/3a33ea7191a9cece395eb572ee6136643b3c2a80/src/infinigen/core/placement/instance_scatter.py) separates visibility, distance and selection. Include shadows and reflections. A single-camera procedural bake can fail on the return path. Add hysteresis for moving views.
6. **Inside.** For rooms solve containment, support, access and relationship constraints before decoration. Reserve doors, opening sweeps and reachable paths. Keep a list of rejected placements with reasons. A valid arrangement still needs a natural distribution of everyday activity.

## External generator handoff

Use the [coarse, population, fine terrain and render stages](https://github.com/princeton-vl/infinigen/blob/3a33ea7191a9cece395eb572ee6136643b3c2a80/docs/source/HelloWorld.md) as separate checkpoints. Preserve seed, configuration sequence, environment revision and the matching input directory for each stage. On failure return to the first divergent intermediate. Render annotations with the same pose and lens as the beauty image when required. Verify pixel registration at occlusion edges.

For interchange inspect the [exporter's documented formats](https://github.com/princeton-vl/infinigen/blob/3a33ea7191a9cece395eb572ee6136643b3c2a80/docs/source/ExportingToExternalFileFormats.md). Preserve the native generator master. Realize only the instances needed for delivery, bake unsupported shaders to named channels and compare a representative patch after import. Confirm normals, UV space, instance count and memory before expanding. In Blender or Angelo compare a fresh seed, a rebuild with the same seed, and a neighboring cell with one local change. Save the smallest reproducible mismatch.
