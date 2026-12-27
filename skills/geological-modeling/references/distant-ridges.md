# A mountain behind the cliff

At the hero camera, mark the skyline, an opening between the middle spurs, and the last overlapping divide. Inspect at the delivery size. A ridge covering forty vertical pixels needs a convincing contour and separation. Extending a close rock generator to the horizon often repeats the same fracture rhythm at several apparent scales.

## Start with a place that explains the view

For a narrow northern inlet, compare [Reine and the mountains around Reinefjord](https://visitlofoten.com/en/activity/places/reine/) with a sea-level view of [Kalsoy](https://commons.wikimedia.org/wiki/File:Kittiwakes_at_Kalsoy.jpg). Observe which slopes terminate in water, which retain soil, how large the saddles are and where cloud hides the summit. Separate near rock detail from the structure of an entire divide. These are visual references. Check rights separately for assets.

Choose an elevation grid with at least one complete ridge beyond the visible gap. The range guide in this skill explains [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) and the [source credits](https://github.com/tilezen/joerd/blob/master/docs/attribution.md). Another source is [Copernicus DEM](https://registry.opendata.aws/copernicus-dem/), a surface product that may include trees and structures. Verify attribution, local spacing and vertical datum. Never treat an RGB screenshot as elevation. Adjacent terrain tiles often have finer pixels than the underlying measurement. Inspect a cross-section before increasing mesh density.

## Build a real mesh

Use `scripts/relief-grid.mjs` on a north-first array in row-major order, with samples in metres and square horizontal cells. Stitch adjacent elevations first, resolve missing values and remove duplicate samples at shared borders. For accurate large areas reproject to a metric grid. Keep survey coordinates outside the local floating point scene.

```js
import { reliefGrid } from './scripts/relief-grid.mjs';
// Input: columns, rows, metres (one elevation per sample), dx (source spacing),
// sea (source water datum) and sceneScale (uniform scene units per metre).
const cell = dx * sceneScale;
const terrain = reliefGrid({
  width: columns, height: rows, elevations: metres, cell,
  origin: [-(columns - 1) * cell / 2, -(rows - 1) * cell / 2],
  datum: sea, vertical: sceneScale, noData: -9999
});
const g = new THREE.BufferGeometry();
g.setAttribute('position', new THREE.BufferAttribute(terrain.positions, 3));
g.setIndex(new THREE.BufferAttribute(terrain.indices, 1));
g.computeVertexNormals();
g.computeBoundingSphere();
```

The origin is the center of the northwest sample. Local +X is east, +Y up and +Z south. Elevation is (sample − datum) × vertical. The optional adjust(x, z, y) callback returns the final local height. Bounds min and max include adjustments. Triangles use the diagonal with the smaller height jump. The helper rejects invalid samples, collapsed floating-point coordinates and builds over four million vertices. If partitioning, use shared edge positions and a neighbor halo before trimming and stitching normals. Do not render a visible open tile boundary.

## Integrate a fictional analogue

1. First use a uniform scale. Compute exaggeration as vertical × source spacing / cell. A 14 m grid staged at 0.56 scene units per cell with vertical 0.08 doubles the slope. If peaks resemble needles, check this ratio before changing the rock shader. For real-world requests retain physical scale.
2. Keep the navigable center and near banks fixed. Blend the far relief over a broad overlap behind the last shoulder, with a smooth transition in height and slope. Keep at least one sideways gap. Inspect a section through the blend for a flat platform where a maximum, fixed offset or clipped sea mask filled the whole valley. Check from both ends for holes between the shoulder cap and the terrain. Use a closed return where the viewer can see the back.
3. Use coarse gradients to distinguish exposed ridges, collecting hollows and snow-retaining shelves. Add selective relief tied to the rock unit and drainage direction. Filter detail at the actual pixel footprint. Repeating an identical crack texture on every far peak flattens the apparent distance.
4. Check the far plane, reflection clip, depth precision and atmosphere together. Inspect the whole sweep and the widest lens. Start with a neutral sky. Keep clear air on the nearest lip, separate successive ridges by path length and let low cloud interrupt part of a distant wall. Preserve an actual contour below the mist. Reproject the same landscape into the final boat or character camera, including the reverse view.

For a comparable still and movie test, use the same terrain revision, camera pose, vertical field of view, aspect, clock, exposure and output transform. Compare the original frame with its encoded equivalent before blaming compression. A separate film can have a different mesh even when its foreground animation is identical.
