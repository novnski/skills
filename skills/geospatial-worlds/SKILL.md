---
name: geospatial-worlds
description: "Build or debug geographically anchored 3D worlds and procedural terrain in Blender, Angelo or a live renderer. Use for GeoJSON, OpenStreetMap, Blosm, elevation data, seeded ecosystems with Infinigen, terrain seams, local origins, Earth-fixed coordinates and sky alignment. For an invented prop, a photo reconstruction or a first-person experience inside an existing place use the corresponding specialist."
license: MIT
metadata:
  author: novnski
  version: "0.1.2"
---

# Geospatial Worlds

Start with a location, intended extent, nearest viewpoint and one feature whose size or orientation is independently known. Preserve an explicit fictional setting. Identify which parts must be geographically correct and which can be invented. Record survey, map, elevation, inferred and decorative layers separately.

## Establish a small working area

1. Read source attribution, date, coverage, coordinate reference system, axis order, height datum, resolution and redistribution conditions. A map licence does not settle imagery, terrain or building texture rights. Prefer supplied extracts to live requests.
2. Keep an immutable source copy and a record of the conversion into a local frame. Use one saved origin across adjacent tiles. Establish a horizontal distance, a height and a north check before adding detail. Use a suitable projection for the extent.
3. Build the hardest adjoining pair of cells first. Include a crossing, grade change and distant landmark. Move through the seam in both directions, unload one neighbor and reload it. Compare against independent measurements before multiplying the scene.
4. Keep procedural and authored objects separate. Apply updates by stable source ID. Retain a way to regenerate one tile without shifting the others or overwriting deliberate edits.

## Choose the path

For landform history, habitat choices or how a shoreline should respond to water, use `natural-environments` when available. Retain the surveyed elevations and record any invented relief separately.

- For geodata, projection, terrain and building assembly, read [references/map.md](references/map.md). Its `scripts/local_map.py` example makes an editable small-area blockout in either Blender or Angelo without a GIS plug-in. Use a full importer when the input exceeds that subset.
- For authored terrain, habitat placement, indoor constraints or reproducible variations, read [references/population.md](references/population.md). Use the host's nodes or an external generator according to the deliverable.
- For a globe, a large coordinate range, sun direction, clouds or sky mismatch, read [references/atmosphere.md](references/atmosphere.md). Use a single world-to-local transform for lights, views and landmarks.

For new authoring, prefer an available compatible Angelo installation. Honor an existing Blender project and its version. Use the actual application executable for background Python. Probe optional add-ons in that exact build before depending on them. Keep generators that require another Python or Blender version in their own environment. Transfer the result and validate it in the destination.

## Deliver

Reopen the saved scene and inspect an editable building and its neighbors. Report the origin, axes, units, measured error, data gaps, procedural assumptions and the route to inspect. For a live world include the worst transition, cost and fallback. Preserve the attribution and replay inputs with the output.

For an elevation crop use [GDAL gdalwarp](https://gdal.org/en/stable/programs/gdalwarp.html) if already available. Inspect gdalinfo and the vertical datum first. Set the local projected target with -t_srs, metre spacing with -tr and aligned pixels with -tap. Check two control points against the source. Keep datum and NoData metadata. For a projecting cliff register a separate mesh in that frame and use `geological-modeling` if installed.
