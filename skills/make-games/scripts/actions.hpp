#pragma once

#include <array>
#include <cmath>
#include <cstdint>
#include <limits>
#include <optional>

// One non-looping interaction. Only a host grant can produce a commit.
// All times are simulation ticks. The host defines seconds per tick.
namespace creative::actions {
using Tick = std::uint64_t;
using Id = std::uint64_t;

struct Plan {
    std::uint32_t contact, last_reply, release, finish; // Relative to start.
    [[nodiscard]] bool valid() const {
        return contact > 0 && contact <= last_reply && last_reply < release && release < finish;
    }
};

// Pure reach weight. The editor may scrub either way, even between ticks.
[[nodiscard]] inline std::optional<double> preview(Plan plan, double local_tick) {
    if (!plan.valid() || !std::isfinite(local_tick)) return std::nullopt;
    if (local_tick <= 0 || local_tick >= plan.finish) return 0.0;
    if (local_tick >= plan.contact && local_tick <= plan.release) return 1.0;
    const double t = local_tick < plan.contact
        ? local_tick / plan.contact
        : (plan.finish - local_tick) / (plan.finish - plan.release);
    return t * t * (3.0 - 2.0 * t);
}

enum class Phase { reaching, waiting, committed, returning, finished,
                   denied, expired, cancelled, interrupted };
enum class Kind { request, withdraw, commit, release, finish };
enum class Decision { none, accept, deny, cancel };

struct Command {
    Decision decision{Decision::none};
    Id id{};
};

struct Event {
    Kind kind;
    Id id;
    Tick tick; // Absolute occurrence tick, including on skipped frames.
};

struct Update {
    Phase phase{};
    bool applied{}; // True only if this command was consumed.
    std::array<Event, 2> events{}; // At most release and finish together.
    unsigned count{};

    [[nodiscard]] bool seated() const {
        return phase == Phase::committed || phase == Phase::returning ||
               phase == Phase::finished || phase == Phase::interrupted;
    }
};

class Action {
public:
    // Time advances even if a well-formed command is stale. A grant cannot
    // answer a request first emitted by the same call. Reply in a second call.
    [[nodiscard]] std::optional<Update> advance(Tick now, Command cmd = {}) {
        if (now < last_ || (cmd.decision == Decision::none) != (cmd.id == 0) ||
            (cmd.decision != Decision::none && cmd.decision != Decision::accept &&
             cmd.decision != Decision::deny && cmd.decision != Decision::cancel))
            return std::nullopt;
        last_ = now;
        const bool cancel = cmd.id == id_ && cmd.decision == Decision::cancel;
        Update out;
        const auto emit = [&](Kind kind, Tick tick) {
            out.events[out.count++] = {kind, id_, tick};
        };

        if (phase_ == Phase::reaching || phase_ == Phase::waiting) {
            if (now > start_ + plan_.last_reply) {
                // Never send an already expired proposal.
                if (phase_ == Phase::waiting) emit(Kind::withdraw, start_ + plan_.last_reply + 1);
                phase_ = Phase::expired;
            } else if (cancel) {
                if (phase_ == Phase::waiting) emit(Kind::withdraw, now);
                phase_ = Phase::cancelled;
                out.applied = true;
            } else if (phase_ == Phase::reaching) {
                if (now >= start_ + plan_.contact) {
                    emit(Kind::request, start_ + plan_.contact);
                    phase_ = Phase::waiting;
                }
            } else if (cmd.id == id_) {
                out.applied = true;
                if (cmd.decision == Decision::accept) {
                    emit(Kind::commit, now);
                    phase_ = Phase::committed;
                } else {
                    phase_ = Phase::denied;
                }
            }
        } else if (phase_ == Phase::committed || phase_ == Phase::returning) {
            // Deliver earlier boundaries in order. Cancellation wins ties.
            const auto crossed = [&](Tick tick) { return now > tick || (now == tick && !cancel); };
            if (phase_ == Phase::committed && crossed(start_ + plan_.release)) {
                emit(Kind::release, start_ + plan_.release);
                phase_ = Phase::returning;
            }
            if (phase_ == Phase::returning && crossed(start_ + plan_.finish)) {
                emit(Kind::finish, start_ + plan_.finish);
                phase_ = Phase::finished;
            }
            if (cancel && phase_ != Phase::finished) {
                phase_ = Phase::interrupted;
                out.applied = true;
            }
        }
        out.phase = phase_;
        return out;
    }

private:
    friend std::optional<Action> begin(Plan, Tick, Id);
    Action(Plan plan, Tick start, Id id) : plan_(plan), start_(start), id_(id), last_(start) {}
    const Plan plan_;
    const Tick start_;
    const Id id_;
    Tick last_;
    Phase phase_{Phase::reaching};
};

[[nodiscard]] inline std::optional<Action> begin(Plan plan, Tick start, Id id) {
    if (!id || !plan.valid() || start > std::numeric_limits<Tick>::max() - plan.finish)
        return std::nullopt;
    return Action{plan, start, id};
}
} // namespace creative::actions
