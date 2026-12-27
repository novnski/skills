# Daylight, local lights and colored glass

## Pick the split before the bake

Follow a ray from the eye to a surface, then ask which parts of the path change. One useful arrangement for a fixed architectural scene follows.

| Contribution | Where to compute it | What changes it |
| --- | --- | --- |
| Direct sun | Evaluate at draw time. Cache depth from the sun for static casters. | Sun direction, caster geometry, cutouts and coverage. Add live occlusion for moving casters. |
| Direct sky | Store unoccluded paths to the sky per static texel or probe, weighted by the sky distribution. | Opening, sky, geometry or transmissive filter |
| Diffuse bounce | Trace at build time into separate linear maps and probes. | Source energy or color, openings, large reflectors, occluders, albedo or transforms |
| Diffuse on movers | Interpolate nearby irradiance probes. Add the appropriate live direct term. | Position, normal, probe validity, shadowing and room connectivity |
| Gloss and standing water | Evaluate for the current eye. Use local filtered captures or a mirrored view. | Eye, surface normal, reflecting plane, visible surroundings and moving objects |
| A carried lamp | Shadowed direct term, optional local bounce and scattering at runtime | Beam, receiver, occluders, medium and moving light pose |

A moving sun, operable facade or destroyed wall can invalidate the whole diffuse field. Use the host's dynamic GI when the changes are continuous. For a small number of discrete states, precompute complete matching variants and test the transition. A cheap local update can suffice for a small change if both sides pass in motion. State which indirect response is missing or delayed. A moving object's live shadow alone leaves its secondary illumination approximate.

## Build a reproducible static transport path

1. **Agree on space.** Export world units, axes, transforms, winding, openings and geometry IDs from the same scene that draws. Use simplified opaque geometry and linear diffuse reflectance for the first solve. Preserve thin partitions, reveals and light-blocking trim. Treat cutouts and transmission explicitly. Verify the silhouette from the sun and a point in the shade.
2. **Prepare receivers.** Allocate unique non-overlapping lightmap UVs, including repeated instances that receive different light. Match texel density to close views. Rasterize valid texel centers into chart, triangle ID, barycentrics, world position and geometric normal. Supersample partial edges. Reserve chart gutters, dilate valid values into unused texels and check minification at the coarsest shipped mip. Avoid averaging across islands or walls. See [lightmap UVs and probes](https://docs.godotengine.org/en/stable/tutorials/3d/global_illumination/using_lightmap_gi.html).
3. **Trace.** Build an acceleration structure over static triangles. Offset a ray toward the outgoing side using scene scale and precision. Reject self-hits without skipping a neighboring sheet. At a receiver, sample cosine-weighted directions. An immediate sky hit contributes direct sky. At a diffuse hit, test the sun with a shadow ray and accumulate the lit surface's reflected contribution. Continue to capture further scattering. Keep all paths that touch another surface in the indirect layer.
4. **Converge.** Start with sparse points and a low-sample crop. Compare two independent seeds in a shaded corner, under a narrow opening and across a chart boundary. Increase samples or improve sampling where variance remains. Raise the bounce cap separately and compare average energy. For tiny openings consider explicit light sampling with proper PDF weights. Do not add a second estimate of the same path unweighted. See [path tracing and sampling](https://pbr-book.org/4ed/Light_Transport_I_Surface_Reflection/A_Better_Path_Tracer).
5. **Store and reload.** Save linear HDR data with documented units, scale, map encoding, UV set and decoder. Preserve one raw crop for comparison against the uploaded texture. Pad and filter each layer independently. Compare the same points after loading the packaged build, including a join and a thin wall.
6. **Track dependencies.** Key the bake by geometry and chart revisions, transforms, bounce albedo, apertures, source settings, solver version, seed, samples and path depth. Track probe placement and encoding too. Rebuild the affected set when an input changes. For long jobs report completed tiles and elapsed time, persist restartable work and check the final manifest before loading it. Verify a changed aperture invalidates the old data.

For a scale reference, the [published Afterlight example](https://developers.openai.com/blog/building-afterlight-with-astra) used an offline C++ tracer at 768 samples per texel with up to five bounces in its first hall. Choose settings from observed error and the actual build budget. The small JavaScript solver below is intended for inspecting the math and checking reference points.

## Keep units explicit

The included solver returns **irradiance divided by π**, before receiver albedo. All triples are linear RGB in a common working space. For a Lambertian receiver with diffuse reflectance `rho`, use componentwise multiplication.

```text
directSun = sunNormalIrradiance * visibility * max(0, dot(N, toSun)) / pi
diffuse   = rho * (directSun + directSky + bounceEnabled * indirect)
```

An unoccluded uniform sky of radiance L gives directSky = L. At each diffuse bounce, sampling with density cos(θ)/π leaves the hit's diffuse reflectance as the throughput factor. The last hit can still see the sky. A finite depth cap discards longer paths. See the [Lambertian model](https://www.pbr-book.org/4ed/Reflection_Models/Diffuse_Reflection).

Apply receiver color once. If the engine expects raw irradiance, convert at that boundary. If the shader computes direct sun, omit the solver's diagnostic directSun from uploaded lighting. Keep the solar disc out of the sampled sky when using a separate directional sun. Use the renderer's energy split for diffuse and specular. Avoid a second ambient fill or multiplying every GI term by baked crevice darkness.

## Run a courtyard study

From the installed skill folder, run the example with Node.js. It prints six JSON records to standard output. It reads no project data and writes no files.

```sh
node scripts/courtyard.mjs
```

The scene has a vertical wall at x = 0 and green ground at y = 0. The roof is open. A slot in the wall admits sun from direction (−1, 1, 0). The back of the wall faces away from the sun. The [example geometry](../scripts/courtyard.mjs) uses analytic intersections. Each of the three points gets 16,384 sampled paths with up to two diffuse bounces.

| Where to look | Slot open | Slot closed |
| --- | --- | --- |
| Patch at (1.3, 0, 0) | Direct sun ≈ 2.251 per channel | Direct sun 0 |
| Ground at (0.4, 0, 0) | Direct sun 0 | Direct sun 0 |
| Inside wall at (0, 0.45, 0) | Direct sun 0, indirect green ≈ 0.1084 | Direct sun 0, indirect green ≈ 0.0177 |

The wall still receives some green from skylight reflected by the ground. To isolate causes, work in a scratch copy. Set sky to black to isolate sun paths. Change the ground to a neutral material to remove the tint. Set bounces to zero to retain direct sky and sun alone. For the actual runtime toggle, switch only the indirect term in the same loaded bake.

### Connect a host mesh

- Import `estimateDaylight` from `scripts/daylight.mjs`. Supply ordinary three-number arrays for world `point`, outward `normal`, direction `toSun`, nonnegative `sun` and either nonnegative `sky` or a function `sky(unitDirection)` returning radiance. Direction inputs are normalized. Choose one scene scale.
- Supply a synchronous, read-only `trace(origin, unitDirection)` returning the nearest positive hit as `{point, normal, albedo}` or `null` for escape to sky. Use an oriented geometric normal facing the incoming ray and diffuse RGB reflectance in [0,1]. The host owns correct intersections, cutouts and sidedness. A closed mesh hit from the inside deserves inspection before flipping normals.
- Defaults are 256 samples, two intervening diffuse hits, seed 1 and a normal offset of 0.00001 world units. Adjust the offset against the thinnest gap and coordinate precision. Use stable distinct 32-bit seeds per texel. Keep them fixed for comparisons. The solver handles opaque diffuse surfaces, an infinitely distant hard sun and a sky. It supplies no mesh loader, BVH, UV packing, refraction, glossy bounce or denoiser.
- For production throughput batch coherent work, reuse the BVH and move heavy integration to workers, native code or the host baker. Keep sampled reference points for comparing implementations. Never run an atlas solve inside the interactive frame loop.

## Give moving objects the right light

Place probes in navigable volume and at more than one height across steps, both sides of doors and tight recesses. Sample angular incident light and project it into the host's irradiance representation, such as low-order spherical harmonics with cosine convolution. The point helper above already integrates a hemisphere for a given normal. It cannot directly supply directional radiance samples for a probe. Keep direct terms consistent with the surface path.

Weight samples by cell, validity and visibility. Reject probes inside solids. If no valid neighbor remains, fall back to a known sample in the same room. Carry a pale object past the doorway and check for leakage and sudden changes. For a moving caster, compare shadow tests from static and dynamic light-space depth using the same receiver and bias. If either blocks an opaque light sample, that sample is blocked. Update old and new bounds. Check the moving contact and the spot it just vacated.

## Estimate a carried light's first bounce

1. Render a view from the lamp into depth, normal and diffuse color. Apply beam profile, range, incidence and occlusion once. Reconstruct hit positions from that view. An invalid depth or a back face supplies no emitter.
2. Treat selected lit patches as small diffuse sources. For a patch of area A with outgoing radiance L, a far-enough receiving point gets approximately `L × A × cosEmitter × cosReceiver × visibility / distance²` in irradiance. Clamp cosines at zero. Account for projected texel footprint and sampling probability. Use a finite area estimate near contact to avoid singular spikes.
3. Evaluate into a small local grid or a sparse set of receivers. Check the segment between patch and receiver against partitions in **every** connected area. The lamp depth image alone cannot establish that visibility. Reject history after a fast turn, invalid depth, room change or moving blocker. Remove residual light promptly when switched off.
4. Integrate faint scatter through the visible beam only up to scene depth, attenuated by shadow and transmittance. Preserve texture and joints behind the dust. Test a red target swapped for a neutral one, a white card just outside the cone, a solid partition, a fast sweep and lamp off. Label this as a local one-bounce approximation.

## Let a pattern affect the room

Use one authored transmission field for the visible glass, filtered bake paths and projected direct light. Register pane UVs, frame geometry, world transform and orientation once. Intersect the receiver-to-sun ray with the pane, reject occluded paths and sample the linear RGB transmission there. Keep the frame opaque. Compare one asymmetric mark on the pane, on a column and in the water. Edit the mark and rebuild the dependent bake. A separately aimed projection is an art-direction choice. Record the override and ensure the direct term is only counted once.
