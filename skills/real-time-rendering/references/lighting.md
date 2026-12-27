# Decide which light can be reused

Before producing a whole level, ask what **moves, opens, breaks or changes color**. The important distinction is which light paths change. A stationary sun can illuminate a moving character. A stationary light can have a moving shadow. A baked building can have live reflections.

## Choose from the intended experience

| Situation | First candidate | Disqualifying test |
| --- | --- | --- |
| Fixed building and time of day | Bake diffuse transport onto static surfaces. Sample probes for movers. Evaluate view-dependent shading at runtime. | Move through a doorway with a pale object. Watch its light, contact and reflection while crossing the seam. |
| Mostly fixed world with a few changing lights or objects | Keep stable transport. Update affected direct light, moving shadows and any supported local bounce. | Swing a light past a pillar. Block the beam and move the occluder away. Old and new areas must both respond. |
| Moving sun, changing sky, large editable structures or destructive play | Use a supported dynamic solution, or a bounded set of validated lighting states and local updates. | Open a large wall or change the sun angle. Reject stale patches, ghost shadows and obvious state switches. State any delayed or approximate response. |
| Directed offline image or film | Use the appropriate path tracer or production renderer. Preserve the editable source, light passes and representative motion. | Require actual player input before calling the result interactive. Playback rate cannot prove a frame budget. |

Start with the host renderer. A native Unreal project needs the actual target's supported settings. With [Lumen GI enabled](https://dev.epicgames.com/documentation/en-us/unreal-engine/lumen-global-illumination-and-reflections-in-unreal-engine), precomputed static lighting contributions are disabled. Test a baked path with the appropriate project configuration separately. On a baked Unreal path, [volumetric lightmaps](https://dev.epicgames.com/documentation/en-us/unreal-engine/volumetric-lightmaps-in-unreal-engine) can serve movable objects. Verify the reopened level, platform and shipping configuration.

A browser can combine an engine's scene graph, cameras, buffers and render targets with authored geometry, precomputed transport and selected live passes. Implement a custom subsystem when requested or when a measured failure warrants it. Name its inputs, owner, output, update rule, fallback and comparison test. Keep the scene and simulation usable if that pass is disabled. Prove the actual backend and supported formats on the intended browser. Do not infer a renderer rewrite from one feature such as HDR presentation.

## Agree on what the data represents

For each costly contribution record **what it contains, where it lives and what invalidates it**.

- **Surfaces.** Separate incident irradiance from outgoing color. Record linear units, normalization, whether receiver albedo is included, and whether direct sun, sky or occlusion are already present. Apply each factor once. A fully lit bake plus the same direct light at runtime can double the energy. Lightmaps do not move a reflection with the eye.
- **Charts.** Use unique UVs and adequate dilation and gutters at the real bake resolution and lowest used mip. Check thin walls, modular joins and differently scaled instances. Keep material UVs independent. Compare a near corner in the editor and the shipped, compressed build.
- **Moving receivers.** Check probe placement on both sides of thin walls, above stairs and at room exits. Move a neutral object along the route, including positions between samples. Ordinary interpolation can blend light through a wall. Limit interpolation by visibility or region where supported. A probe illuminating a mover does not make the mover cast a shadow.
- **Shadows.** Reuse a light-space map only while its light, casters and coverage permit it. Update dynamic casters, including their previous positions. Check acne and detached contacts at grazing angles, then the penumbra of an object lifted off the floor. Ambient occlusion supplies local darkening. Check for doubled creases, screen-edge halos and missing color transfer.

Version the exchange between authoring and runtime. Record scene units and axes, world transforms, light directions, UV set and chart IDs, material channels and interpretation, shader or decoder version, bake settings and dependencies. Preserve a reproducible recipe or digest. On load reject an incompatible cache. Test the dependency rule by moving a real opening, observing which products go stale and verifying the rebuilt scene.

| Edit | Reconsider |
| --- | --- |
| Camera turn only | Visible rooms, specular response, screen-space effects, reflection views, temporal history and exposure. A static diffuse bake usually survives. |
| New opening or sunlight direction | Light visibility and shadow coverage, affected diffuse maps and probes, volume occlusion, reflection captures and room connectivity |
| Wall recolor or changed emissive output | Indirect color on other receivers, probe values, cached reflections and any stored outgoing color |
| Roughness-only edit | BRDF, prefiltered reflection use and caches that encode the finish. A diffuse-only bake independent of roughness may survive. |
| Packing, UV or transform change | Versioned chart lookup, texture borders and affected transport. Loading successfully cannot establish spatial alignment. |

## Make view-dependent effects earn their cost

- **Reflections.** For a shallow, flat puddle consider a mirrored view. Reflect eye and basis, account for handedness and culling, clip the wrong side of the plane, exclude the reflecting surface from its own capture and evaluate visibility from the mirrored eye. The adjacent room may be visible in water even when the player cannot see directly into it. Check a lateral move, an offscreen caster and both sides of a doorway. Roughness, Fresnel, normal changes and the wet mask control the result. Budget the extra draw, target resolution and update frequency. For curved or rough surfaces compare local probes or a supported alternative and disclose parallax or offscreen limits.
- **Movable light.** Start with a correctly occluded direct beam. If approximating local bounce, sample the illuminated surfaces, include incidence, albedo and attenuation, and check visibility from the lit patch to each receiver. Turn the light away or off. Inspect inside a newly added room and through a closed partition for leaks or stale energy. A local estimate is not full dynamic global illumination.
- **Air.** Evaluate scattering along the visible segment up to opaque depth with proper attenuation and light occlusion. Keep the destination surface legible. Check that neighboring volumes do not add the same path twice or lose a segment as the eye crosses a portal.
- **Scale.** Reuse source geometry and stable instance identities. Cull by projected size and visibility **per view**. Keep silhouettes that matter for the bake, shadows or reflections even if absent from the main camera. Measure submitted work, bandwidth and timing separately from generated object counts. Release superseded targets, bindings and histories on resize, unload and restart.

Use the [capture procedure](captures.md) to prove each choice. If the first fault is in a [surface shader](shader-surfaces.md) or [output pass](render-passes.md), follow that stage. For a misplaced pick, compare the actual hit with a projected landmark using `interactive-3d` when available.

## Technical references

See [baked versus real-time light](https://docs.godotengine.org/en/stable/tutorials/3d/global_illumination/using_lightmap_gi.html), [lightmap layout](https://dev.epicgames.com/documentation/en-us/unreal-engine/understanding-lightmapping-in-unreal-engine) and [planar reflections](https://dev.epicgames.com/documentation/en-us/unreal-engine/planar-reflections-in-unreal-engine). The [Afterlight account](https://developers.openai.com/blog/building-afterlight-with-astra) illustrates one hybrid design. Its settings, hardware and reported timings belong to that example.
