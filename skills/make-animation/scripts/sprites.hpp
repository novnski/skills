#pragma once

#include <algorithm>
#include <array>
#include <cmath>
#include <cstddef>
#include <cstdint>
#include <limits>
#include <optional>
#include <span>

namespace creative::sprites {

using Point = std::array<double, 2>;

inline bool finite(Point p) {
    return std::isfinite(p[0]) && std::isfinite(p[1]);
}

// Same unsigned sequence as seeded() in sprites.mjs.
struct Random {
    std::uint32_t state = 0;
    double next() {
        state = 1664525u * state + 1013904223u;
        return state / 4294967296.0;
    }
};

struct Key {
    std::uint64_t id;     // Increasing positive ID within one run.
    std::uint32_t slot;   // Reusable host resource index.
    bool operator==(const Key&) const = default;
};

struct Draw {
    Key key;
    Point p, v;           // Logical coordinates and units per second.
    std::uint32_t age, life; // Fixed ticks, live on [0, life).
    double progress() const { return life ? double(age) / life : 0; }
    bool operator==(const Draw&) const = default;
};

enum class Status { accepted, full, invalid };

// Own one per layer. Returned views belong to the pool. Consume all
// retirements before assigning new resources to slots on this tick.
template<std::size_t Capacity>
class Pool {
    static_assert(Capacity > 0 && Capacity <= std::numeric_limits<std::uint32_t>::max());
    std::array<Draw, Capacity> records_[2]{};
    std::array<Key, Capacity> retired_{};
    std::array<std::uint32_t, Capacity> free_{};
    std::size_t available_ = Capacity, retired_count_ = 0, active_ = 0;
    std::uint64_t last_id_ = 0;

public:
    Pool() {
        for (std::size_t i = 0; i < Capacity; ++i)
            free_[i] = static_cast<std::uint32_t>(Capacity - 1 - i);
    }

    std::span<const Draw> draws() const {
        return {records_[active_].data(), Capacity - available_};
    }
    std::span<const Key> retired() const {
        return {retired_.data(), retired_count_};
    }

    [[nodiscard]] Status emit(std::uint64_t id, Point p, Point v, std::uint32_t life_ticks) {
        if (id <= last_id_ || !life_ticks || !finite(p) || !finite(v)) return Status::invalid;
        if (!available_) return Status::full;
        const auto index = Capacity - available_;
        records_[active_][index] = {{id, free_[--available_]}, p, v, 0, life_ticks};
        last_id_ = id;
        return Status::accepted;
    }

    // One positive fixed interval in seconds. Stage motion first so that a
    // numeric failure leaves the prior frame, slots and retirements intact.
    [[nodiscard]] bool step(double dt, Point acceleration = {}) {
        if (!std::isfinite(dt) || dt <= 0 || !finite(acceleration)) return false;
        const auto before = draws();
        auto& next = records_[1 - active_];
        std::size_t kept = 0;
        for (auto d : before) {
            if (++d.age >= d.life) continue;
            for (unsigned axis = 0; axis < 2; ++axis) {
                const double dv = acceleration[axis] * dt;
                d.p[axis] += (d.v[axis] + .5 * dv) * dt;
                d.v[axis] += dv;
            }
            if (!finite(d.p) || !finite(d.v)) return false;
            next[kept++] = d;
        }

        retired_count_ = 0;
        for (const auto& d : before) {
            if (d.age + 1 < d.life) continue;
            free_[available_++] = d.key.slot;
            retired_[retired_count_++] = d.key;
        }
        active_ = 1 - active_;
        return true;
    }
};

// Independent accepted-birth ledger. A live identity must stay in its
// allocation slot, even if every ID and the overall draw order look right.
struct Birth {
    Key key;
    std::uint64_t tick;
    std::uint32_t life;
};

template<std::size_t Capacity>
bool matches_frame(std::span<const Birth> births, std::uint64_t tick,
                   std::span<const Key> observed) {
    static_assert(Capacity > 0);
    if (births.empty() || observed.size() > Capacity) return false;
    std::array<std::uint64_t, Capacity> free_at{};
    std::uint64_t last_id = 0, last_tick = 0;
    std::size_t index = 0;
    for (const auto& b : births) {
        if (b.key.id <= last_id || b.tick < last_tick || b.key.slot >= Capacity ||
            !b.life || b.tick > std::numeric_limits<std::uint64_t>::max() - b.life ||
            b.tick < free_at[b.key.slot]) return false;
        last_tick = b.tick;
        last_id = b.key.id;
        free_at[b.key.slot] = b.tick + b.life;
        if (tick < b.tick || tick >= b.tick + b.life) continue;
        if (index == observed.size() || observed[index++] != b.key) return false;
    }
    return index == observed.size();
}

struct Bounds { double x, y, width, height; };

// Centred disk, linear travel during a trailing shutter, plus filter padding.
inline std::optional<Bounds> trail_bounds(Point p, Point v, double radius, double shutter,
                                          double padding = 0) {
    if (!finite(p) || !finite(v) || !std::isfinite(shutter) || shutter < 0 ||
        !std::isfinite(radius) || radius < 0 || !std::isfinite(padding) || padding < 0)
        return std::nullopt;
    const double r = radius + padding, dx = v[0] * shutter, dy = v[1] * shutter;
    const Bounds b{p[0] - std::max(0., dx) - r, p[1] - std::max(0., dy) - r,
                   std::abs(dx) + 2 * r, std::abs(dy) + 2 * r};
    if (!finite({b.x, b.y}) || !finite({b.width, b.height})) return std::nullopt;
    return b;
}

// Frame identity is its index in an immutable unrotated atlas. Pixels are
// top-left RGBA8. The pivot is in original source pixels, before cropping.
struct Frame {
    std::uint32_t x, y, w, h, source_w, source_h, trim_x, trim_y;
    Point pivot;
};
struct Placement {
    std::size_t frame;
    double scale;
    Point anchor, origin;
};

inline std::optional<Point> trimmed_offset(const Frame& f, double scale = 1) {
    if (!std::isfinite(scale) || scale <= 0 || !finite(f.pivot) ||
        !f.w || !f.h || f.w > f.source_w || f.h > f.source_h ||
        f.trim_x > f.source_w - f.w || f.trim_y > f.source_h - f.h)
        return std::nullopt;
    const Point offset{(f.trim_x - f.pivot[0]) * scale, (f.trim_y - f.pivot[1]) * scale};
    if (!finite(offset)) return std::nullopt;
    return offset;
}

enum class Atlas { ok, invalid, overlap, missing, drift, bleed };

// Offline check. Supply measured top-left origins at each scale of interest.
// A missing pixel buffer, absent placement or zero gutter proves no extrusion.
inline Atlas inspect_atlas(std::uint32_t width, std::uint32_t height, std::uint32_t padding,
                           std::span<const Frame> frames, std::span<const std::uint8_t> rgba,
                           std::span<const Placement> placements, double tolerance = 0) {
    if (!width || !height || frames.empty() || !std::isfinite(tolerance) || tolerance < 0)
        return Atlas::invalid;
    if (!rgba.empty() && (rgba.size() % 4 || rgba.size() / 4 != std::uint64_t(width) * height))
        return Atlas::invalid;

    for (std::size_t i = 0; i < frames.size(); ++i) {
        const auto& f = frames[i];
        if (!trimmed_offset(f) || f.x < padding || f.y < padding ||
            std::uint64_t(f.x) + f.w + padding > width ||
            std::uint64_t(f.y) + f.h + padding > height) return Atlas::invalid;
        for (const auto& g : frames.first(i)) {
            if (f.x - padding < g.x + g.w + padding && g.x - padding < f.x + f.w + padding &&
                f.y - padding < g.y + g.h + padding && g.y - padding < f.y + f.h + padding)
                return Atlas::overlap;
        }
    }

    bool missing = rgba.empty() || padding == 0;
    for (const auto& p : placements) {
        if (p.frame >= frames.size() || !finite(p.anchor) || !finite(p.origin)) return Atlas::invalid;
        const auto offset = trimmed_offset(frames[p.frame], p.scale);
        if (!offset) return Atlas::invalid;
        const double dx = p.origin[0] - p.anchor[0] - (*offset)[0];
        const double dy = p.origin[1] - p.anchor[1] - (*offset)[1];
        if (std::hypot(dx, dy) > tolerance) return Atlas::drift;
    }

    for (std::size_t i = 0; i < frames.size(); ++i) {
        const auto& f = frames[i];
        if (std::none_of(placements.begin(), placements.end(),
                         [i](const Placement& p) { return p.frame == i; })) missing = true;
        if (rgba.empty() || !padding) continue;
        for (auto y = f.y - padding; y < f.y + f.h + padding; ++y) {
            for (auto x = f.x - padding; x < f.x + f.w + padding; ++x) {
                const auto u = std::clamp(x, f.x, f.x + f.w - 1);
                const auto v = std::clamp(y, f.y, f.y + f.h - 1);
                if (x == u && y == v) continue;
                const auto a = (std::size_t(y) * width + x) * 4;
                const auto b = (std::size_t(v) * width + u) * 4;
                for (unsigned c = 0; c < 4; ++c)
                    if (rgba[a + c] != rgba[b + c]) return Atlas::bleed;
            }
        }
    }
    return missing ? Atlas::missing : Atlas::ok;
}

} // namespace creative::sprites
