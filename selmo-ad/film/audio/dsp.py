"""Small synthesis kit for the Selmo ad score and sound design. Everything here is original
(generated from oscillators and noise), so the result is free of third-party licences."""
import numpy as np
from scipy import signal

SR = 48000
RNG = np.random.default_rng(20261217)


def tt(dur):
    return np.arange(int(round(dur * SR))) / SR


def hz(note):
    """'Ab4' / 'C#5' / 'Eb3' -> Hz (A4 = 440)."""
    names = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
    n = names[note[0]]
    i = 1
    while i < len(note) and note[i] in '#b':
        n += 1 if note[i] == '#' else -1
        i += 1
    octv = int(note[i:])
    return 440.0 * 2 ** ((n + 12 * (octv + 1) - 69) / 12)


def cents(f, c):
    return f * 2 ** (c / 1200)


def phase(f):
    """integrate an instantaneous-frequency array (Hz) to phase (radians)."""
    return 2 * np.pi * np.cumsum(f) / SR


def env(n, a=0.003, d=0.3, hold=0.0, rel=None, dur=None):
    """attack (linear), optional hold, exponential decay (time constant d); optional release fade at dur."""
    t = np.arange(n) / SR
    e = np.where(t < a, t / max(a, 1e-6), np.exp(-np.maximum(0, t - a - hold) / d))
    if rel is not None and dur is not None:
        e *= np.clip(1 - (t - dur) / rel, 0, 1) ** 2 * (t >= dur) + (t < dur)
    return e


def sos(kind, f, order=2):
    if kind == 'bp':
        return signal.butter(order, [max(10, f[0]), min(SR / 2 - 100, f[1])], 'bandpass', fs=SR, output='sos')
    return signal.butter(order, min(max(10, f), SR / 2 - 100), {'lp': 'lowpass', 'hp': 'highpass'}[kind], fs=SR, output='sos')


def filt(x, kind, f, order=2):
    return signal.sosfilt(sos(kind, f, order), x, axis=0)


def sweep_lp(x, f_of_t, block=512):
    """time-varying 2nd-order lowpass (block-wise, state carried). x mono or stereo; f_of_t(t)->Hz."""
    st = x.ndim == 2
    y = np.zeros_like(x)
    zi = None
    for i in range(0, len(x), block):
        fc = float(f_of_t((i + block / 2) / SR))
        s = sos('lp', fc, 2)
        seg = x[i:i + block]
        if zi is None:
            zi = np.zeros((s.shape[0], 2, 2)) if st else np.zeros((s.shape[0], 2))
        out, zi = signal.sosfilt(s, seg, axis=0, zi=zi)
        y[i:i + block] = out
    return y


def noise(n):
    return RNG.standard_normal(n)


def pan(x, p=0.0):
    """constant-power pan, p in [-1, 1] -> stereo"""
    a = (p + 1) * np.pi / 4
    return np.stack([x * np.cos(a), x * np.sin(a)], 1)


class Bus:
    def __init__(self, dur):
        self.x = np.zeros((int(dur * SR) + SR * 4, 2))

    def add(self, sig, t0, gain=1.0, p=0.0):
        if sig.ndim == 1:
            sig = pan(sig, p)
        i = int(round(t0 * SR))
        if i < 0:
            sig = sig[-i:]
            i = 0
        n = min(len(sig), len(self.x) - i)
        if n > 0:
            self.x[i:i + n] += sig[:n] * gain


def reverb_ir(rt60=1.8, pre=0.012, bright=6000, dur=None, seed=3):
    r = np.random.default_rng(seed)
    dur = dur or rt60 * 1.2
    n = int(dur * SR)
    t = np.arange(n) / SR
    decay = np.exp(-6.9 * t / rt60)
    L = r.standard_normal(n) * decay
    R = r.standard_normal(n) * decay
    # darker tail: progressively lowpassed by mixing with a lowpassed copy
    lpL, lpR = filt(L, 'lp', bright * 0.35), filt(R, 'lp', bright * 0.35)
    w = np.clip(t / (rt60 * 0.6), 0, 1)
    L, R = filt(L * (1 - w) + lpL * w, 'lp', bright), filt(R * (1 - w) + lpR * w, 'lp', bright)
    L, R = filt(L, 'hp', 180), filt(R, 'hp', 180)
    ir = np.stack([L, R], 1)
    ir = np.concatenate([np.zeros((int(pre * SR), 2)), ir])
    return ir / np.sqrt((ir ** 2).sum() / 2)


def convolve(x, ir):
    return np.stack([signal.fftconvolve(x[:, c], ir[:, c])[:len(x)] for c in range(2)], 1)


# ------------------------------------------------------------------ instruments
def rhodes(f, dur, vel=1.0):
    """FM electric piano (tine + body)."""
    n = int((dur + 1.2) * SR)
    t = np.arange(n) / SR
    idx = 1.5 * np.exp(-t / 0.22) * vel + 0.25
    body = np.sin(2 * np.pi * f * t + idx * np.sin(2 * np.pi * f * t))
    tine = np.sin(2 * np.pi * f * 7.0 * t) * np.exp(-t / 0.035) * 0.18 * vel
    x = (body + tine) * env(n, 0.002, 1.1) * np.where(t < dur, 1, np.exp(-(t - dur) / 0.12))
    return x * vel


def pad(freqs, dur, att=0.6, rel=1.2, bright=1800):
    n = int((dur + rel + 0.2) * SR)
    t = np.arange(n) / SR
    L = np.zeros(n)
    R = np.zeros(n)
    for f in freqs:
        for k, det in enumerate((-9, -4, 0, 5, 10)):
            ff = cents(f, det)
            nh = int(min(24, bright * 2.2 // ff))
            ph = RNG.uniform(0, 2 * np.pi)
            s = sum(np.sin(2 * np.pi * ff * h * t + ph * h) / h for h in range(1, nh + 1))
            w = (k - 2) / 2.5
            L += s * (1 - w) * 0.5
            R += s * (1 + w) * 0.5
    e = np.clip(t / att, 0, 1) ** 1.5 * np.where(t < dur, 1, np.clip(1 - (t - dur) / rel, 0, 1) ** 2)
    x = np.stack([L * e, R * e], 1)
    x = filt(x, 'lp', bright)
    return x / (len(freqs) * 5)


def logdrum(f, dur=0.45, vel=1.0, bend=0.0):
    """Amapiano-style log drum: plucked, pitch-dropping, saturated bass tone."""
    n = int((dur + 0.25) * SR)
    t = np.arange(n) / SR
    fi = f * (1 + 0.38 * np.exp(-t / 0.018)) * (1 + bend * np.clip((t - dur * .6) / (dur * .4), 0, 1))
    ph = phase(fi)
    w = np.sin(ph) + 0.5 * np.sin(2 * ph) * np.exp(-t / 0.07) + 0.22 * np.sin(3 * ph) * np.exp(-t / 0.04)
    e = env(n, 0.002, 0.3 + dur * 0.4) * np.where(t < dur, 1, np.exp(-(t - dur) / 0.05))
    x = np.tanh(2.4 * w * e) / np.tanh(2.4)
    x = filt(x, 'lp', 1400)
    return x * vel


def kick(vel=1.0):
    n = int(0.45 * SR)
    t = np.arange(n) / SR
    x = np.sin(phase(46 + 90 * np.exp(-t / 0.035))) * env(n, 0.001, 0.22)
    click = filt(noise(n), 'hp', 2500) * np.exp(-t / 0.0025) * 0.25
    return np.tanh(1.4 * (x + click)) * vel


def shaker(vel=1.0, dec=0.035):
    n = int(0.12 * SR)
    x = filt(noise(n), 'bp', (5200, 11500), 2) * env(n, 0.004, dec)
    return x * vel * 0.55


def rim(vel=1.0):
    n = int(0.12 * SR)
    t = np.arange(n) / SR
    x = (np.sin(2 * np.pi * 1720 * t) * 0.5 + np.sin(2 * np.pi * 460 * t) * 0.6) * np.exp(-t / 0.018)
    x += filt(noise(n), 'bp', (1800, 5000)) * np.exp(-t / 0.012) * 0.6
    return x * vel * 0.6


def clap(vel=1.0):
    n = int(0.35 * SR)
    t = np.arange(n) / SR
    nz = filt(noise(n), 'bp', (900, 3200))
    e = sum(np.exp(-np.maximum(0, t - d) / 0.006) * (t >= d) for d in (0, 0.009, 0.019)) + 0.6 * np.exp(-np.maximum(0, t - 0.022) / 0.11) * (t >= 0.022)
    return nz * e * vel * 0.45


def conga(f=330, vel=1.0):
    n = int(0.3 * SR)
    t = np.arange(n) / SR
    x = np.sin(phase(f * (1 + 0.25 * np.exp(-t / 0.012)))) * env(n, 0.001, 0.09)
    x += filt(noise(n), 'bp', (700, 2500)) * np.exp(-t / 0.006) * 0.3
    return x * vel * 0.7


def marimba(f, vel=1.0, dec=0.45):
    n = int((dec * 3 + 0.1) * SR)
    t = np.arange(n) / SR
    x = np.sin(2 * np.pi * f * t) + 0.32 * np.sin(2 * np.pi * f * 3.93 * t) * np.exp(-t / 0.06) + 0.08 * np.sin(2 * np.pi * f * 9.2 * t) * np.exp(-t / 0.015)
    return x * env(n, 0.0015, dec) * vel


def bell(f, vel=1.0, dec=1.2):
    n = int((dec * 3.2 + 0.1) * SR)
    t = np.arange(n) / SR
    idx = 2.2 * np.exp(-t / 0.35)
    x = np.sin(2 * np.pi * f * t + idx * np.sin(2 * np.pi * f * 3.5 * t)) * 0.8 + 0.35 * np.sin(2 * np.pi * f * 2 * t) * np.exp(-t / 0.4)
    return x * env(n, 0.002, dec) * vel


def udu(f, vel=1.0):
    """udu drum: hollow pitched 'bloop' with a soft hand slap."""
    n = int(0.5 * SR)
    t = np.arange(n) / SR
    fi = f * (1 + 0.16 * np.exp(-t / 0.03)) * (1 - 0.03 * np.clip(t / 0.25, 0, 1))
    ph = phase(fi)
    x = np.sin(ph) + 0.28 * np.sin(2 * ph) * np.exp(-t / 0.05) + 0.1 * np.sin(3.01 * ph) * np.exp(-t / 0.03)
    x = x * env(n, 0.004, 0.13)
    x += filt(noise(n), 'bp', (f * 3, f * 9)) * np.exp(-t / 0.008) * 0.35
    return np.tanh(1.3 * x) * vel


def talking_drum(f0, f1, dur=0.26, vel=1.0):
    n = int((dur + 0.3) * SR)
    t = np.arange(n) / SR
    k = np.clip(t / dur, 0, 1)
    fi = f0 + (f1 - f0) * (1 - (1 - k) ** 2)
    ph = phase(fi)
    x = np.sin(ph) + 0.35 * np.sin(2 * ph) + 0.12 * np.sin(3 * ph)
    x *= env(n, 0.003, 0.16, hold=dur * 0.5)
    x += filt(noise(n), 'bp', (900, 3000)) * np.exp(-t / 0.01) * 0.5
    return np.tanh(1.2 * x) * vel


def air(dur=0.35, f0=500, f1=2600, vel=1.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    x = noise(n)
    out = np.zeros(n)
    blk = 480
    zi = None
    for i in range(0, n, blk):
        k = i / n
        fc = f0 * (f1 / f0) ** k
        s = sos('bp', (fc * 0.7, fc * 1.4), 2)
        if zi is None:
            zi = np.zeros((s.shape[0], 2))
        out[i:i + blk], zi = signal.sosfilt(s, x[i:i + blk], zi=zi)
    e = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 2
    return out * e * vel * 0.6


def click(vel=1.0, tone=2200, dec=0.004):
    n = int(0.03 * SR)
    t = np.arange(n) / SR
    x = filt(noise(n), 'hp', 1500) * np.exp(-t / dec) + 0.4 * np.sin(2 * np.pi * tone * t) * np.exp(-t / 0.003)
    return x * vel * 0.5


def thump(f=110, dec=0.12, vel=1.0):
    n = int((dec * 4) * SR)
    t = np.arange(n) / SR
    return np.sin(phase(f * (1 + 0.6 * np.exp(-t / 0.015)))) * env(n, 0.001, dec) * vel


def swell(dur=0.9, f0=300, f1=6000, vel=1.0):
    """reverse-cymbal style swell that ends exactly at dur."""
    n = int(dur * SR)
    t = np.arange(n) / SR
    x = filt(noise(n), 'hp', 1200)
    x = sweep_lp(x, lambda tt_: f0 * (f1 / f0) ** min(1, tt_ / dur))
    return x * (t / dur) ** 2.4 * vel


def sub_drop(f0=72, f1=38, dur=1.2, vel=1.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    fi = f1 + (f0 - f1) * np.exp(-t / 0.18)
    return np.sin(phase(fi)) * env(n, 0.004, dur * 0.45) * vel
