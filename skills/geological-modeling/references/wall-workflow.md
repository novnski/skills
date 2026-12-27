# Build a bank that can turn back on itself

Use this for exposed, jointed rock beside a valley or inlet. It describes one open face as a lateral offset at each station and elevation. Several elevations can occupy the same ground location. A thin lip can cast a shadow and occlude the wall below. The model cannot enclose a cave, represent two independent walls on the same side at one station and elevation, or predict geology. Fit another piece, scan or volume where the section cannot describe the shape.

## Observe before choosing parameters

For a cool, humid inlet compare the [gorge study](https://x.com/Ben__Springer/status/2136946100019888199/photo/1) with a boat-level view at [Kalsvík on Kalsoy](https://commons.wikimedia.org/wiki/File:Kittiwakes_at_Kalsoy.jpg), the [Lysefjord photograph](https://www.hi.no/hi/nyheter/2022/mars/vannkraft-visker-ut-arstidene-i-fjordene) and [Múlagljúfur canyon](https://iuriefineart.com/products/ancient-world). Use the first for interrupted lateral shelves, the second for scale at a sea cliff, the third for the rock and water boundary and the last for overlap, wet pockets and a narrow cascade. These examples depict different settings. Select one dominant rock structure and adapt only compatible cues. The links are for study. Check rights separately before reusing any image or asset.

Place the photograph beside an ungraded render. Match the fraction of sky, the size of a ledge relative to the wall, the amount of bare plane between breaks and the elevation of the camera above the water. Avoid tuning the cliff against a distant panorama alone. For a full mountain use the range guide first. Retain the large divide and ridge network underneath the exposed reaches.

## First executable check

From the installed skill directory, using Node 22+ and a fresh output path:

```sh
node scripts/export-wall.mjs examples/bank.json bank.obj
```

The supplied section is 60 m long and yields 109,218 vertices and 217,000 triangles. Import with Y up and forward −Z in a clean Angelo or Blender scene. Verify the transformed world bounds. An importer can store the up-axis conversion on the object, leaving its local axes unchanged. Reopen the saved file. OBJ here contains positions and faces only. Keep the JSON source for edits. Recompute normals, map the surface and build any collision, cap, back and end returns in the host.

The command reports `minimumBank` measured outward from the channel center at Y=0 and `maxReturn`, the largest inward reach of a higher lip relative to a lower recess at a sampled station above that datum. Inspect the indicated section from the channel. In the example, near Z=19.28, the wall is at X≈26.23 at Y≈6.58 and X≈25.28 at Y≈9.47. At X≈25.75 a vertical ray from the lower recess encounters a roof. A large return alone cannot demonstrate a clear route, stable structure or realism.

## Shape the reach in metres

Edit a copy of the JSON. Each row is `[z, bankDistance, crestY, apronRise, apronRun, setback]`.

| Control | Meaning |
| --- | --- |
| z | Strictly increasing distance along the local Z axis. Change station spacing at bends, saddles and tributaries. |
| bankDistance | Nominal distance from the center at Y=0, before fracturing. Check actual clearance on the built mesh. |
| crestY | Positive nominal top elevation. Use distinct neighboring crests. Leave room for irregularity above the apron. |
| apronRise and apronRun | Vertical and lateral size of the loose foot. Give a talus fan a longer run than a scoured headland. |
| setback | Further lateral retreat of the upper wall. Small values favor steep faces, larger values form shoulders. |
| side and base | Side 1 faces −X, side −1 faces +X. A negative base continues below the water. Check that submerged sides stay apart. |
| spacing | Approximate sample interval in metres. The tallest nominal section determines the row count. Refine near significant lips. |
| seed, dip, strength | Integer variation key, change in the bedding coordinate per metre of Z and amplitude of relief. Positive dip lowers constant-coordinate beds toward +Z. A zero-strength build isolates the primary profile. |

Set different stations and seeds for opposite sides. Match the dominant dip where a unit crosses the channel. Give the two sides different apron lengths and failures. Avoid mirroring one wall. On a long sweep, bake one master and split it along existing edges, sharing boundary positions, normals and attributes. Separate calls interpolate different rows and do not guarantee matching seams. The helper rejects more than four million vertices per build. Project budgets are usually much smaller. Estimate memory for both CPU and GPU, including normals and extra render targets.

## Three.js integration

Copy the module and JSON into a private study preserving their relative locations. Serve the files locally. Use the host's existing Three.js import and scene.

```js
import { buildWall, sampleWall } from './scripts/rock-wall.mjs';
const options = await (await fetch('./examples/bank.json')).json();
const wall = buildWall(options);
const geometry = new THREE.BufferGeometry();
geometry.setAttribute('position', new THREE.BufferAttribute(wall.positions, 3));
geometry.setAttribute('rockFields', new THREE.BufferAttribute(wall.fields, 3));
geometry.setIndex(new THREE.BufferAttribute(wall.indices, 1));
geometry.computeVertexNormals();
geometry.computeBoundingBox();
geometry.computeBoundingSphere();
const surface = new THREE.MeshStandardMaterial({ color: 0x888888, roughness: 0.92 });
const bank = new THREE.Mesh(geometry, surface);
scene.add(bank);
console.log(sampleWall(wall, 19.28, 6.58));
```

Use a broad environment light and a raking light. Inspect the bank from the center line and across its end. WebGPU can use the same arrays with the existing node material. The optional `rockFields` channels store hard-face blend, a joint-related recess cue and local openness estimated over eight directions. They are dimensionless artistic inputs. The last channel samples only this wall and does not include other meshes, cast shadows or true global illumination. Bind these attributes in the receiving shader or explicitly bake them. A standard gray material ignores them.

For measured relief, pass `detail(z, y, hard, side)` as a function in the options object. Return a finite signed offset in metres before strength scaling. Positive values cut farther into the bank. Use a calibrated, centered linear displacement source and preserve its physical scale. Keep the two sides in a shared material frame. Bake expensive sections once. Changing a texture in a later pass cannot update the silhouette.

## Connect water, deposits and roots

`sampleWall(wall, z, y)` returns the exact X position on an original triangle, its index, three vertex indices and barycentric weights. It returns null outside the surface. Sample in the original local frame before transformations. Rebuild or requery the consumer after simplification, cutting or displacement. For rigid placement transform the point with the object matrix and normals with its normal matrix.

- Trace the still shoreline at the actual tide elevation, then check the crest and trough against the final displaced surface. Cross-check with ray hits at a shelf, a chute and a quiet patch. Include loose obstacles in the final wet boundary. An overhang can have dry ground above connected water.
- Choose stable triangle anchors on eligible exposed supports. Sample triangle area and use barycentric weights. Test the entire footprint of a large block. Settle its low points, bury an appropriate fraction and darken real contacts. Grow sparse clumps in the remaining soil. Reject isolated pebbles stuck high on a bare vertical plane.
- Stitch the top into a shoulder using every original boundary vertex. End strips inside another mass. Inspect the opposite angle, reflection and a low view for open backs. For an enclosed world author the missing volume before collision or navigation tests.

## Reject an attractive failure

First look at geometry without grass, loose stones, mist or effects. Then restore loose material, inspect true contacts and compare neutral and intended lighting. A regular horizontal stack needs ruptures and unequal layer survival. Inflated cushions need longer quiet planes separated by real cuts. A vertical smear needs more samples up the face or a new surface frame. A circular silhouette needs sufficient curve segments. A landform with excellent detail only in the lower third still needs a new upper profile. Compare the first and last frames of a round trip and inspect the worst intermediate frame.
