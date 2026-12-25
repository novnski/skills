// Browser adapters. Nothing starts on import. Supply the context and the mix bus.
// Measure after master gain, before destination. No microphone or system volume access.
export function listenToBus(bus, { intervalMs = 12, fftSize = 512 } = {}) {
  if (!Number.isFinite(intervalMs) || intervalMs < 1 || !Number.isInteger(fftSize) ||
      fftSize < 32 || fftSize > 32768 || (fftSize & (fftSize - 1))) {
    throw RangeError("Invalid sampling interval or analyser size");
  }
  const ctx = bus.context, start = performance.now();
  const now = () => performance.now() - start;
  const trace = { intervalMs, sampleRate: ctx.sampleRate, fftSize, events: [], levels: [] };
  const meter = ctx.createAnalyser();
  meter.fftSize = fftSize;
  const samples = new Float32Array(fftSize);
  bus.connect(meter);
  let stopped = false;
  function sample() {
    const t = now();
    if (ctx.state !== "running") {
      trace.levels.push({ t, state: ctx.state });
      return;
    }
    meter.getFloatTimeDomainData(samples);
    let peak = 0, sum = 0;
    for (const x of samples) {
      peak = Math.max(peak, Math.abs(x));
      sum += x * x;
    }
    trace.levels.push({ t, peak, rms: Math.sqrt(sum / samples.length) });
  }
  sample();
  const timer = setInterval(sample, intervalMs);
  return {
    emit(id, kind, hz) {
      if (stopped) return;
      trace.events.push({ id, kind, t: now(), ...(hz === undefined ? {} : { hz }) });
    },
    stop() {
      if (!stopped) {
        clearInterval(timer);
        sample();
        bus.disconnect(meter);
        stopped = true;
      }
      return trace;
    }
  };
}

// A small replaceable instrument. Call from a user-initiated action after context.resume().
// Each press has its own ID. Independent releases avoid cutting off a repeated pitch.
export function voiceBank(bus, {
  emit = () => {}, waveform = "sine", attack = .008, release = .055, voices = 8, gain = .1
} = {}) {
  if (!Number.isInteger(voices) || voices < 1 || ![attack, release, gain].every(
    n => Number.isFinite(n) && n > 0) || !["sine","triangle","sawtooth","square"].includes(waveform)) {
    throw RangeError("Invalid voice settings");
  }
  const ctx = bus.context;
  const active = new Map(), sounding = new Set();
  let closed = false;
  function up(id) {
    const note = active.get(id);
    if (!note) return;
    active.delete(id);
    const t = ctx.currentTime, envelope = note.amp.gain;
    const value = gain * Math.min(1, Math.max(0, (t - note.start) / attack));
    envelope.cancelScheduledValues(t);
    envelope.setValueAtTime(value, t);
    envelope.linearRampToValueAtTime(0, t + release);
    note.osc.stop(t + release);
    emit(id, "off");
  }
  function down(id, hz) {
    if (closed || ctx.state !== "running") throw Error("A live, resumed context is required");
    if (typeof id !== "string" || !id.trim() || sounding.has(id)) throw Error("Use a fresh voice ID for each attack");
    if (!Number.isFinite(hz) || hz <= 0 || hz >= ctx.sampleRate / 2) throw RangeError("Invalid pitch");
    if (active.size >= voices) up(active.keys().next().value);
    const osc = ctx.createOscillator(), amp = ctx.createGain(), t = ctx.currentTime;
    osc.type = waveform;
    osc.frequency.setValueAtTime(hz, t);
    amp.gain.setValueAtTime(0, t);
    amp.gain.linearRampToValueAtTime(gain, t + attack);
    osc.connect(amp).connect(bus);
    active.set(id, { osc, amp, start: t });
    sounding.add(id);
    osc.onended = () => {
      osc.disconnect();
      amp.disconnect();
      sounding.delete(id);
      active.delete(id);
      emit(id, "end");
    };
    osc.start(t);
    emit(id, "on", hz);
  }
  function releaseAll() {
    for (const id of active.keys()) up(id);
  }
  return { down, up, releaseAll, dispose() { releaseAll(); closed = true; } };
}
