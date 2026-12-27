#pragma once

#include <array>
#include <cmath>
#include <cstddef>
#include <cstdint>
#include <optional>
#include <span>

namespace creative::contacts {

using Vec3 = std::array<double, 3>;

// Metres. Columns x, y, z form a right-handed rotation. No scale or shear.
struct Frame {
    Vec3 origin{}, x{1, 0, 0}, y{0, 1, 0}, z{0, 0, 1};
};

struct Sample {
    std::int64_t tick;
    Vec3 localM; // u, v and signed gap along the seat's outward +Z.
};

struct Window {
    std::int64_t first, last; // Inclusive, one observation per tick.
    double maxSlipM, maxOffsetM, maxGapM;
};

struct Peak {
    double metres;
    std::int64_t tick;
    bool pass;
};

struct Report {
    Peak slip, offset, gap;
    [[nodiscard]] bool passed() const noexcept { return slip.pass && offset.pass && gap.pass; }
};

namespace detail {
inline bool finite(Vec3 v) noexcept {
    return std::isfinite(v[0]) && std::isfinite(v[1]) && std::isfinite(v[2]);
}

inline Vec3 add(Vec3 a, Vec3 b) noexcept {
    return {a[0] + b[0], a[1] + b[1], a[2] + b[2]};
}

inline Vec3 subtract(Vec3 a, Vec3 b) noexcept {
    return {a[0] - b[0], a[1] - b[1], a[2] - b[2]};
}

inline double dot(Vec3 a, Vec3 b) noexcept {
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

inline Vec3 cross(Vec3 a, Vec3 b) noexcept {
    return {a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2],
            a[0] * b[1] - a[1] * b[0]};
}

inline bool rigid(const Frame& f) noexcept {
    constexpr double eps = 1e-5;
    const auto& [origin, x, y, z] = f;
    return finite(origin) && finite(x) && finite(y) && finite(z) &&
           std::abs(dot(x, x) - 1) < eps && std::abs(dot(y, y) - 1) < eps &&
           std::abs(dot(z, z) - 1) < eps && std::abs(dot(x, y)) < eps &&
           std::abs(dot(y, z)) < eps && std::abs(dot(z, x)) < eps && dot(cross(x, y), z) > 0;
}

inline Vec3 project(const Frame& f, Vec3 v) noexcept {
    return {dot(f.x, v), dot(f.y, v), dot(f.z, v)};
}

inline Vec3 rotate(const Frame& f, Vec3 v) noexcept {
    Vec3 out{};
    for (int i = 0; i < 3; ++i) out[i] = f.x[i] * v[0] + f.y[i] * v[1] + f.z[i] * v[2];
    return out;
}
} // namespace detail

// Preserve the prop's world pose when the host changes the controlling hand.
[[nodiscard]] inline std::optional<Frame> relative_to(const Frame& hand, const Frame& prop) noexcept {
    if (!detail::rigid(hand) || !detail::rigid(prop)) return std::nullopt;
    Frame local{detail::project(hand, detail::subtract(prop.origin, hand.origin)),
                detail::project(hand, prop.x), detail::project(hand, prop.y), detail::project(hand, prop.z)};
    if (!detail::rigid(local)) return std::nullopt;
    return local;
}

[[nodiscard]] inline std::optional<Frame> compose(const Frame& hand, const Frame& local) noexcept {
    if (!detail::rigid(hand) || !detail::rigid(local)) return std::nullopt;
    Frame world{detail::add(hand.origin, detail::rotate(hand, local.origin)),
                detail::rotate(hand, local.x), detail::rotate(hand, local.y), detail::rotate(hand, local.z)};
    if (!detail::rigid(world)) return std::nullopt;
    return world;
}

// Only for a rigid hold. All vectors are world-space. The host decides how to release.
[[nodiscard]] inline std::optional<Vec3> point_velocity(const Frame& hand, Vec3 pointM,
                                                        Vec3 handMps, Vec3 angularRadps) noexcept {
    if (!detail::rigid(hand) || !detail::finite(pointM) || !detail::finite(handMps) ||
        !detail::finite(angularRadps)) return std::nullopt;
    const auto delta = detail::subtract(pointM, hand.origin);
    const auto velocity = detail::add(handMps, detail::cross(angularRadps, delta));
    if (!detail::finite(velocity)) return std::nullopt;
    return velocity;
}

[[nodiscard]] inline std::optional<Sample> observe(std::int64_t tick, const Frame& seat,
                                                   Vec3 markerM) noexcept {
    if (!detail::rigid(seat) || !detail::finite(markerM)) return std::nullopt;
    const auto local = detail::project(seat, detail::subtract(markerM, seat.origin));
    if (!detail::finite(local)) return std::nullopt;
    return Sample{tick, local};
}

// An empty result means missing or invalid evidence. A valid report may fail its limits.
[[nodiscard]] inline std::optional<Report> measure(Window w, std::span<const Sample> samples) noexcept {
    const auto valid = [](double limit) { return std::isfinite(limit) && limit >= 0; };
    if (w.first >= w.last || !valid(w.maxSlipM) || !valid(w.maxOffsetM) || !valid(w.maxGapM) ||
        samples.empty() || samples.front().tick != w.first || samples.back().tick != w.last)
        return std::nullopt;

    const auto first = samples.front().localM;
    const Peak zero{0, w.first, true};
    Report result{zero, zero, zero};
    for (std::size_t i = 0; i < samples.size(); ++i) {
        const auto& row = samples[i];
        if (!detail::finite(row.localM)) return std::nullopt;
        if (i > 0) {
            const auto previous = samples[i - 1].tick;
            if (previous >= w.last || row.tick != previous + 1) return std::nullopt;
        }
        const auto [u, v, gap] = row.localM;
        const double slip = std::hypot(u - first[0], v - first[1]);
        const double offset = std::hypot(u, v);
        if (!std::isfinite(slip) || !std::isfinite(offset)) return std::nullopt;
        if (slip > result.slip.metres) result.slip = {slip, row.tick, slip <= w.maxSlipM};
        if (offset > result.offset.metres) result.offset = {offset, row.tick, offset <= w.maxOffsetM};
        if (std::abs(gap) > std::abs(result.gap.metres))
            result.gap = {gap, row.tick, std::abs(gap) <= w.maxGapM};
    }
    return result;
}

} // namespace creative::contacts
