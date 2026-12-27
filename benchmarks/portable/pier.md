# A shower at the pier

This numeric replay joins the terrain, weather, water, cloth and material headers. A 4 m/s wind blows down a 6 m basin beside a planted bank. The shower starts at 2 s and stops at 5 s. The wind drops at 6 s. Follow a moored pontoon for 12 s at 120 ticks per second, then check the deck after a further dry minute.

## Failure cases and controls

1. A camera-relative gust reaches both posts at once. Compare the same pattern at fixed posts 4 m apart with a one-second delay. Sample each water cell and each rooted reed at its own location.
2. A displaced bank admits water or the wind creates volume. Build the bed and reeds from one terrain. Check a dry edge, signed volume drift, surface movement and a stationary control with wind disabled.
3. A cloth attachment lags behind its pontoon. Both pins must follow the sampled surface each tick. Replay the same panel under a canopy. Its hem should move less while the basin and reeds continue responding outside.
4. Rain bypasses the canopy or timber dries when emission stops. Inspect the illuminated deck under fixed light, retain moisture after the shower, account for overflow and drying, then recover the dry response. Rain alone must wet the deck even in still air.
5. A second view advances the simulation. Replay from clean state with a different number of ticks per frame and extra readbacks. Compare the full sequence.

## Repeat

From the repository root, use a C++20 compiler and its standard library.

```sh
work=$(mktemp -d) || exit 1
c++ -std=c++20 -O2 -Wall -Wextra -Wpedantic -I skills benchmarks/portable/pier.cpp -o "$work/pier" &&
  "$work/pier"
```

With Emscripten and Node available, run the same source through Wasm.

```sh
em++ -std=c++20 -O2 -Wall -Wextra -Wpedantic -I skills benchmarks/portable/pier.cpp -o "$work/pier.js" &&
  node "$work/pier.js"
```

Success prints one JSON object. A nonzero exit indicates a failed control. Compare the same keys and units across hosts, allowing for floating-point rounding. This fixture plants 21 reeds. Expect roughly 4.8 mm of peak rise, 58 cm of exposed hem travel versus 10 cm under cover, and 0.017 mm of water remaining at 12 s. The red channel under fixed illumination should return to its dry value after the extra minute.

The pontoon follows one height sample. Reed bend and wood absorption are visual approximations. Rain feeds the deck film only. The basin has a fixed shoreline and closed edges. Gameplay buoyancy, occlusion, collisions, rendering and audio require separate host checks.
