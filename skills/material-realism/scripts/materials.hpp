#pragma once

// Scene-linear probes for one light. No texture decoding, scene state or tone mapping.
#include <algorithm>
#include <array>
#include <cmath>
#include <numbers>
#include <optional>

namespace creative::materials {
using Vec3 = std::array<double, 3>;

struct Probe {
    Vec3 normal, view, light; // Unit vectors from the surface in one frame.
    Vec3 radiance;           // Includes visibility and attenuation, excludes N.L.
};

struct Opaque {
    Vec3 base;
    double roughness, metalness, ior;
};

struct Woven {
    Vec3 base;
    double sheen, transmission;
};

struct Porous {
    Vec3 dry, saturated;
    double roughness, ior, film_roughness;
};

struct Moisture {
    double absorption, film_coverage; // Independent fractions, both in [0, 1].
};

// Current patch parameters for a host shader or a numeric probe.
struct WetSurface {
    Vec3 body;
    double roughness, ior, film_coverage, film_roughness;
};

struct Stock {
    Vec3 axis, radial; // Orthonormal directions in the uncut stock.
    double spacing_m;
};

struct Grain {
    double rings, axial_m, angle_rad;
};

namespace detail {
inline double dot(Vec3 a, Vec3 b) {
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

inline bool finite(Vec3 v) {
    return std::isfinite(v[0]) && std::isfinite(v[1]) && std::isfinite(v[2]);
}

inline bool fraction(double x) { return x >= 0 && x <= 1; }
inline bool positive(double x) { return x > 0 && std::isfinite(x); }
inline bool reflectance(Vec3 v) { return fraction(v[0]) && fraction(v[1]) && fraction(v[2]); }
inline bool radiance(Vec3 v) { return finite(v) && v[0] >= 0 && v[1] >= 0 && v[2] >= 0; }

inline bool unit(Vec3& v) {
    const double squared = dot(v, v);
    if (!std::isfinite(squared) || std::abs(squared - 1) > 1e-5) return false;
    const double length = std::sqrt(squared);
    for (double& x : v) x /= length;
    return true;
}

inline bool prepare(Probe& p) {
    return unit(p.normal) && unit(p.view) && unit(p.light) && radiance(p.radiance);
}

inline double f0(double ior) {
    const double r = (ior - 1) / (ior + 1);
    return r * r;
}

inline double fresnel(double reflectance0, double cosine) {
    const double x = std::clamp(1 - cosine, 0.0, 1.0);
    return reflectance0 + (1 - reflectance0) * x * x * x * x * x;
}

// The caller has validated the material and normalized the frame.
inline std::optional<Vec3> ggx(const Opaque& s, const Probe& p) {
    const double nv = dot(p.normal, p.view), nl = dot(p.normal, p.light);
    if (nv <= 0 || nl <= 0) return Vec3{};
    Vec3 h{};
    for (int i = 0; i < 3; ++i) h[i] = p.light[i] + p.view[i];
    const double length = std::hypot(h[0], h[1], h[2]);
    if (!positive(length)) return std::nullopt;
    for (double& x : h) x /= length;

    const double nh = std::clamp(dot(p.normal, h), 0.0, 1.0);
    const double vh = dot(p.view, h);
    const double r = std::max(s.roughness, 0.05);
    const double a2 = r * r * r * r;
    const double d = 1 - nh * nh + nh * nh * a2;
    const double distribution = a2 / (std::numbers::pi * d * d);
    const double smith = nl * std::sqrt(nv * nv * (1 - a2) + a2)
                       + nv * std::sqrt(nl * nl * (1 - a2) + a2);
    const double visibility = 0.5 / std::max(1e-7, smith);
    Vec3 result{};
    for (int i = 0; i < 3; ++i) {
        const double f = fresnel(std::lerp(f0(s.ior), s.base[i], s.metalness), vh);
        const double diffuse = (1 - s.metalness) * (1 - f) * s.base[i] / std::numbers::pi;
        result[i] = (diffuse + f * distribution * visibility) * nl * p.radiance[i];
    }
    if (!radiance(result)) return std::nullopt;
    return result;
}
} // namespace detail

[[nodiscard]] inline std::optional<Vec3> opaque_direct(const Opaque& s, Probe p) {
    if (!detail::prepare(p) || !detail::reflectance(s.base) || !detail::fraction(s.roughness)
        || !detail::fraction(s.metalness) || !detail::positive(s.ior)) return std::nullopt;
    return detail::ggx(s, p);
}

[[nodiscard]] inline std::optional<Vec3> woven_direct(const Woven& s, Probe p) {
    if (!detail::prepare(p) || !detail::reflectance(s.base) || !detail::fraction(s.sheen)
        || !detail::fraction(s.transmission)) return std::nullopt;
    const double nv = detail::dot(p.normal, p.view);
    const double nl = (nv < 0 ? -1 : 1) * detail::dot(p.normal, p.light);
    const double g = 1 - std::min(1.0, std::abs(nv));
    const double fuzz = s.sheen * g * g * g * g;
    Vec3 result{};
    for (int i = 0; i < 3; ++i) {
        const double front = (1 - s.transmission) * std::max(nl, 0.0)
            * std::lerp(s.base[i], std::sqrt(s.base[i]), fuzz);
        const double back = s.transmission * std::max(-nl, 0.0) * s.base[i];
        result[i] = (front + back) * p.radiance[i] / std::numbers::pi;
    }
    if (!detail::radiance(result)) return std::nullopt;
    return result;
}

// A linear swatch interpolation for absorbed moisture. The host supplies both histories.
[[nodiscard]] inline std::optional<WetSurface> sample_wetting(const Porous& s, Moisture m) {
    if (!detail::reflectance(s.dry) || !detail::reflectance(s.saturated)
        || !detail::fraction(s.roughness) || !detail::positive(s.ior)
        || !detail::fraction(s.film_roughness) || !detail::fraction(m.absorption)
        || !detail::fraction(m.film_coverage)) return std::nullopt;
    Vec3 body{};
    for (int i = 0; i < 3; ++i) body[i] = std::lerp(s.dry[i], s.saturated[i], m.absorption);
    return WetSurface{body, s.roughness, s.ior, m.film_coverage, s.film_roughness};
}

[[nodiscard]] inline std::optional<Vec3> wet_body_direct(const WetSurface& s,
                                                         Vec3 film_normal, Probe p) {
    if (!detail::prepare(p) || !detail::unit(film_normal) || !detail::reflectance(s.body)
        || !detail::fraction(s.roughness) || !detail::positive(s.ior)
        || !detail::fraction(s.film_coverage) || !detail::fraction(s.film_roughness))
        return std::nullopt;
    const auto bare = detail::ggx({s.body, s.roughness, 0, s.ior}, p);
    if (!bare || s.film_coverage == 0) return bare;

    constexpr double water = 1.333;
    const double f = detail::f0(water);
    const double enter = 1 - detail::fresnel(f, detail::dot(film_normal, p.light));
    const double leave = 1 - detail::fresnel(f, detail::dot(film_normal, p.view));
    const auto beneath = detail::ggx({s.body, s.roughness, 0, s.ior / water}, p);
    p.normal = film_normal;
    const auto coat = detail::ggx({{}, s.film_roughness, 0, water}, p);
    if (!beneath || !coat) return std::nullopt;
    Vec3 result{};
    for (int i = 0; i < 3; ++i) {
        const double covered = (*coat)[i] + enter * leave * (*beneath)[i];
        result[i] = std::lerp((*bare)[i], covered, s.film_coverage);
    }
    if (!detail::radiance(result)) return std::nullopt;
    return result;
}

[[nodiscard]] inline std::optional<Grain> timber_coordinates(Stock s, Vec3 from_pith_m) {
    if (!detail::finite(from_pith_m) || !detail::unit(s.axis) || !detail::unit(s.radial)
        || std::abs(detail::dot(s.axis, s.radial)) > 1e-5 || !detail::positive(s.spacing_m))
        return std::nullopt;
    const auto& a = s.axis;
    const auto& b = s.radial;
    const Vec3 tangent{a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2],
                       a[0] * b[1] - a[1] * b[0]};
    const double x = detail::dot(from_pith_m, b), y = detail::dot(from_pith_m, tangent);
    const double radius = std::hypot(x, y);
    const double rings = radius / std::max(1e-6, s.spacing_m);
    const double axial = detail::dot(from_pith_m, a);
    if (!std::isfinite(rings) || !std::isfinite(axial)) return std::nullopt;
    return Grain{rings, axial, radius > 0 ? std::atan2(y, x) : 0};
}
} // namespace creative::materials
