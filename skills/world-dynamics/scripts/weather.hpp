#pragma once

#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <numbers>
#include <optional>

namespace creative::weather {
using Vec3 = std::array<double, 3>;

// One immutable field per weather interval. Positions are absolute metres, +Y up.
struct Field {
    Vec3 mean_mps{4, 0, 0};
    double gust_fraction{0.3};
    double scale_m{32};
    double rain_mm_h{};        // Horizontal catch rate before local variation.
    double band_fraction{};    // Fractional variation in rain rate.
    double fall_mps{7};        // Positive downward speed, independent of updrafts.
    double extinction_per_m{}; // Total local atmospheric extinction supplied by host.
    std::uint32_t seed{1};
};

struct Exposure {
    double wind{1};
    double rain{1};
};

struct Sample {
    Vec3 wind_mps{};           // Air velocity, pointing downwind.
    Vec3 drop_mps{};           // World velocity of drops even if emission is off.
    double rain_mm_h{};
    double extinction_per_m{};
};

struct Receiver {
    Vec3 normal{0, 1, 0};      // Outward facing. Normalized during the step.
    Vec3 velocity_mps{};
    double capacity_mm{0.5};
    double drying_mm_h{1};     // Potential loss from a wet surface.
};

struct Film { double water_mm{}; };

struct Transfer {
    double wetness{};          // Retained depth divided by capacity.
    double caught_mm{};        // Rain only, excludes externally supplied splash.
    double evaporated_mm{};
    double runoff_mm{};
};

namespace detail {
inline bool finite(Vec3 v) {
    return std::isfinite(v[0]) && std::isfinite(v[1]) && std::isfinite(v[2]);
}
inline bool fraction(double x) { return x >= 0 && x <= 1; }
inline bool nonnegative(double x) { return x >= 0 && std::isfinite(x); }
inline bool valid(const Sample& s) {
    return finite(s.wind_mps) && finite(s.drop_mps) && s.drop_mps[1] < 0
        && nonnegative(s.rain_mm_h) && nonnegative(s.extinction_per_m);
}
} // namespace detail

// Frozen patterns travel with the mean velocity. Shelter changes amplitude only.
[[nodiscard]] inline std::optional<Sample> sample(const Field& f, Vec3 world_m,
                                                  double seconds, Exposure exposure = {}) {
    if (!detail::finite(world_m) || !std::isfinite(seconds) || !detail::finite(f.mean_mps)
        || !detail::fraction(f.gust_fraction) || !detail::fraction(f.band_fraction)
        || !detail::fraction(exposure.wind) || !detail::fraction(exposure.rain)
        || !detail::nonnegative(f.rain_mm_h) || !detail::nonnegative(f.extinction_per_m)
        || !std::isfinite(f.scale_m) || f.scale_m <= 0
        || !std::isfinite(f.fall_mps) || f.fall_mps <= 0) return std::nullopt;

    const auto [mx, my, mz] = f.mean_mps;
    const double speed = std::hypot(mx, mz);
    if (!std::isfinite(speed)) return std::nullopt;
    const double dx = speed > 0 ? mx / speed : 1;
    const double dz = speed > 0 ? mz / speed : 0;
    const double x = world_m[0] - mx * seconds;
    const double y = world_m[1] - my * seconds;
    const double z = world_m[2] - mz * seconds;
    constexpr double tau = 2 * std::numbers::pi;
    const std::uint32_t phase_bits = f.seed * 2654435761u;
    const double phase = tau * (phase_bits / 4294967296.0);
    const double u = tau * ((x * dx + z * dz) / f.scale_m) + phase;
    const double v = tau * ((z * dx - x * dz + 0.25 * y) / f.scale_m) + phase * 0.5;
    const double detail_phase = 2.3 * u + 0.9 * v;
    const double veer_phase = v - 0.7 * u;
    const double band_phase = 0.28 * u + 0.4 * v;
    if (!detail::finite({detail_phase, veer_phase, band_phase})) return std::nullopt;

    const double gust = f.gust_fraction * (0.7 * std::sin(u + 0.35 * std::sin(v))
                                          + 0.3 * std::sin(detail_phase));
    const double veer = 0.35 * f.gust_fraction * std::sin(veer_phase);
    const Vec3 wind{exposure.wind * (mx * (1 + gust) - mz * veer),
                    exposure.wind * my,
                    exposure.wind * (mz * (1 + gust) + mx * veer)};
    const double rain = exposure.rain * f.rain_mm_h * (1 + f.band_fraction * std::sin(band_phase));
    const Sample result{wind, {wind[0], -f.fall_mps, wind[2]}, rain, f.extinction_per_m};
    if (!detail::valid(result)) return std::nullopt;
    return result;
}

// Update one receiver once per tick. Invalid inputs leave its history untouched.
[[nodiscard]] inline std::optional<Transfer> advance(Film& film, const Receiver& r,
                                                     const Sample& air, double step_s,
                                                     double splash_mm = 0) {
    if (!detail::valid(air) || !detail::finite(r.normal) || !detail::finite(r.velocity_mps)
        || !std::isfinite(r.capacity_mm) || r.capacity_mm <= 0
        || !detail::nonnegative(film.water_mm) || film.water_mm > r.capacity_mm
        || !detail::nonnegative(r.drying_mm_h) || !detail::nonnegative(splash_mm)
        || !std::isfinite(step_s) || step_s <= 0) return std::nullopt;

    const double length = std::hypot(r.normal[0], r.normal[1], r.normal[2]);
    if (!std::isfinite(length) || length <= 0) return std::nullopt;
    double incident = 0;
    for (int i = 0; i < 3; ++i)
        incident += (r.velocity_mps[i] - air.drop_mps[i]) * (r.normal[i] / length);
    if (!std::isfinite(incident)) return std::nullopt;
    const double catch_ratio = std::max(incident, 0.0) / -air.drop_mps[1];
    const double caught = (air.rain_mm_h / 3600) * step_s * catch_ratio;
    const double available = film.water_mm + caught + splash_mm;
    const double demand = (r.drying_mm_h / 3600) * step_s;
    if (!std::isfinite(available) || !std::isfinite(demand)) return std::nullopt;

    const double lost = std::min(available, demand);
    const double remaining = available - lost;
    film.water_mm = std::min(remaining, r.capacity_mm);
    return Transfer{film.water_mm / r.capacity_mm, caught, lost, remaining - film.water_mm};
}
} // namespace creative::weather
