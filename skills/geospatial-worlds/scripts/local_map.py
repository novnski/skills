"""Small planar building and survey blockout in an empty Blender or Angelo process."""
import json
import math
import os
import sys
from pathlib import Path

import bpy


def require(test, reason):
    if not test:
        raise ValueError(reason)


def number(x):
    require(type(x) in (int, float) and math.isfinite(x), "Expected a finite number")
    return x


def terrestrial(coord):
    require(isinstance(coord, list) and len(coord) == 3, "Use [longitude, latitude, ellipsoid height]")
    lon, lat, h = map(number, coord)
    require(abs(lon) <= 180 and abs(lat) <= 90, "Invalid WGS84 coordinates")
    lon, lat = math.radians(lon), math.radians(lat)
    a, f = 6378137.0, 1 / 298.257223563
    e2 = f * (2 - f)
    n = a / math.sqrt(1 - e2 * math.sin(lat)**2)
    r = (n + h) * math.cos(lat)
    return r * math.cos(lon), r * math.sin(lon), (n * (1 - e2) + h) * math.sin(lat)


def project_at(origin):
    ox, oy, oz = terrestrial(origin)
    lon, lat = map(math.radians, origin[:2])
    sl, cl = math.sin(lon), math.cos(lon)
    sp, cp = math.sin(lat), math.cos(lat)

    def local(coord):
        x, y, z = terrestrial(coord)
        x, y, z = x - ox, y - oy, z - oz
        meridian = cl*x + sl*y
        east, north, up = cl*y - sl*x, cp*z - sp*meridian, cp*meridian + sp*z
        require(math.hypot(east, north, up) <= 10000, "Split sites beyond 10 km from the origin")
        return east, north, up

    return local


def cross(a, b, c):
    return (b[0]-a[0])*(c[1]-a[1]) - (b[1]-a[1])*(c[0]-a[0])


def intersect(a, b, c, d):
    for axis in (0, 1):
        if (max(a[axis], b[axis]) < min(c[axis], d[axis])
                or max(c[axis], d[axis]) < min(a[axis], b[axis])):
            return False
    return cross(a,b,c)*cross(a,b,d) <= 0 and cross(c,d,a)*cross(c,d,b) <= 0


def building(rings, props, origin, local):
    require(len(rings) == 1, "Use a full GIS importer for interior rings")
    ring = rings[0]
    require(4 <= len(ring) <= 1025 and ring[0] == ring[-1], "Expected one closed ring of 3–1024 corners")
    require(all(isinstance(p, list) and len(p) == 2 for p in ring), "Planar footprints need 2D positions")
    base, height = number(props["base_m"]), number(props["height_m"])
    require(height > 0, "Building height must be positive")
    xy = [local([*p, origin[2]])[:2] for p in ring[:-1]]
    n = len(xy)
    require(len(set(xy)) == n, "Repeated footprint corner")
    for i in range(n):
        a, b = xy[i-1], xy[i]
        require(abs(cross(a, b, xy[(i+1) % n])) > 1e-8, "Remove degenerate corners")
        for j in range(i+2, n):
            if i == 0 and j == n-1:
                continue
            require(not intersect(a, b, xy[j-1], xy[j]), "Self-intersecting footprint")
    twice_area = sum(cross((0,0), xy[i-1], xy[i]) for i in range(n))
    require(abs(twice_area) > 1e-6, "Empty footprint")
    if twice_area < 0:
        xy.reverse()
    verts = [(x,y,z) for z in (base, base+height) for x,y in xy]
    faces = [tuple(reversed(range(n))), tuple(range(n,2*n))]
    for i in range(n):
        j = (i+1) % n
        faces.append((i,j,j+n,i+n))
    return verts, [], faces


def main():
    require(bpy.app.background and not bpy.data.filepath, "Start a fresh background process without a project")
    source, dest = map(Path, sys.argv[sys.argv.index("--")+1:])
    require(dest.suffix == ".blend" and not os.path.lexists(dest), "Choose a new .blend output")
    data = json.loads(source.read_text(encoding="utf8"))
    require(data["type"] == "FeatureCollection" and data["features"] and "crs" not in data,
            "Use a nonempty WGS84 FeatureCollection with an explicit origin")
    local = project_at(data["origin"])
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    scene.unit_settings.scale_length = 1.0
    scene["origin_lon_lat_h"] = [float(v) for v in data["origin"]]
    scene["axes"] = "WGS84 local east north up, metres"
    for feature in data["features"]:
        name, geom = feature["id"], feature["geometry"]
        require(feature["type"] == "Feature" and isinstance(name, str) and name.strip()
                and len(name.encode()) <= 63 and name not in scene.objects, "Use short unique feature IDs")
        kind, coords = geom["type"], geom["coordinates"]
        if kind == "Point":
            obj = bpy.data.objects.new(name, None)
            obj.location = local(coords)
        else:
            if kind == "LineString":
                verts = [local(p) for p in coords]
                require(len(verts) >= 2 and all(a != b for a,b in zip(verts, verts[1:])), "Invalid route")
                edges, faces = [(i,i+1) for i in range(len(verts)-1)], []
            elif kind == "Polygon":
                verts, edges, faces = building(coords, feature["properties"], data["origin"], local)
            else:
                raise ValueError("Unsupported geometry " + str(kind))
            mesh = bpy.data.meshes.new(name)
            mesh.from_pydata(verts, edges, faces)
            require(not mesh.validate(), "Host repaired invalid geometry. Check " + name)
            mesh.update()
            obj = bpy.data.objects.new(name, mesh)
        obj["source_id"] = name
        obj["source_kind"] = kind
        scene.collection.objects.link(obj)
    bpy.context.view_layer.update()
    require("FINISHED" in bpy.ops.wm.save_as_mainfile(filepath=str(dest.resolve())), "Save failed")
    print("Local map saved", len(scene.objects), "features")


if __name__ == "__main__":
    main()
