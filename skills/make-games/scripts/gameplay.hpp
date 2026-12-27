#pragma once

#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <limits>
#include <optional>

// Post-physics cues only. The host resolves movement and owns the clock.
namespace creative::gameplay {
using Vec3 = std::array<double, 3>;

enum class Foot { left, right };
enum class Motion { walk, hold, interrupt };

struct Travel {
    Vec3 displacement_m{}; // Accepted body delta, including any carried motion.
    Vec3 support_m{};      // Delta of the support at the previous body point.
    Vec3 normal{0, 1, 0};
    double step_m{};       // Distance between opposite feet.
    Motion motion{Motion::walk};
};

struct Support {
    Vec3 origin_m{};
    std::array<double, 4> rotation_xyzw{0, 0, 0, 1};
};

namespace detail {
inline bool finite(Vec3 v) {
    return std::isfinite(v[0]) && std::isfinite(v[1]) && std::isfinite(v[2]);
}
inline Vec3 subtract(Vec3 a, Vec3 b) {
    return {a[0] - b[0], a[1] - b[1], a[2] - b[2]};
}
inline Vec3 cross(Vec3 a, Vec3 b) {
    return {a[1]*b[2] - a[2]*b[1], a[2]*b[0] - a[0]*b[2], a[0]*b[1] - a[1]*b[0]};
}
inline double length(Vec3 v) {
    return std::hypot(v[0], v[1], v[2]);
}
inline std::optional<Vec3> rotate(Vec3 point, const Support& frame, bool inverse) {
    const auto [x, y, z, w] = frame.rotation_xyzw;
    const double norm2 = x*x + y*y + z*z + w*w;
    if (!std::isfinite(norm2) || std::abs(norm2 - 1.0) > 1e-5) return std::nullopt;
    const Vec3 axis{x, y, z};
    const Vec3 t = cross(axis, point);
    const Vec3 u = cross(axis, t);
    for (int i = 0; i < 3; ++i)
        point[i] += (2.0 / norm2) * (u[i] + (inverse ? -w : w) * t[i]);
    if (!finite(point)) return std::nullopt;
    return point;
}
inline Foot other(Foot foot) {
    return foot == Foot::left ? Foot::right : Foot::left;
}
} // namespace detail

// Only for a continuous interval on the same rigid support. Carry the old
// point through new_frame * inverse(old_frame) including rotation.
[[nodiscard]] inline std::optional<Travel> on_support(
    Vec3 previous_m, Vec3 current_m, const Support& before, const Support& after,
    Vec3 normal, double step_m) {
    const auto local = detail::rotate(detail::subtract(previous_m, before.origin_m), before, true);
    if (!local) return std::nullopt;
    const auto rotated = detail::rotate(*local, after, false);
    if (!rotated) return std::nullopt;
    Vec3 carried = detail::subtract(after.origin_m, previous_m);
    for (int i = 0; i < 3; ++i) carried[i] += (*rotated)[i];
    const Vec3 delta = detail::subtract(current_m, previous_m);
    const double normal_length = detail::length(normal);
    if (!detail::finite(delta) || !detail::finite(carried) ||
        !(normal_length > 0) || !std::isfinite(normal_length) ||
        !(step_m > 0) || !std::isfinite(step_m))
        return std::nullopt;
    return Travel{delta, carried, normal, step_m};
}

struct Contact {
    Foot foot;
    double offset_s; // From the beginning of this tick.
};

class Stride {
public:
    double distance_m{}, speed_mps{}, phase{};
    std::uint32_t count{};

    // Even coarse samples need no event buffer. Assume uniform progress
    // within this tick and include a contact exactly at the end once.
    [[nodiscard]] std::optional<Contact> contact(std::uint32_t index) const {
        if (index >= count) return std::nullopt;
        const double fraction = index + 1 == count && phase == 0
            ? 1.0 : (first_distance_m_ + index * step_m_) / distance_m;
        return Contact{index % 2 ? detail::other(first_) : first_, std::min(fraction, 1.0) * dt_};
    }

private:
    friend class Cadence;
    double first_distance_m_{}, step_m_{}, dt_{};
    Foot first_{Foot::left};
};

class Cadence {
public:
    explicit Cadence(double tick_seconds) : dt_(tick_seconds) {}

    void reset(std::uint64_t first_tick = 0) {
        next_tick_ = first_tick;
        phase_ = progress_m_ = step_m_ = correction_m_ = 0;
        foot_ = Foot::left;
    }

    // Invalid or out-of-order samples leave all state unchanged.
    [[nodiscard]] std::optional<Stride> step(std::uint64_t tick, const Travel& input) {
        if (tick != next_tick_ || tick == std::numeric_limits<std::uint64_t>::max() ||
            !(dt_ > 0) || !std::isfinite(dt_) || !detail::finite(input.displacement_m) ||
            !detail::finite(input.support_m) || !detail::finite(input.normal) ||
            !std::isfinite(input.step_m)) return std::nullopt;

        Stride out;
        out.phase = phase_;
        if (input.motion == Motion::walk) {
            const double length = detail::length(input.normal);
            if (!(length > 0) || !std::isfinite(length) || !(input.step_m > 0)) return std::nullopt;
            Vec3 normal = input.normal;
            for (double& v : normal) v /= length;
            const Vec3 relative = detail::subtract(input.displacement_m, input.support_m);
            if (!detail::finite(relative)) return std::nullopt;
            // |relative x unit_normal| is the length of tangential travel.
            out.distance_m = detail::length(detail::cross(relative, normal));
            out.speed_mps = out.distance_m / dt_;
            out.first_ = foot_;
            out.dt_ = dt_;
            out.step_m_ = input.step_m;
            if (!std::isfinite(out.speed_mps)) return std::nullopt;
            if (out.distance_m > 0) {
                // Accumulate actual metres with Kahan compensation. Converting
                // every small delta to phase first loses contact boundaries.
                const bool resized = step_m_ != input.step_m;
                const double start = resized ? phase_ * input.step_m : progress_m_;
                const double correction = resized ? 0 : correction_m_;
                out.first_distance_m_ = (input.step_m - start) + correction;
                const double adjusted = out.distance_m - correction;
                const double total_m = start + adjusted;
                const double total = total_m / input.step_m;
                if (!std::isfinite(total)) return std::nullopt;
                const double crossed = std::floor(total);
                if (crossed > std::numeric_limits<std::uint32_t>::max()) return std::nullopt;
                out.count = static_cast<std::uint32_t>(crossed);
                out.phase = total - crossed;
                step_m_ = input.step_m;
                progress_m_ = out.count ? out.phase * step_m_ : total_m;
                correction_m_ = out.count ? 0 : (total_m - start) - adjusted;
                if (out.count % 2) foot_ = detail::other(foot_);
            }
        } else if (input.motion == Motion::interrupt) {
            out.phase = progress_m_ = step_m_ = correction_m_ = 0;
            foot_ = Foot::left;
        } else if (input.motion != Motion::hold) {
            return std::nullopt;
        }
        phase_ = out.phase;
        ++next_tick_;
        return out;
    }

private:
    const double dt_;
    std::uint64_t next_tick_{};
    double phase_{}, progress_m_{}, step_m_{}, correction_m_{};
    Foot foot_{Foot::left};
};
} // namespace creative::gameplay
