// A strike sheds sparks as the change travels across the receiver.
// Reject missed or doubled births, silent overflow, swapped identities, late
// retirement, drift after seeking, clipped trails, bad gutters, pivot drift,
// invalid motion and a front that appears too early or leaves no residue.
#include "make-animation/scripts/sprites.hpp"
#include "make-vfx/scripts/effects.hpp"

#include <array>
#include <cstdio>
#include <limits>

namespace s = creative::sprites;
namespace fx = creative::effects;

int main() {
    // Unrotated 2x2 frame. Repeat each corner into its own gutter.
    std::array<std::uint8_t, 4 * 4 * 4> pixels{};
    for (unsigned i = 0; i < 16; ++i) {
        pixels[i * 4] = (i / 8) * 2 + (i % 4) / 2;
        pixels[i * 4 + 3] = 255;
    }
    const s::Frame spark{1, 1, 2, 2, 4, 6, 1, 1, {2, 3}};
    const std::array frames{spark};
    std::array poses{s::Placement{0, 1, {12, 16}, {11, 14}},
                     s::Placement{0, 2, {24, 32}, {22, 28}}};
    const auto atlas = [&] { return s::inspect_atlas(4, 4, 1, frames, pixels, poses, .01); };
    if (atlas() != s::Atlas::ok || s::trimmed_offset(spark, -1) ||
        s::inspect_atlas(4, 4, 1, frames, {}, poses, .01) != s::Atlas::missing ||
        s::inspect_atlas(4, 4, 1, std::array{spark, spark}, pixels, poses, .01) != s::Atlas::overlap)
        return 1;
    poses[1].origin[1] += 1;
    if (atlas() != s::Atlas::drift) return 2;
    poses[1].origin[1] -= 1;
    pixels[0] = 20;
    if (atlas() != s::Atlas::bleed) return 3;
    pixels[0] = 0;
    if (atlas() != s::Atlas::ok) return 4;

    const double bad = std::numeric_limits<double>::quiet_NaN();
    const auto arrival = fx::arrival_at(0, .5, 4);
    if (!arrival || *arrival != .125 || fx::arrival_at(0, .5, 0) ||
        fx::sample(*arrival, bad, .25, .125) || fx::sample(*arrival, 0, 0, .125)) return 5;

    // Authored independent birth log (the third attempt is dropped).
    constexpr std::array births{s::Birth{{101, 0}, 0, 1}, s::Birth{{102, 1}, 0, 4},
                                s::Birth{{104, 0}, 1, 2}};
    constexpr double dt = .125;
    double trail_x = 0, edge = 0, residue = 0, replay_x = 0;
    s::Draw peak{};
    for (int pass = 0; pass < 2; ++pass) {
        s::Pool<2> pool;
        s::Random random{8};
        const double launch = random.next();
        if (launch * 4294967296.0 != 1027220423 ||
            pool.emit(101, {12, 16}, {launch, -3}, 1) != s::Status::accepted ||
            pool.emit(101, {12, 16}, {}, 1) != s::Status::invalid ||
            pool.emit(102, {12, 16}, {8, -4}, 4) != s::Status::accepted ||
            pool.emit(103, {}, {}, 2) != s::Status::full) return 6;

        s::Point previous{};
        for (unsigned tick = 0; tick <= 4; ++tick) {
            if (tick && !pool.step(dt, {0, 8})) return 7;
            if (tick == 1) {
                if (pool.retired().size() != 1 || pool.retired()[0] != s::Key{101, 0} ||
                    pool.emit(101, {}, {}, 2) != s::Status::invalid ||
                    pool.emit(104, {bad, 16}, {}, 2) != s::Status::invalid ||
                    pool.emit(104, {13, 16}, {-8 * random.next(), 3}, 2) != s::Status::accepted)
                    return 8;
            }
            const auto drawn = pool.draws();
            std::array<s::Key, 2> visible{};
            for (std::size_t i = 0; i < drawn.size(); ++i) visible[i] = drawn[i].key;
            if (!s::matches_frame<2>(births, tick, std::span(visible).first(drawn.size()))) return 9;
            const auto response = fx::sample(*arrival, tick * dt, .25, .125);
            if (!response || (tick <= 1 && (response->edge || response->opening || response->residue)))
                return 10;
            if (tick == 1) previous = drawn[0].p;
            if (tick == 2) {
                if (s::matches_frame<2>(births, tick, std::array{s::Key{102, 0}, s::Key{104, 1}}) ||
                    s::matches_frame<2>(births, tick, std::array{s::Key{104, 1}, s::Key{102, 0}}) ||
                    pool.step(dt, {0, bad}) || pool.step(-dt, {}) ||
                    pool.step(std::numeric_limits<double>::max(), {8, 0}) ||
                    !pool.retired().empty()) return 11;
                const auto& lead = drawn[0];
                if (lead.p != s::Point{14, 15.25} || lead.v != s::Point{8, -2} ||
                    lead.progress() != .5 || response->edge != 1 ||
                    response->opening != .5 || response->residue != 0) return 12;
                // Acceleration changed the endpoint velocity. Both axes are
                // monotone over this exposure, so its chord spans the full box.
                const s::Point average{(lead.p[0]-previous[0])/dt,(lead.p[1]-previous[1])/dt};
                const auto bounds = s::trail_bounds(lead.p, average, 2, dt, 1);
                if (!bounds || bounds->x != 10 || bounds->y != 12.25 ||
                    bounds->width != 7 || bounds->height != 6.3125 ||
                    bounds->y + bounds->height < previous[1] + 3) return 13;
                if (pass && drawn[1] != peak) return 14;
                peak = drawn[1];
                replay_x = peak.p[0];
                trail_x = bounds->x;
                edge = response->edge;
            }
            if (tick == 4) {
                if (!drawn.empty() || pool.retired().size() != 1 ||
                    pool.retired()[0] != s::Key{102, 1} || response->opening != 1 ||
                    response->edge != 0 || response->residue != 1) return 15;
                residue = response->residue;
            }
        }
    }
    std::printf("{\"reusedSlot\":%u,\"replayX\":%.15g,\"trailX\":%.15g,"
                "\"peakEdge\":%.12g,\"finalResidue\":%.12g}\n",
                static_cast<unsigned>(peak.key.slot), replay_x, trail_x, edge, residue);
}
