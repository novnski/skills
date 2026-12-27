# Check a daylight bake in C++20

Use [daylight.hpp](../scripts/daylight.hpp) to isolate a leak or a missing bounce at a few static receivers. The [daylight guide](daylight.md) covers the complete bake and how to light moving objects. The header needs only the standard library.

## Replay the courtyard

From the installed skill directory, run this example in a POSIX shell with a C++20 compiler. It prints one row per receiver in the same order as [courtyard.mjs](../scripts/courtyard.mjs). Each row gives the slot state, red direct sun, red direct sky and green indirect light.

```sh
out=$(mktemp -d)
c++ -std=c++20 -O2 -I scripts -x c++ - -o "$out/courtyard" <<'CPP'
#include "daylight.hpp"
#include <cstdio>
namespace d = creative::daylight;

int main() {
    const d::Receiver receivers[] = {
        {{1.3, 0, 0}, {0, 1, 0}},
        {{.4, 0, 0}, {0, 1, 0}},
        {{0, .45, 0}, {1, 0, 0}}
    };
    const d::Sun sun{{-1, 1, 0}, {10, 10, 10}};
    const d::Vec3 sky{.1, .1, .1};
    for (bool open : {true, false}) {
        const d::Courtyard scene{open};
        for (auto receiver : receivers) {
            const auto light = d::estimate(scene, receiver, sun, sky, {16384, 2, 42});
            if (!light) return 1;
            std::printf("%s %.10f %.10f %.10f\n", open ? "open" : "closed",
                        light->directSun[0], light->directSky[0], light->indirect[1]);
        }
    }
}
CPP
"$out/courtyard"
```

The patch loses its direct sun when the slot closes, from 2.25079 to zero. The shaded ground gets no direct sun in either state. On the wall the indirect green channel falls from 0.10841 to 0.01772. Set the second sampling argument to zero and rerun. Only the indirect column should change. With Node.js available, compare the same channels using `node scripts/courtyard.mjs`.

## Substitute the scene

- Supply immutable C++ geometry with `std::optional<Hit> trace(Vec3 origin, Vec3 direction) const`. Return the nearest positive hit with world point, geometric normal facing the ray and linear diffuse albedo in [0, 1]. Empty means escape to the sky. Convert vertices and normals once into a right-handed space in metres with +Y up. Keep geometry and acceleration data alive for the call. The example planes assume a receiver inside the courtyard.
- Give the sun direction **toward** the light and its normal irradiance. Supply uniform linear sky radiance or a C++ value with `Vec3 radiance(Vec3 direction) const`. The solver normalizes receiver normals and sun directions. Exclude the solar disc from the sky. Keep queries inside the offline solver without calling across engine or Wasm boundaries per ray.
- The first four `Sampling` fields are path count, intervening diffuse hit count, seed and normal offset in metres. Defaults are 256, 2, 1 and 0.00001. Use unsigned 32-bit ranges and at least one path. Pick an offset that clears numerical self-hits while preserving thin partitions. Keep seeds fixed for comparisons and record the compiler and settings when checking small floating-point differences.
- The native solver checks that each shadow and diffuse hit lies on the forward ray. The fifth field `hitToleranceM` defaults to zero, allowing only double precision roundoff scaled to world coordinates. For rounded intersection data, set this to the measured lateral uncertainty in metres. Keep it finite, nonnegative and smaller than nearby gaps. Rebase large coordinates if precision is insufficient. Changing `epsilonM` moves the ray origin independently.
- An empty `estimate` result signals invalid input, a malformed hit or invalid arithmetic. Discard that bake. On success each layer is linear RGB irradiance divided by π. Multiply their sum by receiver albedo once. Omit direct sun if the runtime shades it separately.

Bake away from the frame loop. Let the host own storage, visibility changes and rendering. In the actual build, walk past the slot and back with exposure fixed. Inspect both sides of the shadow edge and the wall tint with bounce light enabled and disabled. Agreement at the six receivers cannot establish correct UVs, texture decoding or moving shadows.
