#pragma once

#include <algorithm>
#include <cmath>
#include <cstddef>
#include <cstdint>
#include <numbers>
#include <optional>
#include <span>

// Values only. The host supplies final viewport pixels, the active player's
// input and the authoritative choices. No drawing, allocation or device I/O.
namespace creative::game_ui {
struct Point { double x{}, y{}; };
struct Insets { double left{}, top{}, right{}, bottom{}; };
struct Rect {
    double left, top, right, bottom; // Inclusive minimum, exclusive maximum.
    [[nodiscard]] bool valid() const {
        return left < right && top < bottom &&
               std::isfinite(right - left) && std::isfinite(bottom - top);
    }
    [[nodiscard]] bool contains(Point p) const {
        return valid() && p.x >= left && p.x < right && p.y >= top && p.y < bottom;
    }
    [[nodiscard]] bool overlaps(Rect b) const {
        return left < b.right && right > b.left && top < b.bottom && bottom > b.top;
    }
};

[[nodiscard]] inline std::optional<Rect> inset(Rect view, Insets in) {
    if (!view.valid() || !(in.left >= 0 && in.top >= 0 && in.right >= 0 && in.bottom >= 0))
        return std::nullopt;
    Rect r{view.left + in.left, view.top + in.top, view.right - in.right, view.bottom - in.bottom};
    if (!r.valid()) return std::nullopt;
    return r;
}

struct Canvas {
    Rect pixels;
    double scale;
    [[nodiscard]] Point to_screen(Point p) const {
        return {pixels.left + p.x * scale, pixels.top + p.y * scale};
    }
    [[nodiscard]] std::optional<Point> to_local(Point p) const {
        if (!pixels.contains(p) || !(scale > 0 && std::isfinite(scale))) return std::nullopt;
        Point q{(p.x - pixels.left) / scale, (p.y - pixels.top) / scale};
        if (!std::isfinite(q.x) || !std::isfinite(q.y)) return std::nullopt;
        return q;
    }
};

// Fit one fixed design canvas inside an offset viewport with letterboxing.
[[nodiscard]] inline std::optional<Canvas> fit(Rect bounds, Point design_size) {
    if (!bounds.valid() || !(design_size.x > 0 && design_size.y > 0)) return std::nullopt;
    const double w = bounds.right - bounds.left, h = bounds.bottom - bounds.top;
    const double scale = std::min(w / design_size.x, h / design_size.y);
    if (!(scale > 0 && std::isfinite(scale))) return std::nullopt;
    const double dx = std::max(0.0, (w - design_size.x * scale) * 0.5);
    const double dy = std::max(0.0, (h - design_size.y * scale) * 0.5);
    const auto box = inset(bounds, {dx, dy, dx, dy});
    if (!box) return std::nullopt;
    return Canvas{*box, scale};
}

// Candidates are fully shaped label bounds in priority order. A missing result
// means the host should reflow, defer or choose another presentation.
[[nodiscard]] inline std::optional<std::size_t> first_clear(
        Rect view, std::span<const Rect> candidates, std::span<const Rect> protected_regions) {
    if (!view.valid()) return std::nullopt;
    for (auto b : protected_regions) if (!b.valid()) return std::nullopt;
    for (std::size_t i = 0; i < candidates.size(); ++i) {
        const auto r = candidates[i];
        if (!r.valid() || r.left < view.left || r.right > view.right ||
            r.top < view.top || r.bottom > view.bottom) continue;
        bool clear = true;
        for (auto b : protected_regions) if (r.overlaps(b)) { clear = false; break; }
        if (clear) return i;
    }
    return std::nullopt;
}

using Id = std::uint32_t;
struct Choice { Id id; bool enabled; }; // A locked item can still explain itself.
using Choices = std::span<const Choice>;

[[nodiscard]] inline bool distinct(Choices items) {
    for (std::size_t i = 0; i < items.size(); ++i) {
        if (!items[i].id) return false;
        for (std::size_t j = 0; j < i; ++j) if (items[j].id == items[i].id) return false;
    }
    return true;
}

[[nodiscard]] inline Id restore(Choices items, Id prior, Id fallback = 0) {
    if (items.empty() || !distinct(items)) return 0;
    for (auto item : items) if (item.id == prior) return prior;
    for (auto item : items) if (item.id == fallback) return fallback;
    for (auto item : items) if (item.enabled) return item.id;
    return items.front().id;
}

struct Owner {
    Id player, device, revision; // Bump revision on target, page, mapping or slot changes.
    bool operator==(const Owner&) const = default;
};
struct Wheel { double enter, exit, margin; }; // Unit stick radii, then radians.
enum class Result { idle, cancelled, blocked, request };
struct Reply { Result kind; Id id; };

class Capture {
    Owner owner;
    Wheel wheel;
    bool live, ready = false;
    std::size_t count = 0, slot = 0;
    Id selected = 0;
    static constexpr double turn = 2 * std::numbers::pi_v<double>;

    [[nodiscard]] bool matches(Owner now, Choices items) const {
        return owner == now && items.size() >= 2 && (!count || count == items.size()) &&
               wheel.margin < turn * 0.5 / double(items.size()) && distinct(items) &&
               (!selected || items[slot].id == selected);
    }
    Capture(Owner who, Wheel tuning) : owner(who), wheel(tuning),
        live(tuning.exit >= 0 && tuning.exit < tuning.enter && tuning.enter <= 1 &&
             tuning.margin >= 0 && tuning.margin < turn / 4) {}
    friend Capture open(Owner, Wheel);

public:
    [[nodiscard]] bool active() const { return live; }
    void cancel() { live = false; selected = 0; }

    // Call once on opening with the actual axis, then on changes. A held
    // opening gesture must return to neutral before it can select anything.
    Id move(Owner now, Choices items, Point stick) {
        if (!live || !matches(now, items) ||
            !(std::abs(stick.x) <= 1 && std::abs(stick.y) <= 1)) {
            cancel();
            return 0;
        }
        count = items.size();
        const double radius = std::hypot(stick.x, stick.y);
        if (radius <= wheel.exit) {
            ready = true;
            return selected = 0;
        }
        if (!ready || (!selected && radius < wheel.enter)) return 0;
        const double step = turn / double(count);
        double angle = std::atan2(stick.x, -stick.y);
        if (angle < 0) angle += turn;
        if (selected && std::abs(std::remainder(angle - double(slot) * step, turn)) <=
                        step * 0.5 + wheel.margin) return selected;
        slot = static_cast<std::size_t>(std::floor(angle / step + 0.5)) % count;
        return selected = items[slot].id;
    }

    // Consumes this capture. The caller validates any request against live state.
    [[nodiscard]] Reply release(Owner now, Choices items) {
        if (!live) return {Result::idle, 0};
        const bool valid = selected && matches(now, items);
        const auto id = selected;
        cancel();
        if (!valid) return {Result::cancelled, 0};
        return {items[slot].enabled ? Result::request : Result::blocked, id};
    }
};

[[nodiscard]] inline Capture open(Owner owner, Wheel wheel) { return {owner, wheel}; }
} // namespace creative::game_ui
