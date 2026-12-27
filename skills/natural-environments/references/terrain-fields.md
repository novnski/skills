# Inspect the terrain before dressing it

Use `scripts/terrain_fields.py` for an optional local check. It needs Python 3.9+ and its standard library. It reads a small, north-up [ASCII elevation grid](https://pro.arcgis.com/en/pro-app/3.3/tool-reference/conversion/raster-to-ascii.htm) in **metres** with square cells. Supply six header fields, including NODATA_value and a matching xll/yll center or corner pair. Provide one row per line, north first, and finite numbers. Convert angular coordinates and align the vertical datum first. Preserve the original coordinate system metadata separately.

From the skill directory, supply an existing grid and a fresh output directory under an existing parent. Omit both flags for inland relief. With a sea level, choose only edges open to the sea. If no edges are specified all four are open.

```sh
python3 scripts/terrain_fields.py island.asc low --sea-level 0 --sea-edge west
python3 scripts/terrain_fields.py island.asc high --sea-level 1.2 --sea-edge west
```

Use the levels and edge appropriate to the project. Include enough surrounding terrain to resolve the relevant divides and openings. Do not use the four edges default on a cropped inland depression. Artificial channels at tile edges require neighbors or a larger source.

## Read the layers

All maps retain the input registration. NoData in the outputs is −9999. Keep numbers linear and preserve the north-up row order. For a sample at column c, row r, its center lies at lower-left center plus `(c, rows − 1 − r) × cellsize` in east and north. Add half a cell to each corner coordinate to get the lower-left center.

| File | Meaning and use |
| --- | --- |
| `slope_deg.asc` | Terrain inclination in degrees, including the submerged bed. Central differences inside and one-sided values at margins. Missing if either axis cannot be estimated. Inspect cliff, foundation and potential soil pockets. |
| `aspect_deg.asc` | Downslope bearing clockwise from geographic grid north. Undefined on a flat gradient. Combine with actual light or wind direction, not a universal north/south rule. |
| `ocean.asc` | One for cells at or below the specified elevation connected to a selected edge across cell faces. Zero elsewhere on valid terrain. Dry analysis without a sea level marks no ocean. A disconnected low cell can still contain freshwater. |
| `direction.asc` | On land, 1 through 8 mean N, NE, E, SE, S, SW, W, NW in order. Zero means no strictly lower receiver. Missing over sea or unknown terrain. These codes are local to this script. |
| `area_m2.asc` | Contributing horizontal surface area on land, including the cell itself. View logarithmically for small tributaries. Wet or missing cells are masked. Do not feed area directly to an erosion or vegetation shader as water depth. |
| `destination.asc` | 0 is ocean. Each land cell inherits its downstream endpoint class. 1 reaches ocean, 2 stops at the grid edge, 3 stops next to missing data, 4 has an equal-height neighbor with no lower route from this cell, 5 is an interior local minimum. Use the direction map to find the actual stops. |
| `report.json` | Input hash, dimensions, level and edges, shore-connected and disconnected counts, termination counts and upstream cell totals. The four edges of a cropped map are observations of a boundary, never proof of a true watershed divide. |

## What can falsify a result

- Trace a ridge and compare two adjacent branches down to their endpoints. The [eight-neighbor method](https://pro.arcgis.com/en/pro-app/3.4/tool-reference/spatial-analyst/how-flow-direction-works.htm) here chooses the steepest strictly descending receiver, accounting for diagonal distance. Ties prefer cardinal directions. The script avoids diagonal jumps across missing corners and enters ocean through faces at the sea level. It deliberately leaves flats unresolved and pits intact. Inspect terraces, endorheic basins, culverts, karst and raster artifacts before changing heights.
- In the two runs, water should spread only along connected low ground. A diagonal touch does not open a channel. A low cell inland can be cut off by one higher sill. Confirm both by looking at a cross-section. Mesh triangles, narrow passages or another connectivity convention can disagree. Raise the resolution where the distinction matters.
- Check that contributing area increases downstream and that the sum at land stops plus the last land cells before the sea equals the valid land area. Multiple branches can enter the same last land cell. Avoid summing intermediate areas as a total.
- For a 3D scene, overlay a few sampled values on the actual surface. Check displacement, shoreline, root placement and collision in that same coordinate frame. A wrong transform or a subcell obstruction can invalidate a perfectly consistent raster.

## Transfer a field to the scene

Inspect a single known sample and the cell on each side of a channel. In a Y-up renderer with east along +X and north along −Z, row numbers grow toward +Z. For an Angelo mesh in local east, north, up axes, rows move toward −Y. Apply a texture origin flip only if the destination needs it. Check with an asymmetric landmark. Keep direction, destination and connectivity categorical. Use nearest sampling for IDs. Interpolate continuous heights only over valid samples. Convert aspect to a direction vector before interpolation so north does not turn south at the 359°/1° boundary.

The script reads the grid in memory and sorts land cells. Use a bounded working area. It is a deterministic visual diagnostic with no simulated rainfall, storage, overflow routing, dynamic tide, coastal run-up, species model or transport. An art-directed shoreline still needs review in the intended light and camera.
