# A portable cue track

Use [audio.hpp](../scripts/audio.hpp) for an ordered score, a mono source in a room or a replay of host observations. It uses the C++20 standard library. It opens no device and allocates no voices. Keep input, asset decoding, scene queries, audio routing, scheduling and cleanup in the host.

## Try a hit and its repeat

Run this shell example from the skill folder with a C++20 compiler. It prints `2 cues, second at 0.125 s, distance 5.0 m, gain 0.20`. The values describe the requested mix only.

```sh
out=$(mktemp -d)
c++ -std=c++20 -Wall -Wextra -Wpedantic -I . -x c++ -o "$out/cue-demo" - <<'CPP'
#include "scripts/audio.hpp"
#include <cstdio>

int main() {
    namespace audio = creative::audio;
    const auto sheet = audio::Sheet::make({{41, 0}, {42, .125}});
    audio::Cursor player;
    if (!sheet) return 1;
    const auto hits = sheet->advance(player, .150);
    const auto mix = audio::spatial({3, 1, -4}, {0, 1, 0}, {1, 0, 0}, 1);
    if (!hits || hits->size() != 2 || !mix) return 2;
    std::printf("%zu cues, second at %.3f s, distance %.1f m, gain %.2f\n",
                hits->size(), hits->back().at_s, mix->distance_m, mix->gain);
}
CPP
"$out/cue-demo"
```

## Assign each sound once

- Build a `Sheet` outside the audio thread. It owns a copy or moved vector of `Cue{id, at_s}` values. Use unique 64-bit unsigned occurrence IDs and finite, nonnegative times in seconds, earliest first. Keep the desired order for simultaneous events. Invalid input returns an empty optional. Bind each ID to its clip, bus and material in the host.
- Give each player a `Cursor` per sheet. `advance` borrows a span from the sheet. Keep that sheet alive and unchanged. The first interval is `[0, now]`, then `(previous, now]`. Repeated time returns a valid empty span. Invalid or backward time leaves the cursor unchanged. Consume every crossed event, even on a slow render frame.
- For scheduled playback, advance to the end of the host's scheduling window. Map each authored time to the audio clock using a shared origin and playback rate. Keep the original offsets when several cues arrive together. Rebase after a pause or clock discontinuity. Track queued handles so a canceled action, stolen voice or scene change can suppress a delayed attack and release any current voice.
- On seek, invalidate old handles and callbacks, reset the cursor, replay through the target with output suppressed and restore any sustained state. Decide whether to audition a hit exactly at the destination. For loops, finish the old interval, start a new iteration at zero and give a boundary hit to just one side. Scope live IDs to player and iteration so an old completion cannot stop a new voice.
- For live contacts, use the authoritative resolved contact once. A moving platform can move the listener without causing a step. Preserve the actor, tick and event index under a stable ID. If the offset is measured from the tick start, use `tick * tick_seconds + offset_s`. Pass the same occurrence, material and world point to picture and sound. A recorded sheet can replay it later. Avoid a second trigger from the rendered pose.

## Place the listener

Use right-handed metres with +Y up and a neutral listener facing −Z. Convert source and listener positions together, and pass the listener's rotated right vector. Bind imported emitters by source index within the asset, using names only when unique. Sample the pose at the event time for a hit and follow moving sources for loops. The host decides whether the listener follows a character or camera.

`spatial(source_m, head_m, right, reference_m)` rejects nonfinite geometry, a zero right vector or a nonpositive reference distance. Gain stays at one inside that distance and falls as reference divided by distance outside it. Pan is the direction's projection onto normalized listener right, from −1 to +1. A coincident source is centered. The equal-power `left` and `right` amplitude multipliers include distance gain. Apply them once to a mono source or let the host spatializer handle the entire placement. A stereo pan cannot distinguish front from back. Check occlusion, reflections, orientation and room changes in the host.

For a new native adapter, start with a Godot C++ GDExtension and keep its nodes and voices on the engine side. A browser adapter can pass the same values through Wasm and TypeScript to Web Audio, with Three.js or WebGPU providing scene data where relevant. Preserve 64-bit identity across a JavaScript boundary, for example with an explicit handle map. Test each target and its teardown before reporting support.

## Read the evidence

Use an independent cue sheet and a continuous capture on one reporting clock. Keep route transitions, muted state, underruns and capture gaps visible. Convert milliseconds to seconds at the boundary. Preserve sample frame indices for block coverage.

**Gated voices.** Call `review_voice(Gate{cue, release_s, slack_s, tail_s}, events, through_s)` with ordered `Event{id, edge, at_s}` records through the inclusive capture end. Use the expected release or cancellation time for `release_s`. Both `on` and `off` may lag their expected times by up to `slack_s`. `end` must follow the observed `off` within `tail_s`. Other IDs may overlap. Review each gate and reconcile unexpected IDs separately. For a queued attack canceled before playback, check that its ID never starts, including after resume. Use a separate onset and decay check for one-shots.

- `complete` verifies the three host events for that ID. Confirm the actual signal separately.
- `incomplete` means recording stopped before a missing event's deadline. `mismatch` includes a missed deadline, early transition, duplicate or wrong order. `invalid` flags bad timing data. With known capture loss leave the result unverified.

**Silence and mute.** Choose `RestPlan{first_frame, rest_frame, resume_frame, past_frame, ceiling, reference_floor}`. These four boundaries define three consecutive half-open windows for signal, rest and return. Choose linear amplitude limits from the intended mix, with the reference floor above the quiet ceiling.

Pass `review_rest` contiguous `Block{first_frame, past_frame, route, peak, dry_peak}` records spanning exactly those windows. Split blocks at each boundary before taking maxima. Use the largest absolute sample across all channels after the fader for `peak`. For mute, also capture the signal immediately before the mute control in `dry_peak`. Record observed route state separately from the peaks.

| Result | Interpretation |
| --- | --- |
| `quiet` | Open route below or at the ceiling, with signal on both sides. |
| `muted` | Muted route below or at the ceiling, with signal on both sides and a measured input during mute. |
| `signal`, `mute_leak` | The middle window exceeds the ceiling on an open or muted route respectively. |
| `offline` | A disconnected or suspended route invalidates a zero reading. |
| `no_reference` | A required reference signal is absent or too weak. A dead path is possible. |
| `unverified` | Coverage, route consistency, values or window boundaries are unsuitable. |

This checks only the monitored samples and reported state. A tap silently dropping out just for the rest can still fool it. Keep a route-health trace and check the actual return. Do not infer physical latency, listener comfort or successful playback from numbers. For sampled browser probes see [interactive sound](interaction.md). For a delivered file see [spot, mix and deliver](mix.md).
