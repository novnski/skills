// A host has already resolved these movements. Replay at simulation ticks,
// independent of how often a renderer presents frames.
#include "make-games/scripts/gameplay.hpp"

#include <cmath>
#include <cstdio>
#include <limits>

using namespace creative::gameplay;

int main() {
    constexpr double dt = 1.0 / 60.0;
    const auto near = [](double a, double b) { return std::abs(a - b) < 1e-10; };
    const Travel walk{{0, 0, -0.025}, {}, {0, 1, 0}, 0.6};
    const Travel ride{{0.02, 0.01, 0.03}, {0.02, 0.01, 0.03}, {0, 1, 0}, 0.6};
    Cadence visitor{dt}, passenger{dt};
    if (Cadence{0}.step(0, walk) || Cadence{NAN}.step(0, walk)) return 1;
    // The platform carries a passenger one metre off its pivot. Yaw goes
    // from a quarter turn to a half turn while the pivot translates.
    const double h = std::sqrt(0.5);
    const Support before{{}, {0, h, 0, h}};
    const Support after{{1, 0.2, 2}, {0, 1, 0, 0}};
    const auto turn = on_support({0, 1, -1}, {0, 1.2, 2}, before, after, {0, 1, 0}, 0.6);
    if (!turn || !near(turn->support_m[2], 3) ||
        on_support({}, {}, before, Support{{}, {}}, {0, 1, 0}, 0.6)) return 18;

    double distance = 0, ramp_offset = 0;
    unsigned contacts = 0;
    for (int run = 0; run < 2; ++run) {
        visitor.reset();
        passenger.reset();
        distance = 0;
        contacts = 0;
        for (unsigned tick = 0; tick < 360; ++tick) {
            const auto stride = visitor.step(tick, walk);
            const auto still = passenger.step(tick, ride);
            if (!stride || !still || still->count || still->phase != 0 ||
                !near(stride->speed_mps, 1.5) || stride->count != (tick % 24 == 23)) return 2;
            distance += stride->distance_m;
            if (stride->contact(stride->count)) return 3;
            if (stride->count) {
                const auto hit = stride->contact(0);
                if (!hit || hit->foot != (contacts % 2 ? Foot::right : Foot::left) ||
                    !near(hit->offset_s, dt)) return 4;
                ++contacts;
            }
        }
        if (contacts != 15 || !near(distance, 9.0)) return 5;

        // Ride a platform up a ramp. Each tick adds 4 cm of walking on
        // tangent (0.8, 0.6, 0) and a 2 mm correction along the normal.
        Travel ramp{{0.0508, 0.0356, 0.03}, ride.support_m, {-0.6, 0.8, 0}, 0.6};
        for (unsigned tick = 360; tick < 366; ++tick) {
            const auto stride = visitor.step(tick, ramp);
            if (!stride || stride->count || !near(stride->distance_m, 0.04)) return 6;
        }
        unsigned stop_tick = 366;
        for (const Travel& stop : {*turn, Travel{{0, 0.002, 0}, {}, {0, 1, 0}, 0.6},
                                  Travel{{0, 0, 0.2}, {}, {}, 0.6, Motion::hold}}) {
            const auto stride = visitor.step(stop_tick++, stop);
            if (!stride || stride->count || !near(stride->phase, 0.4)) return 7;
        }
        // A bad observation must leave the last accepted phase and clock intact.
        auto invalid = ramp;
        invalid.normal = {};
        if (visitor.step(368, ramp) || visitor.step(370, ramp) || visitor.step(369, invalid)) return 8;
        invalid = ramp;
        invalid.step_m = 0;
        if (visitor.step(369, invalid)) return 9;
        invalid = ramp;
        invalid.displacement_m[0] = NAN;
        if (visitor.step(369, invalid)) return 10;
        invalid.displacement_m[0] = std::numeric_limits<double>::max();
        if (visitor.step(369, invalid)) return 11;

        ramp.step_m = 0.3;
        for (unsigned tick = 369; tick <= 373; ++tick) {
            const auto stride = visitor.step(tick, ramp);
            if (!stride || stride->count != (tick == 373)) return 12;
            if (const auto hit = stride->contact(0)) {
                if (hit->foot != Foot::right || !near(hit->offset_s, dt * 0.5)) return 13;
                ramp_offset = hit->offset_s;
                ++contacts;
            }
        }
        const auto jump = visitor.step(374, Travel{{0, 2, -1}, {}, {}, 0.6, Motion::interrupt});
        const auto resume = visitor.step(375, walk);
        if (!jump || jump->count || jump->phase != 0 || !resume || resume->count ||
            !near(resume->phase, 1.0 / 24.0) || contacts != 16) return 14;
    }

    // A separate, coarser recording of the same aisle still has 15 footfalls.
    Cadence coarse{1.0};
    unsigned recovered = 0;
    for (unsigned tick = 0; tick < 6; ++tick) {
        const auto stride = coarse.step(tick, Travel{{0, 0, -1.5}, {}, {0, 1, 0}, 0.6});
        if (!stride || stride->count != 2 + tick % 2) return 15;
        for (unsigned i = 0; i < stride->count; ++i) {
            const auto hit = stride->contact(i);
            if (!hit || hit->foot != (recovered % 2 ? Foot::right : Foot::left) ||
                !near(tick + hit->offset_s, (recovered + 1) * 0.4)) return 16;
            ++recovered;
        }
    }
    if (recovered != 15 || !near(ramp_offset, dt * 0.5)) return 17;

    // Walk three 60 cm steps at 0.6 m/s. Every second ends exactly at
    // contact, including on dense recordings with many small increments.
    unsigned timed_contacts = 0;
    for (unsigned rate : {60, 90, 96, 100, 120, 125, 144, 150, 180, 200, 240, 300,
                          360, 480, 600, 720, 1000, 1250, 10000}) {
        const double interval = 1.0 / rate;
        Cadence slow{interval};
        for (unsigned tick = 0; tick < 3 * rate; ++tick) {
            const auto stride = slow.step(tick, {{0, 0, -0.6 / rate}, {}, {0, 1, 0}, 0.6});
            if (!stride || stride->count != ((tick + 1) % rate == 0)) return 19;
            if (!stride->count) continue;
            const auto hit = stride->contact(0);
            if (!hit || hit->offset_s != interval || stride->phase != 0 ||
                hit->foot != (tick / rate % 2 ? Foot::right : Foot::left) ||
                !near(tick * interval + hit->offset_s, tick / rate + 1)) return 20;
            ++timed_contacts;
        }
    }

    // A step that really stops just short must remain quiet, even after a
    // pause against a wall. Cross halfway through the following movement.
    Cadence careful{dt};
    const double short_m = std::nextafter(0.6, 0.0);
    const auto almost = careful.step(0, {{0, 0, -short_m}, {}, {0, 1, 0}, 0.6});
    const auto stopped = careful.step(1, {{}, {}, {0, 1, 0}, 0.6});
    const auto across = careful.step(2, {{0, 0, -2 * (0.6 - short_m)}, {}, {0, 1, 0}, 0.6});
    if (!almost || almost->count || !stopped || stopped->count ||
        !across || across->count != 1 || !across->contact(0) ||
        !near(across->contact(0)->offset_s, dt * 0.5)) return 21;
    std::printf("{\"aisle_m\":%.9f,\"aisle_contacts\":%u,\"route_contacts\":%u,"
                "\"ramp_offset_s\":%.12f,\"timed_contacts\":%u}\n",
                distance, recovered, contacts, ramp_offset, timed_contacts);
}
