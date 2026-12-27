# Browser playback through Wasm

Use this path when the browser needs the same sampler as the native host. Keep the GLB loader, scene objects, camera, input clock and renderer in the browser. Only the normalized data and an explicit time cross the boundary. A renderer can consume the resulting transforms through either WebGL or WebGPU. Validate each renderer separately.

## Build the pair

Activate an Emscripten SDK. From the installed skill directory, set `OUT` to a fresh build directory outside the skill. This targets single-threaded wasm32 with growth enabled. The TypeScript wrapper uses typed arrays as declared by TypeScript 5.9.

```sh
mkdir -p "$OUT"
em++ scripts/pose.cpp -std=c++20 -O2 -fexceptions --no-entry \
  -sENVIRONMENT=web -sMODULARIZE=1 -sEXPORT_ES6=1 \
  -sALLOW_MEMORY_GROWTH=1 -sABORTING_MALLOC=0 \
  -sEXPORTED_RUNTIME_METHODS=HEAPU8 \
  -sEXPORTED_FUNCTIONS=_malloc,_free,_p3_version,_p3_asset_create,_p3_asset_destroy,_p3_player_create,_p3_player_destroy,_p3_sample,_p3_reset,_p3_node_count,_p3_local,_p3_world \
  -o "$OUT/core.mjs"
cp scripts/pose.ts "$OUT/"
```

Compile `pose.ts` into your host. Serve `core.mjs` and `core.wasm` together over HTTP with JavaScript and `application/wasm` content types. If the bundler renames the binary, supply Emscripten's `locateFile` option. Load this pair once per address space. The wrapper checks the ABI and the C++ side copies the arrays during creation. Asset data follows `scripts/pose.h`. Supply ordinary numeric arrays, with times in seconds and glTF source indices preserved.

```ts
import { createPoseAsset, type PoseData, type PoseModule } from "./pose.js";

const url = new URL("./core.mjs", import.meta.url);
const module: PoseModule = await (await import(url.href)).default();

export function loadPlayer(data: PoseData) {
  const asset = createPoseAsset(module, data);
  try {
    return asset.createPlayer();
  } finally {
    asset.dispose(); // Existing players retain the clip.
  }
}
```

To share a clip, call `asset.createPlayer()` once per instance before releasing the asset. Call `player.dispose()` when its owner leaves the scene. Keep each instance on its owning thread. The views from `local()` and `world()` are borrowed. Treat them as read-only, consume them immediately and reacquire after a sample, reset or any operation that could grow memory. Use `.slice()` for a snapshot. Never store a borrowed view in scene data. A failed sample throws and leaves the preceding pose intact.

## Apply to Three.js

Pair the sidecar with the exact GLB by content digest. For a single-scene hierarchy, traverse the loaded scene and read `gltf.parser.associations.get(object)?.nodes` where available. Build a dense table by original index. Reject duplicates, omissions, unexpected parents and mismatched semantic bindings before writing. A mesh can have extra primitive children. Leave those alone. If the loader loses indices, require a verified mapping from the import step. Rebuild it on reload.

For an ordinary unskinned hierarchy with a validated binding, take sole control of local matrices. Keep placement on the scene parent. Supplying world matrices as locals applies parent transforms twice.

```ts
import type { Object3D } from "three";
import type { PosePlayer } from "./pose.js";

export function seek(player: PosePlayer, seconds: number, root: Object3D,
                     nodes: readonly Object3D[], parents: readonly number[],
                     sourceIndex: (node: Object3D) => number | undefined) {
  if (nodes.length !== player.count || parents.length !== player.count) {
    throw new Error("Stale pose size");
  }
  for (let i = 0; i < nodes.length; ++i) {
    const parent = parents[i] === -1 ? root : nodes[parents[i]];
    if (!nodes[i] || sourceIndex(nodes[i]) !== i || !parent || nodes[i].parent !== parent) {
      throw new Error("Stale hierarchy");
    }
  }
  player.sample(seconds, false); // Pass true to loop.
  const local = player.local();
  for (let i = 0; i < nodes.length; ++i) {
    nodes[i].matrixAutoUpdate = false;
    nodes[i].matrix.fromArray(local, i * 16);
  }
  root.updateMatrixWorld(true);
}
```

Do not run a mixer or write TRS on these same nodes. If returning control to another system, restore its saved local state and update flags first. Compare `matrixWorld` to `player.world()` with identity placement or include placement on the expected side. Use a second loaded scene for an independent mixer check, including step boundaries, the duration endpoint, reverse seeks and negative loop times. For a throughput study, record the sample cost separately from binding, hierarchy propagation and rendering. Track heap capacity before and after playback, then force growth separately to test view renewal.
