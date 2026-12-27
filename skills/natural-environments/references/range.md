# Test the complete mountain

A well-made rock at the waterline can coexist with a failed mountain. A representative strip is a development test. For a landscape deliverable carry the construction and evidence across all visible slopes, including the opposite bank, upper walls, crests, returns behind spurs and the submerged bed. Preserve a directed shot's subject, framing and route unless the brief changes them.

## Start with connected relief

1. Draw the skyline and the lowest route through the valley at the intended lens. Mark the parent divide, saddles, projecting spurs, intervening gullies, hanging outlets and the shoreline. Give the opposite banks distinct profiles. A gully narrows into a head and opens toward the receiver. A spur divides routes and has a crest and two flanks. Check the plan and at least one longitudinal and two transverse sections.
2. Use a suitable regional DEM, a measured mesh or authored ridge and stream controls. Keep one common coordinate system. If the camera moves from water to an aerial shot, cover both frusta with margin. Keep the angular skyline and lateral overlap in the distant representation. Preserve camera clearance and negative spaces around the subject.
3. Match the broad divide before texturing. Two simple failure tests are hiding all loose geometry, then flattening material response under lateral light. If the remaining mountain resembles a smooth mound, spiky curtain or repeated sawtooth, return to divides, incisions and slope transitions. Covering it in scans would preserve the failure.

## Bring in a real elevation analogue

[Mapzen Terrain Tiles on AWS](https://registry.opendata.aws/terrain-tiles/) provide a starting surface. Check [coverage and source attribution](https://github.com/tilezen/joerd/blob/master/docs/attribution.md) and [encoding](https://github.com/tilezen/joerd/blob/master/docs/formats.md). Keep provider, source, date, tile IDs, datum, transformations and applicable credits. A resized or warped site is a fictional analogue. Use [geographic registration](geospatial-worlds.md) for accurate placement. Respect source resolution, missing areas and local access constraints.

- For the standard 256-square Terrarium tiles use `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png` with numerical XYZ tile coordinates. Start with one authorized crop. For example, `curl -fSL https://s3.amazonaws.com/elevation-tiles-prod/terrarium/13/1373/3167.png -o elevation.png` in a fresh scratch directory. Retain the RGB bytes as data, with no gamma correction, JPEG conversion or color management. With GDAL or the host image decoder read elevation in metres as `256.0 * R + G + B / 256.0 - 32768.0` from unsigned byte values promoted to floating point.
- For latitude in radians within Web Mercator coverage and longitude in degrees, the fractional tile coordinates are `n*(longitude+180)/360` and `n*(1-asinh(tan(latitude))/pi)/2` with `n = 2^z` (power). Take the floors for the tile indices. Account for the half pixel at cell centers. X increases east and rows run south. Approximate local spacing is `2*pi*6378137*cos(latitude)/(256*n)` metres. Reproject to a local metric frame for a large site or precise work. Stitch data before deriving normals, keeping a border of neighboring samples. Verify a summit, valley floor and seam.
- A steep wall may cross a large height interval in one cell. Interpolating that cell into a larger grid does not recover its geological structure. Keep the DEM as the supporting volume. Refine by along-wall distance **and elevation** on the camera-facing surface. Use a surveyed wall, folded sections or rock volumes for the missing returns. Leave smooth deposition zones quieter.
- On an invented site grade the new mass back into the planned ground across a band wide enough for the height difference. Check the blend slope in section. Using the original noisy height as the sole blend weight can stretch a low spur into a vertical curtain. Protect the travel corridor, grade tributaries into the new bed and regenerate all affected fields.

## Carry structure up the flanks

Follow each resistant unit across adjacent buttresses, mark where it disappears behind loose cover and where a fault offsets or ends it. Let major joints run through several layers. Change recess depth, step width and the survival of individual edges. An identical sine or terrace function across the full mountain draws stripes. Break continuity at observed joints and tributaries. Retain coherent quiet planes between them.

Use middle-scale geometry at the crown, in the upper wall and across the middle slope, not only at the foot. Register scans to a local basis of strike, slope and outward normal. Keep the characteristic block size consistent with the site. Pick sites by slope, mapped discontinuity, exposure and rock unit. Reject candidates that obstruct a gully, create a shelf without support, reveal a straight cut, repeat a unique motif or alter a smooth deposit. Vary by cutting at different joints and hiding returns. Random rotation alone breaks the structure.

For dense meshes distinguish UV seams from true open boundaries by welding a temporary position-only copy at an appropriate tolerance. An edge used by one triangle is a boundary candidate. Identify the exterior loop, protect openings and the visible lip. Fit a transition skirt or blend the outer ring toward buried supports over several rows. Inspect stretched triangles under raking light. Discard an unfittable piece instead of dragging its border across empty space. Check again after simplification, in reflection and against the skyline.

## Match curvature to the object

- **Smooth:** a roll of water, rounded cobble, polished abrasion surface or manufactured curve needs enough silhouette segments. For a circular cross-section with projected radius R pixels and n equal segments, the worst orthographic chord error is `R*(1-cos(pi/n))`. Increase resolution until the error is below the agreed screen tolerance at the closest lens. Test the most oblique view and both sides of an LOD change. Smooth normals cannot round a polygon outline.
- **Broken:** preserve real split planes, offset strata, chips and creases in geometry. Split normals at true discontinuities, with continuous shading over weathered transitions. Avoid faceting the entire mesh. Check for pinched shading, stretched triangles and specular flicker.
- **Fine:** switch unresolved features to filtered normals and roughness. If a ledge casts a distinct shadow, hides another object or separates in motion, keep enough geometry to preserve that effect.

## Completion evidence

Show the far silhouette, both high and middle flanks, the talus, the wet boundary and the underwater continuation in neutral and intended lighting. Change viewpoint and water phase independently. Verify the crest from a wide camera, the wall from a grazing camera and contact during approach, peak and withdrawal. Record any unavailable pass. If the lower third improves while the rest still reads as one softened solid, the landscape remains unfinished.
