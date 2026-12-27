// A bell and its clapper strike together. A second strike overlaps the first
// tail. Repeat after seeking, mute, then return to the same monitored route.
// Reject dropped/duplicated attacks, bad clocks, a stuck or mistimed release,
// invalid placement, a dead tap disguised as silence and a leaking mute.
#include "make-sound/scripts/audio.hpp"

#include <array>
#include <cmath>
#include <cstdio>
#include <limits>
#include <span>

namespace a = creative::audio;

static bool near(double actual, double expected) {
    return std::abs(actual - expected) < 1e-10;
}

int main() {
    const double nan = std::numeric_limits<double>::quiet_NaN();
    const auto score = a::Sheet::make({{8, 0}, {5, 0}, {9, .125}, {10, .5}});
    if (!score || a::Sheet::make({{8, 0}, {8, .125}}) || a::Sheet::make({{1, nan}}) ||
        a::Sheet::make({{1, .125}, {2, 0}})) return 1;

    a::Cursor preview, replay;
    const auto first = score->advance(preview, 0);
    const auto paused = score->advance(preview, 0);
    if (!first || first->size() != 2 || first->front().id != 8 || first->back().id != 5 ||
        !paused || !paused->empty() || score->advance(preview, nan)) return 2;
    const auto repeat = score->advance(preview, .125);
    if (!repeat || repeat->size() != 1 || repeat->front().id != 9 ||
        score->advance(preview, .1)) return 3;
    const auto last = score->advance(preview, .5);
    const auto burst = score->advance(replay, .5);
    preview.reset();
    const auto seek = score->advance(preview, .125);
    if (!last || last->size() != 1 || last->front().id != 10 ||
        !burst || burst->size() != 4 || !seek || seek->size() != 3 ||
        seek->back().id != repeat->front().id) return 4;

    // The listener turns, then walks to the source. Use local right, not world X.
    const a::Point source{3, 1, -4}, head{0, 1, 0}, right{1, 0, 0};
    const auto start = a::spatial(source, head, right, 1);
    const auto turned = a::spatial(source, head, {0, 0, 1}, 1);
    const auto here = a::spatial(source, source, right, 1);
    if (!start || !turned || !here || !near(start->distance_m, 5) ||
        !near(start->gain, .2) || !near(start->pan, .6) || !near(turned->pan, -.8) ||
        !near(start->left * start->left + start->right * start->right, .04) ||
        !(start->left < start->right) || !near(here->gain, 1) || !near(here->pan, 0) ||
        a::spatial(source, head, {}, 1) || a::spatial(source, head, right, 0) ||
        a::spatial({nan, 0, 0}, head, right, 1)) return 5;

    // The bell has a gate. Its one-shot clapper is outside this voice audit.
    using enum a::Edge;
    using Life = a::Lifetime;
    constexpr std::array events{
        a::Event{8, on, .002}, a::Event{8, off, .100}, a::Event{9, on, .126},
        a::Event{8, end, .155}, a::Event{9, off, .200}, a::Event{9, end, .250}};
    const a::Gate bell{first->front(), .100, .005, .060};
    const a::Gate next{repeat->front(), .200, .005, .060};
    const auto partial = std::span(events).first(5);
    if (a::review_voice(bell, events, .3) != Life::complete ||
        a::review_voice(next, events, .3) != Life::complete ||
        a::review_voice(next, partial, .22) != Life::incomplete ||
        a::review_voice(next, partial, .3) != Life::mismatch) return 6;
    auto faulty = events;
    faulty.back().at_s = .28;
    if (a::review_voice(next, faulty, .3) != Life::mismatch) return 7;
    faulty = events;
    faulty.back().edge = on;
    if (a::review_voice(next, faulty, .3) != Life::mismatch) return 8;
    faulty = events;
    faulty.front().at_s = nan;
    if (a::review_voice(bell, faulty, .3) != Life::invalid) return 9;

    // At 48 kHz expect a quiet quarter-second after both releases, then a return.
    using enum a::Route;
    using Rest = a::Rest;
    const a::RestPlan plan{0, 12000, 24000, 28800, .001, .02};
    std::array blocks{
        a::Block{0, 12000, open, start->right, {}},
        a::Block{12000, 18000, open, .0001, {}},
        a::Block{18000, 24000, open, 0, {}},
        a::Block{24000, 28800, open, here->right, {}}};
    if (a::review_rest(plan, blocks) != Rest::quiet) return 10;
    auto broken = blocks;
    broken[2].route = suspended;
    if (a::review_rest(plan, broken) != Rest::offline) return 11;
    broken[2].route = disconnected;
    if (a::review_rest(plan, broken) != Rest::offline) return 12;
    broken = blocks;
    broken.back().peak = 0;
    if (a::review_rest(plan, broken) != Rest::no_reference) return 13;
    broken = blocks;
    ++broken[2].first_frame;
    if (a::review_rest(plan, broken) != Rest::unverified) return 14;
    broken = blocks;
    broken[1].peak = nan;
    if (a::review_rest(plan, broken) != Rest::unverified) return 15;
    blocks[2].peak = .01;
    if (a::review_rest(plan, blocks) != Rest::signal) return 16;
    blocks[1].route = blocks[2].route = muted;
    blocks[2].peak = 0;
    if (a::review_rest(plan, blocks) != Rest::no_reference) return 17;
    blocks[1].dry_peak = .4;
    blocks[2].dry_peak = .2;
    if (a::review_rest(plan, blocks) != Rest::muted) return 18;
    blocks[2].peak = .08;
    if (a::review_rest(plan, blocks) != Rest::mute_leak) return 19;

    std::printf("{\"cues\":%zu,\"seekCues\":%zu,\"distanceM\":%.12g,\"gain\":%.12g,"
                "\"panAfterTurn\":%.12g,\"tailS\":%.12g,\"restFrames\":%u,\"leak\":%.12g}\n",
                burst->size(), seek->size(), start->distance_m, start->gain, turned->pan,
                events[5].at_s - events[4].at_s,
                static_cast<unsigned>(plan.resume_frame - plan.rest_frame), *blocks[2].peak);
}
