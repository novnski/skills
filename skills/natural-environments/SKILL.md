---
name: natural-environments
description: "Build or critique believable 3D landscapes and water, including backgrounds in games and films. Use when terrain looks flat, mountains look like scattered primitives, houses float, rock layers ignore the valley, vegetation feels random or water misses the shore. Covers geology, erosion, drainage, coastal processes, regional habitats, wildlife, succession and signs of use. For coordinate conversion or map import use geospatial-worlds."
license: MIT
metadata:
  author: novnski
  version: "0.4.0"
---

# Natural Environments

Give the setting a history that is still visible from the audience's viewpoint. Ask what formed this place, what moves through it today and what has been left behind. For a narrow fix follow only the affected process. Preserve the user's style, hero, route and existing tools. A stylized world can simplify shapes while keeping the consequences legible.

## Begin with the place

- Identify extent, metres per unit, highest and lowest views, season, weather and timescale. For a real location check relief, dated photographs, exposed rock and regional species records. For invented places use a coherent real analogue and name the departures. Separate measured facts, visual inference and invention.
- Hide the main subject and disable fog, textures and finishing effects. Inspect a thumbnail silhouette, an oblique view and an eye-height crossing. If repeated peaks, floating islands, a tabletop settlement or a straight water seam remain, change the large forms first. Preserve a matched camera for the return comparison.
- Pick a small representative strip from divide to water or from exposed coast to sheltered ground. In plan show where water, people and animals can travel. In section carry bedrock, loose cover, soil, roots, a cut or foundation, water level and the submerged bed through the same coordinates. Use whatever portion is relevant.

## Choose the work

1. **Relief and material.** Read [landforms](references/landforms.md) for mountain ranges, geological layers, stone shapes, erosion and sediment. Establish a connected mass with a direction, asymmetry and an outlet before placing separate rocks. Choose which forms survive in silhouette.
2. **Moving and standing water.** Read [water](references/water.md) for streams, lakes, estuaries, ocean waves, foam, wakes and wetting. Shape the bed first. Use the optional [terrain analysis](references/terrain-fields.md) and `scripts/terrain_fields.py` on a metric height grid to inspect slope, contributing area, drainage endpoints and ocean connectivity.
3. **Life and use.** Read [habitats and occupation](references/habitats.md) for tree, grass, flower and animal choices, growth, disturbance, routes, settlements and maintenance. Place by local opportunity and exclusion. Leave some eligible ground empty.
4. **Integration.** Keep a shared origin, water datum and clock. Reuse terrain and water fields across geometry, shaders, collisions, effects and sound. In Angelo or Blender expose editable source layers and preserve manual corrections. In a live renderer check simulation, draw and collision resolutions independently. Use `geospatial-worlds` when available for map registration, `real-time-rendering` for lighting and reflection passes, or `fluid-motion` for a local interactive wake.

For a cliff, gorge or steep shoreline, follow [the cliff transect](references/cliff-transect.md) from bedrock through debris, plants and water. Use `geological-modeling` if available when the wall itself lacks shape. A single ground height loses the habitat beneath a projecting shelf. Recheck supports on the final triangles before placing vegetation.

For breaking waves against rock, follow the contact procedure in [water](references/water.md). Optional `scripts/shore-contact.wgsl` uses local approach direction, signed distance, exposure and water connectivity to seed impacts, then controls decay. Test the exposed and lee side with an incoming crest and retreat. Check the whole divide, shoulder and submerged bed again after a local repair.

Where an exposed wall turns underneath itself, measure the intersection at the current water elevation. With `geological-modeling` available use its sampleWall on the original wall, then reconcile with the final mesh, fallen blocks and displaced water. See [the cliff transect](references/cliff-transect.md) for a repeatable check across a moving waterline, debris and habitat.

For vegetation that floats, repeats or changes when detail levels switch, read [rooted vegetation](references/root-sites.md). The optional `scripts/root-sites.mjs` samples eligible triangles by area, records barycentric attachments and supplies a tip-bending function. Where waves must propagate around obstacles, use the fixed-bed wave tool in `fluid-motion` if available. Keep the impact mask and actual height solver separate.

## Inspect through a change

Follow one cause across at least two visible consequences. Raise the tide and check which inlets connect and which stones remain wet. Close a trail and check which footprints end and where grass returns. Turn the camera back around a headland and check that the same strata, outfall and exposed roots remain in place. For a still, inspect a second view or a cross-section privately.

Pick a near contact, a middle-distance transition and a far silhouette. Inspect those locations in the actual output with the subject restored and while moving when applicable. Compare a no-detail view with the finished one. Fix the earliest weak layer. Report the significant assumption, what was observed and what remains an approximation. A supporting environment should reinforce the focal action without competing with it.
