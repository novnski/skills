# Separate the surface from the light

Use a small, representative piece at its real scale. Include an edge in silhouette, a broad face, a join, a distinct reflected landmark and a patch shielded from the key. Set a camera bookmark with world transform, lens or field of view, sensor fit, clipping, focus, frame, exposure, display transform, resolution and seed. Save the source revision and a second, oblique view.

## Choose the source and author the finish

| Need | Start from | Check before extending |
| --- | --- | --- |
| Irregular real relief such as a stone course | A measured, rights-cleared scan with matching maps | Joint spacing and depths, tiling at a second bay, tangent convention and seams at the actual mip level |
| A continuous decorative surface such as glaze | An authored, photographed and de-lit, or authorized generated color map | View-independent pigment, no painted highlight or cast shadow, plausible scale set from a real witness |
| Repeated manufactured pieces with local repairs | Parametric geometry, continuous base material and separate joint and damage masks | Change the pitch once. Edge bevels, grout depth and wear should still agree at corners and openings. |

Example texture brief, only when generation is within scope:

> Make a seamless face-on study of faded celadon enamel under uniform diffuse light. Retain mineral specks and fine crazing. Keep the field continuous. Leave out panel boundaries, joints, reflections, directional shading, edge darkening and perspective. The model will supply those.

Keep a known-size reference and the source recipe. Inspect a tiled sheet under flat light before deriving other channels. Repair seams and repeated landmarks. If a scan already contains the joints, avoid laying a second grid over it. If the source contains only pigment, build the actual pattern, mortar recesses and chips at the intended pitch. Reserve geometry for profile changes and cast shadows. Use a registered normal for smaller changes of direction. A dark fleck is not necessarily a pit.

Let physical causes couple channels selectively. A chipped edge exposes a different substrate, lowers the surface and interrupts the clear finish. Rust trails begin under fasteners and run downhill. A fresh replacement breaks a wear band. A damp pore can darken without becoming a mirror. Pool water at a level set by geometry. Use separate variation for the microfinish. Copying one grayscale noise field into color, height and roughness makes every mark respond identically. Decode pigment once, keep numeric maps as data and record any estimates.

## Run a swatch test

1. **Freeze the view.** Inspect the unlit color and individual masks and normals. Move only a broad key to a raking angle. Check curved edges, seam continuity, invertible relief and contact shadows. Rotate the key back.
2. **Freeze the light.** Slide the camera sideways a measured distance, then look along the surface. Track a reflected edge relative to a fixed pigment mark. A wet patch should react to the viewing direction. A rough patch broadens the reflection. The printed detail stays on the object. Match world landmarks across views rather than comparing the same screen pixels.
3. **Change one channel.** Temporarily neutralize the normal, hold roughness constant or bypass the coat. If the issue survives in base color, fix the source. If a bright spot remains beside a visible lamp, inspect the fixture and its lighting proxy separately. If geometry flickers, check depth and overlapping surfaces. Save the strongest negative control.
4. **Return to the assembly.** Recheck the near crop, the opposite approach and consecutive frames. Watch for premature contact, repeated damage and changes confined to one convenient angle. Rebuild only affected bakes. A finish-only change may preserve a diffuse cache while changing a reflection.

## Diagnose diffuse light in Cycles

With only a flattened image, identify visible symptoms and request the matching passes or editable scene if isolation is needed. A contrast edit cannot recover the underlying contributions.

Choose a shaded receiver, a colored surface that can illuminate it and a fixed patch of direct light. State which light paths the renderer separates. Compare a directly lit edge and the color in shade at one exposure. The direct component should stay put, although its receiver can also get indirect light. Compare against the same camera with the source color neutralized if the origin of a tint is unclear. Recompute light transport after changing a source.

For a trusted saved Cycles scene with the Blender 5.3 compositor API, run the optional helper from the installed package. Use a **fresh output directory** and a background process. Omit the camera and frame flags to use the saved view.

Set `DCC` to the Blender or Angelo application binary that accepts background arguments. The `angelo` typed client has a separate command interface.

```sh
"$DCC" -b --factory-startup --disable-autoexec -t 4 --python-exit-code 2 room.blend --python scripts/light_study.py -- study-01 --camera Door --frame 1 --percent 50 --samples 64
```

The helper uses the active view layer, one full-frame view and CPU by default. Select a verified Cycles device such as `--device METAL` when supported. It replaces the compositor for that process, skips sequencer effects, depth of field, motion blur, adaptive sampling and denoising, and never saves the .blend. Expect noise, especially in dim rooms. Use a small preview, then raise the sample count for the disputed crop. Inspect the actual settings and resource use before a large render.

Require exit 0 and a new `study.json`. Open the PNGs together. The helper reads the raw floating-point EXRs, multiplies the diffuse direct and indirect passes by the diffuse color weight separately, and subtracts just the weighted indirect term from the combined image **before** the view transform. The weight includes shader mixing and can differ from base color. See [Blender's pass definitions](https://docs.blender.org/manual/en/latest/render/layers/passes.html).

- `full.png` and `without-diffuse-indirect.png` share the same render. Glossy, transmission, volume, emission and other contributions remain. This is a diagnostic decomposition, not a second simulation of a world with all indirect illumination disabled.
- `diffuse-direct.png` and `diffuse-indirect.png` show the weighted contributions under the same display transform. Use the raw EXRs for linear measurements. A near-zero result can mean that the visible materials receive little diffuse light. Check a known diffuse surface before concluding the lighting is broken.
- Retain the manifest with the captures. The source digest covers the .blend file only. Track external dependencies separately. Mark every output as diagnostic. Reopen the original for the final beauty render or actual engine test.

## Project a texture or fit a measured material

**Dream Textures.** The [projection operator](https://github.com/carson-katri/dream-textures/blob/5895fcb5c/operators/project.py) uses selected surfaces, view depth, optional color guidance and a target UV layer. Treat the projection as a proposal for the visible side. Save camera pose, lens, object transforms, pixel dimensions and mask. On a copy, isolate facing polygons, mask occluders and exclude nearly tangent faces. Inspect the depth image before using it. A foreground railing projected onto the wall is a visibility error.

Keep the view projection separate from the final UV set. Bake the accepted region into the destination layout with seam padding. Rotate the asset and check the back, projection joins, grazing angles and moving highlights. Resolve baked illumination before deriving material channels. Retain seams that belong to construction rather than repeating the same distinctive damage. Test tiling several times. If the extension or its inference backend is unavailable, project an approved image using ordinary camera mapping and bake in the selected host. A device backend being listed is insufficient to prove dependencies load in that host.

**Poly Haven.** Record the asset ID, source licence, revision, physical coverage and files. The [texture scale tool](https://github.com/Poly-Haven/polyhavenassets/blob/014da32f2e3a3ac81782451c802efbdc5a00de93/operators/tex_scale_fix.py) distinguishes UV mapping from box mapping and uses real dimensions in millimetres. For a 2 m repeating scan on a 6 m span expect three repeats. Verify scale after transform application. Correct the UV frequency or box projection size once. Avoid double correction.

Separate the [texture resolution swap](https://github.com/Poly-Haven/polyhavenassets/blob/014da32f2e3a3ac81782451c802efbdc5a00de93/operators/resolution_switch.py) from the [mesh LOD swap](https://github.com/Poly-Haven/polyhavenassets/blob/014da32f2e3a3ac81782451c802efbdc5a00de93/operators/lod_switch.py). Compare a grazing silhouette at fixed texture resolution, then compare a close material at fixed LOD. Retain coherent map revisions, color spaces, displacement midpoint and normal convention. Prefer one required asset over a bulk sync. Respect the distinction between asset access, add-on distribution and API terms. Where an add-on is absent, use permitted local maps, native image nodes and a documented scale. Reopen with network unavailable to find missing dependencies.
