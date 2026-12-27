# Optional C++20 input and placement

Use [game_ui.hpp](../scripts/game_ui.hpp) when several hosts must agree on viewport math, focus identity or a release-to-choose wheel. Keep a project's existing controls and native accessibility support. This header has no renderer, platform or build dependency beyond the C++20 standard library.

## From a second player's view to a command

From the installed skill folder run this disposable example with a Unix-like shell and a C++20 compiler.

```sh
out="$(mktemp -d)"
cat > "$out/radio.cpp" <<'CPP'
#include "game_ui.hpp"
#include <array>
#include <cstdio>
int main() {
    using namespace creative::game_ui;
    const auto safe = inset({960, 0, 1920, 1080}, {40, 24, 40, 24});
    if (!safe) return 1;
    const auto canvas = fit(*safe, {1600, 900});
    if (!canvas) return 2;
    const auto cursor = canvas->to_local({1440, 540});
    if (!cursor) return 3;
    const std::array radio{Choice{11,true}, Choice{22,false},
                           Choice{33,true}, Choice{44,true}};
    const Owner pilot{2, 7, 91};
    auto wheel = open(pilot, {0.55, 0.30, 0.08});
    wheel.move(pilot, radio, {0, 0});
    wheel.move(pilot, radio, {-0.9, 0});
    const auto reply = wheel.release(pilot, radio);
    if (reply.kind != Result::request || reply.id != 44) return 4;
    std::printf("cursor %.0f %.0f, request channel %u\n",
                cursor->x, cursor->y, unsigned(reply.id));
}
CPP
c++ -std=c++20 -I scripts "$out/radio.cpp" -o "$out/radio" && "$out/radio"
```

Expect `cursor 800 450, request channel 44`. The request is a proposal. Only the host can check the current target, grant the action and play the committed feedback.

## Pixel contract

- Use final output pixels with positive Y down. `Rect` takes left, top, right, bottom. Maximum edges belong to the next view. `Insets` are distances in the same order. Apply them once per player. Do not subtract a system inset a second time if the engine already removed it.
- `fit` centres a fixed logical canvas and preserves aspect. `to_screen` projects a logical point. `to_local` returns nothing outside the resulting area, including the bars. Reject absent or collapsed views. If the engine already supplies local coordinates, use those directly. A fluid or larger-text layout needs new line breaks and hit targets before fitting.
- Give `first_clear` the final view, the **complete** bounding rectangles of one label at proposed positions, and protected regions such as a scope, caption and teammate ID. Expand protection by the desired breathing room. The first contained position with no positive-area intersection wins. Edge contact is legal. Invalid protection fails closed. If none fits, change the presentation or drop a low-priority label. Preserve the critical information. Hold a good placement across frames to prevent flicker.
- `restore` keeps a stable nonzero ID, then a named fallback, first enabled item or first explainable locked item. Exclude inert decoration before calling. Empty, zero-ID and duplicate-ID lists yield zero. This helper checks uniqueness with quadratic work for small menus. Keep a host index for large inventories. Rebuild focus neighbors after reflow and tell the host which control to focus.

## Wheel contract

Use one live `Capture` per owning gesture. A value copy also copies its state. Never deliver two snapshots of the same gesture to the transaction system. Do not deserialize a captured gesture across suspend or scene changes.

1. Choose a player, device and host revision. Increment revision on changes to the target, page, mapping or item arrangement, even when IDs appear unchanged. Pass the live owner and ordered choices at every sample and release. Keep slots fixed during a gesture.
2. Supply at least two unique nonzero IDs in clockwise order from twelve o'clock. A disabled ID remains inspectable. Give its reason in the host. Controller components are normalized to [−1, 1] per axis. Adapt Y and the device's own dead zone once. `enter` and `exit` are stick radii with `0 ≤ exit < enter ≤ 1`. Angular margin is in radians, nonnegative and smaller than half a sector. Calibrate with the actual device. The values above are just one trial.
3. Feed the real opening axis to `move`. Require a sample at or below exit before accepting a direction. A fresh direction must reach enter. Halfway ties on fresh selection round clockwise within floating-point precision. Once selected, the current item persists through the half-sector plus the margin. Returning to neutral clears it. Invalid axes, changed ownership or invalid choices disarm the gesture. Check `active()` after sampling when the preview is zero.
4. On button release while still pointing, call `release` once. Preserve event order when an input batch also contains a recenter event. Show the reason for `blocked`, send an intent for `request`, spend nothing for `idle` or `cancelled`. Repeated release is idle. Use `cancel()` on Back, focus loss, disconnect and owner changes. Consume menu events through release before giving control back to gameplay.
5. Keep the authoritative revision check and request deduplication in the host. Provide a digital list with explicit confirmation for players who cannot hold and point. A toggle menu has different rules and should not silently commit on release.

Rehearse a noisy diagonal, a full reversal, the seam at north, an unavailable item, a second device, an entirely missing target and a repeated release. Then render the result at the target resolution. No geometric calculation can prove a glyph was readable or a gesture felt right.
