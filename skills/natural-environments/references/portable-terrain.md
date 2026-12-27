# Stream a planted bank across a tile boundary

Use this route when terrain must agree across native and browser hosts. Start with a small crossing that includes an asymmetric slope, high ground, a wet edge and a planted patch. Keep a separate mesh for an undercut. A sampled grid holds just one height per horizontal point.

## Decide what must survive a reload

1. Hold a single origin, height datum, row direction, sample spacing, generation seed and master revision fixed. Independent tiles must reconstruct the same shared positions, slope normals, triangles and rooted plants as a continuous grid. Check in reverse load order.
2. Withhold a required border sample. Supply a missing height, a collapsed coordinate, a nonfinite value or excessive candidate count. Reject each bad update and keep the last good data available.
3. Reduce density, then restore it. Surviving roots must retain face, slot, weights, variation and yaw. Reconstruct each center from its triangle. Check hard water and slope exclusions separately from the soft soil mask. Reverse the face order and compare placements by key. Give two different faces the same ID and verify that the previous placements survive the rejected load.
4. Cross the boundary in both directions in the intended host. Unload and restore the neighbor. Check actual rendering, collision, shadows, reflections and plant coverage independently. A numeric replay only proves the evaluated data.

## Independent reference

A synthetic bank has five samples across and three down, 2 m spacing, northwest sample center 4 m west and 3 m north of the origin and a 100 m vertical datum. The north-first heights in metres are `[102,102,102,103,104, 101,101.5,102,101,103, 99,100,100,99,101]`. Soil weights are `[1,1,0,1,1, 1,1,1,1,1, 0,0,0,0,1]`.

For a comparison with [relief-grid.mjs](../scripts/relief-grid.mjs), use local `origin: [-4,-3]`, `cell: 2`, `datum: 100` and the default vertical scale. In [root-sites.mjs](../scripts/root-sites.mjs) use seed 843. Exclude sites below 0.4 m local height or with an upward normal component below 0.65. Otherwise interpolate the three soil values using the root weights and clamp to [0,1]. This yields 21 accepted sites at density 1 and 64 at density 3 per square metre. The first site sits near (−3.242285, 1.209337, −1.039817) m.

## Run from the installed skill directory

Use an existing C++20 compiler with the standard library. The [header](../scripts/terrain.hpp) has no engine or project dependencies. This shell example writes an executable into a fresh temporary directory. Expect 16 faces and 64 roots.

```sh
work=$(mktemp -d) || exit 1
c++ -std=c++20 -O2 -Wall -Wextra -Wpedantic -I . -x c++ - -o "$work/bank" <<'CPP'
#include "scripts/terrain.hpp"
#include <cstdio>

int main() {
    using namespace creative::terrain;
    const Grid grid{5, 3, 2, -4, 3, 100};
    const double heights[]{102,102,102,103,104, 101,101.5,102,101,103, 99,100,100,99,101};
    const double soil[]{1,1,0,1,1, 1,1,1,1,1, 0,0,0,0,1};
    const Window input{{0, 0, 5, 3}, heights};
    Mesh bank;
    std::vector<Root> plants;
    if (build_tile(grid, input, {0, 0, 4, 2}, bank) != Status::ok) return 1;
    if (scatter(bank, soil, {3, 843, 0.65, 0.4, 500}, plants) != Status::ok) return 2;
    std::printf("%zu faces, %zu roots\n", bank.faces.size(), plants.size());
    return bank.faces.size() == 16 && plants.size() == 64 ? 0 : 3;
}
CPP
"$work/bank"
```

## Tile and placement contract

- `Grid` gives master sample columns, rows, square spacing, west and north sample-center coordinates, then vertical datum. Input is a local metric grid, already projected. Read [map registration](map.md) before combining data. For an ASCII grid shift a lower-left corner by half a cell in both axes, then go north by `(rows − 1) × cell_m`. Keep world subtraction in double precision.
- `Window` borrows a north-first rectangle of samples only for the call. Supply an optional finite NoData sentinel as its third field. Resolve missing samples deliberately. Bake any height adjustments upstream. The output is right-handed (east, height minus datum, −north) in metres. Positions round through float32 before diagonal selection to match the JavaScript example. If coordinates collapse, move the local anchor closer.
- All rectangles use zero-based column, row, width and height. The output rectangle counts **cells**. A 4 by 2 cell bank uses 5 by 3 samples. Split it into west `{0,0,2,2}` and east `{2,0,2,2}`. They own disjoint cells, share the column at index 2 and use sample windows `{0,0,4,3}` and `{1,0,4,3}` respectively. The extra column enables the same slope normal from either side. Supply the equivalent halo in rows. Use one-sided differences only at the master boundary. This halo cannot resolve a whole upstream watershed.
- A tile owns its points, smooth normals and faces. Every face carries a stable master ID and three tile-local indices. Choose the smaller height jump, preferring northeast to southwest on a tie. Keep one master revision and resolution for placement. Different sample spacing needs a transition mesh and rechecked attachment. Compare edge normals in the receiver before replacing them with locally recomputed normals.
- `Planting` gives density, unsigned 32-bit seed, minimum upward normal component, minimum local height and maximum attempted candidates. `scatter` accepts a tile-local probability per point or an empty span for full coverage. It samples true triangle area and uses the face normal for slope. For each soil probability, the three weights follow the face's index order. Candidate identity is the master revision, layer, seed, face ID and slot. Sort by face and slot before comparing tile batches. Remeshing invalidates this correspondence. Transfer approved anchors instead of regenerating them on a simplified mesh.
- Each face ID must be unique within a mesh, even if the face produces no plants. IDs may be sparse or out of order. A duplicate returns `Status::invalid_mesh` from `scatter`. Between separate calls the host owns the master revision and must assign each cell to just one active tile. Replace a reloaded tile's previous batch before combining the active roots.
- Both calls replace output only on success. Check `Status` before publishing it. Keep the last valid tile and roots until both replacements succeed. A tile permits up to four million vertices, master face IDs fit in 32 bits, and expected candidates per triangle cannot exceed one million. Choose a much smaller working budget based on temporary and resident data, including the previous tile. Degenerate faces contribute no sites. The sampler has no competition or spacing pass. For mature trees resolve overlaps across a wider [population halo](population.md).
- Use [rooted vegetation](root-sites.md) for tip motion and density changes. Keep the root in its original location. For shared weather, sample the exposed world air velocity at the same position and time as the other receivers. Use its direction and a calibrated response to speed. Avoid a second gust or exposure factor. Keep recent water contact separate from the long-term planting mask.

## Bind and verify

A Godot C++ GDExtension can copy the accepted arrays to its mesh and instance data. A TypeScript adapter can copy WebAssembly output for Three.js. These are integration targets. The header itself contains no bindings. Keep vectors, spans and C++ layouts inside C++. Use explicit lengths, fixed-width scalars, stable ownership and a versioned C interface for borrowed or copied buffers. In WebAssembly reacquire views after memory growth. Release host resources on replacement and unload.

Use matching floating-point settings for parity runs. Disable fast math and contraction when checking threshold decisions. Compare IDs and topology exactly. Compare coordinates, angles and normals with stated tolerances. If an edge changes its diagonal or a candidate crosses a cutoff, record the input and the first differing value before publishing the tile.

Check the front side in each renderer. Convert winding, axes and units once at binding, preserve canonical IDs and use the matching ordered weights. Apply any rebasing to terrain, roots, collision, cameras, shadows and atmospheric history together. Test an eastbound crossing, a turn back and a low-resolution view. Capture numeric seams and plant identities separately from an actual host image, frame time and resident memory.
