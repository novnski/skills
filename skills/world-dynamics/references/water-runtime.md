# Water and dye in C++20

Use [water.hpp](../scripts/water.hpp) on its own. Pick the smallest representation that answers the question.

| Need | Calculation in `creative::water` | Boundary |
| --- | --- | --- |
| A mark moves after the brush lifts | `Flow` advects dye and projects velocity | Closed rectangle, no height or interior obstacles |
| A distant crest passes a known point | `swell` sums directional vertical waves at an absolute time | No horizontal particle motion, collisions or transport |
| A gust moves water against a pier | `Basin` advances fixed-bed waves and foam | Closed faces, small excursions, no overtopping |
| A near and far surface meet | `blend` mixes two height samples and their derivatives | No exchange of liquid between solvers |

## Drive a basin with weather

Run this example from the installed skill directory. It samples air over a patch with a dry barrier. Only the left pool receives wind. The pier gains water while the isolated receiver stays at rest. The optional [weather field](weather.md) supplies plain values, so a project's own wind sampler can replace it.

```sh
out="$(mktemp -d)"
c++ -std=c++20 -O2 -Wall -Wextra -Wpedantic -I scripts -x c++ - -o "$out/pier" <<'CPP'
#include "water.hpp"
#include "weather.hpp"
#include <cstdio>

int main() {
    using namespace creative;
    constexpr water::Grid grid{7, 3, 0.5};
    constexpr double dt = 1.0 / 60;
    std::array<double, 21> bed{};
    std::array<water::Vec2, 21> air{};
    for (std::size_t i = 0; i < bed.size(); ++i)
        bed[i] = i % grid.width == 3 ? 0 : 1;
    auto basin = water::Basin::make(grid, bed, {.wind_coupling = 0.25});
    if (!basin || dt > basin->safe_step()) return 1;
    const weather::Field field{.mean_mps = {8, 0, 0}};
    for (int tick = 0; tick < 12; ++tick) {
        for (std::size_t i = 0; i < bed.size(); ++i) {
            const auto x = i % grid.width, z = i / grid.width;
            const weather::Vec3 p{(x + 0.5) * grid.cell, 0, (z + 0.5) * grid.cell};
            const auto a = weather::sample(field, p, tick * dt, {.wind = x < 3 ? 1.0 : 0.0});
            if (!a) return 2;
            air[i] = {a->wind_mps[0], a->wind_mps[2]};
        }
        if (!basin->step(dt, air)) return 3;
    }
    const auto pier = basin->sample({1.25, 0.75}), lee = basin->sample({2.25, 0.75});
    if (!pier || !lee || pier->surface.height <= 0 || lee->surface.height != 0) return 4;
    std::printf("pier_m=%.9g lee_m=%.9g net_m3=%.9g\n",
                pier->surface.height, lee->surface.height, basin->volume_change());
}
CPP
"$out/pier"
```

- **Place the patch.** Use right-handed metres, +Y up, seconds and radians. Grid coordinates start at the minimum XZ corner. Subtract the stable grid origin before lookup. Rotate directions into the grid basis if it differs from world axes. Sample weather in absolute world space. Row-major cell `i = z * width + x` owns its +X and +Z velocities `u,v` in m/s. Store positive resting water depths at cell centers and zero at rock.
- **Set the drive.** Pass exposed downwind XZ velocity at tick start. Each open face receives the mean of its two neighbors times `wind_coupling` per second as acceleration, followed by drag. The default coupling is zero. The example exaggerates the response for a short observation. Calibrate against still, exposed, sheltered, reversed and released cases. This visual drive has no fetch, air-pressure or aerodynamic model. A wind shadow reduces forcing while existing waves can still travel through connected water.
- **Advance once.** Choose a fixed step no larger than `0.6 * cell / sqrt(9.81 * max_depth)`. Use integer substeps and repeat wind sampling at each substep. Keep `abs(level) / depth` small. Values at or above one fail the native update. A smaller step cannot fix an overdriven shallow cell. Reduce forcing or change models. Record the failed tick and preserve the last published state.
- **Account for water.** `seed(i, level, foam)` replaces signed displacement and coverage on a wet cell, preserves face speeds and clears its instantaneous source and rate. Charge each edit `(newLevel - oldLevel) * cell²` cubic metres. Apply paired crests and depressions within the same connected pool for a volume-neutral wake. Compare `volume_change()` with that budget per tick and inspect individual pools for leaks. Wind changes face speeds without adding liquid. Keep advected foam, fresh compression source and stationary wet film separate.

## Share one waterline

1. Publish the domain, datum, bed revision and tick with the grid. `sample({x,z})` returns no sample outside the half-open rectangle or over a dry cell. Check `grid().contains(p)` and `depth()[i]` to distinguish these cases after validating coordinates. Inside, it interpolates over wet neighbors connected through faces in the footprint. It returns a center current, foam, fresh source and a `Surface`. At a cell-center knot the slope uses the positive-side interval. The outer half-cell extends the end value.
2. Evaluate `swell(waves, xz, seconds, mean, mean_rate)` at the same time. Each `Swell` holds amplitude, wavelength, direction, phase speed and phase offset. Its height is `A * sin(2π * (dot(unitDirection, xz) - speed * seconds) / wavelength + phase)`. Supply the instantaneous datum and its rate separately. Use the same absolute origin across tiles. Phase speed measures crest travel. Use a separate current for drift. A laterally displaced surface needs an inverse map at fixed XZ, with an explicit failure for folds.
3. Use a common datum before `blend(offshore, local, w, gradient, rate)`. For a static patch add the rest elevation to the local displacement once. The local weight runs from zero offshore to one inside. Include its XZ derivatives in inverse metres and its time derivative per second. The returned slope includes `(local.height - offshore.height) * gradient`. Use `normal()` for geometry and reflections. Keep cosmetic ripples out of contact queries. Use an explicit open-water region outside the patch. Falling back to swell on every missing sample puts waves through rock.
4. Sample bow, stern, port and starboard at one tick. For a point moving horizontally, the sampled height changes at `vertical_rate + dot(slope, pointVelocityXZ)`. Compare that with the point's vertical velocity for crossings. The host owns buoyancy, hull motion and collision. Check crest, trough, a shifted hull and the blend from both directions. Record waterline and angle errors independently of shading. A tide crossing a sill requires updated connectivity and a wetting and drying solver. A moving datum alone leaves this bed fixed.

## Replay and bind

For a transported mark, `Flow::make({64,36,2.5}, {.fade = 1.25})` uses the coarse [stroke](../examples/stroke.json) setup. Apply `impulse({18,45}, {30,0}, 12, 0.7)` before tick one, then `step(1.0 / 60)` for 90 ticks. Arguments are position in metres, added velocity in m/s, radius in metres and dye increment. The outer brush coordinates map to the closest cell center. Choose a fixed step in (0, 0.05] seconds. Keep drag separate from dye fade. Inspect wall flow, dye spread and divergence before increasing pressure iterations. The [JavaScript workflow](fluid-motion.md) uses cell units internally.

**Check opposite walls.** The normal velocity at a closed wall is zero. The high boundary stores that face. The low boundary has an implicit zero at face index −1. For a backtrace between −1 and 0, multiply the first interior normal speed by the fractional distance from the wall. Clamp tangential speed and dye at the closest cell center. Reflect a stroke across the grid and check every tick. Dye and tangential speed mirror at the same cell. The normal component reverses sign and lives one face earlier in the reflected row or column.

The original JavaScript sampler clamps the low edge to the first interior face, which makes the two walls respond differently. For the supplied stroke, C++ gives a tick-24 centroid of 20.470934 m and RMS speed of 0.840706 m/s. JavaScript gives 20.471095 m and 0.840827 m/s. The difference grows for impulses at the wall. Use the C++ wall rule for a new adapter. Preserve the original sampler when reproducing an existing JavaScript capture.

Both factories copy their setup and return an empty optional for invalid input. Allow for two state buffers and scratch space. With 8-byte doubles, budget about 104 bytes per basin cell and 72 per flow cell plus host storage. Each axis needs at least two cells and the product is limited to four million. Check memory availability before construction and handle allocation failure in the adapter. Each instance owns its history. Reacquire the borrowed `cells()` view after any mutation. A rejected edit or step returns false and leaves published values intact. For seek, call `reset()`, restore initial sources and replay ordered inputs or restore an identical full instance checkpoint.

In a Godot C++ GDExtension, convert points at the host boundary and publish one completed tick for all consumers. For Wasm, copy selected channels into caller-sized buffers with explicit element type, count and stride. Refresh typed views after memory growth. Keep C++ vectors and spans inside the module. Compare CPU samples, adapter readback and rendered waterlines separately.

In a repository checkout, run this numeric replay from the repository root. It checks mirrored strokes along both axes, a dry diagonal, an excessive drive, reversal, reset and blend derivatives. The comparison prints differences against the original stroke. It checks the same stroke reflected onto JavaScript's explicitly stored +X wall and reflects its centroid back. This control isolates the dominant boundary effect for this fixture. The wave comparison uses the original report unchanged. Allow for Float32 storage in JavaScript.

```sh
out="$(mktemp -d)"
c++ -std=c++20 -O2 -Wall -Wextra -Wpedantic -I skills benchmarks/portable/water.cpp -o "$out/water"
"$out/water" > "$out/native.json"
node skills/world-dynamics/scripts/wave-report.mjs > "$out/waves.json"
node --input-type=module - "$out" <<'JS'
import { readFileSync } from "node:fs";
import { replayStrokes } from "./skills/world-dynamics/scripts/replay.mjs";
const read = p => JSON.parse(readFileSync(p, "utf8"));
const n = read(process.argv[2] + "/native.json"), w = read(process.argv[2] + "/waves.json");
const stroke = read("skills/world-dynamics/examples/stroke.json");
function observe(mirror) {
  const spec = structuredClone(stroke);
  const width = spec.domain[0];
  if (mirror) for (const s of spec.strokes) {
    s.xy[0] = width - s.xy[0];
    s.velocity[0] *= -1;
  }
  const { samples } = replayStrokes(spec, [64, 36]);
  const at = tick => samples.find(s => s.tick === tick);
  const x = tick => mirror ? width - at(tick).center[0] : at(tick).center[0];
  return {x1_m:x(1), x24_m:x(24), speed24_mps:at(24).rmsSpeed, peak90:at(90).peak};
}
for (const [key, value] of Object.entries(observe(false))) {
  console.log("native minus original JS", key, n[key] - value);
}
const expected = {
  arrival_s: w.open.arrival, signal_m: w.open.transmission, wall_m: w.wall.transmission,
  residue_m: w.open.residue, wall_residue_m: w.wall.residue, foam36: w.slow, foam72: w.fast,
  ...observe(true)
};
for (const [key, value] of Object.entries(expected)) {
  const error = Math.abs(n[key] - value);
  console.log("absolute control error", key, error);
  if (!(error <= 1e-6)) process.exitCode = 1;
}
JS
```
