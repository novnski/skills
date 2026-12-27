#pragma once

#include <algorithm>
#include <array>
#include <cmath>
#include <cstddef>
#include <cstdint>
#include <limits>
#include <numbers>
#include <optional>
#include <span>

namespace creative::geometry {

using Point = std::array<double, 3>;
using Triangle = std::array<std::uint32_t, 3>;
using Transform = std::array<std::array<double, 4>, 3>; // affine world rows, metres

struct Report {
    Point min_m{}, max_m{};
    double area_m2{};
    double min_quality{1};
    std::size_t worst{};     // first triangle with the lowest quality
    std::size_t collapsed{}; // zero area in world space
    bool mirrored{};         // negative determinant of the instance transform
};

namespace detail {
inline Point difference(Point a, Point b) {
    return {a[0]-b[0], a[1]-b[1], a[2]-b[2]};
}

inline Point cross(Point u, Point v) {
    return {u[1]*v[2]-u[2]*v[1], u[2]*v[0]-u[0]*v[2], u[0]*v[1]-u[1]*v[0]};
}

inline double dot(Point a, Point b) {
    return a[0]*b[0] + a[1]*b[1] + a[2]*b[2];
}
} // namespace detail

// Inspect one evaluated, indexed triangle primitive. Input spans are borrowed
// for this call. Only referenced vertices contribute to the drawn bounds.
inline std::optional<Report> inspect(std::span<const Point> positions,
                                     std::span<const Triangle> faces,
                                     const Transform& world) {
    if (positions.empty() || faces.empty()) return {};
    std::array<Point, 3> rows{};
    for (int i = 0; i < 3; ++i) {
        for (double v : world[i]) if (!std::isfinite(v)) return {};
        rows[i] = {world[i][0], world[i][1], world[i][2]};
    }
    // Divide out each local axis scale before checking handedness. This keeps
    // the six determinant products bounded by one, even for tiny instances.
    auto axes = rows;
    for (int j = 0; j < 3; ++j) {
        const double scale = std::max({std::abs(rows[0][j]), std::abs(rows[1][j]),
                                       std::abs(rows[2][j])});
        if (scale == 0) return {};
        for (auto& row : axes) row[j] /= scale;
    }
    const double det = detail::dot(axes[0], detail::cross(axes[1],axes[2]));
    // Reject a sign lost to rounding in the divisions, products and sums.
    if (std::abs(det) <= 32 * std::numeric_limits<double>::epsilon()) return {};
    Report report{};
    report.mirrored = det < 0;
    for (std::size_t i = 0; i < faces.size(); ++i) {
        std::array<Point, 3> p{};
        for (int j = 0; j < 3; ++j) {
            const auto index = faces[i][j];
            if (index >= positions.size()) return {};
            const auto& local = positions[index];
            for (double v : local) if (!std::isfinite(v)) return {};
            for (int k = 0; k < 3; ++k) {
                const double v = detail::dot(rows[k],local) + world[k][3];
                if (!std::isfinite(v)) return {};
                p[j][k] = v;
                if (i == 0 && j == 0) report.min_m[k] = report.max_m[k] = v;
                report.min_m[k] = std::min(report.min_m[k],v);
                report.max_m[k] = std::max(report.max_m[k],v);
            }
        }
        const auto u = detail::difference(p[1],p[0]);
        const auto v = detail::difference(p[2],p[0]);
        const auto w = detail::difference(p[2],p[1]);
        const auto n = detail::cross(u,v);
        const double twice_area = std::hypot(n[0],n[1],n[2]);
        const double sum_sq = detail::dot(u,u) + detail::dot(v,v) + detail::dot(w,w);
        report.area_m2 += 0.5*twice_area;
        if (!std::isfinite(report.area_m2) || !std::isfinite(sum_sq)) return {};
        if (twice_area == 0) ++report.collapsed;
        // Mean-ratio triangle quality, 0 for zero area and 1 for equilateral.
        const double quality = sum_sq > 0 ? 2*std::sqrt(3.0)*(twice_area/sum_sq) : 0;
        if (quality < report.min_quality) {
            report.min_quality = quality;
            report.worst = i;
        }
    }
    return report;
}

// Maximum radial miss for an inscribed regular polygon at constant axial depth.
// Use the larger focal length for a conservative bound with unequal pixel scales.
inline std::optional<double> chord_error_px(double radius_m, std::size_t sides,
                                             double focal_px, double depth_m) {
    if (!std::isfinite(radius_m) || !std::isfinite(focal_px) || !std::isfinite(depth_m) ||
        radius_m <= 0 || sides < 3 || focal_px <= 0 || depth_m <= 0) return {};
    const double s = std::sin(std::numbers::pi / (2*static_cast<double>(sides)));
    const double error = (radius_m/depth_m) * (2*s*s) * focal_px;
    if (!std::isfinite(error)) return {};
    return error;
}

} // namespace creative::geometry
