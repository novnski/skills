"""Original deterministic score and foley for the twelve-second gesture recording."""

import wave

import numpy as np
from scipy.signal import butter, sosfilt

rate = 48000
n = 12 * rate
t = np.arange(n) / rate
rng = np.random.default_rng(2046)
mix = np.zeros((n, 2))


def band(x, lo, hi):
    y = sosfilt(butter(2, [lo, hi], btype="bandpass", fs=rate, output="sos"), x)
    return y / (np.std(y) + 1e-8)


def add(y, start, pan):
    i = round(start * rate)
    k = min(len(y), n - i)
    if k <= 0:
        return
    a = (np.clip(pan, -1, 1) + 1) * np.pi / 4
    mix[i : i + k, 0] += y[:k] * np.cos(a)
    mix[i : i + k, 1] += y[:k] * np.sin(a)


for side in [-1, 1]:
    slow = band(rng.normal(size=n), 48, 190)
    add(slow * (0.025 + 0.02 * np.sin(t * 1.2 + side)), 0, side)
    add(
        0.016 * band(rng.normal(size=n), 650, 3100) * np.sin(0.8 * t + side) ** 4,
        0,
        side,
    )
for i, f in enumerate([36.71, 55, 73.42, 110.2, 146.83, 220.3]):
    add(
        (0.068 / (1 + i * 0.5))
        * np.sin(2 * np.pi * f * t + 0.32 * np.sin(0.7 * t + i))
        * (0.72 + 0.28 * np.cos(0.92 * t + i)),
        0,
        np.sin(i) * 0.67,
    )


def glint(start, amp, pan, freq, length):
    x = np.arange(round(length * rate)) / rate
    env = np.minimum(x / 0.0018, 1) * np.exp(-x * 6 / length)
    y = sum(
        np.sin(2 * np.pi * x * freq * m + np.sin(x * 32) * 0.08) / (1 + k * 1.4)
        for k, m in enumerate([1, 1.413, 2.67, 3.93])
    )
    add(amp * y * env, start, pan)


for i in range(92):
    s = rng.uniform(0.65, 4.2)
    glint(
        s,
        rng.uniform(0.002, 0.018),
        s / 2.3 - 1,
        rng.uniform(1000, 3500),
        rng.uniform(0.03, 0.28),
    )
for j, start in enumerate([4.25, 8.16]):
    x = np.arange(round(3.5 * rate)) / rate
    for side in [-1, 1]:
        air = band(rng.normal(size=len(x)), 170, 3400)
        add(air * 0.042 * np.exp(-(((x - 0.65) / 0.3) ** 2)), start - 0.74, side)
        add(air * 0.085 * (1 - np.exp(-x * 48)) * np.exp(-x * 2.6), start + 0.03, side)
        add(
            band(rng.normal(size=len(x)), 55, 260) * 0.18 * np.exp(-x * 4.3),
            start + 0.08,
            side,
        )
        add(
            band(rng.normal(size=len(x)), 950, 6800)
            * 0.045
            * np.exp(-(((x - 1.66) / 0.39) ** 2)),
            start,
            side,
        )
    phase = 2 * np.pi * ((39 + 4 * j) * x + 95 * (1 - np.exp(-x * 14)) / 14)
    if j:
        phase = 2 * np.pi * (48 * x + 23 * x * x + 7 * np.sin(3 * x))
    add(
        (0.27 if j else 0.49)
        * np.sin(phase)
        * np.minimum(1, x * 180)
        * np.exp(-x * 2.9),
        start + 0.09,
        0,
    )
    for i in range(220):
        dt = (
            min(2.2, rng.exponential(0.32))
            if not j
            else abs(1.24 - min(1.24, rng.exponential(0.34)))
        )
        glint(
            start + 0.06 + dt,
            rng.uniform(0.005, 0.044) * np.exp(-dt),
            rng.uniform(-1, 1),
            rng.uniform(480, 4100),
            rng.uniform(0.02, 0.36),
        )
    for k, f in enumerate(
        [293.66, 440, 659.25, 880.3] if not j else [220, 293.66, 369.99, 554.37]
    ):
        glint(start + 1.28 + k * 0.085, 0.038, np.sin(k * 2 + j) * 0.78, f, 2.3)
for delay, gain in [
    (0.047, 0.14),
    (0.083, 0.1),
    (0.137, 0.07),
    (0.211, 0.05),
    (0.329, 0.04),
]:
    k = round(rate * delay)
    mix[k:] += mix[:-k, ::-1] * gain
mix *= np.minimum(1, t / 0.45)[:, None] * np.minimum(1, (12 - t) / 0.9)[:, None]
mix = np.tanh(mix * 1.45)
mix *= 0.78 / np.max(np.abs(mix))
with wave.open("score.wav", "wb") as f:
    f.setparams((2, 2, rate, n, "NONE", "NONE"))
    f.writeframes((mix * 32767).astype("<i2").tobytes())
