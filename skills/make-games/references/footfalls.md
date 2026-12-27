# Footfalls from accepted travel

Use [gameplay.hpp](../scripts/gameplay.hpp) for first-person footsteps when no reliable animation plant exists. It returns timing and left/right candidates. The host owns the body, support queries, stride choice, landing, material, spatial sound and optional camera response. With planted animation, use its grounded contact events instead. Run distance timing silently to diagnose a mismatch.

## Replay the aisle

Run this from the installed skill root in a POSIX shell with a C++20 compiler. It keeps the source and executable in a temporary directory.

```sh
work=$(mktemp -d)
cat > "$work/aisle.cpp" <<'CPP'
#include "scripts/gameplay.hpp"
#include <cstdio>

int main() {
    using namespace creative::gameplay;
    constexpr double dt = 1.0 / 60.0;
    Cadence walker{dt};
    const Travel accepted{{0, 0, -0.025}, {}, {0, 1, 0}, 0.6};
    for (unsigned tick = 0; tick < 360; ++tick) {
        const auto stride = walker.step(tick, accepted);
        if (!stride) return 1;
        for (unsigned i = 0; i < stride->count; ++i) {
            const auto hit = stride->contact(i);
            if (!hit) return 2;
            std::printf("%.3f %s\n", tick * dt + hit->offset_s,
                        hit->foot == Foot::left ? "left" : "right");
        }
    }
}
CPP
c++ -std=c++20 -O2 -Wall -Wextra -Wpedantic -I . "$work/aisle.cpp" -o "$work/aisle" &&
"$work/aisle"
```

At 1.5 m/s the walker covers 9 m in six seconds. Expect 15 alternating impacts at 0.4 s intervals, left at 0.400 s through left at 6.000 s. Set the forward delta `-0.025` to zero to model a blocked attempt. No impacts should print. This checks a numeric sequence. Replay the real aisle with collision and sound enabled before judging its feel.

## Feed one accepted interval

1. Use metres, seconds and a common right-handed world basis with +Y up and the resting camera looking down −Z. Create one `creative::gameplay::Cadence` per walker with the positive fixed step in seconds. Start at tick zero. Consume every simulation interval once even if a frame draws zero or several ticks.
2. For continuous walking, supply `Travel{bodyDelta, supportDelta, groundNormal, stepMetres}`. Both deltas are in world space over the same tick. Include platform carry in the accepted body delta. A stationary floor has zero support delta. The normal must be nonzero. Distance is the length of the relative delta projected onto its tangent plane. `stepMetres` is positive travel from one footfall to the opposite footfall. Within a stride the sampler accumulates metres with compensated summation. When the step length changes it carries over the completed fraction so a shorter step cannot spend old metres twice.
3. On a rotating or translating rigid support, call `on_support(previousBody, currentBody, previousFrame, currentFrame, groundNormal, stepMetres)`. Use `Support{originMetres, rotationXYZW}` with unit quaternions. Strip scale first. This carries the previous world point through `currentFrame * inverse(previousFrame)` before computing the support delta. Subtracting only pivot translation creates false footsteps as a platform turns. A passenger carried one metre from the pivot must stay silent. Pass a successful result to `step`.
4. Use `Motion::hold` as the fifth field to ignore a non-walking interval and keep fractional progress. Use `Motion::interrupt` to discard progress and restart left after support loss, a support change without a continuous frame, airborne travel, a corrective snap or teleport. Never use a large movement threshold to infer the reason. Send an explicit discontinuity from the host. Both modes accept zero-filled deltas.
5. `step(tick, travel)` returns a stride with `distance_m`, `speed_mps`, remaining `phase` in [0,1) and a contact count. Query `contact(i)` for zero-based indices below `count`. Events assume uniform progress within that tick. An exact end contact belongs to the interval just completed. A curved path needs actual substeps. Preserve the identity `(actor, tick, i)` within a run. Map `tick * dt + offset_s` onto the host audio clock. Query the real surface and position before dispatch.
6. Empty results mean invalid evidence, such as an invalid transform, non-finite data, wrong tick, unrepresentable count or bad index. A rejected step does not consume time. Correct it and retry or rebase explicitly. Keep paused clocks still. At respawn or a clock break call `reset(nextTick)` and rebase the previous point. To seek, reset and replay accepted inputs without dispatching old sounds. Invalidate pending events across a restart.

## Verify contact boundaries

Replay one 0.6 m step over 144 equal ticks at 144 Hz. Expect silence through tick 142 and one contact at the end of tick 143, exactly 1 s from the start. Repeat at 240 and 720 Hz. Then stop just short, wait one tick and advance twice the remaining gap. The impact belongs halfway through that last tick. Avoid rounding nearly complete steps up to a contact. Preserve floating-point operation order when compiling the compensated sum.

Keep the input trace and resulting contact list beside a recording. Try a wall, slope, elevator, turning deck, mid-stride stop, stride change, loss of support and return. Compare the same simulation ticks across two render rates. Check left and right, a single transient per event, reduced camera motion and mute. For visible feet also check [plant drift and seating](evidence.md#check-the-intended-seat).
