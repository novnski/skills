#pragma once

// Offline opaque diffuse transport for a single world-space receiver.
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <limits>
#include <numbers>
#include <optional>
#include <type_traits>

namespace creative::daylight {

using Vec3 = std::array<double, 3>;
struct Receiver { Vec3 point, normal; }; // right-handed metres, +Y up
struct Sun { Vec3 toSun, irradiance; };  // normal irradiance, linear RGB
struct Hit { Vec3 point, normal, albedo; };
struct Sampling {
    std::int64_t samples = 256, bounces = 2, seed = 1;
    double epsilonM = 1e-5;
    double hitToleranceM = 0; // lateral error in a reported intersection
};
struct Layers {
    Vec3 directSun{}, directSky{}, indirect{}; // irradiance / pi, before receiver albedo
};

// Analytic geometry for courtyard.mjs. Interior x >= 0, y >= 0.
struct Courtyard {
    bool open = true;
    Vec3 ground{.1, .55, .1};

    std::optional<Hit> trace(Vec3 origin, Vec3 direction) const {
        const auto [x, y, z] = origin;
        const auto [dx, dy, dz] = direction;
        constexpr double far = std::numeric_limits<double>::infinity();
        const double wall = dx < 0 ? -x / dx : far;
        const double floor = dy < 0 ? -y / dy : far;
        if (wall < floor) {
            const double h = y + dy * wall, s = z + dz * wall;
            if (open && h > .8 && h < 1.8 && std::abs(s) < .7) return std::nullopt;
            return Hit{{0, h, s}, {1, 0, 0}, {.6, .6, .6}};
        }
        if (floor == far) return std::nullopt;
        return Hit{{x + dx * floor, 0, z + dz * floor}, {0, 1, 0}, ground};
    }
};

namespace detail {

inline double dot(Vec3 a, Vec3 b) {
    return a[0]*b[0] + a[1]*b[1] + a[2]*b[2];
}

inline Vec3 cross(Vec3 a, Vec3 b) {
    return {a[1]*b[2] - a[2]*b[1], a[2]*b[0] - a[0]*b[2], a[0]*b[1] - a[1]*b[0]};
}

inline bool finite(Vec3 v) {
    return std::isfinite(v[0]) && std::isfinite(v[1]) && std::isfinite(v[2]);
}

inline bool color(Vec3 v, double upper = std::numeric_limits<double>::max()) {
    for (double c : v) if (!(c >= 0 && c <= upper)) return false;
    return true;
}

inline std::optional<Vec3> unit(Vec3 v) {
    const double length = std::hypot(v[0], v[1], v[2]);
    if (!(length > 0) || !std::isfinite(length)) return std::nullopt;
    for (double& c : v) c /= length;
    return v;
}

struct Frame { Vec3 origin, n, tangent, bitangent; };

inline std::optional<Frame> frame(Receiver surface, double epsilonM) {
    const auto n = unit(surface.normal);
    if (!n) return std::nullopt;
    const Vec3 axis = std::abs((*n)[1]) < .9 ? Vec3{0, 1, 0} : Vec3{1, 0, 0};
    const auto t = unit(cross(axis, *n));
    Vec3 p = surface.point;
    for (int i = 0; i < 3; ++i) p[i] += (*n)[i] * epsilonM;
    if (!t || !finite(p)) return std::nullopt;
    return Frame{p, *n, *t, cross(*n, *t)};
}

// Separate 32-bit streams keep the first directions fixed across bounce caps.
struct Path {
    std::uint32_t state;

    double next() {
        state += 0x6d2b79f5u;
        std::uint32_t t = (state ^ (state >> 15)) * (state | 1u);
        t ^= t + (t ^ (t >> 7)) * (t | 61u);
        return (t ^ (t >> 14)) / 4294967296.;
    }

    Vec3 cosineDirection(const Frame& f) {
        const double r2 = next();
        const double angle = 2 * std::numbers::pi * next();
        const double x = std::sqrt(r2) * std::cos(angle), y = std::sqrt(r2) * std::sin(angle);
        const double z = std::sqrt(1 - r2);
        Vec3 d{};
        for (int i = 0; i < 3; ++i)
            d[i] = x * f.tangent[i] + y * f.bitangent[i] + z * f.n[i];
        return d;
    }
};

inline bool validHit(const Hit& h, Vec3 origin, Vec3 direction, double toleranceM) {
    Vec3 delta{};
    double scale = 0;
    for (int i = 0; i < 3; ++i) {
        delta[i] = h.point[i] - origin[i];
        scale = std::max({scale, std::abs(origin[i]), std::abs(h.point[i])});
    }
    const double forward = dot(delta, direction), facing = dot(h.normal, direction);
    if (!std::isfinite(forward) || forward <= 0 || !std::isfinite(facing) ||
        facing >= 0 || !color(h.albedo, 1)) return false;
    // For a unit ray the cross product length is the lateral miss distance.
    // Allow for cancellation in world-space subtraction and the cross product.
    const Vec3 miss = cross(delta, direction);
    const double roundoffM = 16 * std::numeric_limits<double>::epsilon() * scale;
    return std::hypot(miss[0], miss[1], miss[2]) <= std::max(roundoffM, toleranceM);
}

} // namespace detail

// Pure C++ scene.trace(origin, direction) returns optional<Hit>, empty for sky.
// Sky is linear RGB radiance or a value type with radiance(direction) const.
// An empty result from estimate means invalid input, intersection or arithmetic.
template<class Scene, class Sky = Vec3>
std::optional<Layers> estimate(const Scene& scene, Receiver receiver, Sun sun,
                               const Sky& sky, Sampling s = {}) {
    constexpr auto limit = std::numeric_limits<std::uint32_t>::max();
    if (s.samples < 1 || s.samples > limit || s.bounces < 0 || s.bounces > limit ||
        s.seed < 0 || s.seed > limit || !std::isfinite(s.epsilonM) || s.epsilonM <= 0 ||
        !std::isfinite(s.hitToleranceM) || s.hitToleranceM < 0 ||
        !detail::color(sun.irradiance)) return std::nullopt;
    if constexpr (std::is_same_v<Sky, Vec3>) {
        if (!detail::color(sky)) return std::nullopt;
    }
    const auto start = detail::frame(receiver, s.epsilonM);
    const auto light = detail::unit(sun.toSun);
    if (!start || !light) return std::nullopt;

    const auto sunFactor = [&](const detail::Frame& f) -> std::optional<double> {
        const double cosine = detail::dot(f.n, *light);
        if (cosine <= 0) return 0.;
        const auto h = scene.trace(f.origin, *light);
        if (!h) return cosine / std::numbers::pi;
        if (!detail::validHit(*h, f.origin, *light, s.hitToleranceM)) return std::nullopt;
        return 0.;
    };
    const auto direct = sunFactor(*start);
    if (!direct) return std::nullopt;
    Layers out;
    for (int c = 0; c < 3; ++c) out.directSun[c] = sun.irradiance[c] * *direct;

    for (std::uint32_t i = 0; i < s.samples; ++i) {
        detail::Path path{static_cast<std::uint32_t>(s.seed) + (i + 1u) * 0x9e3779b9u};
        Vec3 weight{1, 1, 1};
        auto surface = *start;
        for (std::int64_t depth = 0; ; ++depth) {
            const auto direction = path.cosineDirection(surface);
            const auto h = scene.trace(surface.origin, direction);
            if (!h) {
                Vec3 radiance;
                if constexpr (std::is_same_v<Sky, Vec3>) radiance = sky;
                else radiance = sky.radiance(direction);
                if (!detail::color(radiance)) return std::nullopt;
                auto& layer = depth == 0 ? out.directSky : out.indirect;
                for (int c = 0; c < 3; ++c) layer[c] += weight[c] * radiance[c];
                break;
            }
            if (!detail::validHit(*h, surface.origin, direction, s.hitToleranceM)) return std::nullopt;
            if (depth == s.bounces) break;
            const auto next = detail::frame({h->point, h->normal}, s.epsilonM);
            if (!next) return std::nullopt;
            surface = *next;
            const auto factor = sunFactor(surface);
            if (!factor) return std::nullopt;
            // Cosine-weighted sampling cancels the Lambertian cosine / pi.
            for (int c = 0; c < 3; ++c) {
                weight[c] *= h->albedo[c];
                out.indirect[c] += weight[c] * sun.irradiance[c] * *factor;
            }
        }
    }
    for (int c = 0; c < 3; ++c) {
        out.directSky[c] /= s.samples;
        out.indirect[c] /= s.samples;
    }
    if (!detail::color(out.directSun) || !detail::color(out.directSky) ||
        !detail::color(out.indirect)) return std::nullopt;
    return out;
}

} // namespace creative::daylight
