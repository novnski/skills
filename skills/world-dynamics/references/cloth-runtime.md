# Drive a visual cloth panel from a fixed clock

Use [cloth.hpp](../scripts/cloth.hpp) for a light single-layer proxy such as a coat tail, flag or loose sail. It needs C++20 and the standard library. The host supplies final attachment poses, body proxies and wind. Keep gameplay forces, friction, layered garments, self-contact, continuous collision and shell bending in the appropriate project solver. See [fabric and fit](fabric.md) for construction and [panel replay](panel.md) for the JavaScript version.

## Try a gust and reversal

Set `out=$(mktemp -d)` and save this as `$out/cloth-demo.cpp`. From the installed skill directory run `c++ -std=c++20 -O2 -I scripts "$out/cloth-demo.cpp" -o "$out/cloth-demo" && "$out/cloth-demo"`. This square metre of 310 g/m² fabric has two pins, four edge links and two diagonals. The initial face load is +5.4 N along Z. The free corner keeps moving briefly after pressure reverses.

```cpp
#include "cloth.hpp"
#include "weather.hpp"
#include <cstdio>

int main() {
    using namespace creative::cloth;
    Mesh mesh{
        .rest_m = {{0,1,0}, {1,1,0}, {0,0,0}, {1,0,0}},
        .triangles = {{0,2,1}, {1,2,3}},
        .links = {{0,1,2e-5}, {2,3,2e-5}, {0,2,1e-5},
                  {1,3,1e-5}, {0,3,2e-4}, {1,2,2e-4}},
        .pins = {0,1}
    };
    constexpr double dt = 1.0 / 240;
    auto cloth = Panel::make(mesh, {.gsm = 310, .dt_s = dt, .iterations = 14,
                                    .damping_per_s = 3.4});
    if (!cloth) return 1;
    for (int i = 1; i <= 720; ++i) {
        double speed = i <= 60 ? 3 : i <= 120 ? -3 : 0;
        creative::weather::Field air{.mean_mps = {0,0,speed}, .gust_fraction = 0};
        auto sample = creative::weather::sample(air, {0.5,0.5,0}, i * dt);
        if (!sample) return 2;
        auto result = cloth->step(i, {.wind_mps = sample->wind_mps});
        if (!result) return 3;
        if (i == 1 || i == 60 || i == 61 || i == 120 || i == 720)
            std::printf("%d  %.6f N  %.6f m\n", i, result.pressure_n[2],
                        cloth->positions_m()[2][2]);
    }
}
```

The demo samples one uniform field. For a long panel crossing shelter, sample [weather](weather.md) at each current face centroid in triangle order. Substitute this tick's pin targets when forming centroids. Supply the resulting array through `Input::face_wind_mps`. A nonempty array replaces `wind_mps` and must cover all faces. The field can come from any host. Pass absolute air velocity in world m/s. The solver subtracts surface velocity once.

## Bind and step

1. Supply indexed rest positions in right-handed world metres, +Y up. `Panel::make` returns an empty optional for invalid input. Remove unused vertices and duplicate triangles, links and pins. A link holds two indices, compliance in m/N and optionally a positive rest length in metres. Align edges with warp and weft, put shear links on both diagonals and use longer chords sparingly. The rest area distributes mass equally to each triangle's three corners. Wet shading alone leaves the fixed mass unchanged.
2. Keep one panel per moving instance. A copy shares immutable setup and copies the current pose, velocities, clock and scratch buffers. Input arrays are borrowed only during `step`. Copy the read-only `positions_m()` span before the next call, reset, move or destruction if the host needs a snapshot.
3. Submit `step(1, input)`, then successive ticks at the configured `dt_s`. For each moving pin, supply one `Target` with vertex index and world position at the end of the tick. Omitted pins return to rest. A sphere supplies its world center and positive radius including clearance. Sample the accepted body pose at **every** substep. Keep the previous and next full snapshots for render interpolation.
4. The solver applies gravity in m/s², exponential damping and double-sided normal drag. It accumulates distance constraint multipliers within each step, alternating link order. It then checks sphere clearance across triangle interiors and edges after repeated contact projection. The reported `pressure_n` is incident force before reactions. Never apply it twice. Inspect `max_abs_strain` across links and signed `min_clearance_m` when spheres are present. A successful step can still have excessive strain or a swept crossing.
5. On pause, submit no ticks. To seek, restore a matching copy or call `reset()` and replay the recorded inputs from tick 1. After a teleport, refit and rebuild the panel at the new location. Dropping a moving pin for one frame can produce a large impulse. Avoid a second skin transform when transferring solved positions to the display mesh.

## Choose a step for light fabric

Strong normal wind can drive a light panel past the air velocity in a single explicit drag step. The next step then reverses the force and can amplify the error. Estimate the fraction of relative speed removed in one step on a flat, unstretched patch with uniform flow. Use `0.5 × air_density_kg_m3 × drag × |normal_relative_mps| × dt_s / (gsm / 1000)`. Choose a step that keeps the fraction below one at peak load, including support motion and gust reversals.

For 20 g/m² fabric, air density 1.2 kg/m³, drag 1 and a 10 m/s normal gust from rest, 120 Hz gives 2.5. The C++ solver rejects that step. At 480 Hz the fraction is 0.625. Rebuild at the finer step and replay the same physical interval, resampling wind, targets and contacts at each substep. Compare against another halving of the step before relying on the motion.

On a deforming panel the C++ guard sums each incident face's contribution at each free vertex. Multiply half the air density by drag, absolute relative normal speed, current face area and step duration, then divide by three times the vertex's lumped mass in kg. A sum above one returns `Error::unstable` before any motion is committed. This conservative check does not guarantee contact or constraint stability. The JavaScript proxy lacks this guard.

## Diagnose the first bad tick

An unsuccessful `Result` leaves the previous tick, positions and velocities intact. Check `result.error` before consuming any metrics.

| Error | Check first |
| --- | --- |
| `sequence` | A skipped, repeated or zero tick. Replay in order. |
| `input` | Nonfinite values, missing face samples, duplicate or unpinned targets, invalid radius. |
| `degenerate` | Collapsed face or link. This metre-scale proxy rejects areas below 1e−12 m² and link lengths below 1e−12 m. |
| `contact` | A pinned intersection, ambiguous center or more than 1e−9 m residual penetration. Inspect fit and substep motion. |
| `unstable` | Excessive explicit drag or nonfinite arithmetic. Check units, loads and attachment jumps. Rebuild with a smaller step and replay. |

Run the same motion at 24 and 60 fps with ten and four substeps respectively at 240 Hz. Compare equal ticks after reset, then inspect the contact side, seams and silhouette through release in the actual consumer. A face can cross a sphere between ticks even when both saved clearances are positive.
