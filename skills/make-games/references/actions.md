# Fit a survey lamp into a socket

Use [actions.hpp](../scripts/actions.hpp) when a player can be interrupted during an interaction. The clip brings the hand to a socket. The game checks the actual socket, grip, reach and clearance. One approval can produce one ownership transfer. The lamp stays seated if the player gets interrupted while drawing the hand back.

## Run a proposed fit

Run from the installed skill root in a POSIX shell with a C++20 compiler. The approval below stands in for a host decision.

```sh
work=$(mktemp -d)
c++ -std=c++20 -O2 -Wall -Wextra -Wpedantic -I scripts -x c++ - -o "$work/fit" <<'CPP'
#include "actions.hpp"
#include <cstdio>
int main() {
    using namespace creative::actions;
    const Plan fit{12, 16, 18, 24};
    auto action = begin(fit, 100, 41);
    if (!action) return 1;
    const auto reach = action->advance(114);
    if (!reach || reach->count != 1 || reach->events[0].kind != Kind::request) return 2;
    const auto id = reach->events[0].id;
    const auto answer = action->advance(114, {Decision::accept, id});
    if (!answer || answer->count != 1 || answer->events[0].kind != Kind::commit) return 3;
    const auto done = action->advance(125);
    if (!done || done->phase != Phase::finished || done->count != 2) return 4;
    for (const auto tick : {reach->events[0].tick, answer->events[0].tick,
                            done->events[0].tick, done->events[1].tick})
        std::printf("%llu\n", static_cast<unsigned long long>(tick));
}
CPP
"$work/fit"
```

Expect 112, 114, 118 and 124 for contact, approval, hand release and finish. A presentation hitch preserved the original marker times. The host approved at 114, so physics and the latch sound must never be backdated to 112.

## Keep two clocks distinct

- **Pose preview.** `preview(plan, local_tick)` samples an absolute, fractional clip tick and returns a smooth reach weight from 0 to 1. It holds at the socket through release and returns to rest at finish. Scrub in either direction. It has no access to the live action. Drive a visual blend or authored pose, keeping body movement and collision in the host.
- **Live action.** Use a fixed simulation rate. At 60 Hz the contact at 12 ticks is 0.2 s into the attempt. `Plan{contact, last_reply, release, finish}` uses unsigned 32-bit offsets with `0 < contact <= last_reply < release < finish`. A same-tick decision uses `last_reply == contact`. `begin(plan, start, id)` binds the absolute 64-bit start tick and a nonzero 64-bit request ID. Allocate a fresh ID for every actor and attempt. Keep one live owner per ID and a stable mapping to the lamp, socket and scene generation.
- **Input order.** Feed every command at its actual tick. Advance across empty intervals only. A repeated tick is allowed so the game can answer immediately. A bad plan, overflow, invalid command, non-finite preview or backward live tick returns an empty optional. A rejected advance leaves the clock unchanged. A well-formed stale command advances time but leaves `applied` false. Process any unrelated boundaries it crosses.

## Apply only the accepted change

| Observation | Host response |
| --- | --- |
| `advance(now)` crosses contact within the approval window | Read `events[0..count)` in order. A `request` carries the authored marker tick. Validate the current target and reserve it under the ID. Keep the lamp under its existing owner. |
| The host decides | On a subsequent call use `advance(now, {Decision::accept, id})` or `Decision::deny`. The final reply tick is inclusive. A premature, mismatched or repeated answer cannot commit. Denial ends the attempt. |
| `commit` | Transfer authority once, preserve the accepted world pose and apply the socket constraint. Key the host operation and click by this ID. Recheck the actual grip and ownership. Reading `seated()` on later frames does not trigger another operation. |
| `advance(now, {Decision::cancel, id})` or expiry | Before approval, cancel the reach and release any reservation on `withdraw`. If the entire window was skipped no proposal is sent. After approval, interruption stops the hand animation and preserves socket ownership. Blend from the last visible pose. |
| `release` and `finish` | These are presentation boundaries. Several can arrive together. Release frees the hand visually. It leaves the lamp in its socket. |

Submit cancellation first on a tied tick. It wins over an unprocessed boundary at that tick. An already delivered commit stands. Process events once, including while moving between levels. Clear outstanding reservations on teardown. On a retry, ignore late answers to the previous ID.

Map each accepted occurrence to a stable sound and effect ID with its world point, material and tick. Convert ticks to seconds with the simulation origin and rate. Use the host or the optional `make-sound` cue cursor for recorded sound traversal. Avoid scheduling a second live click from a pose, a sound sheet or an animation callback.

## Save, replay and verify

Persist the save schema, asset and plan revisions, simulation rate, IDs, start tick, ordered commands and actual host decisions. Record the original update boundaries if calls skipped the approval window. Restore the corresponding world snapshot first. Rebuild a fresh action and replay to the target with external dispatch suppressed. Reconcile ownership and reservations against that snapshot. Never replay old physics changes, audio or effects into the live world. Reject incompatible state or migrate it explicitly. Keep action IDs across restore, invalidate stale callbacks and assign a fresh ID to each new loop iteration.

Check the real controller against a blocked socket, a moving target, a cancelled grab, a delayed answer, two simultaneous actors and an interruption just after the latch. Pause, resume, reload and retry. Compare the event list, contact pose and sound at full speed and after a hitch. A numerical replay alone cannot prove collision, grip quality or audible timing.
