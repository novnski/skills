#pragma once

#include <algorithm>
#include <array>
#include <cmath>
#include <cstddef>
#include <limits>
#include <numbers>
#include <optional>
#include <span>
#include <vector>

// Metres, seconds, +Y up. XZ grid origin at the minimum corner.
// Each cell owns its +X and +Z faces. Outside faces are closed.
namespace creative::water {

using Vec2 = std::array<double, 2>;
using Vec3 = std::array<double, 3>;

struct Grid {
    std::size_t width, height;
    double cell;

    bool valid() const {
        return width >= 2 && height >= 2 && width <= 4'000'000 / height &&
               cell > 0 && cell * cell > 0 && std::isfinite(cell * cell * (width * height));
    }
    bool contains(Vec2 p) const {
        return p[0] >= 0 && p[0] < width * cell && p[1] >= 0 && p[1] < height * cell;
    }
};

struct Surface {
    double height = 0;
    Vec2 slope{};                 // d(height)/dx, d(height)/dz
    double vertical_rate = 0;     // at a fixed horizontal location

    bool valid() const {
        return std::isfinite(height) && std::isfinite(slope[0]) &&
               std::isfinite(slope[1]) && std::isfinite(vertical_rate);
    }
    Vec3 normal() const {
        const double scale = std::max({1.0, std::abs(slope[0]), std::abs(slope[1])});
        const Vec3 n{-slope[0] / scale, 1 / scale, -slope[1] / scale};
        const double len = std::sqrt(n[0]*n[0] + n[1]*n[1] + n[2]*n[2]);
        return {n[0] / len, n[1] / len, n[2] / len};
    }
};

// A component travels along direction. Speed is authored, phase in radians.
struct Swell {
    double amplitude, wavelength;
    Vec2 direction;
    double speed, phase;
};

[[nodiscard]] inline std::optional<Surface> swell(std::span<const Swell> waves, Vec2 xz, double seconds,
                                                 double mean = 0, double mean_rate = 0) {
    if (!std::isfinite(seconds) || !std::isfinite(xz[0]) || !std::isfinite(xz[1])) return {};
    Surface s{mean, {}, mean_rate};
    for (const auto& wave : waves) {
        const double len = std::hypot(wave.direction[0], wave.direction[1]);
        if (!(len > 0 && std::isfinite(len) && wave.wavelength > 0 &&
              std::isfinite(wave.wavelength) && wave.amplitude >= 0 && wave.speed >= 0)) return {};
        const Vec2 d{wave.direction[0] / len, wave.direction[1] / len};
        const double k = 2 * std::numbers::pi / wave.wavelength;
        const double a = k * (d[0] * xz[0] + d[1] * xz[1] - wave.speed * seconds) + wave.phase;
        if (!std::isfinite(a)) return {};
        const double derivative = k * wave.amplitude * std::cos(a);
        s.height += wave.amplitude * std::sin(a);
        s.slope[0] += derivative * d[0];
        s.slope[1] += derivative * d[1];
        s.vertical_rate -= derivative * wave.speed;
    }
    if (!s.valid()) return {};
    return s;
}

// w is the contribution of b. Spatial or temporal masks require the product rule.
[[nodiscard]] inline std::optional<Surface> blend(Surface a, Surface b, double w,
                                                 Vec2 gradient = {}, double rate = 0) {
    if (!a.valid() || !b.valid() || !(w >= 0 && w <= 1)) return {};
    const double delta = b.height - a.height;
    Surface s;
    s.height = (1 - w) * a.height + w * b.height;
    for (int k = 0; k < 2; ++k)
        s.slope[k] = (1 - w) * a.slope[k] + w * b.slope[k] + delta * gradient[k];
    s.vertical_rate = (1 - w) * a.vertical_rate + w * b.vertical_rate + delta * rate;
    if (!s.valid()) return {};
    return s;
}

struct FlowOptions {
    unsigned iterations = 24;
    double drag = 1.5, fade = 0.8; // per second
};

// Staggered semi-Lagrangian dye transport, with velocity in m/s throughout.
// See flow.mjs for the unit-cell formulation.
class Flow {
public:
    struct Cell { double u = 0, v = 0, dye = 0; };

    [[nodiscard]] static std::optional<Flow> make(Grid grid, FlowOptions options = {}) {
        if (!grid.valid() || !options.iterations || !std::isfinite(options.drag) ||
            options.drag < 0 || !std::isfinite(options.fade) || options.fade < 0) return {};
        return Flow(grid, options);
    }
    Grid grid() const { return grid_; }
    std::span<const Cell> cells() const { return current_; }
    void reset() { std::fill(current_.begin(), current_.end(), Cell{}); }

    // A single increment in m/s. Divide both increments among long-stroke samples.
    [[nodiscard]] bool impulse(Vec2 position, Vec2 velocity, double radius, double amount = 1) {
        const auto [w, h, dx] = grid_;
        const double r = radius / dx;
        if (!(position[0] >= 0 && position[0] <= w * dx && position[1] >= 0 && position[1] <= h * dx) ||
            !std::isfinite(velocity[0]) || !std::isfinite(velocity[1]) || !std::isfinite(amount) ||
            !(r > 0 && std::isfinite(r))) return false;
        const double cx = std::clamp(position[0] / dx - 0.5, 0.0, double(w - 1));
        const double cz = std::clamp(position[1] / dx - 0.5, 0.0, double(h - 1));
        const auto x0 = std::size_t(std::max(0.0, cx - r)), z0 = std::size_t(std::max(0.0, cz - r));
        const auto x1 = std::size_t(std::min(double(w - 1), cx + r));
        const auto z1 = std::size_t(std::min(double(h - 1), cz + r));
        const auto weight = [r](double x, double z) {
            x /= r;
            z /= r;
            const double a = std::max(0.0, 1 - x * x - z * z);
            return a * a;
        };
        for (auto z = z0; z <= z1; ++z) {
            for (auto x = x0; x <= x1; ++x) {
                const auto i = z * w + x;
                Cell c = current_[i];
                if (x + 1 < w) c.u += velocity[0] * weight(x + 0.5 - cx, z - cz);
                if (z + 1 < h) c.v += velocity[1] * weight(x - cx, z + 0.5 - cz);
                c.dye = std::clamp(c.dye + amount * weight(x - cx, z - cz), 0.0, 1.0);
                if (!std::isfinite(c.u) || !std::isfinite(c.v)) return false;
                next_[i] = c;
            }
        }
        for (auto z = z0; z <= z1; ++z)
            std::copy_n(next_.data() + z * w + x0, x1 - x0 + 1, current_.data() + z * w + x0);
        return true;
    }

    [[nodiscard]] bool step(double dt) {
        if (!(dt > 0 && dt <= 0.05)) return false;
        const auto w = grid_.width, n = current_.size();
        const double r = dt / grid_.cell;
        const double damp = std::exp(-dt * options_.drag), fade = std::exp(-dt * options_.fade);
        for (std::size_t i = 0; i < n; ++i) {
            const double x = i % w, z = i / w;
            const double v = sample(&Cell::v, x + 0.5, z - 0.5);
            const double u = sample(&Cell::u, x - 0.5, z + 0.5);
            next_[i].u = i % w == w - 1 ? 0 : damp * sample(&Cell::u, x - r * current_[i].u, z - r * v);
            next_[i].v = i + w >= n ? 0 : damp * sample(&Cell::v, x - r * u, z - r * current_[i].v);
            divergence_[i] = next_[i].u - (i % w ? next_[i-1].u : 0) +
                             next_[i].v - (i >= w ? next_[i-w].v : 0);
            if (!std::isfinite(divergence_[i])) return false;
        }
        // Weighted Jacobi with reflective pressure at the walls.
        auto& p = pressure_;
        std::fill(p.begin(), p.end(), 0);
        for (unsigned k = 0; k < options_.iterations; ++k) {
            for (std::size_t i = 0; i < n; ++i) {
                const double sum = (i % w ? p[i-1] : p[i]) + (i % w == w - 1 ? p[i] : p[i+1]) +
                                   (i >= w ? p[i-w] : p[i]) + (i + w < n ? p[i+w] : p[i]);
                scratch_[i] = 0.2 * p[i] + 0.2 * (sum - divergence_[i]);
            }
            p.swap(scratch_);
        }
        for (std::size_t i = 0; i < n; ++i) {
            auto& c = next_[i];
            if (i % w != w - 1) c.u -= p[i+1] - p[i];
            if (i + w < n) c.v -= p[i+w] - p[i];
            const double u = 0.5 * (c.u + (i % w ? next_[i-1].u : 0));
            const double v = 0.5 * (c.v + (i >= w ? next_[i-w].v : 0));
            c.dye = fade * sample(&Cell::dye, i % w - r * u, i / w - r * v);
            if (!std::isfinite(c.u) || !std::isfinite(c.v) || !std::isfinite(c.dye)) return false;
        }
        current_.swap(next_);
        return true;
    }

private:
    Grid grid_;
    FlowOptions options_;
    std::vector<Cell> current_, next_;
    std::vector<double> pressure_, scratch_, divergence_;

    Flow(Grid grid, FlowOptions options)
        : grid_(grid), options_(options), current_(grid.width * grid.height), next_(current_.size()),
          pressure_(current_.size()), scratch_(current_.size()), divergence_(current_.size()) {}

    double sample(double Cell::*channel, double x, double z) const {
        if (!std::isfinite(x) || !std::isfinite(z)) return std::numeric_limits<double>::quiet_NaN();
        const auto w = grid_.width, h = grid_.height;
        // The +X/+Z normal faces are stored zeroes. At the opposite walls the
        // matching zero face is implicit at index -1. Interpolate toward it,
        // extending tangential velocity and dye from the nearest cell center.
        const double wall = channel == &Cell::u ? std::clamp(1 + x, 0.0, 1.0) :
                            channel == &Cell::v ? std::clamp(1 + z, 0.0, 1.0) : 1.0;
        x = std::clamp(x, 0.0, double(w - 1));
        z = std::clamp(z, 0.0, double(h - 1));
        const auto left = std::size_t(x), top = std::size_t(z);
        const auto i = left + w * top, j = left + 1 < w ? i + 1 : i;
        const auto row = top + 1 < h ? w : 0;
        const double tx = x - left, tz = z - top;
        const auto lerp = [&](std::size_t offset) {
            return (1 - tx) * (current_[i + offset].*channel) + tx * (current_[j + offset].*channel);
        };
        return wall * ((1 - tz) * lerp(0) + tz * lerp(row));
    }
};

struct BasinOptions {
    double drag = 0.3;            // per second
    double half_life = 0.85;      // foam, seconds
    double breaking = 0.28;       // crest height / resting depth
    double wind_coupling = 0;     // per second, visual acceleration = coupling * downwind speed
};

// Linear shallow water on a fixed bed. Dry cells never open. Forcing acts on
// shared faces, so both neighbors see exactly the same flux with opposite signs.
class Basin {
public:
    struct Cell {
        double level = 0, u = 0, v = 0, foam = 0, source = 0, rate = 0;
    };
    struct Sample {
        Surface surface;
        Vec2 current{};
        double foam = 0, source = 0;
    };

    [[nodiscard]] static std::optional<Basin> make(Grid grid, std::span<const double> depth,
                                                   BasinOptions options = {}) {
        if (!grid.valid() || depth.size() != grid.width * grid.height ||
            !(options.drag >= 0 && std::isfinite(options.drag) &&
              options.half_life > 0 && std::isfinite(options.half_life) &&
              options.breaking > 0 && std::isfinite(options.breaking) &&
              options.wind_coupling >= 0 && std::isfinite(options.wind_coupling))) return {};
        double max_depth = 0;
        for (double h : depth) {
            if (h < 0 || !std::isfinite(h)) return {};
            max_depth = std::max(max_depth, h);
        }
        const double bound = max_depth * depth.size();
        if (max_depth == 0 || !std::isfinite(bound * grid.cell * grid.cell)) return {};
        const double dt = 0.6 * grid.cell / std::sqrt(9.81 * max_depth);
        if (!(dt > 0 && std::isfinite(dt))) return {};
        return Basin(grid, depth, options, dt);
    }

    Grid grid() const { return grid_; }
    std::span<const double> depth() const { return bed_; }
    std::span<const Cell> cells() const { return current_; }
    double safe_step() const { return limit_; }
    void reset() { std::fill(current_.begin(), current_.end(), Cell{}); }

    // Overwrite a displacement and tracer, preserving faces. This is a source
    // in the volume budget. Call after reset to reproduce initial conditions.
    [[nodiscard]] bool seed(std::size_t i, double level, double foam = 0) {
        if (i >= bed_.size() || !(std::abs(level) < bed_[i]) ||
            !(foam >= 0 && foam <= 1)) return false;
        auto& c = current_[i];
        c.level = level;
        c.foam = foam;
        c.source = c.rate = 0;
        return true;
    }

    // Signed volume relative to the resting surface, in cubic metres.
    double volume_change() const {
        double sum = 0, correction = 0;
        for (const auto& c : current_) {
            const double term = c.level - correction;
            const double next = sum + term;
            correction = (next - sum) - term;
            sum = next;
        }
        return sum * grid_.cell * grid_.cell;
    }

    // Optional exposed world XZ air velocity at each center, in m/s.
    [[nodiscard]] bool step(double dt, std::span<const Vec2> wind = {}) {
        const auto w = grid_.width, n = bed_.size();
        if (!(dt > 0 && dt <= limit_) || (!wind.empty() && wind.size() != n)) return false;
        for (const auto& air : wind)
            if (!std::isfinite(air[0]) || !std::isfinite(air[1])) return false;
        const double r = dt / grid_.cell;
        const double damp = std::exp(-dt * options_.drag);
        const double fade = std::exp2(-dt / options_.half_life);
        const double drive = dt * options_.wind_coupling;
        for (std::size_t i = 0; i < n; ++i) {
            next_[i] = {};
            if (!bed_[i]) continue;
            const auto face = [&](std::size_t j, double speed, int axis) {
                if (!bed_[j]) return 0.0;
                const double air = wind.empty() ? 0 : 0.5 * wind[i][axis] + 0.5 * wind[j][axis];
                return damp * (speed - 9.81 * r * (current_[j].level - current_[i].level) + drive * air);
            };
            if (i % w < w - 1) next_[i].u = face(i + 1, current_[i].u, 0);
            if (i + w < n) next_[i].v = face(i + w, current_[i].v, 1);
            if (!std::isfinite(next_[i].u) || !std::isfinite(next_[i].v)) return false;
        }

        for (std::size_t i = 0; i < n; ++i) {
            if (!bed_[i]) continue;
            auto& c = next_[i];
            const auto left = i % w ? i - 1 : i, top = i >= w ? i - w : i;
            const auto right = i % w < w - 1 ? i + 1 : i, bottom = i + w < n ? i + w : i;
            const double l = i == left ? 0 : next_[left].u;
            const double t = i == top ? 0 : next_[top].v;
            const auto depth = [&](std::size_t j) { return std::min(bed_[i], bed_[j]); };
            const double flux = depth(left)*l + depth(top)*t - depth(right)*c.u - depth(bottom)*c.v;
            c.level = current_[i].level + r * flux;
            c.rate = flux / grid_.cell;
            if (!(std::abs(c.level) < bed_[i]) || !std::isfinite(c.rate)) return false;

            const double crest = std::max(0.0, c.level / bed_[i] - options_.breaking);
            const double compression = std::max(0.0, (l - c.u + t - c.v) / grid_.cell);
            c.source = -std::expm1(-dt * 9 * crest * compression);
            // Capped upwind interpolation transports coverage, not liquid volume.
            const double fx = std::max(0.0, l), bx = std::max(0.0, -c.u);
            const double fz = std::max(0.0, t), bz = std::max(0.0, -c.v);
            const double total = fx + bx + fz + bz;
            const double a = total > 0 ? std::min(r, 0.98 / total) : 0;
            const double retained = (1 - a * total) * current_[i].foam +
                                    a * (fx * current_[left].foam + bx * current_[right].foam +
                                         fz * current_[top].foam + bz * current_[bottom].foam);
            c.foam = c.source + (1 - c.source) * retained * fade;
            if (!std::isfinite(c.foam)) return false;
            c.foam = std::clamp(c.foam, 0.0, 1.0);
        }
        current_.swap(next_);
        return true;
    }

    // Renormalize the bilinear footprint over locally connected wet cells.
    // Differentiate the quotient so the normal agrees with the sampled height.
    [[nodiscard]] std::optional<Sample> sample(Vec2 p) const {
        if (!grid_.contains(p)) return {};
        const auto [w, h, dx] = grid_;
        const double x = p[0] / dx, z = p[1] / dx;
        const auto ox = std::min(std::size_t(x), w-1), oz = std::min(std::size_t(z), h-1);
        if (!bed_[ox + w * oz]) return {};
        const double cx = std::max(0.0, x - 0.5), cz = std::max(0.0, z - 0.5);
        const auto x0 = std::size_t(cx), z0 = std::size_t(cz);
        const double tx = cx - x0, tz = cz - z0;
        Sample out{};
        Vec2 dw{};
        double weight = 0;
        for (int b = 0; b < 2; ++b) {
            for (int a = 0; a < 2; ++a) {
                const auto ix = std::min(x0 + a, w-1), iz = std::min(z0 + b, h-1);
                const auto i = ix + w * iz;
                if (!bed_[i] || (!bed_[ox + w * iz] && !bed_[ix + w * oz])) continue;
                const auto& c = current_[i];
                const double wx = a ? tx : 1-tx, wz = b ? tz : 1-tz, f = wx * wz;
                const Vec2 df{x < 0.5 ? 0 : (a ? wz : -wz), z < 0.5 ? 0 : (b ? wx : -wx)};
                weight += f;
                out.surface.height += f * c.level;
                out.surface.vertical_rate += f * c.rate;
                for (int k = 0; k < 2; ++k) {
                    out.surface.slope[k] += df[k] * c.level;
                    dw[k] += df[k];
                }
                out.current[0] += 0.5 * f * (c.u + (ix ? current_[i-1].u : 0));
                out.current[1] += 0.5 * f * (c.v + (iz ? current_[i-w].v : 0));
                out.foam += f * c.foam;
                out.source += f * c.source;
            }
        }
        if (!(weight > 0)) return {};
        out.surface.height /= weight;
        out.surface.vertical_rate /= weight;
        for (int k = 0; k < 2; ++k) {
            out.current[k] /= weight;
            out.surface.slope[k] = (out.surface.slope[k] - out.surface.height * dw[k]) / (weight * dx);
            if (!std::isfinite(out.current[k])) return {};
        }
        out.foam /= weight;
        out.source /= weight;
        if (!out.surface.valid()) return {};
        return out;
    }

private:
    Grid grid_;
    BasinOptions options_;
    double limit_;
    std::vector<double> bed_;
    std::vector<Cell> current_, next_;

    Basin(Grid grid, std::span<const double> depth, BasinOptions options, double limit)
        : grid_(grid), options_(options), limit_(limit), bed_(depth.begin(), depth.end()),
          current_(depth.size()), next_(depth.size()) {}
};

} // namespace creative::water
