# Get rock geometry into a real scene

Start with the current software, lockfile, axes, units, budget and rights. Keep one local source record per asset with its URL, rights, revision or digest, physical size, transform and edits. Try the smallest representative section before fetching a collection. Prefer project assets if they already meet the shape test. Public demos are visual references. Do not extract their assets or assume their dependencies.

## Route A · Fit a scan

[Poly Haven models](https://polyhaven.com/models) offer [CC0 asset files](https://polyhaven.com/license). Check [API usage](https://polyhaven.com/our-api) separately. Credit Poly Haven visibly when serving its live data. The optional CLI runs from this skill folder on Node 22+ with network access. Without an output directory it fetches metadata only. Inspect that plan, then choose a **new** directory under an existing parent.

```sh
node scripts/fetch-scan.mjs namaqualand_cliff_02 2k
node scripts/fetch-scan.mjs namaqualand_cliff_02 2k ./rock-study
```

Import the listed .gltf with its .bin and textures in their relative locations. Keep source.json with the build inputs. SHA-256 records local identity for later comparisons. Check the published file sizes and open the result. The helper handles standard external glTF sets up to 256 MiB at 1k, 2k or 4k. For another layout, unavailable API or terms that require manual access, use the asset page or local approved geometry. The resolution selector can leave the triangle count unchanged.

| Candidate and measured glTF extent, approximately | Appropriate use | Inspect first |
| --- | --- | --- |
| [Namaqualand Cliff 02](https://polyhaven.com/a/namaqualand_cliff_02), 20 m wide | Broken blocks and deep joints | Dry regional source. Reconcile the weathering history and palette with the host |
| [Mountainside](https://polyhaven.com/a/mountainside), 10 m tall | Angled beds and angular slivers | A strong dip can contradict an adjacent wall |
| [Rock Face 02](https://polyhaven.com/a/rock_face_02), 2.7 m wide in the tested file | A smaller lip with an actual underside | Measure the downloaded node in world space. Catalog and mesh bounds can differ |
| [Coastal Cliff 01](https://polyhaven.com/a/coastal_cliff_01), 92 m wide, [04](https://polyhaven.com/a/coastal_cliff_04), 87 m wide | Broad softer shore, erosion, wet toe | Open edges and large buffers. These are weak substitutes for a sharply jointed wall |

In Angelo or Blender import glTF into a separate collection, apply the site transform once and retain an untouched source. Crop along a joint, keep the UVs, adapt the outer margin to the host and bury the back, sides and bottom. Protect exposed features from the wrap. Check an oblique section for gaps and top caps. Reopen a GLB export. For a Three.js project use the existing revision's [GLTFLoader](https://threejs.org/docs/pages/GLTFLoader.html) over local HTTP.

```js
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Box3, Vector3 } from 'three';
const {scene: face} = await new GLTFLoader().loadAsync('./rock-study/namaqualand_cliff_02_2k.gltf');
face.updateMatrixWorld(true);
console.log(new Box3().setFromObject(face, true).getSize(new Vector3()));
scene.add(face); // scene is the receiving Three.js scene
```

If the host overrides materials during deferred rendering, carry a unique surface ID and UVs or baked attributes into its geometry pass. Bind the rock branch **before** any catch-all ID ranges. Pass normals in the correct space, decode base color once, preserve linear roughness and verify the same ID in the mirror. A geometry-only import can inherit the old plastic treatment. Re-evaluate shadow, sky shelter and contact fields. Reduce hidden faces and test the actual frame cost before repeating.

## Route B · Generate a reach on Three.js

[GeoloJS guide](https://github.com/maxliebscher/GeoloJS/blob/3ceb658a958eac903859b1f579dba0100ad35134/docs/guide.md#gorges-and-rockfall) · [interactive gorge](https://maxliebscher.github.io/GeoloJS/?view=gorge&gorge=alpine). The pinned MIT 0.9.0 source supports Three.js >=0.185 and <0.189. Inspect the package and third-party terms. Use the host package manager in a scratch project. This npm example reproduces the r187 check. Keep the host version if compatible. If incompatible, run separately and bake static geometry, retaining the source controls. Avoid two Three.js runtimes in one scene.

```sh
npm install --ignore-scripts --save-exact three@0.187.0 https://github.com/maxliebscher/GeoloJS/archive/3ceb658a958eac903859b1f579dba0100ad35134.tar.gz
npm ls three geolojs
```

Save as `reach.mjs` beside the test project's package manifest. The function builds two intervals in metres, Y up. It does not load a renderer or assets.

```js
import { gorge, gorgeAnchors } from 'geolojs';
import { geometry } from 'geolojs/three';

export function reach(lod = 'near', rockfall = true) {
  const { sections } = gorge({
    seed: 73, lod, material: 'limestone', scree: 9, rockfall,
    stations: [
      { id:'mouth', center:[0,0,7], width:7, left:8, right:7, fall:'right' },
      { id:'bend', center:[0.6,0.1,0], width:6, left:7, right:8, recess:'left' },
      { id:'head', center:[0,0.2,-7], width:5.5, left:8, right:9 }
    ]
  });
  return sections.map(s => ({
    rock: geometry(s.rock), bed: geometry(s.bed), anchors: gorgeAnchors(s),
    placements: s.placements, pairs: s.fracture?.pairs
  }));
}
```

```sh
node --input-type=module -e "import {reach} from './reach.mjs'; for(const s of reach()) console.log(s.rock.index.count/3, s.anchors.length, s.pairs?.length)"
```

For each interval add both geometries as meshes. Start with a neutral standard material. Compare `reach('near', false)`, `reach('near')` and `reach('far')`. Inspect the original socket, resting block, through-route, bed seam and background closure. The first interval at this pin yields 17,090 rock triangles and 277 fracture pairs. These are authored resting poses. Simulate impacts separately if the brief calls for them. A gorge is a whole reach. For an existing fjord register only a suitable wall and preserve its stream.

For a node renderer examine `gorgeMaterial` in `geolojs/webgpu`. Read `gorgeMask` as normalized soil, wetness, fracture and cover. Carry `rockPosition` for detached grain. Reproject filtered anchors after changing LOD and retain stable keys. Supply water, sky and surroundings separately. Check slope and root volume before dressing anchors. If the default result looks scalloped, replace selected sections with quieter planar faces and weathered broken edges, then add irregular talus and cover. A predefined corridor rarely matches a specific reference on its own.

## Route C · Offline solid construction

[Implicit block study](https://aparis69.github.io/public_html/projects/paris2020_Blocks.html) and [MIT research implementation](https://github.com/aparis69/Rock-fracturing/tree/b91965b3011ed269cbc3a051b00c9b284aaa2e36). Inspect the pinned source in a scratch folder. Start with the supplied Objs samples, or on a compatible GNU build host use `cd G++ && make && ./Out/RockFracturing` there. Open one output in the DCC. OBJ has no reliable scale, so measure, orient, rebuild normals as needed and seat it in the test section. The reconstruction omits tiling and implicit replication. Use it for offline shape studies. Offline without packages, use the hand-authored strip and detached wedge in the section guide.
