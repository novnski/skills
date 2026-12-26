# Build a material that survives movement

Make a short study at the closest intended framing. Include a curved area, a grazing edge, a contact and part of the actual background. Move a broad light with the camera locked. Then lock the light and move the camera. Compare diffuse color, specular response, silhouette and any transmission separately. A highlight painted into a color map will stay stuck as the light passes. A flat-looking polished object may have nothing useful to reflect.

Use a neutral form or untextured pass to check shape. Give visible edges the radius or drawn plane change the shot needs. Use geometry or displacement where the outline, cast shadow or parallax changes. Normal and bump detail can change shading without changing the outline. If a supposed fold never shifts its silhouette, inspect the camera angle before increasing normal strength.

For a conventional metallic/roughness model, keep base color free of baked illumination unless a deliberate unlit treatment requires it. Bare conductors tint specular reflection. Paint, oxide, water and dust over metal usually have dielectric behavior. Separate the coating from the substrate. Roughness changes lobe width and highlight definition. Do not equate rough with dark or metal with shiny. Match exposed regions to wear, handling and accumulation. Use correlated masks where one cause changes several properties, but give those changes their own strengths and spatial scales.

For brushed surfaces orient anisotropy along the actual machining or fiber direction and check seams under a moving highlight. For glazed or lacquered material distinguish the top reflection from the underlying color and relief. For skin, wax, fabric and leaves, inspect thickness, backlight and transmission. For glass, check closed boundaries, normal direction, surrounding medium, absorption distance and what is available behind the object. Screen-space refraction cannot reveal missing offscreen geometry. Provide an appropriate fallback or render the relevant views.

## Place and filter texture

- Choose coordinates by attachment. UVs or a stable rest position can keep marks on deforming skin. Object space follows a rigid object. World space suits a stationary field that things move through. Screen space suits a deliberate lens or paper treatment. Freeze time and pan, then move the object alone. A pattern that slides unintentionally usually has the wrong coordinates or history.
- Establish large changes in material and construction before pores, grain or scratches. Set texel density from the closest view. Inspect grazing angles, mirrored islands, seams and repeats. Break tiling at meaningful boundaries. On a drawn surface, wrap marks around form and decide whether line variation follows the object, the exposure or the entire sheet.
- Decode color textures according to their actual encoding. Keep masks, roughness, metallic, depth and normal data out of display gamma transforms. Check channel packing and tangent basis. A reversed normal-map Y convention can turn a dent into a bump. Inspect a known raised feature under a raking light.
- Use mipmaps for minification, anisotropic filtering for oblique footprints and appropriate padding for atlases. Reduce procedural frequencies that project below a pixel. For a signed boundary d that is negative inside, a fragment shader can use `w=max(fwidth(d),1e-6)` and `1-smoothstep(-0.5*w,0.5*w,d)` for an approximate pixel transition. Evaluate derivatives in suitable uniform control flow. Inspect movement at native resolution. Supersampling a still cannot establish temporal stability.

## Build and debug a shader

Write down the input space and units for position, normal, view, light and time. Transform them into one consistent space. With nonuniform scaling, use the appropriate inverse-transpose normal transform and normalize after interpolation. For displacement update normals or reconstruct the changed surface when lighting should follow it. A procedural field needs a clear time origin and reproducible seed. Drive continuous change through the field. Regenerating independent noise each frame can cause unintended boiling.

Display intermediate values directly in a temporary debug view. Show UV or position, mask, normalized normals mapped to visible color, light visibility, roughness, depth and final composite in turn. A constant output can expose a missing binding. A flipped depth comparison may work at one camera angle. Check near-zero denominators, invalid powers, precision at large coordinates, texture wrap, depth writes and transparency order. Match the actual shading language and runtime. Test compilation, resize, context loss or resource recreation and a lower-cost path on the intended platform.

## Check a material through a cut

For grain that must continue around a sawn edge, evaluate the point inside the original piece. Preserve its local metric frame through cutting and instancing. Keep one seed per piece. Change only the face treatment for a finished, broken or cut face. Verify the ring at the same 3D point from both sides. For soil, hold the undisturbed surface fixed and derive depth below it. Move a footprint through dry, saturated and pooled states. Verify the visible depression against actual terrain or geometry. A ground shader supplies no collision or foreground blades.

In the optional [Matsynth sources](https://github.com/xirtus/Matsynth/tree/43de6b6ff9ce85756360b4a750c2d28e41ec39f0/src), use `SOLID_WGSL` for `solid_look`, or concatenate `TOOLS_WGSL` and `EARTH_WGSL` for `earth_look`. The full solid source already includes the tools. Supply the pixel footprint in metres. Inspect the host's uniform alignment, tangent basis, filtering and licensing before integrating. Run the corresponding CPU and device probes for the actual material and target. A Metal comparison at this revision failed for granite even though the ground test passed. Keep a baked fallback until the specific material agrees.

## Separate height storage from relief

1. Record height units, minimum, maximum, zero and the codec's representable range. Inspect the fraction at both endpoints before and after packing. Count clipped heights against the original floats where available. An all-white plateau can be clipping, a valid flat top or both.
2. Turn off relief. Check unlit color, tangents, roughness, UVs and the light. Restore eye-ray displacement with self-shadow disabled. Only then restore the shadow ray. A shadow ray must start clear of its receiver and march toward the light through a valid interval. A top plane below the sampled height can falsely shadow most of a tile.
3. Change the shadow interval alone and compare the same pose, first without relief and then with it. Check that the bypass image is unchanged. A shared top-plane parameter can also move the primary sample, even when marching is off. If storage saturates, update the encoder and every decoder together and rebake. Check depth precision, grazing steps, atlas borders and neighboring packed channels after compression.

## Layer by physical cause

Choose one cause for each mask. A worn rim may reveal the substrate, smooth the roughness and round the silhouette. Move the light while holding the camera still to separate these contributions. Give each property its own range. Verify neutral, fully covered and partially covered samples. Do not accumulate illumination in the base color.

For relief from a height field, evaluate the same deformation function at the point and nearby points in each tangent direction. Use the cross product of the displaced edges, check its orientation against the original normal and transform to lighting space. Tune the sample spacing to mesh and texture detail. Inspect mirrored UVs and silhouettes. For an image plane keep this shading approximation within the existing outline.

## A graphic surface that survives a turn

[Pixar's 2026 pastel study](https://research.pixar.com/docs/2026.SiggraphTalks.SDW.pdf) explores stylized marks and controlled shading on dimensional assets. For an original treatment, separate an object's broad light grouping from the marks that describe it. Try a simplified normal field or authored masks for stable planes, then place marks that follow local form and selectively break the outline. Light the same asset from another angle. If the image disintegrates into crawling speckles, stabilize attachment, aggregate fine marks at distance or reduce sensitivity near a shading threshold. If it looks like textured plastic, revisit the silhouette and shape language.

For material interchange, inspect the actual receiving shader. [OpenPBR](https://github.com/AcademySoftwareFoundation/OpenPBR) and [MaterialX](https://github.com/AcademySoftwareFoundation/MaterialX) can help describe intent, but a destination may omit layers or use different roughness and tangent conventions. Compare a matched camera and light sweep before and after export. Bake only the unsupported detail that can survive baking. Keep view-dependent response live where needed.

For a moving ink or paint effect, separate the mark's birth, travel, absorption and residue. Give the support a local grain direction and an absorption field attached to the sheet. Store where pigment has already arrived. Let a wet highlight follow the active edge while the stain remains. In drawn work, design a few changing edge shapes, breaks and pools by hand before distributing smaller marks. Compare at actual speed. Independent noise on every exposure looks like unrelated static unless that agitation is intentional.

## Inspect layers at a fixed pose

The browser plane supports `view` values `base`, `uv`, `mask`, `height`, `normal`, `lighting` and `final`. The base is the registered crop. The normal view shows a reconstructed image-plane tilt. The lighting view isolates the sheen contribution. Adjust the optional two-component `light` slope with the camera still. When strength is zero, the final image should match the base. For a mesh, export the actual geometry normals in a declared coordinate space instead. Keep all debug views out of the public build.

For an input image or render in the same display space, import `measureRegions` and `compareRegions` from the supplied region helper. Capture inside the draw callback before the buffer is discarded. Use the drawing-buffer dimensions for pixel readback. Convert row order explicitly. Supply named regions in normalized top-left coordinates `[x,y,width,height]`. Sample a highlight, midtone and shadow on the same physical surfaces. Keep exposure, time, crop and alpha convention fixed. Compare a changed light separately.

```js
const zones = { rim: [0.12, 0.2, 0.08, 0.15], ground: [0.6, 0.82, 0.2, 0.1] };
const rgba = new Uint8Array(width * height * 4);
gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, rgba);
const measured = measureRegions(rgba, width, height, zones, {
  origin: "bottom-left", alpha: "premultiplied", space: "srgb"
});
const changes = compareRegions(reference, measured);
```

The measurements use 8-bit samples, alpha-weighted mean luminance and percentile estimates for nontransparent pixels. Black or white clipping refers to display byte endpoints. An empty zone has no color evidence. Keep transformed data like normals separate from light measurements. Use linear input only for genuinely linear bytes. Compare high dynamic range in the host before applying display mapping. No number supplies a target color.

## Choose a single depth cue

State the trigger, what stays registered, what moves and how it settles. Compare the same composition with the cue removed. Preserve a useful still, keyboard path and non-hover alternative. Add another layer only when the first cannot express the relationship.

| Intent | Implementation | Inspect |
| --- | --- | --- |
| See behind a skin | Restrict a cursor lens or tear to the subject mask. Register both images to one crop and displace only a narrow rim. | The hidden layer must not escape the silhouette. Inspect the last touch, focus alternative and an interrupted exit. |
| Read a material under moving light | Separate a fixed pigment layer, a view-dependent highlight and shallow parallax. Sample a known mark while moving only the light, then only the camera. | A printed mark should stay attached and a reflection should move. Avoid claiming real depth from color displacement. |
| Bend a video into a ribbon | Deform a subdivided strip with stable along-strip UVs. Derive tangent and normal from the deformation and preserve aspect at rest. | Inspect both sides, near clipping, folds and a seek. Use an owned silent test clip or cleared media and stop updates when hidden. |
| Make a halftone yield to input | Anchor a dot lattice in the intended pixel or object space. Modulate coverage or displace centers with bounded return. | Check the edge of the mask, fast reversal and final resting registration. If it must be 1-bit, measure the final two tones after resampling. |
| Suggest a brush, rain or beam in depth | Layer a registered mask, one motivated light and a clear occluder. Use a localized response instead of brightening the whole plate. | At small size, compare the base, the cue alone and the result without glow or grain. Keep type readable. Use a volumetric or simulation workflow when the effect must inhabit the world. |

For a supplied library component, inspect the actual source license, external media, camera assumptions and texture transfer functions first. Keep the host's visual language and test the result at the real deployment path. A preset is a starting experiment.
