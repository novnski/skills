# Spot, mix and deliver

Watch the approved cut before choosing sounds. Mark first motion, contact, release, quiet and transitions. Identify the event a listener should follow when several things happen at once. Use the project frame rate and edit time base. For variable frame rate use presentation timestamps. Carry source offsets through nested edits.

For each cue record source and rights, stem, intended contact time, allowed lead or lag, end or decay, and the reason for silence nearby. Build physical cues from the exciting action, the material's response and the space. Change one layer at a time. A click need not become a full impact. Keep speech intelligible, shape the tail around the following cut and check the loop at real speed.

Retain editable stems, bus levels and an untouched picture master. Check mono, left and right, a quiet listening level and the actual delivery environment where possible. Measure final loudness and true peak with the host's calibrated meter against the requested platform. A sample peak or RMS value is a different measurement.

## Offline evidence

For uncompressed integer PCM WAV use `python3 scripts/mix.py mix.wav --sheet mix.json`. Python 3.9+ needs only the standard library for ordinary PCM. For other formats or channel layout metadata use `python3 scripts/mix.py delivery.mov --ffmpeg --sheet mix.json --picture approved.mov` with FFmpeg and ffprobe available. The optional picture comparison checks compressed video packets and presentation timestamps in order. A remux that changes packetization or a deliberate re-encode may differ. Review decoded frames if bitstream identity was not required.

```json
{
  "rate":48000, "channels":2, "maxPeak":0.96, "minFoldRatio":0.25,
  "windows":[
    {"id":"contact","kind":"cue","fromMs":940,"toMs":1100,"atMs":1000,"toleranceMs":24,"threshold":0.02},
    {"id":"rest","kind":"quiet","fromMs":1500,"toMs":1700,"threshold":0.001}
  ]
}
```

Set these values from the project. Windows include the start and exclude the end. Time zero is the first decoded audio sample. Correct for any offset from the picture timeline before comparing. Start a cue window in known silence on the relevant stem. The first sample reaching the threshold is the observed onset. Existing music can mask it. Inspect the waveform when the result is ambiguous.

Add `--loudness` for the FFmpeg EBU R128 scanner. The sheet can set `minLUFS`, `maxLUFS` or `maxTruePeakDb` from the requested delivery spec. Without the scanner those checks stay unverified. Very short or silent material may fall below the measurement gate. Inspect the result and listen to the tail. Use `maxFullScaleSamples` to flag samples at either integer rail on the native PCM path, or at and beyond ±1 on the decoded float path. Reaching a rail is a warning sign and cannot establish audible distortion on its own.

The JSON reports per-channel peaks, RMS, samples reaching digital full scale, and the RMS of an equal-weight mono fold. The optional `minFoldRatio` compares that fold with the loudest channel RMS. This helps investigate antiphase audio. It does not replace a format-specific downmix. Add `minRms` for required signal or `layout` for an expected ffprobe layout. Without a sheet the tool reports measurements only. Inspect the decoded file for glitches and accidental edits even when every supplied check passes. Exit codes are 0 for completed measurements, 1 for a mismatch and 2 for incomplete evidence.
