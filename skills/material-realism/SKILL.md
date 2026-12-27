---
name: material-realism
description: "Choose, build or critique believable physical materials for 3D assets, film and games. Use when everything looks like shiny plastic, or for wood grain through cuts, bark, metal and oxide, coatings, stone, concrete, polymers, cloth, glass, water, wear, wetting, density and weight. For shader wiring on a known material use shader-surfaces. For fabric motion use cloth-dynamics."
license: MIT
metadata:
  author: novnski
  version: "0.1.0"
---

# Material Realism

Identify what the object is made of, how it was made, which layer faces the viewer and what has happened since. Preserve the style, lighting direction and user-specified materials. When unspecified choose a plausible construction for the place, date, load and environment. Distinguish reference measurements from artistic choices.

## Work from a section

1. **Pick the revealing test.** Find a side-lit view, the nearest edge, a joint or a cut, and a changing light or viewpoint. Study a real example in a similar condition. Look for the feature that would distinguish the proposed material if its color were removed.
2. **Describe each important part.** Name its stock, thickness and voids, structural direction, surface finish, local defects, wear history and environmental state. Determine which detail changes silhouette, reflection, light transport or deformation. Use [material families](references/families.md) for anatomy, manufacturing, physical weight and reactions.
3. **Build the object through its thickness.** Carry a common material frame through the original stock. Preserve grain, layers and inclusions on a cut. Put a coating on exposed faces, a repair where work happened and a different substrate beneath a chip. Distinguish seams from cracks and deliberate joints from gaps. Dense geometry and expensive texture sets are optional.
4. **Choose the optical model per interface.** Read [light response](references/response.md) for the plastic-look diagnosis, map conventions, reference renders and transfer. Optional `scripts/response.wgsl` supplies direct illumination for ordinary rough materials and thin fabric, plus coordinates for cut timber. Prefer a calibrated host material where it already meets the brief.
5. **Make change local.** Drive deformation, wetness, soil, polish or damage from the cause. Keep physical properties, sound and appearance consistent with the same state. For moving cloth use `cloth-dynamics` if present. For shoreline exposure use `natural-environments` where available.

## Acceptance

Compare a matched pair under one broad neutral light, then turn the light and restore it. Compare again under actual shot lighting. Inspect unlit base, roughness, normals, reflected surroundings and final color separately. Check the closest feature and a distant mip during movement. Do the materials still differ once a common gloss layer is bypassed? Does a new cut reveal the right interior? Does a wet patch recede without moving grain or magically healing damage?

For an editable source re-open it. For a game or exported film inspect the consumer, including the reflected view. Verify that the final shader actually consumes the properties authored upstream. State what is reference-based, what is approximated and which material or motion remains weakest.
