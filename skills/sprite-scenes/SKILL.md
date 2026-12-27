---
name: sprite-scenes
description: "Use for many independently moving 2D elements, atlas animation, particle pools, motion trails or clipped filters in canvas, game and real-time scenes."
license: MIT
metadata:
  author: novnski
  version: "0.2.1"
---

# Sprite Scenes

Choose the readable action first. Sketch its silhouette, spacing and the instant of contact or reversal. Assign depth, pivot and timing by what the sprites represent. Let secondary motion inherit direction and energy from the event. Remove the layer if the action reads better without it.

**Follow the source.** Decide when a mark detaches and which part of the source velocity it keeps. Stage the leading shapes before filling in smaller particles. For moving emitters, parallax planes, capacity and neighborhood costs read `references/emission.md`.

## Prepare and animate

Pack images with compatible blend and sampling settings together. Preserve the original frame pivot when trimming transparent borders. Extrude the edge texels into the atlas gutter. Keep translucent draw order stable. Group by texture only where reordering cannot change the image.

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
