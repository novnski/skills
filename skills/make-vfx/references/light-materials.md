# Materials, shaders, texture, light and shadow

Decide which visual properties carry the shot. A wet coat, a luminous paper screen and brushed metal can share a silhouette and still respond very differently as the camera moves. Study the real material or an appropriate artistic reference under changing light. Identify what belongs to geometry, pigment, microstructure, reflected surroundings, transmission and the final image treatment. In 2D decide which of those relationships to draw, simplify or deliberately break.

## Prove the surface

Study a moving light on a fixed subject, then a moving camera under fixed lighting. Check the closest view, silhouette, grazing edge and contact. Separate shape, pigment, coating and reflected surroundings. A normal map changes shading while true relief can change the outline. Keep color data and numerical maps distinct. Verify texture attachment, filtering, seams and reflection space.

For layered materials, displacement, animated texture or shader debugging, see the shader surfaces guide in `real-time-rendering` when installed. Isolate position, normal, mask and lighting before tuning the finish. Keep procedural motion tied to a stable time origin and seed.

## Stage the light

Locate motivated sources and decide which one describes the action. Mark their direction, apparent size, color, falloff, occluders and receiving surfaces. Start with one source. Add bounce, negative fill, flags, practical spill, reflections or atmosphere when they explain form or guide attention. Check a grayscale frame and a small image. If everything has a bright rim, reduce competing edges before increasing the key. A luminous surface may require an actual light or a supported indirect-light path to illuminate its surroundings.

At a fixed subject, a larger apparent source usually broadens the penumbra. The shadow is tightest near contact and generally softens as blocker-to-receiver distance grows. Check the movement of the contact patch and projected shape across corners. For an unoccluded point source irradiance follows inverse square with distance on a fixed-facing receiver. Do not impose this on a distant directional source or every point of an extended light. Inspect both shadow bias and resolution before treating a floating shadow as an animation error.

In drawn work, design a coherent shadow shape across turning planes. Recut the shadow when anatomy or the light crosses a plane break. Preserve important eye and hand shapes. A moving practical can change nearby hue, cast shadow direction, reflected accents and the value grouping behind the actor. Test the sequence with glows disabled. If the light disappears entirely, build its effect on receivers.

## Finish without losing the evidence

Keep a known working space. For ordinary light mixing, composite in appropriate linear light and apply the intended display transform once. For premultiplied RGB, foreground over background is `F + (1 - alphaF) * B`, with output alpha `alphaF + (1 - alphaF) * alphaB`. Know whether a source is straight or associated before filtering. Filter associated color and alpha together where appropriate. For a nonlinear correction requiring straight color, safely unassociate populated pixels, correct, then reassociate. Handle zero-alpha emission and tiny alpha deliberately. A second multiplication darkens edges. Check black, white, saturated and moving backgrounds.

Match depth of field, shutter, distortion, exposure, black level and grain to a plate. Inspect an ungraded composite, individual mattes and the final decode. Use scene-linear high-dynamic-range passes when the destination needs them. Keep data passes ungraded. Labeling a transfer function cannot convert pixels. Preserve a separate display-ready viewing copy.

Consult [Filament’s material model](https://google.github.io/filament/main/filament.html), [Blender Principled BSDF](https://docs.blender.org/manual/en/latest/render/shader_nodes/shader/principled.html), [texture sampling](https://pbr-book.org/4ed/Textures_and_Materials/Texture_Sampling_and_Antialiasing), [Three.js color management](https://threejs.org/manual/pages/color-management.html), [Godot 2D lighting](https://docs.godotengine.org/en/stable/tutorials/2d/2d_lights_and_shadows.html) and [OpenEXR channel conventions](https://openexr.com/en/latest/TechnicalIntroduction.html). Check version-specific defaults in the destination.

For a real-time composite use the render passes guide in `real-time-rendering` for buffer, alpha and history diagnostics when available. Keep input and output transforms explicit. Compare the contribution of each pass at the same time and exposure. Check the first frame after a cut or resize.
