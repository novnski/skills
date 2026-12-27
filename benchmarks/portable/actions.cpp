// Fit a survey lamp after an obstructed attempt and a cancelled reach.
// Feed the recorded host decisions again on seek without replaying the click.
#include "make-games/scripts/actions.hpp"

#include <cmath>
#include <cstdio>
#include <limits>

using namespace creative::actions;

int main() {
    constexpr Plan fit{12, 16, 18, 24}; // Relative ticks at 60 Hz.
    const auto halfway = preview(fit, 6);
    if (!halfway || *halfway != 0.5 || preview(fit, NAN) ||
        begin({12, 11, 18, 24}, 0, 1) || begin(fit, 0, 0) ||
        begin(fit, std::numeric_limits<Tick>::max() - 10, 1)) return 1;
    auto blocked = begin(fit, 100, 41);
    auto other = begin(fit, 100, 42);
    if (!blocked || !other) return 2;
    const auto premature = blocked->advance(111, {Decision::accept, 41});
    const auto stopped = other->advance(112, {Decision::cancel, 42});
    const auto request = blocked->advance(114); // Missed the contact frame.
    if (!premature || premature->applied || premature->count ||
        !stopped || stopped->phase != Phase::cancelled || stopped->count ||
        !request || request->count != 1 || request->events[0].kind != Kind::request ||
        request->events[0].tick != 112 || request->events[0].id != 41) return 3;
    const auto denied = blocked->advance(114, {Decision::deny, 41});
    const auto stale = blocked->advance(115, {Decision::accept, 41});
    if (!denied || !denied->applied || denied->phase != Phase::denied ||
        !stale || stale->applied || stale->count || stale->seated()) return 4;

    auto cancelled = begin(fit, 200, 43);
    auto expired = begin(fit, 200, 44);
    auto missed = begin(fit, 200, 45);
    if (!cancelled || !expired || !missed ||
        !cancelled->advance(212) || !expired->advance(212)) return 5;
    const auto cancel = cancelled->advance(213, {Decision::cancel, 43});
    const auto late = cancelled->advance(214, {Decision::accept, 43});
    const auto timeout = expired->advance(217, {Decision::accept, 44});
    const auto skip = missed->advance(227);
    if (!cancel || cancel->count != 1 || cancel->events[0].kind != Kind::withdraw ||
        !late || late->count || late->applied || late->phase != Phase::cancelled ||
        !timeout || timeout->applied || timeout->phase != Phase::expired ||
        timeout->count != 1 || timeout->events[0].kind != Kind::withdraw ||
        timeout->events[0].tick != 217 || !skip || skip->count ||
        skip->phase != Phase::expired) return 6;

    unsigned changes = 0, clicks = 0, restored = 0;
    Tick release = 0, finish = 0;
    for (unsigned pass = 0; pass < 2; ++pass) {
        const bool replay = pass != 0;
        auto action = begin(fit, 300, 46);
        if (!action || action->advance(299)) return 7;
        const auto reached = action->advance(312, {Decision::accept, 46});
        if (!reached || reached->applied || reached->count != 1 ||
            reached->events[0].kind != Kind::request || reached->seated()) return 8;
        // Scrubbing the pose forward and back cannot accept the live request.
        const auto end = preview(fit, 60);
        const auto seat = preview(fit, 14.5);
        if (!end || *end != 0 || !seat || *seat != 1) return 9;
        const auto wrong = action->advance(313, {Decision::accept, 43});
        if (!wrong || wrong->applied || wrong->count || wrong->phase != Phase::waiting ||
            action->advance(312, {Decision::cancel, 46})) return 10;
        const auto grant = action->advance(316, {Decision::accept, 46});
        const auto duplicate = action->advance(316, {Decision::accept, 46});
        if (!grant || !grant->applied || !grant->seated() || grant->count != 1 ||
            grant->events[0].kind != Kind::commit || grant->events[0].tick != 316 ||
            grant->events[0].id != 46 || !duplicate || duplicate->count || duplicate->applied)
            return 11;
        if (replay) ++restored;
        else { ++changes; ++clicks; }

        // Preserve each boundary timestamp even on a presentation hitch.
        unsigned seen = 0;
        for (Tick now = replay ? 317 : 325; now <= 325; ++now) {
            const auto out = action->advance(now);
            if (!out || !out->seated()) return 12;
            for (unsigned i = 0; i < out->count; ++i) {
                const auto event = out->events[i];
                if (event.id != 46) return 13;
                if (seen == 0 && event.kind == Kind::release) release = event.tick;
                else if (seen == 1 && event.kind == Kind::finish) finish = event.tick;
                else return 14;
                ++seen;
            }
        }
        const auto done = action->advance(326, {Decision::cancel, 46});
        if (seen != 2 || release != 318 || finish != 324 ||
            !done || done->phase != Phase::finished || done->applied || done->count) return 15;
    }

    // Interrupt a different actor exactly as its hand would let go.
    auto second = begin(fit, 400, 47);
    if (!second || !second->advance(412)) return 16;
    const auto accepted = second->advance(412, {Decision::accept, 47});
    const auto interrupted = second->advance(418, {Decision::cancel, 47});
    const auto resumed = second->advance(425);
    if (!accepted || !accepted->seated() || !interrupted || !interrupted->applied ||
        interrupted->count || !interrupted->seated() || interrupted->phase != Phase::interrupted ||
        !resumed || !resumed->seated() || resumed->count) return 17;
    if (changes != 1 || clicks != 1 || restored != 1) return 18;
    std::printf("{\"lamp_commits\":%u,\"lamp_clicks\":%u,\"replays\":%u,"
                "\"release_tick\":%llu,\"finish_tick\":%llu}\n", changes, clicks, restored,
                static_cast<unsigned long long>(release), static_cast<unsigned long long>(finish));
}
