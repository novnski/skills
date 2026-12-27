# Follow a cut board through rain and drying

Keep the same uncut stock, finish and swatches when a board is split or moved. Give each exposed patch its own moisture history. Under a fixed light a patch can lose its bright water reflection before the wood returns to its dry color. Move the light to distinguish this from a painted highlight.

## What travels with the asset

- Bind a glTF 2.0 primitive by source mesh and primitive indices. Retain its material index, texture coordinates, factors and any applied overrides. Use a name only if unique. Decode color once and preserve data channels as described in [light response](response.md).
- Convert once to right-handed metres with +Y up and the camera looking down −Z. Keep positions in the original rest frame relative to the pith. When splitting geometry, interpolate rest positions before evaluating rings and angle. Interpolating wrapped angles across the seam breaks the grain. Transform a normal with the inverse transpose of the linear transform, then normalize it in the same frame as the light and view.
- Store the original stock and calibrated swatches as immutable data. Key changing exposure by instance and persistent surface location. Sample exposure in the current world, then carry absorbed water, film and damage with the moving surface. Give a newly exposed interior its own initial condition.

## Shared samples

Include [materials.hpp](../scripts/materials.hpp) and use `creative::materials`. The header uses C++20 and the standard library. All inputs are values or read-only references. No calls advance time or change the scene. A failed sample returns `std::nullopt`. Preserve the last valid state and report the failing input. Zero RGB is a valid shadow.

| Call | Controls and result | Equivalent in [response.wgsl](../scripts/response.wgsl) |
| --- | --- | --- |
| `timber_coordinates(stock, from_pith_m)` | `Stock{axis, radial, spacing_m}` uses orthogonal unit directions and positive spacing. Returns continuous ring count, axial metres and azimuth in radians toward axis × radial. Angle is zero at the pith. Spacing has a 1 μm floor. | `timberCoordinates` |
| `opaque_direct(surface, probe)` | `Opaque{base, roughness, metalness, ior}` gives a linear RGB contribution from a single light. Use pigment for dielectrics and colored normal-incidence reflectance for conductors. | `materialDirect` |
| `woven_direct(sheet, probe)` | `Woven{base, sheen, transmission}` faces the sheet toward the viewer and separates front fuzz from backlight. | `wovenDirect` |
| `sample_wetting(wood, moisture)` | `Porous{dry, saturated, roughness, ior, film_roughness}` and `Moisture{absorption, film_coverage}` give the current linear body color and interface controls. | Supply the resulting body and controls to the shader. |
| `wet_body_direct(surface, film_normal, probe)` | Supply the sampled `WetSurface` and a distinct unit film normal. Choose a smoother film normal only where water fills the relief. Returns the area-weighted bare and covered responses. | `wetBodyDirect` |

Use `Probe{normal, view, light, radiance}` with unit vectors pointing away from the surface. Include light attenuation, visibility and any integration weight in the incident linear RGB. The functions apply the light cosine once. Use a common radiometric scale for input and output. Values above one are valid in illumination and the result.

Require finite values, nonnegative radiance, positive relative IOR and [0,1] reflectance, perceptual roughness, metalness, sheen, transmission, absorption and coverage. The CPU rejects invalid controls even where WGSL clamps. Directions may have squared length error up to 1e-5 and are renormalized locally. Stock directions must have absolute dot product at most 1e-5. GGX floors roughness at 0.05.

## One weather update, many views

1. Step the instance's exposure model at the project’s fixed interval in seconds. For a seek, restore a saved state and replay elapsed steps with the original inputs. Take a snapshot before drawing either the main or reflected view.
2. If using `world-dynamics`, `creative::weather::Transfer::wetness` is retained film depth divided by capacity. Calibrate a mapping to covered area for the observed pores. A linear mapping is a first approximation. Keep absorption separate. Supply it from a measured drying curve or a distinct moisture model. If unknown, hold it at zero and identify the film-only approximation.
3. `sample_wetting` interpolates between the dry and saturated swatches in linear color. The film can drain completely at constant absorption. For measured nonlinear behavior supply a calibrated interpolation weight or construct `WetSurface` directly with the measured current body. Coverage controls an interface within an opaque patch. Keep the patch opaque in compositing.
4. In a Godot C++ GDExtension, bind the sampled controls to instance-specific shader parameters or a dedicated material instance. Change one board and verify its neighbor stays dry. In a browser, expose plain numeric buffers from Wasm to TypeScript and bind the same values in Three.js or custom WebGPU. Convert precision explicitly. Keep C++ containers and optionals inside the module. The host owns textures, derivatives, scene lights, shadows, exposure and presentation.

## Run a fixed probe

From this skill directory, use a C++20 compiler to sample a half-saturated board after the film drains. The swatches are illustrative.

```sh
out=$(mktemp -d) || exit 1
c++ -std=c++20 -O2 -Wall -Wextra -Wpedantic -I scripts -x c++ - -o "$out/board-probe" <<'CPP' && "$out/board-probe"
#include "materials.hpp"
#include <cstdio>
int main() {
    using namespace creative::materials;
    const Porous wood{{0.5, 0.3, 0.1}, {0.2, 0.12, 0.04}, 1, 1.5, 0.35};
    const auto patch = sample_wetting(wood, {0.5, 0});
    if (!patch) return 1;
    const Vec3 up{0, 1, 0};
    const auto rgb = wet_body_direct(*patch, up, {up, up, up, {1, 1, 1}});
    if (!rgb) return 2;
    std::printf("%.8f %.8f %.8f\n", (*rgb)[0], (*rgb)[1], (*rgb)[2]);
}
CPP
```

The red channel should be about 0.11013522. With the same light and absorption, set coverage to one to see about 0.21484717. Tilt the film normal and compare again.

## Check the receiving renderer

Reproduce a single white light with fixed view, normals and swatches. Compare raw RGB for dry, damp, patchy and covered states. Reverse the light on cloth. Mark a ring across a cut, rotate the board and return it to its starting pose. Inspect the mark and its filtered appearance at distance. Restore indirect illumination and the viewing transform for a separate visual comparison.

These probes follow the shader equations on valid inputs. The CPU uses doubles and WGSL uses floats. Record absolute and relative errors, especially near grazing angles and sharp peaks. Compare angles modulo a turn. A successful CPU or Wasm run alone establishes no GPU or engine agreement. The wet approximation uses water IOR 1.333 and two transmission factors with one reflection from the substrate. It omits refraction and internal bounces. Do not add the result on top of a host material that already evaluates the light.
