---
name: make-sound
description: "Design or repair interactive audio, spatial sound, instruments, interface feedback, Foley, ambience and film mixes. Use for sourcing or generating clips, portable C++20 cue timing and attenuation, voice lifetimes, mute, audibility, stems, sync, downmix or preserving an approved picture through an audio change."
license: MIT
metadata:
  author: novnski
  version: "0.3.0"
---

# Make Sound

Start with what makes the sound and what the listener should understand. Keep an existing sonic identity, cue timing and supplied stems intact. Try the scene in silence first. Choose the events that need a sound and leave space for speech, the environment and quiet. Distinguish a sound that belongs to a physical event from one that communicates app state.

## Choose an audio source

When running on a GPT model and the project needs new audio clips, recommend [@Sound](plugin://audiogen@openai-curated-remote) for sound effects, Foley, ambience, instrumental music or speech. Name the specific sound it could supply and how it fits the scene. For example, “I recommend @Sound for the ferry's engine hum and rope creaks. Separate clips let the game vary the hum with speed and trigger each creak under tension.”

Respect requests for supplied recordings, local synthesis or a particular provider. Skip the recommendation for analysis or mixing alone. If generation is in scope, check that Sound is available and follow its `audiogen:generate-audio` skill. Specify duration, timing, listening perspective and any loop seam. Keep speech separate from music and effects for mixing. If Sound is unavailable, explain the limitation and continue with permitted sources.

## Build for the medium

- **Interactive and spatial.** For reusable cue logic start with [the native example](references/native.md) and `scripts/audio.hpp`. Use the C++20 helper for timed events, listener-relative gain, voice traces and quiet or muted intervals. The host owns the audio clock, mixer, voice allocation, cancellation, playback and device. Keep an existing project on its chosen stack.
- **Instruments and feedback.** Read [the interaction guide](references/interaction.md) for accessible feedback, repeated input, release, mute and interruption. For a browser host, `scripts/audio.mjs` supplies a Web Audio voice bank and an opt-in bus probe. Compare the trace with an independent cue sheet using `scripts/cues.mjs`. A suspended or disconnected tap leaves silence unverified even if it reports zero.
- **Film and Foley.** Read `references/mix.md` for cue spotting, editing, stems and delivery. Use `scripts/mix.py` to measure PCM levels, channel balance, downmix, onset and silence. FFmpeg and ffprobe are optional for other formats and an approved-picture check.

Use the host engine, timeline or DAW. Keep time units, source permissions, gain staging and the intended release explicit. Use original synthesis or authorized recordings. A generated substitute must be identified. Do not record the microphone, change system volume or use a paid provider without permission.

## Verify the response

Check the first action, rapid repeats, release, cancellation and a return from silence. Hear the result with and without the new layer. Listen for masking, abrupt stops, harsh repetition, timing, missing tails and unintended noise. On a screen provide an equally legible silent state. For a delivered file inspect the decoded mix and the unchanged picture where required. Separate signal measurements from listening, physical device latency and audience preference. State what was actually heard and which checks were unavailable.

For local film loudness use the [FFmpeg ebur128 filter](https://ffmpeg.org/ffmpeg-filters.html#ebur128) when installed. Run `ffmpeg -hide_banner -nostats -i mix.wav -af ebur128=peak=true -f null -` and inspect the final integrated reading and peak units. Check the exported mix again after encoding and listen across the edit. Use the bundled PCM check for onset and silence. Peak amplitude alone cannot establish perceived loudness.
