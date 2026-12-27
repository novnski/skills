# Measure a held point on a rigid receiver

Use the **same physical contact point** throughout a stable interval. A heel rolling onto a toe needs two intervals. For sliding or soft contacts, use the intended time-varying trajectory or a surface test. A fixed socket is inappropriate for changing contact geometry.

Place one marker at the actual pad or sole. Drive it with the deforming part or a verified attachment. Place an independent target at the intended seat on the prop or support. Point its local +Z along the outward normal. Set scene units. Sample after animation and IK. Do not parent both markers to the same controller just to force zero error. Check neighboring frames before and after the hold, including approach and release.

## Blender or Angelo

On a saved copy, prepare a small JSON plan. The numbers here illustrate a rigid test with a 3 mm slip budget, 5 mm seating budget and 2 mm gap budget. Set the actual budgets from physical clearances and camera scale before measuring.

```json
{"windows":[
  {"id":"index-pad","marker":"Pad","target":"Seat","start":4,"end":10,
   "maxSlipM":0.003,"maxOffsetM":0.005,"maxGapM":0.002}
]}
```

Set `DCC` to the Blender or Angelo application binary that accepts background arguments. The `angelo` typed client has a separate command interface.

```sh
"$DCC" -b --factory-startup --disable-autoexec --python-exit-code 2 grip.blend --python scripts/contact_track.py -- plan.json observations.json
```

The helper measures both evaluated origins in world space, projecting their difference onto the target's normalized X, Y and Z axes. Rotating or translating the receiver carries the measurement frame with it. Axes must remain orthogonal with positive handedness. Use a separate rigid marker frame for a scaled or mirrored mesh. Each row contains the inclusive integer frame, u, v and signed gap in metres.

- **Offset** is the planar distance to the intended seat. A steady but misplaced grip can fail this test.
- **Slip** is the greatest planar displacement from the first seat sample. A bad middle frame can fail even when the endpoints match.
- **Gap** is the signed normal distance with largest magnitude. Positive means separation. Negative means passage through the target plane, subject to the chosen normal. It does not prove whole-mesh intersection.

Use a new destination. Check exit 0 and the fresh passing report together. An over-budget run writes the failed report and exits nonzero. Missing markers, unsupported transforms or invalid data cannot establish a result. The tool restores the frame and does not save the scene. Verify scale, active constraints and bindings separately, especially when auto-run scripts are disabled.

For gameplay use the support after the simulation step and the rendered character separately. Compare the same frame in both. A displayed pose can lag the simulation. Check world position, facing and velocity at the frame of any ownership transfer. Measure live responsiveness from input independently of an offline contact analysis.

## Rigid handoff and contact replay in C++20

Use `scripts/contacts.hpp` with a C++20 compiler and the standard library. It reads values and caller-owned samples. It never loads a scene, advances time or moves a body. Use right-handed metres, +Y up and seconds. A `Frame` contains an origin and the three unit **columns** of a rotation. The seat's local +Z is its outward normal, even when the world points up along +Y. Resolve hierarchy and unit conversion once in the host. Choose an independent rigid seat for a scaled or mirrored mesh. The helper rejects reflection, shear, non-unit axes and non-finite data.

1. At pickup, save `relative_to(hand, prop)` from the two world frames. During a rigid hold, `compose(hand, local)` gives the prop's world frame. For a hand change, evaluate the outgoing hold at the transfer tick, then take the incoming hand's offset against that same prop pose. Compare position and all three axes immediately before switching writers. When the host requires a local transform, convert the result relative to the actual parent once.
2. At release, `point_velocity(hand, pointM, handMps, angularRadps)` adds the angular contribution at the chosen world point to the hand origin's velocity. Supply world vectors in m/s and rad/s. Choose the body's centre of mass for a velocity measured there. The host decides whether to apply that candidate and how to resolve collision. Discard the hold on cancellation or respawn. A moving grip within the hand also needs its relative velocity.
3. Call `observe(tick, seat, markerM)` with an independently measured world point after pose evaluation. Keep one series per contact and per instance. A sample's `localM` holds u, v and signed gap in metres. For fixed tick interval Δt, sample the rig at `startSeconds + (tick - first) * Δt`. A DCC frame and a game tick correspond only when their time bases and origins agree.
4. Call `measure(window, samples)` for at least two consecutive observations including both endpoints. Each peak retains its first worst tick and pass flag. A missing optional result means **unverified**. Stop the affected transfer or measurement and report the bad frame. A populated report can fail its budgets. A route trace that checks only slip and gap cannot establish seating.

Run this example from the installed skill directory with a POSIX shell. The seat moves 10 cm and the pad follows it exactly, 6 mm to one side. The program succeeds when the 5 mm offset limit catches the error and the slip and gap checks pass.

```sh
out=$(mktemp -d) || exit 1
c++ -std=c++20 -I scripts -x c++ -o "$out/seat" - <<'CPP' && "$out/seat"
#include "contacts.hpp"
#include <array>
#include <cstdio>
int main() {
    namespace c = creative::contacts;
    const auto first = c::observe(4, c::Frame{}, {.006, 0, 0});
    const auto last = c::observe(5, c::Frame{{.1, 0, 0}}, {.106, 0, 0});
    if (!first || !last) return 2;
    const std::array rows{*first, *last};
    const auto r = c::measure({4, 5, .003, .005, .002}, rows);
    if (!r) return 2;
    std::printf("offset %.1f mm, slip %.1f mm\n", r->offset.metres * 1000, r->slip.metres * 1000);
    return r->offset.pass || !r->slip.pass || !r->gap.pass;
}
CPP
```

For a live rig, retain the original samples beside the report. Repeat with a rotating receiver, a bad middle frame and an early release. Reopen the target and inspect actual skin contact from the delivery camera and a side view.
