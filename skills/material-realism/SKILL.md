---
name: material-realism
description: "Choose, build or critique believable physical materials for 3D assets, film and games. Use when everything looks like shiny plastic, or for wood grain through cuts, bark, metal and oxide, coatings, stone, concrete, polymers, cloth, glass, water, wear, wetting, density and weight. Includes portable C++20 material samples and direct-light checks for Godot, browser and other renderers. For shader wiring use real-time-rendering. For fabric motion use world-dynamics."
license: MIT
metadata:
  author: novnski
  version: "0.4.0"
---

# Material Realism

Identify what the object is made of, how it was made, which layer faces the viewer and what has happened since. Preserve the style, lighting direction and user-specified materials. When unspecified choose a plausible construction for the place, date, load and environment. Distinguish reference measurements from artistic choices.

## Work from a section

1. **Pick the revealing test.** Find a side-lit view, the nearest edge, a joint or a cut, and a changing light or viewpoint. Study a real example in a similar condition. Look for the feature that would distinguish the proposed material if its color were removed.
2. **Describe each important part.** Name its stock, thickness and voids, structural direction, surface finish, local defects, wear history and environmental state. Determine which detail changes silhouette, reflection, light transport or deformation. Use [material families](references/families.md) for anatomy, manufacturing, physical weight and reactions.
3. **Build the object through its thickness.** Carry a common material frame through the original stock. Preserve grain, layers and inclusions on a cut. Put a coating on exposed faces, a repair where work happened and a different substrate beneath a chip. Distinguish seams from cracks and deliberate joints from gaps. Dense geometry and expensive texture sets are optional.
4. **Choose the optical model per interface.** Read [light response](references/response.md) for the plastic-look diagnosis, map conventions, reference renders and transfer. Prefer a calibrated host material where it already meets the brief.
5. **Make change local.** Drive deformation, wetness, soil, polish or damage from the cause. Keep physical properties, sound and appearance consistent with the same state. For moving cloth, water or retained rain use `world-dynamics` if present. For shoreline exposure use `natural-environments` where available.

For rock, exposed strata or a wet cliff read [stone in section](references/rock-response.md). Test the edge in clay first. If the underside disappears, use real geometry or the geology techniques in `natural-environments` where available. Preserve material coordinates on detachment and recompute local exposure at rest.

Treat the full cross-section as a material test. Check the skyline, high exposures, recessed faces, loose deposit and wet toe at shot scale. Compare a weathered plane, a fresh split and a rounded abrasion surface with the same neutral lighting. A material map cannot correct an angular silhouette on a smooth part or a continuous rounded contour where a fracture should open.

For a weathered cliff compare an intact plane, fresh split, damp socket and loose fragment under the same skylight. Use [stone in section](references/rock-response.md) to separate tonal variation from displaced relief. Inspect clean planes and mineral breaks at near and distant pixel scales before adding growth.

## Carry the same material between hosts

Read [portable material samples](references/portable.md) when moving an asset between tools, animating wetness or checking a lighting model. Keep the stock coordinates, finish and both dry and saturated swatches with the asset. Supply absorption and water coverage per patch from the same simulation snapshot to every view.

Use `scripts/materials.hpp` for pure C++20 sampling and one-light comparisons of rough surfaces, woven sheets, wet bodies and timber cuts. Start new native integrations in a Godot C++ GDExtension. Keep scene resources, texture sampling and lighting in the host. A browser can call the same math via Wasm and use `scripts/response.wgsl` in a custom WebGPU pass. Preserve the project's chosen renderer. Check each target separately.

## Acceptance

Compare a matched pair under one broad neutral light, then turn the light and restore it. Compare again under actual shot lighting. Inspect unlit base, roughness, normals, reflected surroundings and final color separately. Check the closest feature and a distant mip during movement. Do the materials still differ once a common gloss layer is bypassed? Does a new cut reveal the right interior? Does a wet patch recede without moving grain or magically healing damage?

For an editable source re-open it. For a game or exported film inspect the consumer, including the reflected view. Verify that the final shader actually consumes the properties authored upstream. Report numerical checks separately from rendered evidence. State what is reference-based, what is approximated and which material or motion remains weakest.
