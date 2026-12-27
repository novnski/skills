// Follow a half-covered rail and a backlit sign through a two-layer atmosphere.
// Check clipping, HDR premultiplication, a camera move and temporal rejection.
#include "real-time-rendering/scripts/rendering.hpp"

#include <array>
#include <cmath>
#include <cstdio>
#include <limits>
#include <numbers>

int main() {
    using namespace creative::rendering;
    constexpr auto k = std::numbers::ln2;
    constexpr Rgb near_light{0.5, 0.5, 0.5};
    constexpr Rgb far_light{0.25, 0.5, 1.0};
    constexpr std::array path{Segment{1.0, k, near_light}, Segment{3.0, k / 3, far_light}};
    constexpr std::array split{path[0], Segment{1.0, k / 3, far_light},
                               Segment{2.0, k / 3, far_light}};
    constexpr Lens lens{2.0, 6.0};
    constexpr Surface rail{{4, 2, 1}, 0.5, 1.0};
    constexpr Surface sign{{0, 2, 4}, 1, 4.0};
    const auto near_path = std::span{path}.first(1);
    const auto front = sample(rail, lens, near_path);
    const auto back = sample(sign, lens, path);
    const auto refined = sample(sign, lens, split);
    const auto gap = sample({rail.rgb, 0, 1}, lens, near_path);
    if (!front || !back || !refined || !gap) return 1;
    const auto composite = over(front->layer, back->layer);
    const auto uncovered = over(gap->layer, back->layer);
    const auto close = [](double a, double b) { return std::abs(a - b) < 1e-12; };
    if (!composite || !uncovered || !close(composite->alpha, 1.0) ||
        !close(front->transmittance, 0.5) || !close(back->transmittance, 0.25) ||
        !close(front->radius_px, -6) || !close(back->radius_px, 3)) return 2;
    // Each interval transmits exactly half the light in this fixture.
    constexpr Rgb expected{1.28125, 1.0625, 1.125};
    for (int i = 0; i < 3; ++i) {
        if (!close(composite->rgb[i], expected[i]) ||
            !close(refined->layer.rgb[i], back->layer.rgb[i]) ||
            !close(uncovered->rgb[i], back->layer.rgb[i])) return 3;
    }
    // A host with stale RGB at the uncovered edge must fail in either input.
    auto stale = gap->layer;
    stale.rgb[0] = 1;
    if (over(stale, back->layer) || over(front->layer, stale)) return 8;

    // Same sign, different camera and lens. Compare to the old axial depth.
    const auto moved = sample({sign.rgb, 1, 2}, {1, 6}, near_path);
    const auto sharp = sample({sign.rgb, 1, 2}, lens, {});
    if (!moved || !sharp || !close(sharp->radius_px, 0) || !close(sharp->transmittance, 1))
        return 4;
    constexpr HistoryKey sign_key{1, 7, 2, 640, 360};
    const History previous{sign_key, sign.depth_m, back->radius_px};
    const auto accepts = [&](HistoryKey key, double radius, double depth, double u) {
        return can_reuse(previous, key, {u, 0.5}, depth, radius, 0.01, 0.5);
    };
    if (!accepts(sign_key, moved->radius_px, 4, 0.5) ||
        accepts(sign_key, moved->radius_px, 2, 0.5) ||
        accepts(sign_key, sharp->radius_px, 4, 0.5) ||
        accepts(sign_key, moved->radius_px, 4, 0)) return 5;
    for (auto key : {HistoryKey{2, 7, 2, 640, 360}, HistoryKey{1, 8, 2, 640, 360},
                     HistoryKey{1, 7, 3, 640, 360}, HistoryKey{1, 7, 2, 360, 640}}) {
        if (accepts(key, moved->radius_px, 4, 0.5)) return 6;
    }

    constexpr double bad = std::numeric_limits<double>::quiet_NaN();
    constexpr std::array invalid{Segment{1, -1, near_light}};
    if (sample(rail, lens, invalid) || sample(rail, {0, 6}, path) ||
        sample({rail.rgb, 1, bad}, lens, path) || sample({rail.rgb, 2, 1}, lens, path) ||
        accepts(sign_key, 3, bad, 0.5) || over({{0, 0, 0}, bad}, back->layer)) return 7;
    std::printf("{\"red\":%.12g,\"green\":%.12g,\"blue\":%.12g,\"transmission\":%.12g,"
                "\"near_px\":%.12g,\"far_px\":%.12g,\"reprojected\":%d}\n",
                composite->rgb[0], composite->rgb[1], composite->rgb[2],
                back->transmittance, front->radius_px, back->radius_px,
                int(accepts(sign_key, moved->radius_px, 4, 0.5)));
}
