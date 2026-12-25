---
name: make-sound
description: "Design or repair interactive audio, instruments, interface sounds, Foley, ambience and film mixes. Use for cue timing, audibility, voice lifetimes, mute, stems, sync, downmix or preserving an approved picture through an audio change."
license: MIT
metadata:
  author: novnski
  version: "0.1.0"
---

# Make Sound

Start with what makes the sound and what the listener should understand. Keep an existing sonic identity, cue timing and supplied stems intact. Try the scene in silence first. Choose the events that need a sound and leave space for speech, the environment and quiet. Distinguish a sound that belongs to a physical event from one that communicates app state.

## Build for the medium

- **Interactive.** Read `references/interaction.md` for instruments, voice lifetimes, accessible feedback, mute and interrupted input. Copy the relevant parts of `scripts/audio.mjs` for a Web Audio voice bank and an opt-in bus recorder. Review the resulting trace against an independent cue sheet with `scripts/cues.mjs`.
- **Film and Foley.** Read `references/mix.md` for cue spotting, editing, stems and delivery. Use `scripts/mix.py` to measure PCM levels, channel balance, downmix, onset and silence. FFmpeg and ffprobe are optional for other formats and an approved-picture check.

Use the host engine, timeline or DAW. Keep time units, source permissions, gain staging and the intended release explicit. Use original synthesis or authorized recordings. A generated substitute must be identified. Do not record the microphone, change system volume or use a paid provider without permission.

## Verify the response

Check the first action, rapid repeats, release, cancellation and a return from silence. Hear the result with and without the new layer. Listen for masking, abrupt stops, harsh repetition, timing, missing tails and unintended noise. On a screen provide an equally legible silent state. For a delivered file inspect the decoded mix and the unchanged picture where required. Separate signal measurements from listening, physical device latency and audience preference. State what was actually heard and which checks were unavailable.
