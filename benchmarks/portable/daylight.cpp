// Replay the open and closed courtyard in make-games/scripts/courtyard.mjs.
// Catch light leaks, lost color transfer, unstable paths and invalid bake inputs.
#include "make-games/scripts/daylight.hpp"

#include <algorithm>
#include <array>
#include <cmath>
#include <cstdio>
#include <limits>
#include <optional>

namespace d = creative::daylight;

int main() {
    constexpr d::Receiver patch{{1.3, 0, 0}, {0, 1, 0}};
    constexpr d::Receiver shadow{{.4, 0, 0}, {0, 1, 0}};
    constexpr d::Receiver wall{{0, .45, 0}, {1, 0, 0}};
    constexpr std::array points{patch, shadow, wall};
    constexpr d::Sun sun{{-1, 1, 0}, {10, 10, 10}};
    constexpr d::Vec3 sky{.1, .1, .1};
    constexpr d::Sampling bake{16384, 2, 42};

    // Node output in script order. Sun and sky are neutral, indirect blue = red.
    struct Reference { double sun, sky, red, green; };
    constexpr Reference js[] = {
        {2.2507907903927653, .0562316894531336, .014745668080004907, .022500100221274966},
        {0, .0570983886718838, .0157559030706496, .028765010833883782},
        {0, .050354003906257265, .01971143213236806, .10841287672803354},
        {0, .050354003906257265, .0155449218750005, .018952880859375177},
        {0, .050354003906257265, .0155449218750005, .018952880859375177},
        {0, .050354003906257265, .0032219238281249356, .017720581054688333}
    };
    std::array<d::Layers, 6> readings{};
    double maxError = 0;
    for (std::size_t i = 0; i < readings.size(); ++i) {
        const d::Courtyard scene{i < points.size()};
        const auto result = d::estimate(scene, points[i % points.size()], sun, sky, bake);
        if (!result) return 1;
        readings[i] = *result;
        for (int c = 0; c < 3; ++c) {
            for (double error : {result->directSun[c] - js[i].sun,
                                 result->directSky[c] - js[i].sky,
                                 result->indirect[c] - (c == 1 ? js[i].green : js[i].red)}) {
                if (!std::isfinite(error) || std::abs(error) > 1e-11) return 2;
                maxError = std::max(maxError, std::abs(error));
            }
        }
    }

    // Reopen the slot. Removing bounce light must preserve first directions.
    const d::Courtyard open{true};
    auto directOnly = bake;
    directOnly.bounces = 0;
    const auto direct = d::estimate(open, patch, sun, sky, directOnly);
    if (!direct || direct->directSky != readings[0].directSky ||
        direct->directSun != readings[0].directSun || direct->indirect != d::Vec3{}) return 3;
    const d::Courtyard neutral{true, {.1, .1, .1}};
    const auto untinted = d::estimate(neutral, wall, sun, sky, bake);
    if (!untinted || untinted->indirect[1] != readings[2].indirect[0]) return 4;
    struct BlueSky {
        d::Vec3 radiance(d::Vec3 ray) const {
            return {.1, .1, .1 + .2 * std::max(0., ray[1])};
        }
    };
    const auto blue = d::estimate(open, patch, sun, BlueSky{}, bake);
    if (!blue || !(std::abs(blue->directSky[2] - .1313283041119884) < 1e-11) ||
        !(std::abs(blue->indirect[2] - .026859432705368586) < 1e-11)) return 7;

    // A broken import must fail before bad samples enter the lightmap.
    const double nan = std::numeric_limits<double>::quiet_NaN();
    const d::Courtyard badGround{true, {.1, 1.01, .1}};
    struct ReversedWall {
        std::optional<d::Hit> trace(d::Vec3 origin, d::Vec3 ray) const {
            for (int i = 0; i < 3; ++i) origin[i] += ray[i];
            return d::Hit{origin, ray, {.5, .5, .5}};
        }
    };
    if (d::estimate(open, {patch.point, {}}, sun, sky, bake) ||
        d::estimate(open, patch, sun, d::Vec3{nan, 0, 0}, bake) ||
        d::estimate(open, patch, sun, sky, {0, 2, 42}) ||
        d::estimate(open, patch, sun, sky, {32, -1, 42}) ||
        d::estimate(open, patch, sun, sky, {32, 2, 42, 0}) ||
        d::estimate(badGround, wall, sun, sky, bake) ||
        d::estimate(ReversedWall{}, patch, sun, sky, bake)) return 5;

    // Misregistered points can still face the ray and project ahead of its origin.
    // The patch casts a sun ray first. The wall starts with a diffuse ray.
    struct ShiftedHits {
        double shiftM;
        std::optional<d::Hit> trace(d::Vec3 origin, d::Vec3 ray) const {
            auto hit = d::Courtyard{false}.trace(origin, ray);
            if (hit) hit->point[2] += shiftM;
            return hit;
        }
    };
    if (d::estimate(ShiftedHits{100}, patch, sun, sky, directOnly) ||
        d::estimate(ShiftedHits{100}, wall, sun, sky, directOnly) ||
        d::estimate(ShiftedHits{1e-7}, patch, sun, sky, directOnly)) return 8;
    auto rounded = directOnly;
    rounded.hitToleranceM = 2e-7;
    const auto imported = d::estimate(ShiftedHits{1e-7}, patch, sun, sky, rounded);
    if (!imported || imported->directSun != readings[3].directSun ||
        imported->directSky != readings[3].directSky ||
        d::estimate(ShiftedHits{1e-6}, patch, sun, sky, rounded)) return 9;
    rounded.hitToleranceM = nan;
    if (d::estimate(open, patch, sun, sky, rounded)) return 10;

    const auto replay = d::estimate(open, wall, sun, sky, bake);
    if (!replay || replay->indirect != readings[2].indirect) return 6;
    std::printf("{\"patchSun\":%.17g,\"shadowSky\":%.17g,\"openGreen\":%.17g,"
                "\"closedGreen\":%.17g,\"neutralGreen\":%.17g,\"blueSky\":%.17g,\"maxErrorJS\":%.17g}\n",
                readings[0].directSun[0], readings[1].directSky[0], readings[2].indirect[1],
                readings[5].indirect[1], untinted->indirect[1], blue->directSky[2], maxError);
}
