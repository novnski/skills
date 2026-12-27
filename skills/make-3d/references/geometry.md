# Measure the mesh that reaches the camera

Use [modeling](modeling.md) for the editable source and [delivery](delivery.md) for exchange. Use the optional [C++20 header](../scripts/geometry.hpp) when a geometry check must agree across an authoring export, a native tool and a viewer. A still or a repair in one host can use its evaluated mesh tools directly.

## Read the right geometry

- Freeze the instance, frame, modifiers, skin or morph pose and chosen detail level. Record the asset revision, source node and primitive indices, camera and pixel resolution. Read final triangle indices, including the chosen diagonals. Preserve a triangle-to-source mapping if faces were reordered. Split strips or fans correctly before passing triangles. Use the rendered positions for that sample.
- Supply local positions in metres and one affine world transform, stored as three rows of four doubles acting on a column vector. Use identity for already world-space positions. Keep the scene in a right-handed +Y-up frame. Apply basis and unit conversion once. Call `creative::geometry::inspect` per instance and primitive. Input spans are borrowed only during the call. The returned report holds values.
- An empty result flags empty data, an invalid index, a singular or numerically ambiguous transform, or non-finite input or arithmetic in the measured geometry. To check handedness, the helper divides each linear column by its largest absolute component. It rejects a zero column or a normalized determinant within 32 double-precision machine epsilons of zero. This preserves small, independently scaled axes while catching cancellation from dependent axes.
- Bounds cover **referenced** vertices under the original transform. A loose authoring vertex can explain a disagreement with a whole-object report. Surface area sums triangle areas, including any overlaps. For moving or displaced surfaces check the final bounds across the relevant poses and compare against the host's culling bounds.
- A mirrored instance has a negative determinant. Inspect winding, culling, normals and tangent sign after import. Count zero-area triangles separately. The quality score is `4√3 × area / sum of squared edge lengths`. It runs from zero for collapsed to one for equilateral. Inspect the first minimum at the zero-based `worst` triangle. A long thin trim may be deliberate. Check seams, non-manifold edges, penetration and shading separately.

## Choose a level of detail

A front-facing round fitting of radius 0.1 m at 3 m axial depth projects to a radius of 10 px with a 300 px focal length. For a regular inscribed polygon, the biggest radial miss lies halfway along an edge. It is `radius_px × (1 − cos(π / sides))`. With an example limit of 0.5 px, eight sides fail at 3 m and pass at 6 m. Sixteen pass at both. Choose the actual limit from the view and art direction.

Run this example in the installed skill directory with a C++20 compiler.

```sh
out=$(mktemp -d) &&
c++ -std=c++20 -O2 -Wall -Wextra -Wpedantic -I scripts -x c++ - -o "$out/check" <<'CPP' && "$out/check"
#include "geometry.hpp"
#include <cstdio>

int main() {
    using namespace creative::geometry;
    const Point panel[]{{0,0,0}, {0,-1,0}, {1,0,0}, {1,-1,0}};
    const Triangle faces[]{{0,1,2}, {2,1,3}};
    const Transform world{{{0,0,-1,4}, {0,2,0,0}, {1,0,0,-8}}};
    const auto mesh = inspect(panel, faces, world);
    const auto near = chord_error_px(0.1, 16, 300, 3);
    const auto far = chord_error_px(0.1, 8, 300, 6);
    if (!mesh || !near || !far || mesh->collapsed || mesh->mirrored) return 1;
    std::printf("%.2f m2, %.3f px near, %.3f px far\n", mesh->area_m2, *near, *far);
    return mesh->area_m2 == 2 && *near < 0.5 && *far < 0.5 ? 0 : 2;
}
CPP
```

Expect 2.00 m² and errors of 0.192 and 0.381 px. Use the larger focal length for unequal pixel scales. The formula assumes constant depth. For a tilted ring, a deforming edge or an irregular silhouette, project actual samples on both the master and reduced meshes and inspect the largest miss in each direction. Compare silhouettes, openings, shadow edges and contact at the real output resolution.

Protect hinge axes, sockets, attachment seams and deliberate gaps through simplification. Preserve the bake basis at UV and normal discontinuities. Keep collision proxies independent. Approach, retreat and pause at a switch under the intended lens and a narrower field of view. Check repeated toggles, disappearing parts and texture jumps. Record imported triangle, vertex and draw counts per level and measured frame cost separately. A geometric estimate alone cannot predict frame time.
