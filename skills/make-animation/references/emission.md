# Stage the emitter and its surroundings

For actual shallow depth, separate near and far planes and repair the background behind them. Overscan each by at least its maximum travel at both crops. Keep perspective, scale change and occlusion consistent. Keep shadows attached to the receiving surface. In a browser use natural DOM stacking and explicit pointer behavior. Verify masks at intermediate positions. Limit a flat plane to angles that preserve the illusion. A new visible side needs another view.

## Build a source with a history

Define where emission occurs, in which space, under what condition, for how long and with which inherited velocity. A moving edge should emit along its swept path. Sample between the previous and current transforms when travel per step exceeds the intended spacing. Emit per unit distance for a continuous trail and per unit time for a persistent source. For a rate r, accumulate `r * dt`, emit its integer part and retain the remainder. Spread births across the step when clumping is visible. Give events stable IDs so a replay or seek does not issue the same burst twice.

For an emitter moving through a world, decide when particles detach. A released droplet usually keeps some source velocity plus its launch velocity. Convert positions and directions into the same space before adding them. Rotate directions without adding translation. If a parent rotates, the tangential contribution is angular velocity crossed with the offset from the pivot. A world-space wake that remains parented looks glued to the source.

Track age, lifetime, position, velocity and only the extra state the effect needs. Use a seeded per-birth variation for persistent traits. Fresh random offsets every frame read as noise. A stable field sampled at the particle position can carry adjacent particles together. Give scale bands related but different responses. Start with the broad direction, then add local variation. Inspect paths before shading.

## Make the exposure believable

Derive the emission count from elapsed time or distance travelled. Keep the fractional remainder. For a fast stroke, place each birth at its own interpolated point. Give older particles the extra time they have already lived in that step. For a rotating source, compare the launch direction at both ends of the arc. Check that a detached mark continues its path after the parent stops or leaves the screen.

At steady rate the expected live count is roughly births per second times mean lifetime, before early deaths. Budget peak bursts separately. Profile screen area, overlap, texture fetches, sorting and simulation. A few full-screen transparent layers can cost more than many tiny opaque instances. Check bounds through the widest excursion. Prefer an appropriate reduced representation such as an atlas, instances, a lower resolution volume or baked geometry when the target needs it. Preserve interpolation, edge padding and correct alpha. Inspect the destination at distance and oblique angles.

For many local interactions, partition space by neighborhood radius and visit overlapping cells. Account for pairs once when applying symmetric forces. Compare against a small brute-force reference near a cell boundary. A grid can still become expensive when everything collapses into one cell. Profile the densest moment. If the effect is a drawing, preserve a few clearly directed leading shapes and use secondary specks to describe their history. Vary disappearance by shrinking, splitting, stretching, recombining or exposing the background as the material demands. A uniform opacity fade often hides the most expressive part.

## Atlas and lifetime evidence

For C++20 see [sprites.hpp](../scripts/sprites.hpp). Supply unrotated frames in stable index order. Each `Frame` stores atlas x, y, width and height, original width and height, trim x and y and the original pivot, all in pixels. Add `trimmed_offset(frame, scale)` to the anchor after checking the result. For `inspect_atlas`, supply width, height, gutter size, frames, top-left RGBA8 bytes, observed placements and a pixel tolerance. A `Placement` contains the frame index, positive uniform scale, anchor and measured quad origin in the same output coordinates. Inspect each target scale. Missing evidence returns `Atlas::missing` when there is no other failure. The check covers uncompressed repeated texels, including corners. Still inspect the actual filtered image.

For a layer in birth order, log accepted `Birth{key, tick, life}` records at allocation. Call `matches_frame<N>` with the independent ledger, a tick and the actual ordered draw keys. The ledger uses increasing positive IDs and half-open lifetimes in ticks. Reject overlap in a slot, a changed slot for a surviving ID, reversed order, extra draws or early disappearance. Include a capture after expiry. Capture the full live list before culling or provide a separate visibility model.

### JavaScript capture

Import `trimmedOffset`, `inspectAtlas` and `inspectReplay` from `scripts/atlas.mjs`. For a trimmed frame, the source pivot is expressed before the crop. Add `trimmedOffset(pivot, trim, scale)` to the screen anchor to place the quad. Check against measured placement from the actual host at native and scaled sizes. If a packer rotates frames or changes their pixel density, normalize them first. Verify the original atlas output as well.

```js
const geometry = inspectAtlas({
  width: 32, height: 32, padding: 2, tolerance: 0.5,
  frames: [{ id: "leaf", rect: [2, 2, 12, 16], source: [20, 20],
    trim: [4, 2], pivot: [10, 10],
    placements: [{ scale: 1, anchor: [20, 20], origin: [14, 12] },
                 { scale: 2, anchor: [40, 40], origin: [28, 24] }] }]
}, atlasPixels);
const order = inspectReplay({
  capacity: 2, births: [{id: "a", at: 0, life: 1}, {id: "b", at: 0.2, life: 2}],
  frames: [{t: 0.4, drawn: [{id: "a", slot: 0}, {id: "b", slot: 1}]},
           {t: 1, drawn: [{id: "b", slot: 1}]}]
});
```

Use top-left RGBA8 for `atlasPixels`. Read bytes from the decoded atlas in the same alpha convention. The test assumes repeated edge extrusion, including corners, on lossless unrotated frames. The checker reports missing evidence without a buffer or placements. If transparent spacing or lossy compression is intentional, inspect the actual filtered silhouette before deciding. Check through minification, rotation, camera edges, maximum speed and both light and dark backgrounds.

Use one layer per replay when that layer promises stable birth order. Log only accepted logical births, with a new ID when a slot is reused. Check overflow separately against attempted emissions. Use the same units for `t`, `at` and `life`. Include late frames after expiry and a saturated overlap, then compare the same instants after restart. The JavaScript checker validates slots within each frame. Separately compare every ID with its recorded allocation slot across frames. Swapping two live slots can preserve both ID order and slot uniqueness. A stable array of IDs cannot establish that the visible silhouettes read clearly.
