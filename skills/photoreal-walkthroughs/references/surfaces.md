# Close views, water and material history

## Build the closest view first

Pick one joint the visitor can approach, one large uninterrupted surface and one reflected landmark. Match dimensions against a real object such as a hinge, drain cover or tread. Inspect the seam from above, at eye level and in silhouette. A good wide view can conceal a paper-thin reveal, floating screw or stain painted across empty space.

| Scale | Give it to | Check in motion |
| --- | --- | --- |
| Structure, deep damage, lips and raised seams | Geometry with real thickness, returns, bevels and supported edges | Silhouette, contact, occlusion and shadow when seen along the wall |
| Repeating construction | World-scaled courses or local coordinates tied to the building, stable piece IDs, trim and corner pieces | Courses meet, cut pieces fit and joints wrap correctly |
| Erosion, repairs and traffic | Masks driven by height, slope, joints, exposure and human reach | A leak crosses several pieces. A replaced piece interrupts the stain. |
| Pores, crazing and scuffs | Base color, tangent detail, height and roughness at plausible scale | Highlight breaks up while pigment stays registered. Mips converge without glitter. |

Choose surface texture resolution from the closest visible patch. If a 0.5 m panel spans 900 pixels and occupies half the texture width, roughly 1800 source pixels across the texture give one source texel per screen pixel before filtering. Check real UV stretch, compression and grazing views. Keep scale consistent across meshes and LODs.

## Separate pigment from light

For an image-based input ask for a physically small, evenly exposed sample. An example request follows.

> A straight-on scan of a continuous sheet of pale green enamel, 40 cm across. Fine cloudy variations in the pigment, tiny dark specks, a few hairline cracks. Uniform soft diffuse illumination across the entire area. Exclude reflections, cast shadows, seams, lettering, bevels, grout and perspective. Make the opposite edges meet.

Inspect the result tiled several times. Remove recognizable repeated marks. Generate, photograph or author the missing channels deliberately. Intensity in a color photograph is ambiguous evidence for height. Inspect actual seams, normal sign and channel packing in the host.

- Decode color inputs according to their encoding, usually sRGB for painted base color. Read roughness, metalness, occlusion, normal and mask data as linear data. Keep lighting calculations linear. Separate bare metal from paint, oxide and dirt. Use the renderer's conventions for smoothness versus roughness.
- Derive a panel index and local coordinates from a stable construction grid. Use the distance to its nearest edge for the joint profile. Recess the joint, round the lip, break the normal locally and choose a different roughness for filler and exposed substrate. Filter fine edges over the pixel footprint. Model profiles that affect silhouette.
- Use a stable per-piece seed for subtle variations. Preserve directional grain, text and drainage. Avoid random rotation of directional material. Add a separate larger weather mask spanning pieces. Try pure base color, then normals, then roughness, then the fully lit material from the same camera.
- A chip should expose thickness, a new color and a different highlight. A fastener can seed a narrow rust run. Rainwater follows the sill, gravity and the floor slope. Use old fastener holes, mismatched repairs or an unworn patch behind a moved shelf. Tie clutter to how the room worked. Leave clean reference areas.

## Choose what the surface should reflect

Move sideways while looking toward a tall frame or lamp. The reflected feature should remain geometrically plausible even as the source leaves the main view.

| Surface | Practical starting point | Failure to look for |
| --- | --- | --- |
| Rough painted wall | Broad local environment response | Sharp ghost window or uniformly white sheen |
| Glazed trim in several rooms | Prefiltered local reflection probes with roughness-dependent filtering and room-aware blending | A nearby frame appears infinitely far away or a neighboring room bleeds through |
| Flat clear puddles on one level | One mirrored camera per shared visible plane, sampled through wet coverage | Missing off-screen objects, double image, hard cutoff or water drawn in its own reflection |
| Moving rippled water | Planar reflection plus a separate transmitted view, coherent normal slopes and depth | Foreground objects dragged under water, background swimming away from the edge |
| Uneven glossy detail | The host's supported reflections, with a stable fallback for missing samples | Screen-space information vanishes when the source passes the edge |

A diffuse probe stores low-frequency light for illumination. A specular probe stores directional surroundings. For a bounded room, intersect the reflection direction with a local proxy box, then sample from the probe toward that hit to reduce parallax error. Update a capture if its important surroundings change. Check both sides of an opening. See [reflection probe placement](https://docs.godotengine.org/en/stable/tutorials/3d/global_illumination/reflection_probes.html).

### Mirrored camera recipe

1. Define a plane with unit normal n and equation `dot(n,p) + d = 0`. Reflect eye e to `e - 2 * (dot(n,e) + d) * n`. Reflect direction vectors v to `v - 2 * dot(n,v) * n`. Construct the camera basis using the engine's handedness convention. Account for the parity change once. Verify with an asymmetric frame or lettering.
2. Match the main projection and aspect. Clip reflected geometry on the wrong side of the water, often with an oblique near plane. Inspect shallow angles and the shore before increasing bias. Exclude the reflecting surface and prevent recursive captures. Preserve and restore render target, viewport, clipping, layers and clear state.
3. Compute the visible set from the reflected view. A virtual eye under the slab can see a valid reflected path that a ground-level doorway test rejects. Clip against the reflecting footprint and real occluders. Use conservative portal bounds for this view only. Compare with room culling disabled.
4. Project the water point through the reflected view-projection into target coordinates. Account for target origin and perspective divide. Apply bounded slope distortion and roughness filtering. Handle invalid samples and target edges. A main-camera screen UV alone is fragile when projection or displacement changes.
5. Composite in scene-linear space before the final display transform. Use the same time, illumination and exposure convention for both views. Compare reflected and actual motion of a moving object. In Three.js check the renderer-specific [Reflector guidance](https://threejs.org/docs/pages/Reflector.html).

### Make water occupy a place

- **Where it collects.** Define a water level relative to the floor and drainage. Combine recesses, slope and low-frequency breakup. Vary the transition between dry, absorbed moisture, a film and standing water. Preserve dry islands and nonreflecting raised joints. Avoid coincident water and foundation surfaces.
- **What it shows.** For a smooth dielectric boundary seen from air, a useful Fresnel approximation is `F = F0 + (1 - F0) * (1 - clamp(dot(N,V),0,1))^5`, with `F0 = ((n1 - n2)/(n1 + n2))^2`. Air to water gives about 0.02 head-on. At grazing incidence reflection grows. Use the host BRDF when it already handles this term. Roughness broadens the reflected image. It does not replace angle dependence.
- **What lies below.** Use the transmitted direction and actual path length in water. For uniform absorption, per-channel transmittance is `exp(-absorption * distance)`. Compare a shallow marking with the deep floor. Reject distorted taps that pull nearer dry geometry into the pool. Blend toward an undistorted valid sample at a bad boundary. See [transmittance](https://www.pbr-book.org/4ed/Volume_Scattering/Transmittance) and [screen-space refraction](https://developer.nvidia.com/gpugems/gpugems2/part-ii-shading-lighting-and-shadows/chapter-19-generic-refraction-simulation).
- **What moves.** Derive displacement, normals, wakes and floating-object support from the same water state and clock. Sample several points across a float for pitch and roll, damp the response and keep the contact line believable. Move the shadow, reflection and wake with it. Check a quiet interval between disturbances. For a below-surface visit handle the reversed interface and total internal reflection.
- **What proves it.** Walk across a reflection while looking down, look nearly along the floor, pause, turn until the source is off screen, then return. Look for the same bar on rough glaze, an exposed joint and water. The projected bar should break at damage, soften on scuffs and sharpen in the puddle. The marking below still belongs to the floor.

## Increase density without drawing every fragment

Arrange large pieces first. Put a broken frame, missing section and matching fragments in a causally plausible relationship. Scatter smaller pieces around those anchors with stable seeds, size clusters, support tests and exclusion zones. Keep walkable clearances. Vary piles near walls, traffic channels and drains. Check gravity, embedding and toppling from shoe height.

Split instances into spatial cells with bounds. Reject invisible rooms independently per view. Cull by projected coverage with hysteresis and aggregate distant fragments into a lower-cost representation. Keep large pieces in the bake, collision and appropriate shadow passes. Merge minor occlusion where justified. A piece too small in the main view can still cast a visible shadow or appear in a reflection. Check those views separately. Compare near counts, submitted instances, memory and frame cost at the same pose before increasing density again.
