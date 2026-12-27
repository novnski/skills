# One gust, several receivers

Choose a visible path through the scene. A gust reaches the reeds, loads a flag, then roughens the water. A roof blocks the shower, its edge drips on the boards, and a wet strip remains after the sky clears. Measure the arrival and recovery of each effect separately.

## Sample the same air

[weather.hpp](../scripts/weather.hpp) is a dependency-free C++20 visual approximation. `creative::weather::sample(field, world_m, seconds, exposure)` returns an optional value. It has no history, clock or random generator to advance. Repeated calls for the same inputs describe the same air.

- Use absolute right-handed world metres, +Y up. Supply `Field::mean_mps` as the velocity **towards** which air travels. Convert a wind-from bearing once during ingestion. In a frame with +X east and −Z north, wind from the west travels along +X. Restore the stable world origin before sampling a rebased scene.
- Set `scale_m` to the broad gust wavelength. `seed` sets phase. Two smooth variations in the advected coordinates `position − mean_mps × seconds` change speed and heading. `gust_fraction` in [0,1] bounds the fraction added along the horizontal wind. The lateral component reaches 0.35 times that fraction of horizontal speed. Vertical air velocity follows the mean. With zero mean the pattern stays still and wind is zero.
- `rain_mm_h` sets liquid depth per hour on a still horizontal surface. `band_fraction` in [0,1] varies it above and below that rate across wider bands. Use zero for uniform rain. `drop_mps` follows local horizontal wind with fixed downward speed `fall_mps`. It describes potential trajectories even when the rate is zero. Gate new drops on the rate. This approximation omits drop acceleration, updraft transport and size distributions.
- Compute `Exposure{wind, rain}` in the host. Both are fractions from zero to one. Sample the unsheltered air first, trace back towards the wind and against the incoming rain through the actual cover, then sample with the chosen attenuation. A covered arcade can use `{0.5, 0}`. Filter noisy visibility estimates in simulation time. Move the mask with the shelter. Keep residual water on the receiver.
- `extinction_per_m` is the supplied total atmospheric extinction in inverse metres. Calibrate it separately. Overhead cover alone does not clear the air. Use a different volume or coefficient where air actually changes.

The pattern follows a constant mean during one interval. For independent translation at velocity `c`, evaluate at `position − c × elapsed` and time zero. For a changing transport velocity use the accumulated translation at that tick. For a wind reversal, sample the outgoing and incoming fields against a common world clock, then blend their velocities and rates over the transition. Keep each seed and phase stable. Interpolating headings directly across a wrap can send the wind the long way around.

## Leave water on the receiver

Keep one `Film` per stable surface patch, tile or cloth element, keyed independently of camera visibility. Set the `Receiver` outward world normal, surface point velocity, capacity in mm and potential drying rate in mm/h. Include the motion of the support. For two-sided textiles, choose the exposed side or explicitly keep two films.

Call `advance(film, receiver, sample, step_s, splash_mm)` once per positive fixed step. The optional last argument is incoming liquid depth **for this step** from another source. The helper normalizes the normal and computes projected catch from relative motion.

~~~text
ratio = max(0, dot(receiver velocity − drop velocity, unit normal)) / downward speed
caught = exposed rain rate × step seconds × ratio / 3600
available = previous film + caught + splash
evaporated = min(available, drying rate × step seconds / 3600)
retained = min(capacity, available − evaporated)
runoff = available − evaporated − retained
~~~

All four amounts use mm of water over that patch. A stationary roof catches the full local rain rate. With 8 m/s fall and 4 m/s horizontal wind normal to a wall, its upwind face catches half and the back stays dry. Moving the wall with the horizontal wind removes that load. A turned or moving surface can have a ratio above one.

`Transfer::wetness` is retained depth divided by capacity. Use it as input to a material response curve. Water can darken porous material before a smooth film appears. Calibrate drying from a timed wet patch under the intended conditions. To model a changing evaporation rate, supply a rate for each tick. The simple model has no infiltration, pooling or thermal solver.

Route `runoff_mm` once. Multiply by source area to obtain litres, accumulate by destination, then divide by receiving area before applying a splash on the next tick. A missing destination is an outflow. Keep a separate volume budget for pools and a separate snow water equivalent, density and melt history for snow. Do not deposit both snow and its full meltwater in the same frame.

Both functions return an empty optional on invalid input or nonfinite results. Keep the previous film and report the failing tick and patch. Use positive scale, fall speed, capacity and step, a nonzero normal, finite values, nonnegative rates and a film between zero and capacity. If capacity changes, explicitly transfer excess before the next step.

## Pass values to each consumer

| Receiver | At the same simulation tick |
| --- | --- |
| Cloth | Sample at triangle centroids. Give [the panel](cloth-runtime.md) world `wind_mps` or a stable array of `face_wind_mps`. The solver subtracts cloth motion. Keep targets, contact and samples in the same frame. |
| Water | Set a positive `wind_coupling` on [the basin](water-runtime.md). Sample cell centers at the start of each step. Pass one horizontal pair per cell in grid order to `basin.step(dt, air)`. For aligned axes use `{wind_mps[0], wind_mps[2]}`. For a rotated grid project onto its unit axes first. |
| Vegetation | Sample the root for a shared bend and the canopy for local motion. Keep the base pinned, use branch-specific stiffness and damping and let small leaves respond sooner. Preserve phase when changing detail. |
| Optics | For a uniform segment use transmittance `exp(−extinction_per_m × length_m)`. Combine segments in depth order. When the supplied coefficient includes rain, adding rain extinction again obscures distant objects twice. |
| Rain and sound | Use drop velocity for streak direction and shutter length. A hit can trigger a splash and a sound at the recorded position. Keep particle counts and sound limits independent of the deposited depth. |

Record weather revision, seed, tick epoch, step, ordered cover changes, incoming splashes, per-patch depth and delayed transfers. On resume restore them together. Replay skipped ticks or load a matching checkpoint. On a camera cut invalidate stale view histories while keeping the surface state. For isolated events such as lightning use a stable occurrence ID, dispatch once when `previous_tick < due_tick <= tick`, and give thunder its own arrival tick. Suppress duplicate sound during seek and honor reduced-flash settings.

For Godot C++ GDExtension, let one owner collect transforms and exposure, tick the receivers and publish read-only results to the scene. For a Wasm and TypeScript adapter, batch positions and masks, validate counts and strides at the boundary and reacquire typed views after memory growth. Copy values across the boundary with explicit status and precision. Never expose the bytes of a C++ optional as an ABI. Both targets need their own replay and visible review.

## Run a shower and recovery

Save this as `shower.cpp` next to a copy of the package's `scripts` directory. Build with `c++ -std=c++20 -O2 -Wall -Wextra -Wpedantic shower.cpp -o shower`, then run `./shower`.

~~~cpp
#include "scripts/weather.hpp"
#include <cstdio>

int main() {
    using namespace creative::weather;
    Field sky;
    sky.rain_mm_h = 36;
    Receiver boards;
    boards.capacity_mm = 0.25;
    boards.drying_mm_h = 3.6;
    Film film;
    double runoff = 0;
    for (int tick = 0; tick < 300; ++tick) {
        if (tick == 40) sky.rain_mm_h = 0;
        const auto air = sample(sky, {8, 3, -4}, double(tick));
        if (!air) return 1;
        const auto transfer = advance(film, boards, *air, 1.0);
        if (!transfer) return 2;
        runoff += transfer->runoff_mm;
        if (tick == 39 || tick == 139 || tick == 299)
            std::printf("%d s   %.3f mm retained   %.3f mm runoff\n",
                        tick + 1, film.water_mm, runoff);
    }
}
~~~

Expect 0.250 mm at 40 s, 0.150 mm at 140 s and zero at 300 s. Total runoff reaches 0.110 mm. These are deliberately fast drying settings for a short replay. One second suits the uniform film example. Use the smaller steps required by the actual moving receivers.

For a moving check, place probes 12 m apart along a 6 m/s mean wind. The same broad gust arrives two seconds later downstream. Add a sheltered third probe, reverse the wind, move the cover, pause and resume. Compare the same ticks after reset, a change of render rate and a world rebase. Check the rendered result separately for simultaneous motion everywhere, streaks through shelter, puddles following the camera and wetness disappearing as soon as rain ends.
