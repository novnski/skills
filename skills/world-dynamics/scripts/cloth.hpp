#pragma once

// Small visual cloth proxy. World metres, seconds, +Y up. See references/cloth-runtime.md.
#include <algorithm>
#include <array>
#include <cmath>
#include <cstddef>
#include <cstdint>
#include <memory>
#include <optional>
#include <set>
#include <span>
#include <utility>
#include <vector>

namespace creative::cloth {

using Vec3 = std::array<double, 3>;
using Triangle = std::array<std::size_t, 3>;

struct Link {
    std::size_t a, b;
    double compliance_m_per_n;
    std::optional<double> length_m{}; // Default to the rest chord.
};

struct Mesh {
    std::vector<Vec3> rest_m;
    std::vector<Triangle> triangles;
    std::vector<Link> links;
    std::vector<std::size_t> pins;
};

struct Config {
    double gsm = 0; // Required dry mass in grams per square metre.
    double dt_s = 1.0 / 120;
    int iterations = 10;
    double damping_per_s = 2;
    double air_density_kg_m3 = 1.2;
    double drag = 1;
};

struct Target { std::size_t vertex; Vec3 position_m; };
struct Sphere { Vec3 center_m; double radius_m; };

struct Input {
    Vec3 wind_mps{}; // World air velocity. Per-face samples replace this when present.
    Vec3 gravity_mps2{0, -9.81, 0};
    std::span<const Vec3> face_wind_mps{};
    std::span<const Target> targets{};
    std::span<const Sphere> spheres{};
};

enum class Error { none, sequence, input, degenerate, contact, unstable };

struct Result {
    Error error = Error::none;
    Vec3 pressure_n{}; // Sum before pin and constraint reactions.
    double max_abs_strain = 0;
    std::optional<double> min_clearance_m{};
    explicit operator bool() const { return error == Error::none; }
};

namespace detail {
inline bool finite3(Vec3 v) {
    return std::isfinite(v[0]) && std::isfinite(v[1]) && std::isfinite(v[2]);
}
inline bool positive(double x) { return x > 0 && std::isfinite(x); }
inline bool nonnegative(double x) { return x >= 0 && std::isfinite(x); }

inline Vec3 diff(Vec3 a, Vec3 b) {
    return {a[0] - b[0], a[1] - b[1], a[2] - b[2]};
}
inline void accumulate(Vec3& a, Vec3 b, double scale) {
    for (int k = 0; k < 3; ++k) a[k] += b[k] * scale;
}
inline double dot(Vec3 a, Vec3 b) {
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}
inline double length(Vec3 d) { return std::hypot(d[0], d[1], d[2]); }
inline Vec3 area_vector(std::span<const Vec3> x, Triangle f) {
    const Vec3 u = diff(x[f[1]], x[f[0]]), v = diff(x[f[2]], x[f[0]]);
    return {(u[1] * v[2] - u[2] * v[1]) * 0.5,
            (u[2] * v[0] - u[0] * v[2]) * 0.5,
            (u[0] * v[1] - u[1] * v[0]) * 0.5};
}

// Barycentric weights at the closest point. Include the interior of the face.
// Near a collapsed face, use the closest of the three edge projections.
inline Vec3 nearest(std::span<const Vec3> x, Triangle f, Vec3 center) {
    const Vec3 u = diff(x[f[1]], x[f[0]]), v = diff(x[f[2]], x[f[0]]);
    const Vec3 q = diff(center, x[f[0]]);
    const double uu = dot(u, u), uv = dot(u, v), vv = dot(v, v);
    const double det = uu * vv - uv * uv;
    if (det > 1e-12 * uu * vv) {
        const double s = (vv * dot(u, q) - uv * dot(v, q)) / det;
        const double t = (uu * dot(v, q) - uv * dot(u, q)) / det;
        if (s >= 0 && t >= 0 && s + t <= 1) return {1 - s - t, s, t};
    }
    Vec3 weights{};
    double best = 0;
    for (int i = 0; i < 3; ++i) {
        const int j = (i + 1) % 3;
        const Vec3 d = diff(x[f[j]], x[f[i]]);
        Vec3 offset = diff(center, x[f[i]]);
        const double dd = dot(d, d);
        const double t = dd > 0 ? std::clamp(dot(d, offset) / dd, 0.0, 1.0) : 0;
        accumulate(offset, d, -t);
        const double distance = length(offset);
        if (!i || distance < best) {
            best = distance;
            weights = {};
            weights[i] = 1 - t;
            weights[j] = t;
        }
    }
    return weights;
}
} // namespace detail

class Panel {
    struct Edge { std::size_t a, b; double goal, alpha; };
    struct Asset {
        Config config;
        std::vector<Vec3> rest;
        std::vector<Triangle> faces;
        std::vector<std::size_t> pins;
        std::vector<Edge> edges;
        std::vector<double> inverse_mass;
        double mass = 0, decay = 0;
    };

    std::shared_ptr<const Asset> asset_;
    std::uint64_t tick_ = 0;
    std::vector<Vec3> x_, v_;
    // Trial buffers keep the accepted state intact until the entire step succeeds.
    std::vector<Vec3> next_, velocity_, impulse_;
    std::vector<double> lambda_, drag_fraction_;
    std::vector<unsigned char> targeted_;

    explicit Panel(std::shared_ptr<const Asset> a)
        : asset_(std::move(a)), x_(asset_->rest), v_(x_.size()), next_(x_.size()),
          velocity_(x_.size()), impulse_(x_.size()), lambda_(asset_->edges.size()),
          drag_fraction_(x_.size()), targeted_(x_.size()) {}

    // Project once, or measure final clearance after every correction has run.
    Error contacts(std::span<const Sphere> spheres, Result* measure = nullptr) {
        using namespace detail;
        const auto& w = asset_->inverse_mass;
        for (const auto& sphere : spheres) {
            for (const Triangle& f : asset_->faces) {
                // Only the final clearance report needs distances to disjoint faces.
                if (!measure) {
                    bool disjoint = false;
                    for (int k = 0; k < 3; ++k) {
                        const auto [lo, hi] = std::minmax({next_[f[0]][k], next_[f[1]][k], next_[f[2]][k]});
                        if (lo > sphere.center_m[k] + sphere.radius_m ||
                            hi < sphere.center_m[k] - sphere.radius_m) {
                            disjoint = true;
                            break;
                        }
                    }
                    if (disjoint) continue;
                }
                const auto b = nearest(next_, f, sphere.center_m);
                Vec3 point{};
                double weight = 0;
                for (int k = 0; k < 3; ++k) {
                    accumulate(point, next_[f[k]], b[k]);
                    weight += b[k] * b[k] * w[f[k]];
                }
                const Vec3 d = diff(point, sphere.center_m);
                const double len = length(d), gap = len - sphere.radius_m;
                if (!std::isfinite(gap) || !std::isfinite(weight)) return Error::unstable;
                if (measure) {
                    if (gap < -1e-9) return Error::contact;
                    auto& minimum = measure->min_clearance_m;
                    if (!minimum || gap < *minimum) minimum = gap;
                } else if (gap < -1e-10) {
                    if (weight <= 0 || len <= 1e-12) return Error::contact;
                    const double correction = -gap / (len * weight);
                    for (int k = 0; k < 3; ++k)
                        accumulate(next_[f[k]], d, b[k] * w[f[k]] * correction);
                }
            }
        }
        return Error::none;
    }

public:
    // Copies of a Panel share immutable topology and copy their entire dynamic state.
    [[nodiscard]] static std::optional<Panel> make(Mesh mesh, Config c) {
        using namespace detail;
        const auto n = mesh.rest_m.size();
        if (n < 3 || mesh.triangles.empty() || mesh.links.empty() ||
            !positive(c.gsm) || !positive(c.dt_s) || !positive(c.dt_s * c.dt_s) ||
            c.iterations <= 0 || !nonnegative(c.damping_per_s) ||
            !nonnegative(c.air_density_kg_m3) || !nonnegative(c.drag) ||
            !std::isfinite(c.air_density_kg_m3 * c.drag) ||
            !std::isfinite(c.damping_per_s * c.dt_s) ||
            !std::all_of(mesh.rest_m.begin(), mesh.rest_m.end(), finite3)) return {};
        auto a = std::make_shared<Asset>();
        a->config = c;
        a->decay = std::exp(-c.damping_per_s * c.dt_s);
        a->rest = std::move(mesh.rest_m);
        a->faces = std::move(mesh.triangles);
        a->pins = std::move(mesh.pins);
        std::vector<double> mass(n);
        std::set<Triangle> seen_faces;
        for (auto f : a->faces) {
            if (f[0] >= n || f[1] >= n || f[2] >= n) return {};
            const auto area = length(area_vector(a->rest, f));
            const auto share = area * c.gsm / 3000;
            if (area < 1e-12 || !positive(share)) return {};
            for (auto i : f) mass[i] += share;
            std::sort(f.begin(), f.end());
            if (!seen_faces.insert(f).second) return {};
        }
        for (double m : mass) {
            if (!positive(m) || !positive(1 / m)) return {};
            a->mass += m;
            a->inverse_mass.push_back(1 / m);
        }
        if (!positive(a->mass)) return {};
        for (auto i : a->pins) {
            if (i >= n || a->inverse_mass[i] == 0) return {};
            a->inverse_mass[i] = 0;
        }
        std::set<std::pair<std::size_t, std::size_t>> seen_edges;
        for (const auto& e : mesh.links) {
            if (e.a >= n || e.b >= n || e.a == e.b || !nonnegative(e.compliance_m_per_n) ||
                !seen_edges.insert(std::minmax(e.a, e.b)).second) return {};
            const auto chord = length(diff(a->rest[e.a], a->rest[e.b]));
            const auto goal = e.length_m.value_or(chord);
            const auto alpha = e.compliance_m_per_n / (c.dt_s * c.dt_s);
            if (chord < 1e-12 || !std::isfinite(chord) || !positive(goal) || !nonnegative(alpha) ||
                !std::isfinite(a->inverse_mass[e.a] + a->inverse_mass[e.b] + alpha)) return {};
            a->edges.push_back({e.a, e.b, goal, alpha});
        }
        return Panel(std::move(a));
    }

    [[nodiscard]] double mass_kg() const { return asset_->mass; }
    [[nodiscard]] std::uint64_t tick() const { return tick_; }
    [[nodiscard]] std::span<const Vec3> positions_m() const { return x_; }
    void reset() {
        x_ = asset_->rest;
        std::fill(v_.begin(), v_.end(), Vec3{});
        tick_ = 0;
    }

    [[nodiscard]] Result step(std::uint64_t tick, const Input& in = {}) {
        using namespace detail;
        const auto& a = *asset_;
        const auto& w = a.inverse_mass;
        const auto dt = a.config.dt_s;
        if (tick == 0 || tick != tick_ + 1) return {Error::sequence};
        if (!finite3(in.wind_mps) || !finite3(in.gravity_mps2) ||
            (!in.face_wind_mps.empty() && in.face_wind_mps.size() != a.faces.size()) ||
            !std::all_of(in.face_wind_mps.begin(), in.face_wind_mps.end(), finite3))
            return {Error::input};
        for (const auto& s : in.spheres)
            if (!finite3(s.center_m) || !positive(s.radius_m)) return {Error::input};

        next_ = x_;
        velocity_ = v_;
        for (auto i : a.pins) {
            next_[i] = a.rest[i];
            targeted_[i] = 0;
        }
        for (const auto& target : in.targets) {
            const auto i = target.vertex;
            if (i >= x_.size() || w[i] != 0 || targeted_[i] || !finite3(target.position_m))
                return {Error::input};
            next_[i] = target.position_m;
            targeted_[i] = 1;
        }
        for (auto i : a.pins)
            for (int k = 0; k < 3; ++k) velocity_[i][k] = (next_[i][k] - x_[i][k]) / dt;

        Result out;
        std::fill(impulse_.begin(), impulse_.end(), Vec3{});
        std::fill(drag_fraction_.begin(), drag_fraction_.end(), 0);
        for (std::size_t j = 0; j < a.faces.size(); ++j) {
            const auto& f = a.faces[j];
            const auto air = in.face_wind_mps.empty() ? in.wind_mps : in.face_wind_mps[j];
            const auto normal_area = area_vector(next_, f);
            const double area = length(normal_area);
            if (!std::isfinite(area)) return {Error::unstable};
            if (area < 1e-12) return {Error::degenerate};
            double speed = 0;
            for (int k = 0; k < 3; ++k) {
                const double surface = (velocity_[f[0]][k] + velocity_[f[1]][k] + velocity_[f[2]][k]) / 3;
                speed += normal_area[k] * (air[k] - surface) / area;
            }
            const double drag_rate = 0.5 * a.config.air_density_kg_m3 * a.config.drag *
                                     std::abs(speed);
            const double pressure = drag_rate * speed;
            if (!std::isfinite(pressure)) return {Error::unstable};
            accumulate(out.pressure_n, normal_area, pressure);
            // For uniform flow over a free flat patch this sum is the fraction
            // of relative normal speed removed by explicit drag in one step.
            // Bound all incident faces together, before committing any motion.
            const double share = drag_rate * area * dt / 3;
            for (auto i : f) {
                if (w[i] == 0) continue;
                drag_fraction_[i] += share * w[i];
                if (!std::isfinite(drag_fraction_[i]) || drag_fraction_[i] > 1)
                    return {Error::unstable};
                accumulate(impulse_[i], normal_area, pressure * dt / 3);
            }
        }
        if (!finite3(out.pressure_n)) return {Error::unstable};
        for (std::size_t i = 0; i < x_.size(); ++i) {
            if (w[i] == 0) continue;
            for (int k = 0; k < 3; ++k)
                next_[i][k] += dt * (v_[i][k] * a.decay + dt * in.gravity_mps2[k] +
                                     impulse_[i][k] * w[i]);
            if (!finite3(next_[i])) return {Error::unstable};
        }

        // XPBD multipliers live for one substep. Alternate traversal to reduce order bias.
        std::fill(lambda_.begin(), lambda_.end(), 0);
        for (int pass = 0; pass < a.config.iterations; ++pass) {
            for (std::size_t j = 0; j < a.edges.size(); ++j) {
                const auto index = pass % 2 ? a.edges.size() - j - 1 : j;
                const auto& e = a.edges[index];
                const auto sum = w[e.a] + w[e.b];
                if (sum == 0) continue;
                const auto delta = diff(next_[e.a], next_[e.b]);
                const double len = length(delta);
                if (!std::isfinite(len)) return {Error::unstable};
                if (len < 1e-12) return {Error::degenerate};
                const auto dl = (e.goal - len - e.alpha * lambda_[index]) / (sum + e.alpha);
                lambda_[index] += dl;
                accumulate(next_[e.a], delta, w[e.a] * dl / len);
                accumulate(next_[e.b], delta, -w[e.b] * dl / len);
            }
            if (auto err = contacts(in.spheres); err != Error::none) return {err};
        }
        for (int pass = 0; pass < 3 && !in.spheres.empty(); ++pass)
            if (auto err = contacts(in.spheres); err != Error::none) return {err};

        for (std::size_t i = 0; i < x_.size(); ++i) {
            for (int k = 0; k < 3; ++k) velocity_[i][k] = (next_[i][k] - x_[i][k]) / dt;
            if (!finite3(velocity_[i])) return {Error::unstable};
        }
        for (auto f : a.faces) {
            const double area = length(area_vector(next_, f));
            if (!std::isfinite(area)) return {Error::unstable};
            if (area < 1e-12) return {Error::degenerate};
        }
        for (const auto& e : a.edges) {
            const double len = length(diff(next_[e.a], next_[e.b]));
            const double strain = std::abs(len / e.goal - 1);
            if (!std::isfinite(strain)) return {Error::unstable};
            if (len < 1e-12) return {Error::degenerate};
            out.max_abs_strain = std::max(out.max_abs_strain, strain);
        }
        if (auto err = contacts(in.spheres, &out); err != Error::none) return {err};
        next_.swap(x_);
        velocity_.swap(v_);
        tick_ = tick;
        return out;
    }
};

} // namespace creative::cloth
