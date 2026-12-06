"use strict";
(() => {
  // Fractional-delay string with a comb-shaped initial displacement, a dispersive
  // allpass, pickup position, damped body modes and a short stereo room.
  const rate = 48000;
  function note(midi, force, pan, seed, muted = false) {
    const f = 440 * 2 ** ((midi - 69) / 12);
    const seconds = muted ? 0.19 : 3.0,
      count = Math.ceil(rate * seconds);
    const samples = new Float32Array(count),
      cycle = rate / f;
    const len = Math.ceil(cycle) + 4,
      ring = new Float64Array(len);
    let noise = 0,
      random = seed | 0 || 1;
    function white() {
      random ^= random << 13;
      random ^= random >>> 17;
      random ^= random << 5;
      return (random >>> 0) / 2147483648 - 1;
    }
    const pick = 0.18 + 0.12 * force;
    for (let i = 0; i < len; i++) {
      const p = i / (len - 1),
        pluck = p < pick ? p / pick : (1 - p) / (1 - pick);
      noise = 0.61 * noise + 0.39 * white();
      ring[i] = (pluck - 0.5) * 1.5 + 0.22 * noise * force;
    }
    let end = 0,
      prev = 0,
      apx = 0,
      apy = 0,
      lo = 0,
      hp = 0;
    const damp = muted ? 0.977 : 0.9952 - force * 0.0008;
    for (let i = 0; i < count; i++) {
      const t = i / rate,
        delay = cycle / (1 + 0.012 * force * Math.exp(-t * 15)) - 0.83;
      let read = end - delay;
      if (read < 0) read += len;
      const j = Math.floor(read),
        fract = read - j;
      const val = ring[j] + (ring[(j + 1) % len] - ring[j]) * fract;
      const filtered = 0.6 * val + 0.4 * prev;
      prev = val;
      const dispersed = 0.57 * filtered + apx - 0.57 * apy;
      apx = filtered;
      apy = dispersed;
      ring[end] = dispersed * damp;
      end = (end + 1) % len;
      const attack = 1 - Math.exp(-t * (muted ? 580 : 800));
      const envelope = Math.exp(-t * (muted ? 27 : 1.95));
      const touch = 0.034 * white() * Math.exp(-t * 92);
      const body =
        0.13 * Math.sin(2 * Math.PI * f * t) * Math.exp(-t * 1.6) +
        0.05 * Math.sin(2 * Math.PI * f * 2.006 * t) * Math.exp(-t * 5.3) +
        0.043 * Math.sin(2 * Math.PI * 174 * t) * Math.exp(-t * 15);
      lo += 0.48 * (val - lo);
      hp += 0.002 * (lo - hp);
      samples[i] =
        ((lo - hp) * 0.79 + body + touch) *
        envelope *
        attack *
        (muted ? 0.15 : 0.76) *
        force *
        Math.min(1, (count - i) / 960);
    }
    const left = new Float32Array(count),
      right = new Float32Array(count);
    const gl = Math.sqrt((1 - pan) * 0.5),
      gr = Math.sqrt((1 + pan) * 0.5);
    for (let i = 0; i < count; i++) {
      const v = samples[i];
      left[i] =
        gl * v +
        (i >= 1079 ? 0.082 * samples[i - 1079] : 0) +
        (i >= 3177 ? 0.045 * samples[i - 3177] : 0);
      right[i] =
        gr * v +
        (i >= 1517 ? 0.091 * samples[i - 1517] : 0) +
        (i >= 4013 ? 0.037 * samples[i - 4013] : 0);
    }
    return [left, right];
  }
  let context = null,
    master = null;
  const sources = new Set();
  function unlock() {
    if (!context) {
      context = new AudioContext({ latencyHint: "interactive" });
      master = context.createDynamicsCompressor();
      master.threshold.value = -5;
      master.knee.value = 5;
      master.ratio.value = 12;
      master.attack.value = 0.002;
      master.release.value = 0.09;
      master.connect(context.destination);
    }
    if (context.state !== "running") context.resume().catch(() => {});
  }
  function play(channels, when = context.currentTime) {
    const buffer = context.createBuffer(2, channels[0].length, rate);
    channels.forEach((a, i) => buffer.copyToChannel(a, i));
    const node = context.createBufferSource();
    node.buffer = buffer;
    node.connect(master);
    node.start(when);
    sources.add(node);
    node.onended = () => {
      sources.delete(node);
      node.disconnect();
    };
    if (sources.size > 22) {
      const oldest = sources.values().next().value;
      sources.delete(oldest);
      oldest.stop();
    }
  }
  const pan = (x) => Silver.clamp(x * 0.19, -0.78, 0.78);
  const pitch = (h) => 440 * 2 ** ((Silver.tune(h.lane, h.x) - 69) / 12);
  const touches = new Map();
  const ratios = [1, 2.003, 4.012],
    gains = [0.57, 0.28, 0.15];
  function load(h) {
    const tension = Math.min(1, Math.abs(h.bend) / 2.04);
    return {
      hz: pitch(h) * (1 + 0.53 * tension * tension + 0.045 * tension),
      level: (0.023 * tension + 0.154 * tension * tension) * h.force,
    };
  }
  function touch(h) {
    play(note(Silver.tune(h.lane, h.x), h.force, pan(h.x), h.seed, true));
    const bus = context.createGain(),
      panner = context.createStereoPanner();
    bus.gain.value = 0;
    panner.pan.value = pan(h.x);
    bus.connect(panner);
    panner.connect(master);
    const oscillators = ratios.map((ratio, i) => {
      const osc = context.createOscillator(),
        harmonic = context.createGain();
      osc.frequency.value = pitch(h) * ratio;
      harmonic.gain.value = gains[i];
      osc.connect(harmonic);
      harmonic.connect(bus);
      osc.start();
      return osc;
    });
    touches.set(h.seed, { bus, panner, oscillators });
  }
  function tension(h) {
    const v = touches.get(h.seed);
    if (!v) return;
    const t = context.currentTime,
      d = load(h);
    v.bus.gain.setTargetAtTime(d.level, t, 0.009);
    v.panner.pan.setTargetAtTime(pan(h.x), t, 0.012);
    v.oscillators.forEach((osc, i) =>
      osc.frequency.setTargetAtTime(d.hz * ratios[i], t, 0.009),
    );
  }
  function muteTouch(h) {
    const v = touches.get(h.seed);
    if (!v) return;
    touches.delete(h.seed);
    const t = context.currentTime;
    v.bus.gain.cancelScheduledValues(t);
    v.bus.gain.setTargetAtTime(0, t, 0.0035);
    v.oscillators.forEach((osc) => osc.stop(t + 0.026));
    v.oscillators[0].onended = () => {
      v.bus.disconnect();
      v.panner.disconnect();
    };
  }
  // The tear and both returning menisci have their own sound on the bass
  // string. The time of each drop striking its bank is shared with the picture.
  function releaseSound(h) {
    const [l, r] = note(Silver.tune(h.lane, h.x), h.strength, pan(h.x), h.seed);
    if (h.power < 0.009) return [l, r];
    const freq = pitch(h),
      tau = 2 * Math.PI;
    let random = h.seed || 29;
    function pulse(start, amp, location, kind, j = 0) {
      const begin = Math.round(start * rate),
        p = pan(location),
        gl = Math.sqrt((1 - p) / 2),
        gr = Math.sqrt((1 + p) / 2);
      const size = Math.round(rate * (kind === "drop" ? 0.48 : 0.75));
      const base = kind === "drop" ? freq * (2.01 + 0.66 * j) : freq;
      for (let i = 0; i < size; i++) {
        const t = i / rate,
          decay = Math.exp(
            -t * (kind === "tear" ? 9 : kind === "drop" ? 13 : 5.8),
          );
        const phase =
          tau *
          base *
          (t + (kind === "tear" ? 0.021 : 0.004) * (1 - Math.exp(-t * 39)));
        const attack = 1 - Math.exp(-t * 840);
        const high =
          Math.sin(
            phase * 2.77 + 0.85 * Math.sin(phase * 0.94) * Math.exp(-t * 16),
          ) *
            0.17 +
          Math.sin(phase * 5.402) * 0.09 * Math.exp(-t * 8) +
          Math.sin(phase * 8.12) * 0.042 * Math.exp(-t * 19);
        random ^= random << 13;
        random ^= random >>> 17;
        random ^= random << 5;
        const click =
          0.18 * ((random >>> 0) / 2147483648 - 1) * Math.exp(-t * 230);
        const v =
          amp *
          attack *
          decay *
          (0.68 * Math.sin(phase) +
            0.22 * Math.sin(phase * 1.502) * Math.exp(-t * 5) +
            high +
            click);
        l[begin + i] += v * gl;
        r[begin + i] += v * gr;
      }
    }
    pulse(0, 0.47 * h.power, h.x, "tear");
    pulse(Silver.farArrival(h), 0.21 * h.power, -3 * h.side, "bank");
    pulse(h.flight, 0.48 * h.power, 3 * h.side, "bank");
    for (let j = 1; j < Silver.beadCount(h); j++)
      pulse(
        Silver.arrival(h, j),
        (0.21 * h.power) / (1 + 0.62 * j),
        3.15 * h.side,
        "drop",
        j,
      );
    for (let j = 0; j < Silver.tipCount(h); j++)
      pulse(
        h.flight + Silver.tipLift(j) + Silver.tipFlight(h, j),
        (0.113 * h.power) / (1 + j * 0.34),
        3 * h.side,
        "drop",
        j + 1,
      );
    return [l, r];
  }
  function release(h) {
    muteTouch(h);
    play(releaseSound(h));
  }
  function quiet() {
    for (const seed of touches.keys()) muteTouch({ seed });
    for (const node of sources) node.stop();
    sources.clear();
  }
  function scoreAudio() {
    const count = 10 * rate,
      stereo = [new Float32Array(count), new Float32Array(count)];
    function mix(at, channels) {
      const offset = Math.round(at * rate);
      channels.forEach((a, c) => {
        for (let i = 0; i < Math.min(a.length, count - offset); i++)
          stereo[c][offset + i] += a[i];
      });
    }
    for (const e of Silver.score) {
      const touch = Silver.finger(e, e.down);
      mix(
        e.down,
        note(Silver.tune(e.lane, touch.x), e.force, pan(touch.x), e.seed, true),
      );
      const start = Math.round(rate * e.down),
        end = Math.round(rate * e.up),
        phase = [0, 0, 0];
      let hz = pitch(touch),
        level = 0,
        goal = load(touch),
        p = pan(touch.x);
      for (let i = start; i < end + 960; i++) {
        if ((i - start) % 48 === 0) {
          const h = Silver.finger(e, i / rate);
          goal = load(h);
          p = pan(h.x);
        }
        hz += (goal.hz - hz) * 0.00231;
        level +=
          ((i < end ? goal.level : 0) - level) * (i < end ? 0.00231 : 0.00594);
        let v = 0;
        for (let k = 0; k < 3; k++) {
          phase[k] += (2 * Math.PI * hz * ratios[k]) / rate;
          v += Math.sin(phase[k]) * gains[k];
        }
        stereo[0][i] += level * v * Math.sqrt((1 - p) / 2);
        stereo[1][i] += level * v * Math.sqrt((1 + p) / 2);
      }
      mix(e.up, releaseSound(e.hit));
    }
    const pcm = new Int16Array(2 * count);
    for (let i = 0; i < count; i++)
      for (let c = 0; c < 2; c++) {
        const fade = Math.min(1, (count - 1 - i) / (rate * 0.16));
        pcm[2 * i + c] = Math.round(
          32767 * (0.96 * Math.tanh(stereo[c][i] * 1.71)) * fade,
        );
      }
    return pcm;
  }
  let backing = null,
    takeSource = null;
  function stopTake() {
    if (takeSource) {
      takeSource.stop();
      takeSource.disconnect();
      takeSource = null;
    }
  }
  function playTake() {
    stopTake();
    if (!backing) {
      const pcm = scoreAudio();
      backing = context.createBuffer(2, pcm.length / 2, rate);
      for (let c = 0; c < 2; c++) {
        const plane = backing.getChannelData(c);
        for (let i = 0; i < plane.length; i++)
          plane[i] = pcm[2 * i + c] / 32768;
      }
    }
    takeSource = context.createBufferSource();
    takeSource.buffer = backing;
    takeSource.connect(context.destination);
    const when = context.currentTime + 0.045;
    takeSource.start(when);
    return when;
  }
  Object.assign(Silver, {
    audio: {
      unlock,
      touch,
      tension,
      muteTouch,
      release,
      quiet,
      scoreAudio,
      playTake,
      stopTake,
      clock: () => context.currentTime,
      state: () => context?.state ?? "locked",
    },
  });
})();
