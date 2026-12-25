# Stage the emitter and its surroundings

For actual shallow depth, separate near and far planes and repair the background behind them. Overscan each by at least its maximum travel at both crops. Keep perspective, scale change and occlusion consistent. Keep shadows attached to the receiving surface. Use natural DOM stacking and explicit pointer behavior. Verify masks at intermediate positions. Limit a flat plane to angles that preserve the illusion. A new visible side needs another view.

## Build a source with a history

Define where emission occurs, in which space, under what condition, for how long and with which inherited velocity. A moving edge should emit along its swept path. Sample between the previous and current transforms when travel per step exceeds the intended spacing. Emit per unit distance for a continuous trail and per unit time for a persistent source. For a rate r, accumulate `r * dt`, emit its integer part and retain the remainder. Spread births across the step when clumping is visible. Give events stable IDs so a replay or seek does not issue the same burst twice.

For an emitter moving through a world, decide when particles detach. A released droplet usually keeps some source velocity plus its launch velocity. Convert positions and directions into the same space before adding them. Rotate directions without adding translation. If a parent rotates, the tangential contribution is angular velocity crossed with the offset from the pivot. A world-space wake that remains parented looks glued to the source.

Track age, lifetime, position, velocity and only the extra state the effect needs. Use a seeded per-birth variation for persistent traits. Fresh random offsets every frame read as noise. A stable field sampled at the particle position can carry adjacent particles together. Give scale bands related but different responses. Start with the broad direction, then add local variation. Inspect paths before shading.

## Make the exposure believable

Derive the emission count from elapsed time or distance travelled. Keep the fractional remainder. For a fast stroke, place each birth at its own interpolated point. Give older particles the extra time they have already lived in that step. For a rotating source, compare the launch direction at both ends of the arc. Check that a detached mark continues its path after the parent stops or leaves the screen.

At steady rate the expected live count is roughly births per second times mean lifetime, before early deaths. Budget peak bursts separately. Profile screen area, overlap, texture fetches, sorting and simulation. A few full-screen transparent layers can cost more than many tiny opaque instances. Check bounds through the widest excursion. Prefer an appropriate reduced representation such as an atlas, instances, a lower resolution volume or baked geometry when the target needs it. Preserve interpolation, edge padding and correct alpha. Inspect the destination at distance and oblique angles.

For many local interactions, partition space by neighborhood radius and visit overlapping cells. Account for pairs once when applying symmetric forces. Compare against a small brute-force reference near a cell boundary. A grid can still become expensive when everything collapses into one cell. Profile the densest moment. If the effect is a drawing, preserve a few clearly directed leading shapes and use secondary specks to describe their history. Vary disappearance by shrinking, splitting, stretching, recombining or exposing the background as the material demands. A uniform opacity fade often hides the most expressive part.
