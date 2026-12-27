# Interactive sound

Agree on the event and its owner. Use a separate ID per press, even when repeating a pitch. Schedule against the host audio clock and use the same event to change the visual state. Capture the input timestamp, voice scheduling, visual change, release and voice completion on a single reporting clock. Keep traces to IDs, event kinds, route states and numeric observations. See [the native guide](native.md) for portable cues, spatial gain and complete audio blocks.

## Wire a small instrument

Use the existing bus. In a new browser instrument, create or resume the context on an intentional user gesture. Insert the recorder only for a local test. The voice bank connects to a supplied bus without changing the destination. Customize the envelope, sound source and voice limit to the instrument.

```js
import { listenToBus, voiceBank } from "./scripts/audio.mjs";

// Inside the host's audio enable action
await context.resume();
const master = context.createGain();
master.gain.value = 0.5;
master.connect(context.destination);
const probe = listenToBus(master);
const instrument = voiceBank(master, { emit: probe.emit, gain: 0.06 });
function press(id, frequency) {
  probe.emit(id, "input");
  instrument.down(id, frequency);
  // Call probe.emit(id, "visual") from the actual visual update.
}
function release(id) { instrument.up(id); }
```

Track pointer IDs and keyboard codes independently. Prevent repeated keydown from retriggering an active voice unless that behavior is intentional. Handle pointer cancellation, lost capture, keyup, blur, hidden tabs and unmount. Release all active voices when ownership ends. A short fade can suppress clicks. Implement mute on the master bus, preserve the user's setting and stop voices that must not return. While audio is enabling, remember whether the original gesture has already ended.

For a test, call `instrument.releaseAll()`, wait for the intended tail, then save `probe.stop()` as JSON. Stop the recorder before disposing the bus. Keep probes short and stop even if the interaction fails. No recorder belongs in the shipped UI by default. Allow for release overlap when budgeting headroom. For an external engine adopt the same trace shape from host telemetry.

## Check an isolated cue

Save a JSON sheet derived from the intended behavior. This particular example expects the release to finish within 150 ms, a visual response near the attack and a quiet interval after playing. Times start when observation begins. Thresholds are linear amplitudes chosen for the test.

```json
{
  "maxGapMs": 30, "minPeak": 0.004, "maxPeak": 0.95,
  "cues": [{"id":"press-1","hz":440,"cents":4,"lagMs":100,"visualMs":65,"tailMs":150}],
  "quiet": [{"id":"after","fromMs":600,"toMs":720,"maxPeak":0.001}]
}
```

Run `node scripts/cues.mjs sheet.json trace.json` from this skill. Code 0 means the stated checks matched, 1 means a mismatch, and 2 means invalid or incomplete evidence. The independent trace contains `events` with `id`, `kind`, `t` and optional `hz`, and `levels` with `t` and `peak` or a suspended `state`. Times are milliseconds. Each cue uses its input event unless the sheet supplies `atMs`. Use `leadMs` for an intentional anticipation. Include `visualMs` for a measured visual event and `tailMs` for a voice that requires release and completion.

For an external trace, validate the tap before scoring. Keep every inactive timestamp and its state, omitting the peak as the bundled probe does. The verifier treats any numeric peak as live. A row like `{"t":610,"state":"suspended","peak":0}` can falsely pass a quiet check. An unconnected analyser can also return zeros while the context runs. Establish a known signal on the same route before and after the rest, record mute separately and report missing coverage as unverified. During a mute test confirm that a signal still reaches the mute control. Polling can miss short transients between samples.

Probe a quiet bus per cue or isolate the relevant voice. A mixed signal cannot prove which source produced it. The observed onset is approximate and includes analysis-window and polling uncertainty. A scheduled frequency alone does not establish perceived pitch. Analyser output can cancel during downmix. Inspect stereo channels and decoded output separately. For overlapping music, use per-stem captures and compare the full mix by ear.

## Reuse across platforms

In a product E2E test, log the control ID, visible state and signal through first use, repeated input, a partially completed action, cancellation, muted playback and the return path. Use each pictured control, including the two edges, then the keyboard equivalent. Compare pitch, gain or another parameter to independent expectations. A native audio graph can report the same events and sampled levels from its output tap. Document latency measured in the app separately from hardware or acoustic latency.

## Untimed notes

For existing per-action recordings without an event clock, run the same command with `"mode":"signals"` in the sheet, a positive `minPeak` and a `cues` array of unique `id` and expected `hz` pairs. Each observed entry in the trace's `signals` array supplies the same `id`, a `tones` array of measured or instrumented oscillator frequencies, a numeric `peak` and a Boolean `pressed`. Compare repeated notes as separate actions with separate IDs. This mode checks only presence of a matching frequency, signal range and visible state. Record whether frequencies came from scheduling or waveform analysis. Timing, tails and release remain unverified.
