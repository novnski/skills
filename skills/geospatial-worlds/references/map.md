# From a geographic extract to an editable site

## Keep an unambiguous coordinate chain

[GeoJSON](https://www.rfc-editor.org/rfc/rfc7946) positions use longitude then latitude in degrees. A third coordinate represents height above the WGS84 ellipsoid in metres. A local elevation grid may instead refer to a geoid or local benchmark. Convert vertical datums deliberately. An omitted elevation is unknown. Screen pixels, map tile indices and projected metres need different transforms.

Use a double-precision geographic source. Subtract the Earth-centred, Earth-fixed (ECEF) origin before converting the small difference to scene precision. Rotate that delta into east, north and up (ENU). Keep the inverse transform, including origin height. See the [topocentric conversion](https://proj.org/en/stable/operations/conversions/topocentric.html). East × north points up. At the origin a test point at the same lon/lat and ten extra metres must land at local (0,0,10). Test a second horizontal baseline against authoritative control points.

For a regional project choose an appropriate projected CRS or a hierarchy of tangent frames. Quantify distortion at the far edge. Horizontal extent, curvature and elevation resolution matter separately. Never append raw coordinates from another projection just because both files report metres.

## A small editable importer

Use `scripts/local_map.py` from this package in a **fresh background process**. Set `DCC` to the path of the Blender executable or the Angelo application binary that accepts Blender background arguments. The separate `angelo` command uses its own interface. The helper uses the bundled Python, starts without a loaded project, writes only a new output and never fetches map tiles.

Save this synthetic example as `site.json`. The `origin` is a required application-specific GeoJSON foreign member. The base elevation below is an explicit local plane.

```json
{
  "type":"FeatureCollection",
  "origin":[0,0,0],
  "features":[
    {"type":"Feature","id":"shed","properties":{"base_m":3,"height_m":8},
     "geometry":{"type":"Polygon","coordinates":[[[0,0],[0.0001,0],[0.0001,0.0002],[0,0.0002],[0,0]]]}},
    {"type":"Feature","id":"survey","properties":{},
     "geometry":{"type":"Point","coordinates":[0,0,12]}},
    {"type":"Feature","id":"access","properties":{},
     "geometry":{"type":"LineString","coordinates":[[0,0,0],[0.0001,0,0]]}}
  ]
}
```

```sh
"$DCC" -b --factory-startup --disable-autoexec --python-exit-code 2 --python scripts/local_map.py -- site.json site.blend
```

Reopen `site.blend`. Inspect the shed near the origin, about 11.13 m east by 22.11 m north, with roof at local Z = 11 m. The point is an Empty at 12 m. The line is an edge mesh for alignment. In an otherwise empty scene frame all objects. There is no presentation camera or road surface. The scene carries `origin_lon_lat_h` and axes. Objects carry source IDs and kinds. Keep the input for attributes beyond these.

- Use unique short string IDs. Points and lines require three numbers per position. Building footprints require one closed, simple, nondegenerate 2D ring of at most 1,024 corners. Use `base_m` in local up and `height_m` **above that base**. Footprints use plan coordinates, flat caps and vertical sides. Inspect thin slivers and close vertices after conversion to mesh precision.
- The helper rejects holes, multi-geometries, legacy CRS overrides and positions beyond its 10 km local limit. This limit does not guarantee survey accuracy. Validate winding, self-intersections, tiny segments and height units in the source. For nontrivial parcels preserve holes and disconnected parts through a GIS workflow. Filling a courtyard changes occupancy, shadows and navigation.
- Retain the flat version before draping. Sample terrain near each footprint, compare corner height spread and choose a stepped foundation, retaining wall or raised base. Keep roofs level where construction requires it. Account separately for bridge decks, tunnels, entrances, grade separation and water surfaces.

## When using Blosm or another map importer

The [Blosm information branch](https://github.com/vvoovv/blosm/tree/d61f45dba7302141e6cfadefd36f1c9897821364) describes editions. The [release branch](https://github.com/vvoovv/blosm/tree/152cdd27128672ed4a6f45a32f25cf7122cc98df) contains the importer. An extension archive, its licence and source data access are separate requirements. Check its manifest, the installed host and an isolated import before touching a production file. Use a working Blender build as a staging area if a required extension is unavailable in Angelo, or reverse the handoff if the assets originated there.

1. In the [reviewed extension](https://github.com/vvoovv/blosm/blob/152cdd27128672ed4a6f45a32f25cf7122cc98df/docs/extensions.md), set an existing data directory even for a local OSM XML or PBF import. Coordinate filtering can keep whole crossing features. Split antimeridian extents. Check member completeness and duplicates when joining extracts. Request a small extent with a known road junction, building of measurable width and elevation feature. Record bounds and the returned feature count. A successful empty extent is still empty. Inspect skipped relations, clipped outlines, multipolygons, holes and tagged parts.
2. Inspect the saved geographic origin and terrain state. The pinned [projection utility](https://github.com/vvoovv/blosm/blob/152cdd27128672ed4a6f45a32f25cf7122cc98df/util/transverse_mercator.py) uses a transverse Mercator calculation. Do not equate that to this package's ENU projection. Reproject from geodetic inputs or validate shared control points before merging.
3. Resolve absolute height, minimum height and roof semantics before extruding. For a top 18 m above ground and a raised start at 4 m, a solid spans 14 m. Record which heights came from tags and which came from a level-count rule. Check units, terrain already applied, duplicate building envelopes and roofs counted twice.
4. For adjacent DEM tiles, use a shared sample grid, matching vertical conversion, neighbor overlap for normals and an explicit no-data mask. Compare shared edge positions and lighting. Preserve the last valid tile during streaming. Test removing one neighbor while standing on a crossing.
5. Reimport into a new collection. Compare moved, deleted, added and unchanged features by ID. Retain artist overrides separately. Reopen in the other host when delivery calls for it and verify linked imagery, UV scale, local origin and source metadata.
