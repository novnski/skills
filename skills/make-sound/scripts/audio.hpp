#pragma once

#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <optional>
#include <span>
#include <utility>
#include <vector>

namespace creative::audio {

namespace detail {
inline bool valid(double value) { return std::isfinite(value) && value >= 0; }
} // namespace detail

struct Cue {
    std::uint64_t id;
    double at_s;
};

class Cursor {
    friend class Sheet;
    std::optional<double> through_s;
public:
    void reset() { through_s.reset(); }
};

class Sheet {
    std::vector<Cue> cues;
    explicit Sheet(std::vector<Cue> source) : cues(std::move(source)) {}

public:
    // Prepare once, off the audio thread. Keep the author's order at simultaneous hits.
    static std::optional<Sheet> make(std::vector<Cue> source) {
        std::vector<std::uint64_t> ids;
        ids.reserve(source.size());
        double last_s = 0;
        for (const Cue& cue : source) {
            if (!detail::valid(cue.at_s) || cue.at_s < last_s) return std::nullopt;
            last_s = cue.at_s;
            ids.push_back(cue.id);
        }
        std::sort(ids.begin(), ids.end());
        if (std::adjacent_find(ids.begin(), ids.end()) != ids.end()) return std::nullopt;
        return Sheet(std::move(source));
    }

    // Borrow [0, now] on first play, then (previous, now]. Invalid time leaves the cursor alone.
    std::optional<std::span<const Cue>> advance(Cursor& cursor, double now_s) const & {
        if (!detail::valid(now_s) || (cursor.through_s && now_s < *cursor.through_s))
            return std::nullopt;
        const auto after = [&](double t) {
            return std::upper_bound(cues.begin(), cues.end(), t,
                [](double time, const Cue& cue) { return time < cue.at_s; });
        };
        const auto first = cursor.through_s ? after(*cursor.through_s) : cues.begin();
        const auto past = after(now_s);
        cursor.through_s = now_s;
        return std::span<const Cue>(first, past);
    }
    std::optional<std::span<const Cue>> advance(Cursor&, double) const && = delete;
};

using Point = std::array<double, 3>;
struct Stereo {
    double distance_m, gain, pan, left, right;
};

// A mono point source, inverse-distance amplitude and equal-power stereo.
// Both channel gains already include the distance term.
inline std::optional<Stereo> spatial(Point source_m, Point head_m, Point right, double reference_m) {
    if (!detail::valid(reference_m) || reference_m == 0) return std::nullopt;
    Point delta{};
    for (int i = 0; i < 3; ++i) {
        delta[i] = source_m[i] - head_m[i];
        if (!std::isfinite(delta[i]) || !std::isfinite(right[i])) return std::nullopt;
    }
    const double distance = std::hypot(delta[0], delta[1], delta[2]);
    const double length = std::hypot(right[0], right[1], right[2]);
    if (!std::isfinite(distance) || !std::isfinite(length) || length == 0) return std::nullopt;
    double pan = 0;
    if (distance > 0) {
        for (int i = 0; i < 3; ++i) pan += (delta[i] / distance) * (right[i] / length);
        pan = std::clamp(pan, -1., 1.);
    }
    const double gain = distance <= reference_m ? 1. : reference_m / distance;
    return Stereo{distance, gain, pan, gain * std::sqrt((1 - pan) / 2),
                  gain * std::sqrt((1 + pan) / 2)};
}

enum class Edge { on, off, end };
struct Event {
    std::uint64_t id;
    Edge edge;
    double at_s;
};
struct Gate {
    Cue cue;
    double release_s, slack_s, tail_s;
};
enum class Lifetime { invalid, incomplete, mismatch, complete };

// Audit one gated voice in a complete ordered event log. Other voices may overlap.
inline Lifetime review_voice(Gate gate, std::span<const Event> log, double through_s) {
    const double latest_on = gate.cue.at_s + gate.slack_s;
    const double latest_off = gate.release_s + gate.slack_s;
    if (!detail::valid(gate.cue.at_s) || !detail::valid(gate.release_s) ||
        gate.release_s < gate.cue.at_s || !detail::valid(gate.slack_s) ||
        !detail::valid(gate.tail_s) || !detail::valid(through_s) ||
        !std::isfinite(latest_off + gate.tail_s)) return Lifetime::invalid;

    double last_s = 0, deadline = latest_on;
    constexpr std::array order{Edge::on, Edge::off, Edge::end};
    std::size_t count = 0;
    for (const Event& event : log) {
        if (!detail::valid(event.at_s) || event.at_s < last_s || event.at_s > through_s)
            return Lifetime::invalid;
        last_s = event.at_s;
        if (event.id != gate.cue.id) continue;
        if (count == order.size() || event.edge != order[count] || event.at_s > deadline)
            return Lifetime::mismatch;
        if (event.edge == Edge::on) {
            if (event.at_s < gate.cue.at_s) return Lifetime::mismatch;
            deadline = latest_off;
        } else if (event.edge == Edge::off) {
            if (event.at_s < gate.release_s) return Lifetime::mismatch;
            deadline = event.at_s + gate.tail_s;
        }
        ++count;
    }
    if (count == order.size()) return Lifetime::complete;
    return through_s < deadline ? Lifetime::incomplete : Lifetime::mismatch;
}

enum class Route { unknown, suspended, disconnected, open, muted };
struct Block {
    std::uint64_t first_frame, past_frame;
    Route route;
    std::optional<double> peak, dry_peak; // Post-fader and pre-mute absolute sample maxima.
};
struct RestPlan {
    std::uint64_t first_frame, rest_frame, resume_frame, past_frame;
    double ceiling, reference_floor;
};
enum class Rest { unverified, offline, no_reference, quiet, muted, signal, mute_leak };

// Check a live reference, the rest, then a live return on the same tap.
// The host splits blocks at each boundary to preserve peak attribution.
inline Rest review_rest(RestPlan plan, std::span<const Block> blocks) {
    if (!(plan.first_frame < plan.rest_frame && plan.rest_frame < plan.resume_frame &&
          plan.resume_frame < plan.past_frame) || !detail::valid(plan.ceiling) ||
        !detail::valid(plan.reference_floor) || plan.reference_floor <= plan.ceiling)
        return Rest::unverified;
    auto next = plan.first_frame;
    Route middle = Route::unknown;
    double before = 0, during = 0, after = 0, dry = 0;
    for (const Block& block : blocks) {
        if (block.first_frame != next || block.past_frame <= next ||
            block.past_frame > plan.past_frame) return Rest::unverified;
        if (block.route == Route::suspended || block.route == Route::disconnected)
            return Rest::offline;
        if ((block.route != Route::open && block.route != Route::muted) ||
            !block.peak || !detail::valid(*block.peak) ||
            (block.dry_peak && !detail::valid(*block.dry_peak))) return Rest::unverified;
        if (next < plan.rest_frame) {
            if (block.past_frame > plan.rest_frame || block.route != Route::open)
                return Rest::unverified;
            before = std::max(before, *block.peak);
        } else if (next < plan.resume_frame) {
            if (block.past_frame > plan.resume_frame ||
                (middle != Route::unknown && middle != block.route)) return Rest::unverified;
            middle = block.route;
            during = std::max(during, *block.peak);
            dry = std::max(dry, block.dry_peak.value_or(0));
        } else {
            if (block.route != Route::open) return Rest::unverified;
            after = std::max(after, *block.peak);
        }
        next = block.past_frame;
    }
    if (next != plan.past_frame) return Rest::unverified;
    if (during > plan.ceiling) return middle == Route::muted ? Rest::mute_leak : Rest::signal;
    if (before < plan.reference_floor || after < plan.reference_floor ||
        (middle == Route::muted && dry < plan.reference_floor)) return Rest::no_reference;
    return middle == Route::muted ? Rest::muted : Rest::quiet;
}

} // namespace creative::audio
