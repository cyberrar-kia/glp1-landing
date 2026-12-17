"""Builds the temp score, the sound design and the mix for the Selmo ad from timeline.json.
   python3 audio/build.py  ->  audio/out/{music,sfx,mix_premaster,mix}.wav
Everything is synthesized here (no samples, no third-party audio)."""
import json, os, subprocess, sys
import numpy as np
from scipy.io import wavfile
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from dsp import *  # noqa

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'out')
os.makedirs(OUT, exist_ok=True)
TL = json.load(open(os.path.join(HERE, 'timeline.json')))
DUR = TL['duration']
BEAT = 60 / TL['bpm']
S16 = BEAT / 4
DROP = TL['drop']


def at(bar, step=0.0):
    """time of a 16th step inside a bar; bar 0 starts at the drop."""
    return DROP + (bar * 16 + step) * S16


def b(k):
    return DROP + k * BEAT


# ------------------------------------------------------------------ harmony
CH = {  # (log-drum root, rhodes voicing)
    'Fm9': ('F2', ['Ab3', 'C4', 'Eb4', 'G4']),
    'Dbmaj9': ('Db2', ['F3', 'Ab3', 'C4', 'Eb4']),
    'Eb69': ('Eb2', ['G3', 'Bb3', 'C4', 'F4']),
    'Cm7': ('C2', ['G3', 'Bb3', 'Eb4']),
    'Abmaj9': ('Ab2', ['C4', 'Eb4', 'G4', 'Bb4']),
}
MINOR = ['Fm9', 'Dbmaj9', 'Eb69', 'Cm7']
MAJOR = ['Abmaj9', 'Fm9', 'Dbmaj9', 'Eb69']


def chord_at(bar):
    return MINOR[(bar + 6) % 4] if bar < 0 else MAJOR[bar % 4]


# ------------------------------------------------------------------ music
def build_music():
    drums, bass, keys, padb, perc, clock = (Bus(DUR) for _ in range(6))
    # bar ranges and what plays (bars are 16 steps; bar -6 starts 1.043 s)
    bars = range(-6, 20)

    # opening: sound from frame one (pickup before bar -6)
    keys.add(np.stack([sum(rhodes(hz(n), 1.0, 0.55) for n in CH['Fm9'][1])] * 2, 1), 0.0, 0.22)
    bass.add(logdrum(hz('F2'), 0.5, 0.7), 0.0, 0.5)
    padb.add(pad([hz(n) for n in ['F3', 'Ab3', 'C4', 'Eb4']], at(-2, 6) - 0.2, att=1.0, rel=1.6, bright=1400), 0.0, 0.8)
    for s in range(0, 8):
        tt0 = at(-6, -8 + s)
        if tt0 >= 0:
            perc.add(shaker(0.35 if s % 2 else 0.2), tt0, 0.6, 0.25)

    LD_PAT = [(0, 0, 3), (3, 0, 2), (6, 7, 2), (10, 0, 2), (12, 12, 2), (14, 7, 2)]
    for bar in bars:
        name = chord_at(bar)
        root, voic = CH[name]
        t0 = at(bar)
        if t0 > DUR + 1:
            break
        problem = bar < 0
        busy = bar in (-4, -3)
        quiet_intro = bar in (-6, -5)
        thin = bar in (-2, -1)
        reveal = bar in (0, 1)
        chat = 2 <= bar <= 11
        lift = bar in (12, 13)
        system = bar in (14, 15, 16)
        gather = bar == 17
        logo = bar == 18
        final = bar == 19

        # ---------------- shaker (16ths, accented off-beats)
        if not (bar == -1):
            for s in range(16):
                tt0 = at(bar, s)
                if thin and tt0 > TL['s4']['dimA'] + 1.6:
                    continue
                if bar == 13 and s >= 8:
                    continue
                if final and s >= 12:
                    continue
                acc = 0.42 if s % 4 == 2 else (0.26 if s % 2 else 0.16)
                g = 0.72 if quiet_intro else 0.75 if chat else 0.55 if gather else 0.85
                perc.add(shaker(acc, 0.03 + 0.02 * (s % 4 == 2)), tt0 + (0.006 if s % 2 else 0), g, 0.3 if s % 2 else -0.15)
        # ticking clock while they wait (S4/S5)
        if bar in (-2, -1):
            for s in range(0, 16, 2):
                tt0 = at(bar, s)
                if TL['s4']['dimA'] + 0.3 < tt0 < TL['s5']['push'][0]:
                    clock.add(click(0.5, 2600, 0.003), tt0, 0.3, 0.4 if (s // 2) % 2 else -0.4)

        # ---------------- kick
        kick_on = busy or reveal or chat or lift or system or logo or (bar == -2) or quiet_intro
        if kick_on:
            for s in (0, 4, 8, 12):
                tt0 = at(bar, s)
                if bar == -2 and tt0 > TL['s4']['dimA']:
                    continue
                if bar == 13 and s >= 8:
                    continue
                if bar == 14 and s < 8:
                    continue
                drums.add(kick(0.9 if not chat else 0.75), tt0, 0.55)
        if final:
            drums.add(kick(1.0), t0, 0.6)

        # ---------------- clap / rim backbeat
        if busy or chat or lift or system or logo:
            for s in (4, 12):
                if bar == 13 and s == 12:
                    continue
                if bar == 14 and s == 4:
                    continue
                drums.add(clap(0.8), at(bar, s), 0.42 if chat else 0.5, 0.05)
        if quiet_intro and bar == -5:
            for s in (4, 12):
                drums.add(rim(0.6), at(bar, s), 0.35, -0.2)
        if chat or busy:
            for s in (7, 15):
                drums.add(rim(0.35), at(bar, s), 0.25, -0.3)

        # ---------------- congas (syncopated)
        if busy or chat or lift or system:
            for s, f, v in ((3, 300, .6), (6, 410, .45), (11, 300, .55), (14, 410, .5)):
                if bar == 13 and s >= 8:
                    continue
                perc.add(conga(f, v), at(bar, s), 0.38, 0.35 if f > 350 else -0.35)
        if bar == 12:   # fill into the alert
            for s in range(8, 12):
                perc.add(conga(300 + 40 * (s - 8), 0.55), at(bar, s), 0.4, 0.2)

        # ---------------- log drum
        ld_on = busy or quiet_intro or reveal or chat or lift or logo
        if ld_on:
            pat = LD_PAT if not quiet_intro else [(0, 0, 3), (6, 7, 2), (10, 0, 2)]
            for s, iv, d in pat:
                if bar == 13 and s >= 8:
                    continue
                f = hz(root) * 2 ** (iv / 12)
                bass.add(logdrum(f, d * S16 * 1.1, 0.85 if s == 0 else 0.7, bend=-0.03 if s == 14 else 0), at(bar, s), 0.62)
        if bar == -2:
            bass.add(logdrum(hz(root), 3 * S16, 0.8), t0, 0.5)
        if final:
            bass.add(logdrum(hz('Ab2'), 1.2, 1.0), t0, 0.7)

        # ---------------- rhodes
        if not (bar == -1 or gather):
            hits = [(0, 5, 0.75), (7, 2, 0.55), (10, 4, 0.6)]
            if reveal and bar == 0:
                hits = [(0, 14, 0.9)]
            if thin:
                hits = [(0, 14, 0.55)]
            if system:
                hits = [(0, 3, 0.6), (8, 3, 0.55)] if bar != 14 else [(8, 3, 0.6)]
            if bar == 13:
                hits = [(0, 5, 0.7), (7, 7, 0.6)]
            if final:
                hits = [(0, 24, 0.85)]
            if logo:
                hits = [(0, 6, 0.85), (10, 4, 0.6)]
            for s, d, v in hits:
                x = sum(rhodes(hz(n), d * S16, v) for n in voic)
                keys.add(np.stack([x * 0.9, x], 1) if s % 2 else np.stack([x, x * 0.9], 1), at(bar, s), 0.13)

        # ---------------- pad
        if reveal or chat or lift or system or logo or final or gather:
            pv = [hz(n) for n in voic] + [hz(root) * 2]
            padb.add(pad(pv, 16 * S16, att=0.5 if not reveal else 0.25, rel=1.0 if not final else 2.2, bright=1600 if not final else 2200), t0, 0.32 if chat else 0.42)

        # ---------------- counter-riff (keeps the long chat demo moving)
        if bar in (6, 7, 10, 11):
            riff = [(2, 'Eb5'), (5, 'C5'), (8, 'Ab4'), (11, 'Bb4'), (14, 'C5')]
            for s, n in riff:
                keys.add(marimba(hz(n), 0.45, 0.3), at(bar, s), 0.1, 0.45)


    # beds that keep the quiet moments audible on a phone speaker
    dA0 = TL['s4']['dimA']
    padb.add(pad([hz(n) for n in ['C3', 'G3', 'Bb3', 'Eb4']], DROP - dA0, att=0.6, rel=0.3, bright=900), dA0, 0.55)
    m0, st0 = TL['s8']['morph'][0], TL['s9']['stops'][0]
    padb.add(pad([hz(n) for n in ['Db3', 'F3', 'Ab3', 'C4', 'Eb4']], st0 - m0, att=0.4, rel=0.6, bright=1800), m0, 0.5)
    x = sum(rhodes(hz(n), st0 - m0, 0.6) for n in ['F3', 'Ab3', 'C4', 'Eb4'])
    keys.add(np.stack([x, x * 0.92], 1), m0, 0.14)
    g0, lg = TL['s9']['collapse'][0], TL['s10']['logo']
    padb.add(pad([hz(n) for n in ['Eb3', 'G3', 'Bb3', 'C4', 'F4']], lg - g0, att=0.4, rel=0.2, bright=2200), g0, 0.8)
    x = sum(rhodes(hz(n), lg - at(17) - 0.05, 0.6) for n in CH['Eb69'][1])
    keys.add(np.stack([x * 0.92, x], 1), at(17), 0.14)
    # breakdown into "just the beginning" and riser into the system
    padb.add(swell(TL['s9']['stops'][0] - TL['s8']['morph'][0], 300, 7000, 0.6), TL['s8']['morph'][0], 0.5)
    # music bus: the dim muffles everything, the drop opens it again
    dA, dB = TL['s4']['dimA'], TL['s4']['dimB']

    def fc(t):
        if t < dA:
            return 18000
        if t < dB:
            return 18000 * (700 / 18000) ** ((t - dA) / (dB - dA))
        if t < DROP - 0.02:
            return 700
        return 18000
    keys.x = convolve(keys.x, reverb_ir(1.9)) * 0.28 + keys.x
    padb.x = convolve(padb.x, reverb_ir(2.4, bright=5000, seed=5)) * 0.35 + padb.x
    perc.x = convolve(perc.x, reverb_ir(0.9, bright=7000, seed=7)) * 0.12 + perc.x
    mus = drums.x + bass.x + keys.x + padb.x + perc.x
    mus = sweep_lp(mus, fc)
    return mus + clock.x


# ------------------------------------------------------------------ sound design
def build_sfx():
    fx = Bus(DUR)
    room = Bus(DUR)   # sends to a small room
    s4 = TL['s4']
    for c in TL['sfx']:
        t, n = c['t'], c['name']
        if n == 'tap':
            fx.add(click(1.0, 1800, 0.003), t, 0.5)
            fx.add(thump(160, 0.03, 0.6), t, 0.35)
        elif n == 'swish_soft':
            fx.add(air(0.38, 450, 2400, 0.5), t - 0.08, 0.35, 0.1)
        elif n == 'udu_low':        # Tobi
            x = udu(hz('F3'), 0.9)
            fx.add(x, t, 0.5, 0.18); room.add(x, t, 0.25)
        elif n == 'udu_high':       # Amaka
            x = udu(hz('Eb4'), 0.85) + marimba(hz('Eb6'), 0.12, 0.25)[:len(udu(hz('Eb4')))]
            fx.add(x, t, 0.45, -0.18); room.add(x, t, 0.25)
        elif n == 'talk_glide_up':
            fx.add(talking_drum(150, 265, 0.22, 0.8), t, 0.42, -0.2)
            fx.add(air(0.3, 700, 3200, 0.5), t, 0.2, 0.3)
        elif n == 'talk_glide_down':
            fx.add(talking_drum(270, 150, 0.22, 0.8), t, 0.42, 0.2)
            fx.add(air(0.3, 3200, 700, 0.5), t, 0.2, -0.3)
        elif n == 'tape':
            d = 0.42
            nn = int(d * SR); tt_ = np.arange(nn) / SR
            am = 0.6 + 0.4 * np.sign(np.sin(2 * np.pi * (70 + 90 * tt_ / d) * tt_))
            x = filt(noise(nn), 'bp', (1200, 5200)) * am * np.sin(np.pi * np.clip(tt_ / d, 0, 1)) ** 0.6
            fx.add(x * 0.5, t, 0.32, 0.15)
        elif n == 'thud':
            fx.add(thump(95, 0.1, c.get('v', 0.7)), t, 0.5)
        elif n == 'slap':
            nn = int(0.08 * SR); tt_ = np.arange(nn) / SR
            fx.add(filt(noise(nn), 'bp', (900, 4500)) * np.exp(-tt_ / 0.012) * 0.9, t, 0.45, 0.2)
            fx.add(thump(120, 0.06, 0.7), t, 0.4)
        elif n == 'tick':
            fx.add(marimba(hz('C6'), 0.35, 0.08), t, 0.3, 0.4)
        elif n == 'typing':
            full = len(s4['text'])
            last = 0
            for k in range(int((s4['typeB'] - s4['typeA']) * 1000) + 1):
                tt0 = s4['typeA'] + k / 1000
                u = min(1, max(0, (tt0 - s4['typeA']) / (s4['typeB'] - s4['typeA'])))
                cnt = max(0, min(full, int(np.floor(full * (u + .06 * np.sin(u * 19))))))
                if cnt > last:
                    for _ in range(cnt - last):
                        fx.add(click(RNG.uniform(0.6, 1.0), RNG.uniform(1700, 2600), 0.0035), tt0, 0.22, RNG.uniform(-0.2, 0.2))
                    last = cnt
        elif n == 'backspace':
            full = len(s4['text'])
            last = full
            for k in range(int((s4['backB'] - s4['backA']) * 1000) + 1):
                tt0 = s4['backA'] + k / 1000
                u = min(1, max(0, (tt0 - s4['backA']) / (s4['backB'] - s4['backA'])))
                cnt = int(np.ceil(full * (1 - u * u)))
                if cnt < last:
                    fx.add(click(0.7, 1400, 0.004), tt0, 0.18, 0.1)
                    last = cnt
        elif n == 'dots':
            nn = int(0.06 * SR); tt_ = np.arange(nn) / SR
            fx.add(np.sin(phase(600 + 500 * tt_ / 0.06)) * env(nn, 0.002, 0.02), t, 0.3, -0.2)
        elif n == 'ping_off':
            notes = [cents(hz('Eb5'), 48), cents(hz('F5'), -38), cents(hz('Ab5'), 31)]
            x = bell(notes[c['i']], 0.6, 0.5)
            fx.add(x, t, 0.32, (-0.4, 0, 0.4)[c['i']]); room.add(x, t, 0.4)
        elif n == 'drop':
            fx.add(swell(0.42, 400, 5000, 0.5), t - 0.42, 0.35)
            fx.add(sub_drop(70, 38, 1.4, 0.9), t, 0.55)
            nn = int(0.6 * SR); tt_ = np.arange(nn) / SR
            fx.add(filt(noise(nn), 'hp', 3000) * np.exp(-tt_ / 0.25) * 0.25, t, 0.4)
        elif n == 'motif_amaka':     # E♭5 F5 A♭5, in tune this time
            for i, note in enumerate(['Eb5', 'F5', 'Ab5']):
                x = marimba(hz(note), 0.8, 0.5)
                fx.add(x, t + i * S16 * 2, 0.42, (-0.15, 0, 0.15)[i]); room.add(x, t + i * S16 * 2, 0.5)
        elif n == 'chip':
            fx.add(marimba(hz('Ab5'), 0.3, 0.15), t + 0.2, 0.18, 0.35)
        elif n == 'alert':
            for i, note in enumerate(['Ab5', 'Eb6']):
                x = bell(hz(note), 0.6, 0.6)
                fx.add(x, t + i * 0.12, 0.3, 0.1); room.add(x, t + i * 0.12, 0.35)
        elif n == 'stop':
            note = ['Ab2', 'C3', 'Eb3', 'F3', 'Ab3'][c['i']]
            fx.add(logdrum(hz(note), 0.55, 1.0), t, 0.42)
            fx.add(marimba(hz(note) * 4, 0.25, 0.2), t, 0.16, 0.3)
        elif n == 'gather':
            d = TL['s10']['logo'] - t
            fx.add(swell(d, 300, 8000, 0.7), t, 0.55)
        elif n == 'motif_selmo':     # "Sel-mo": C5 -> A♭4, the second note on the downbeat
            for i, (note, dt) in enumerate([('C5', 0), ('Ab4', BEAT)]):
                x = bell(hz(note), 0.75, 1.3)
                fx.add(x, t + dt, 0.36, (-0.1, 0.1)[i]); room.add(x, t + dt, 0.5)
    fx.x += convolve(room.x, reverb_ir(1.2, bright=7000, seed=11)) * 0.5
    return fx.x


def limiter(x, ceiling_db=-1.5, look=0.004, release=0.08):
    c = 10 ** (ceiling_db / 20)
    a = np.abs(x).max(1)
    from scipy.ndimage import maximum_filter1d
    pk = maximum_filter1d(a, int(look * SR) * 2 + 1)
    g = np.minimum(1, c / np.maximum(pk, 1e-9))
    # smooth: instant attack (via lookahead window), exponential release
    out = np.empty_like(g)
    k = np.exp(-1 / (release * SR))
    cur = 1.0
    for i in range(len(g)):   # numpy loop is fine at 48k * 60s
        cur = g[i] if g[i] < cur else g[i] + (cur - g[i]) * k
        out[i] = cur
    return x * out[:, None]


def wav(path, x):
    x = np.clip(x, -1, 1)
    wavfile.write(path, SR, (x * 32767).astype(np.int16))


def main():
    mus = build_music()
    sfx = build_sfx()
    n = int(DUR * SR)
    mus, sfx = mus[:n], sfx[:n]
    mus *= 0.9 / max(1e-9, np.abs(mus).max())
    sfx *= 0.9 / max(1e-9, np.abs(sfx).max())
    wav(os.path.join(OUT, 'music.wav'), mus)
    wav(os.path.join(OUT, 'sfx.wav'), sfx)
    mix = mus * 0.62 + sfx * 0.72
    # end: fade the last 0.35 s
    fo = int(0.35 * SR)
    mix[-fo:] *= np.linspace(1, 0, fo)[:, None] ** 1.5
    mix = filt(mix, 'hp', 28)
    mix = limiter(mix * 1.6, -2.0)
    wav(os.path.join(OUT, 'mix_premaster.wav'), mix)
    # loudness: two-pass EBU R128 to -14 LUFS integrated, -1 dBTP
    pre = os.path.join(OUT, 'mix_premaster.wav')
    r = subprocess.run(['ffmpeg', '-hide_banner', '-i', pre, '-af', 'loudnorm=I=-14:TP=-1.0:LRA=11:print_format=json', '-f', 'null', '-'], capture_output=True, text=True)
    js = json.loads(r.stderr[r.stderr.rindex('{'):r.stderr.rindex('}') + 1])
    af = (f"loudnorm=I=-14:TP=-1.0:LRA=11:measured_I={js['input_i']}:measured_TP={js['input_tp']}:measured_LRA={js['input_lra']}"
          f":measured_thresh={js['input_thresh']}:offset={js['target_offset']}:linear=true:print_format=json")
    r2 = subprocess.run(['ffmpeg', '-y', '-hide_banner', '-i', pre, '-af', af, '-ar', '48000', '-c:a', 'pcm_s24le', os.path.join(OUT, 'mix.wav')], capture_output=True, text=True)
    js2 = json.loads(r2.stderr[r2.stderr.rindex('{'):r2.stderr.rindex('}') + 1])
    print('pass1', {k: js[k] for k in ('input_i', 'input_tp', 'input_lra')})
    print('pass2', {k: js2[k] for k in ('output_i', 'output_tp', 'output_lra', 'normalization_type')})


if __name__ == '__main__':
    main()
