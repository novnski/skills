#pragma once

#include <array>
#include <cmath>
#include <cstddef>
#include <optional>
#include <span>

namespace creative::calibration {

using Pixel = std::array<double, 2>;
using Point = std::array<double, 3>;
using Rotation = std::array<Point, 3>;              // rows, times a column vector
using Pose = std::array<std::array<double, 4>, 3>; // solve to right/down/forward

namespace detail {
inline double dot(Point a, Point b) {
    return a[0]*b[0] + a[1]*b[1] + a[2]*b[2];
}

inline Point rotate(const Rotation& rows, Point v) {
    return {dot(rows[0], v), dot(rows[1], v), dot(rows[2], v)};
}

inline bool finite(Point p) {
    return std::isfinite(p[0]) && std::isfinite(p[1]) && std::isfinite(p[2]);
}

inline bool proper(const Rotation& r) {
    for (int i = 0; i < 3; ++i) {
        if (!finite(r[i])) return false;
        for (int j = 0; j <= i; ++j) {
            const double error = dot(r[i], r[j]) - (i == j ? 1.0 : 0.0);
            if (!std::isfinite(error) || std::abs(error) > 1e-8) return false;
        }
    }
    const auto& [x,y,z] = r;
    return dot(z, {x[1]*y[2]-x[2]*y[1], x[2]*y[0]-x[0]*y[2], x[0]*y[1]-x[1]*y[0]}) > 0;
}
} // namespace detail

struct Frame {
    double metres_per_unit;
    Rotation world_from_solve; // world basis change only, same origin

    std::optional<Point> world_m(Point source) const {
        if (!std::isfinite(metres_per_unit) || metres_per_unit <= 0 ||
            !detail::proper(world_from_solve) || !detail::finite(source)) return {};
        auto world = detail::rotate(world_from_solve, source);
        for (double& v : world) v *= metres_per_unit;
        if (!detail::finite(world)) return {};
        return world;
    }
};

struct Intrinsics {
    int width_px, height_px;
    double fx_px, fy_px, cx_px, cy_px;

    bool valid() const {
        return width_px > 0 && height_px > 0 && fx_px > 0 && fy_px > 0 &&
               std::isfinite(fx_px) && std::isfinite(fy_px) &&
               std::isfinite(cx_px) && std::isfinite(cy_px);
    }

    bool contains(Pixel p) const {
        return 0 <= p[0] && p[0] < width_px && 0 <= p[1] && p[1] < height_px;
    }
};

struct Projection { Pixel pixel; double depth_m; };
struct Observation { Point world_m; Pixel measured_px; };
struct Residuals { double mean_px, max_px; std::size_t worst; };

class Camera {
    Intrinsics lens_;
    Point centre_;
    Rotation axes_; // world-to-camera rows, right/up/back in world space

    Camera(Intrinsics lens, Point centre, Rotation axes)
        : lens_(lens), centre_(centre), axes_(axes) {}

public:
    static std::optional<Camera> from_solve(const Frame& frame, Intrinsics lens, const Pose& pose) {
        Rotation rows{};
        Point eye{};
        for (int i = 0; i < 3; ++i) {
            for (int j = 0; j < 3; ++j) {
                rows[i][j] = pose[i][j];
                eye[j] -= pose[i][j] * pose[i][3]; // -transpose(R) * t
            }
        }
        const auto centre = frame.world_m(eye);
        if (!centre || !lens.valid() || !detail::proper(rows)) return {};
        for (int i = 0; i < 3; ++i) {
            rows[i] = detail::rotate(frame.world_from_solve, rows[i]);
            if (i != 0) for (double& v : rows[i]) v = -v;
        }
        return Camera(lens, *centre, rows);
    }

    Point centre_m() const { return centre_; }
    Rotation world_to_camera_rows() const { return axes_; }
    Intrinsics intrinsics() const { return lens_; }

    // Continuous top-left edge coordinates. Apply scale before crop or padding.
    std::optional<Camera> reframe(int width, int height, Pixel scale, Pixel offset) const {
        Intrinsics lens{width, height, lens_.fx_px*scale[0], lens_.fy_px*scale[1],
                        lens_.cx_px*scale[0]+offset[0], lens_.cy_px*scale[1]+offset[1]};
        if (!lens.valid()) return {};
        return Camera(lens, centre_, axes_);
    }

    // Off-screen projections remain measurable. Behind-eye positions are invalid.
    std::optional<Projection> project(Point world_m) const {
        for (int i = 0; i < 3; ++i) world_m[i] -= centre_[i];
        const auto [x,y,z] = detail::rotate(axes_, world_m);
        const double depth = -z;
        if (!std::isfinite(depth) || depth <= 0) return {};
        const Pixel p{lens_.cx_px + lens_.fx_px*(x/depth),
                      lens_.cy_px - lens_.fy_px*(y/depth)};
        if (!std::isfinite(p[0]) || !std::isfinite(p[1])) return {};
        return Projection{p, depth};
    }

    // Depth is measured along the optical axis, not along the ray.
    std::optional<Point> unproject(Pixel pixel, double depth_m) const {
        if (!lens_.contains(pixel) || depth_m <= 0 || !std::isfinite(depth_m)) return {};
        const Point local{(pixel[0]-lens_.cx_px)/lens_.fx_px*depth_m,
                          (lens_.cy_px-pixel[1])/lens_.fy_px*depth_m, -depth_m};
        Point world = centre_;
        for (int i = 0; i < 3; ++i)
            for (int j = 0; j < 3; ++j) world[j] += axes_[i][j]*local[i];
        if (!detail::finite(world)) return {};
        return world;
    }

    // Reject an incomplete view instead of silently dropping difficult landmarks.
    std::optional<Residuals> residuals(std::span<const Observation> observations) const {
        if (observations.empty()) return {};
        Residuals out{};
        for (std::size_t i = 0; i < observations.size(); ++i) {
            const auto& [world, measured] = observations[i];
            const auto prediction = project(world);
            if (!prediction || !lens_.contains(measured)) return {};
            const double error = std::hypot(prediction->pixel[0]-measured[0],
                                            prediction->pixel[1]-measured[1]);
            if (!std::isfinite(error)) return {};
            out.mean_px += (error-out.mean_px)/static_cast<double>(i+1);
            if (error > out.max_px) {
                out.max_px = error;
                out.worst = i;
            }
        }
        return out;
    }
};

} // namespace creative::calibration
