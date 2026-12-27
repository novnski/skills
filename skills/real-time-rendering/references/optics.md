# From a weather sample to a composited pixel

Use this small CPU reference when two hosts disagree about a wet reflection, fogged edge, focus pull or ghost. It predicts a sample in linear light before tone mapping. Keep the host's rendering path and capture the corresponding intermediates there.

## Predict the failures first

Use a half-covered rail at 1 m in front of a bright sign at 4 m, with focus at 2 m and a far blur radius of 6 render pixels. At the center of the view the rail and sign must have signed radii −6 and +3 px. A plane at 2 m stays sharp across the frame. Radial distance used for focus will blur the corners. Reversing the order of two differently lit volumes changes their apparent color. Subdividing a uniform segment must preserve its result. A zero-coverage edge must contribute no fog or color. Values above one must survive the composite.

Move the camera. A point now at 2 m may have been at 4 m. Compare against the expected previous depth from the previous camera. Reject history on an occlusion, a different view, a cut, a resized target, an unsupported change in blur or an offscreen tap. Repeat after a reset. Missing, nonfinite, negative or out-of-range data must fail the affected check. Inspect the rejection mask on the real host as well as the final frame.

## Supply only measured values

The [C++20 header](../scripts/rendering.hpp) uses the standard library. The functions retain no input memory. `sample` and `over` return an empty optional on invalid values or overflow. `can_reuse` returns false on an incompatible sample.

1. Export the active view and both surfaces at the same tick. For a right-handed view looking along −Z use positive axial depth `-viewPosition.z` in metres after conversion. Use the [lens calculation](focus-history.md) to set the radius at infinity in render pixels. Recompute it on focus or resolution changes. Use straight, finite, nonnegative scene-linear RGB, before exposure and display transforms. Coverage is the projected fraction of a pixel occupied by an opaque surface.
2. Clip participating intervals to the ray between the camera and each surface. Merge overlaps of the same medium. Supply intervals ordered from eye to surface. For each `Segment`, give the length **along the ray** in metres, the total extinction per metre and a constant local source color in linear radiance units. A segment transmits `exp(-length_m * extinction_per_m)` and contributes the remaining fraction times its source color. Use a weather snapshot, for example the `extinction_per_m` value from `world-dynamics`, at the interval midpoint. Take a shorter interval where lighting or density changes. The host handles light visibility, phase and scattering. Empty paths are clear.
3. Call `sample` per surface, then `over(front.layer, back.layer)`. The sample applies coverage once to both surface and air. Both layers must carry premultiplied linear RGB. At zero alpha, `over` rejects any nonzero color in either layer. Route additive emission through a separate pass. At positive coverage, HDR values may exceed alpha. This is a coverage model for opaque silhouettes. For transmitting glass or overlapping volumes compute the real light paths instead. Compare the result with pre-display readback before diagnosing the tone curve.
4. The host stores `History{key, depth_m, radius_px}` after a successful frame. The key holds view ID, history epoch, stable surface ID, width and height. Change epoch on cuts, seeks, incompatible projection or pass changes and resource loss. Use the previous UV and expected previous axial depth of the same moving surface. Supply depth tolerance in metres and blur tolerance in pixels from measured quantization and acceptable changes. `can_reuse` tests one nearest tap. Still check normals, reactive shading and each tap of a wider filter. Commit new history only after the view completes.

## Run one sample

From the installed skill directory, compile into a fresh temporary directory with a C++20 compiler. This sign behind two intervals should yield transmission 0.25, blue 1.5 and a signed radius of 3 pixels.

```sh
out=$(mktemp -d) &&
c++ -std=c++20 -O2 -Wall -Wextra -Wpedantic -I scripts -x c++ -o "$out/sign" - <<'CPP' && "$out/sign"
#include "rendering.hpp"
#include <array>
#include <cstdio>
#include <numbers>

int main() {
    using namespace creative::rendering;
    constexpr double k = std::numbers::ln2;
    constexpr std::array path{Segment{1, k, {0.5, 0.5, 0.5}},
                              Segment{3, k / 3, {0.25, 0.5, 1}}};
    const auto sign = sample({{0, 2, 4}, 1, 4}, {2, 6}, path);
    if (!sign) return 1;
    std::printf("%.6g %.6g %.6g\n", sign->transmittance, sign->layer.rgb[2], sign->radius_px);
}
CPP
```

For the complete crossing, give the rail straight RGB (4, 2, 1) and only the first interval. The expected composite is (1.28125, 1.0625, 1.125) at alpha one. Move the camera until the sign is 2 m away and move focus to 1 m with the same far radius. Its radius stays at +3 px. Its prior depth was 4 m. With focus restored to 2 m, the radius drops to zero.

## Verify each host

Use the same plain inputs in native C++, a Godot GDExtension and the browser WebAssembly adapter where relevant. When exposing this header through a C interface, copy fixed-width values and return explicit status codes. Keep C++ spans and optionals internal. In a TypeScript host refresh views after Wasm memory growth. Leave the existing JavaScript helpers usable without a native build.

Save numeric results separately from real frames. For each host, capture the sharp source, coverage, linear depth, signed blur, fog, history rejection and final output at normal and constrained sizes. Compare a repeat and a bypass under [matched capture controls](captures.md). Keep recorded build and backend values intact. Compare different hosts by surface identity and expected response after coordinate conversion. Verify the actual display, motion and resource release independently of the CPU calculation.
