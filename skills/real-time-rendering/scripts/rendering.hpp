#pragma once

#include <array>
#include <cmath>
#include <cstdint>
#include <optional>
#include <span>

namespace creative::rendering {

using Rgb = std::array<double, 3>;

struct Surface {
    Rgb rgb;              // Straight scene-linear radiance, including values above one.
    double coverage;      // Fraction of the pixel covered by this opaque surface.
    double depth_m;       // Positive distance along camera forward, not ray length.
};

struct Lens {
    double focus_m;
    double infinity_radius_px; // Perspective blur radius at the current render size.
};

struct Segment {
    double length_m;          // Actual ray length inside this medium.
    double extinction_per_m;  // Total coefficient for the interval.
    Rgb source_rgb;           // Constant in-scattered source function in scene units.
};

struct Layer {
    Rgb rgb;              // Premultiplied linear radiance. Zero at zero coverage.
    double alpha;
};

struct Sample {
    Layer layer;
    double transmittance;
    double radius_px;     // Negative in front of the focus plane.
};

namespace detail {
inline bool nonnegative(double x) noexcept { return std::isfinite(x) && x >= 0; }

inline bool valid_rgb(const Rgb& rgb) noexcept {
    return nonnegative(rgb[0]) && nonnegative(rgb[1]) && nonnegative(rgb[2]);
}

inline bool coverage(double a) noexcept { return a >= 0 && a <= 1; }

inline bool valid_layer(const Layer& layer) noexcept {
    // HDR can exceed alpha. Additive emission at zero coverage is a separate pass.
    return coverage(layer.alpha) && valid_rgb(layer.rgb) &&
           (layer.alpha > 0 || layer.rgb == Rgb{});
}
} // namespace detail

// The host clips the intervals at this surface and supplies them near-to-far.
// No span is retained. Evaluate each distinct visibility layer independently.
[[nodiscard]] inline std::optional<Sample> sample(const Surface& surface, const Lens& lens,
                                                  std::span<const Segment> path) noexcept {
    if (!detail::valid_rgb(surface.rgb) || !detail::coverage(surface.coverage) ||
        !std::isfinite(surface.depth_m) || surface.depth_m <= 0 ||
        !std::isfinite(lens.focus_m) || lens.focus_m <= 0 ||
        !detail::nonnegative(lens.infinity_radius_px)) return std::nullopt;
    const double radius = lens.infinity_radius_px * (1 - lens.focus_m / surface.depth_m);
    if (!std::isfinite(radius)) return std::nullopt;

    Rgb light{};
    double transmission = 1;
    for (const Segment& s : path) {
        if (!detail::nonnegative(s.length_m) || !detail::nonnegative(s.extinction_per_m) ||
            !detail::valid_rgb(s.source_rgb)) return std::nullopt;
        const double tau = s.length_m * s.extinction_per_m;
        if (!std::isfinite(tau)) return std::nullopt;
        // expm1 preserves the contribution of a very thin interval.
        const double weight = transmission * -std::expm1(-tau);
        for (int i = 0; i < 3; ++i) light[i] += weight * s.source_rgb[i];
        transmission *= std::exp(-tau);
    }
    for (int i = 0; i < 3; ++i)
        light[i] = surface.coverage * (light[i] + transmission * surface.rgb[i]);
    if (!detail::valid_rgb(light)) return std::nullopt;
    return Sample{{light, surface.coverage}, transmission, radius};
}

[[nodiscard]] inline std::optional<Layer> over(const Layer& front, const Layer& back) noexcept {
    if (!detail::valid_layer(front) || !detail::valid_layer(back)) return std::nullopt;
    Layer result = front;
    const double uncovered = 1 - front.alpha;
    for (int i = 0; i < 3; ++i) result.rgb[i] += uncovered * back.rgb[i];
    result.alpha += uncovered * back.alpha;
    if (!detail::valid_rgb(result.rgb)) return std::nullopt;
    return result;
}

struct HistoryKey {
    std::uint32_t view, epoch, surface, width, height;
    bool operator==(const HistoryKey&) const = default;
};

struct History {
    HistoryKey key;
    double depth_m;
    double radius_px;
};

// A nearest previous tap is a candidate only. The adapter also rejects reactive
// shading, invalid motion vectors and normal changes, and owns history lifetime.
[[nodiscard]] inline bool can_reuse(const History& previous, const HistoryKey& current,
                                    std::array<double, 2> previous_uv, double expected_previous_depth_m,
                                    double current_radius_px, double depth_tolerance_m,
                                    double radius_tolerance_px) noexcept {
    if (current != previous.key || !current.width || !current.height ||
        !detail::nonnegative(depth_tolerance_m) || !detail::nonnegative(radius_tolerance_px) ||
        !std::isfinite(previous.depth_m) || previous.depth_m <= 0 ||
        !std::isfinite(expected_previous_depth_m) || expected_previous_depth_m <= 0 ||
        !std::isfinite(previous.radius_px) || !std::isfinite(current_radius_px)) return false;
    const double u = 0.5 / current.width, v = 0.5 / current.height;
    return previous_uv[0] >= u && previous_uv[0] <= 1 - u &&
           previous_uv[1] >= v && previous_uv[1] <= 1 - v &&
           std::abs(previous.depth_m - expected_previous_depth_m) <= depth_tolerance_m &&
           std::abs(previous.radius_px - current_radius_px) <= radius_tolerance_px;
}

} // namespace creative::rendering
