# Sprite Scenes

Choose the readable action first. Sketch its silhouette, spacing and the instant of contact or reversal. Assign depth, pivot and timing by what the sprites represent. Let secondary motion inherit direction and energy from the event. Remove the layer if the action reads better without it.

**Follow the source.** Decide when a mark detaches and which part of the source velocity it keeps. Stage the leading shapes before filling in smaller particles. For moving emitters, parallax planes, capacity and neighborhood costs read `references/emission.md`.

## Prepare and animate

Pack images with compatible blend and sampling settings together. Preserve the original frame pivot when trimming transparent borders. Extrude the edge texels into the atlas gutter. Keep translucent draw order stable. Group by texture only where reordering cannot change the image.

## Play a bounded layer in C++20

Use [sprites.hpp](../scripts/sprites.hpp) for a reusable pool with deterministic motion. A hand-drawn exposure sheet can still supply the frames. Keep positions in one logical 2D space, velocities in units per second and accelerations in units per second squared. Choose a tick in seconds and convert designed lifetimes to positive whole ticks once. A sprite with a lifetime of two ticks appears at birth and one tick later. It retires before the third draw.

1. Keep one `Pool<N>` and one `Random{seed}` per independently replayed layer. Their storage belongs to the instance. Budget two draw arrays plus free and retired slots. Allocate large instances off the stack. Validate counts and lifetimes before narrowing to unsigned integers. Use a positive increasing 64-bit birth sequence, separate from source event IDs. Give each spark its own number even when one strike emits many.
2. Emit initial births at tick zero. For every elapsed tick call `step(dt, acceleration)` once with the same positive interval. On failure the previous state survives. Consume `retired()` before the next births. Release a resource only if both ID and slot still match. For `Status::accepted` use `draws().back().key` to assign its frame. Count `full` attempts separately and correct `invalid` inputs. Keep random draws in a defined order even at saturation.
3. Submit `draws()` in birth order. Use the slot to address a resource and `progress()` for its lifetime curve. Copy borrowed spans before mutation or handoff to another thread. For a seek restore the pool, random stream, event cursor and fractional emission remainder from the same checkpoint, or rebuild them from tick zero. Replay each intervening tick without firing external sounds. Repeated presentation of the same tick never advances the pool.
4. In a Godot C++ GDExtension, keep textures and draw submission in the scene adapter. Project a 3D emitter through the active camera once for a screen layer. A detached world-space mark needs its own world trajectory and reprojection. Clear slot bindings on scene exit. A Wasm and TypeScript adapter copies the agreed numeric records before memory can grow. Preserve 64-bit IDs with two words or BigInt.

Set `out=$(mktemp -d)` and save the example as `$out/strike.cpp`. From the skill directory run `c++ -std=c++20 -I . "$out/strike.cpp" -o "$out/strike" && "$out/strike"`. The remaining spark is in slot 1 and has risen one logical unit in a top-left coordinate system.

```cpp
#include "scripts/sprites.hpp"
#include <cstdio>

int main() {
    namespace s = creative::sprites;
    s::Pool<2> layer;
    if (layer.emit(1, {8, 8}, {}, 1) != s::Status::accepted ||
        layer.emit(2, {8, 8}, {0, -8}, 4) != s::Status::accepted ||
        !layer.step(.125)) return 1;
    const auto& spark = layer.draws().front();
    std::printf("slot %u y %.1f\n", static_cast<unsigned>(spark.key.slot), spark.p[1]);
}
```

For a filtered layer `trail_bounds` covers a centred disk travelling at constant velocity through a trailing shutter. Subdivide curved paths, union the measured extents and include displacement separately. Check for an empty optional on invalid input. For atlas placement and independent replay checks follow [the emission guide](emission.md).

## Existing JavaScript hosts

Copy `scripts/sprites.mjs` for bounded trails or bursts in a host renderer. It uses logical units per second, a fixed capacity and stable slot IDs. `emit` returns a slot or -1 when full. Set the sprite image or atlas region once on allocation. `visit` reads live slots in birth order. Recycle the matching visual on retirement. For a recorded replay, feed identical events at fixed ticks and reset the pool and seed.

```js
import { spritePool, seeded, trailBounds } from "./sprites.mjs";
const pool = spritePool(256), random = seeded(8);
function onStrike(x, y, vx, vy) {
  for (let i = 0; i < 12; i++) {
    const slot = pool.emit(x, y, vx * random(), vy * random(), 0.15 + random() * 0.3);
    if (slot < 0) break;
    assignFrame(slot, i % 3);
  }
}
function tick(dt) {
  pool.advance(dt, 0, gravity, releaseSprite);
  pool.visit((slot, x, y, age, vx, vy) => {
    const bounds = trailBounds(x, y, radius, vx, vy, exposureSeconds, blurRadius);
    drawSprite(slot, x, y, 1 - age, bounds);
  });
}
```

Supply the host drawing and recycling functions. Use a single ticker. Update transforms and opacity in dynamic buffers. Upload static frame data only on allocation or an actual frame change. For hand-drawn cycles, select frames from elapsed time and authored holds. Keep impact poses through slow frames.

For a trimmed atlas, scaled render or recycled sprite, use `scripts/atlas.mjs` to check edge pixels, pivot registration and the actual live draw sequence. See `references/emission.md` for the capture format. Keep an independent expected birth record.

## Finish and verify

Union the visible bounds per filtered layer. Allow for travel *during exposure*, sprite extent, blur and displacement before clipping to the viewport. Convert to physical pixels once. Filter a group together only if its members should affect each other.

Replay the same strike with filters off and on. Inspect first contact, peak overlap and the last live slot over light and dark backdrops. Check camera edges, trimmed pivots, reversed travel, a saturated pool and a second visit. Measure uploads and frame time before increasing capacity.

For a project already using [PixiJS spritesheets](https://pixijs.com/8.x/guides/components/assets), load the atlas JSON through Assets.load, then use its named textures and animation frames. Resolve the image relative to the JSON. Check the pivot on a trimmed frame with trimmedOffset in `scripts/atlas.mjs`, then test the smallest mip for bleed. Keep the host atlas loader for other engines.
