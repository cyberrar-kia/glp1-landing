"""v3 (superseded; needs the v3 timeline.json). Builds the score, the sound design and the final mix for the Selmo ad from timeline.json and the narration.
   node tools/export_timeline.js && python3 audio/build.py
   -> audio/out/{vo,music,sfx}.wav (stems), mix_premaster.wav, mix.wav (-14 LUFS, -1 dBTP)
The narration is the ElevenLabs take in vo/, imported unchanged. Music and sound design are synthesized here
from oscillators and noise (no samples, no third-party audio). The music ducks under every phrase of the voice."""
import json, os, subprocess, sys
import numpy as np
from scipy.io import wavfile
from scipy.ndimage import maximum_filter1d
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from dsp import *  # noqa

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(HERE, 'out')
os.makedirs(OUT, exist_ok=True)
TL = json.load(open(os.path.join(HERE, 'timeline.json')))
VO_FILE = os.path.join(HERE, '..', 'vo', '_superseded', 'v3', 'narration_elevenlabs_takeA.mp3')
DUR = TL['duration']
BEAT = 60 / TL['bpm']
S16 = BEAT / 4
DROP = TL['drop']
s3, s4, s5, s9, s10, s11 = (TL[k] for k in ('s3', 's4', 's5', 's9', 's10', 's11'))


def at(bar, step=0.0):
    """time of a 16th step inside a bar; bar 0 starts at the drop ("Meet Amaka"), bar -10 on frame one."""
    return DROP + (bar * 16 + step) * S16


# ------------------------------------------------------------------ harmony
CH = {  # (log-drum root, rhodes voicing)
    'Fm9': ('F2', ['Ab3', 'C4', 'Eb4', 'G4']),
    'Dbmaj9': ('Db2', ['F3', 'Ab3', 'C4', 'Eb4']),
    'Eb69': ('Eb2', ['G3', 'Bb3', 'C4', 'F4']),
    'Cm7': ('C2', ['G3', 'Bb3', 'Eb4']),
    'Abmaj9': ('Ab2', ['C4', 'Eb4', 'G4', 'Bb4']),
}
MINOR = ['Fm9', 'Dbmaj9', 'Eb69', 'Cm7']          # the problem
MAJOR = ['Abmaj9', 'Fm9', 'Dbmaj9', 'Eb69']       # from Amaka on


def chord_at(bar):
    if bar >= 12:
        return 'Abmaj9'                            # the logo resolves home
    return MINOR[(bar + 10) % 4] if bar < 0 else MAJOR[bar % 4]


def stereo(x, w=0.85, flip=False):
    return np.stack([x * w, x], 1) if flip else np.stack([x, x * w], 1)


# ------------------------------------------------------------------ music
def build_music():
    drums, bass, keys, padb, perc, clock = (Bus(DUR) for _ in range(6))
    LD = [(0, 0, 3), (3, 0, 2), (6, 7, 2), (10, 0, 2), (12, 12, 2), (14, 7, 2)]
    LD_LIGHT = [(0, 0, 3), (6, 7, 2), (10, 0, 2)]
    hush = s3['push'][0]                 # "and somewhere in all that": the groove falls away
    for bar in range(-10, 14):
        root, voic = CH[chord_at(bar)]
        t0 = at(bar)
        intro, ask, busy = bar in (-10, -9), bar in (-8, -7), bar in (-6, -5)
        wide, lost, build = bar == -4, bar in (-3, -2), bar == -1
        reveal, chat, system = bar in (0, 1), 2 <= bar <= 5, 6 <= bar <= 8
        gather, more, logo, final = bar == 9, bar in (10, 11), bar == 12, bar == 13

        def on(x):
            return not (wide and x >= hush)

        # ---------------- shaker
        if not (build or final):
            for s in range(16):
                x = at(bar, s)
                if not on(x) or (lost and x > s4['dimA'] + 1.2) or (bar == -10 and s % 2 == 0) or (more and s % 2):
                    continue
                acc = 0.42 if s % 4 == 2 else (0.26 if s % 2 else 0.16)
                g = 0.6 if intro else 0.7 if (chat or more) else 0.82
                perc.add(shaker(acc, 0.03 + 0.02 * (s % 4 == 2)), x + (0.006 if s % 2 else 0), g, 0.3 if s % 2 else -0.15)
        # a quiet clock while the customer waits
        if lost or build:
            for s in range(0, 16, 2):
                x = at(bar, s)
                if s4['dimA'] + 0.2 < x < s5['push'][0]:
                    clock.add(click(0.5, 2600, 0.003), x, 0.3, 0.4 if (s // 2) % 2 else -0.4)

        # ---------------- kick
        steps = ()
        if ask:
            steps = (0, 8) if bar == -8 else (0, 4, 8, 12)
        if busy or wide or bar == 1 or chat or system or gather:
            steps = (0, 4, 8, 12)
        if bar == 11:
            steps = (0, 8)
        for s in steps:
            x = at(bar, s)
            if on(x) and not (gather and s >= 12):
                drums.add(kick(0.75 if chat else 0.9), x, 0.55)
        if bar == 0 or logo:
            drums.add(kick(1.0), t0, 0.62)

        # ---------------- clap / rim
        if busy or wide or chat or system or gather:
            for s in (4, 12):
                if on(at(bar, s)):
                    drums.add(clap(0.8), at(bar, s), 0.36 if chat else 0.48, 0.05)
        if bar == -9 or ask:
            for s in (4, 12):
                drums.add(rim(0.6), at(bar, s), 0.3, -0.2)
        if busy or chat:
            for s in (7, 15):
                drums.add(rim(0.35), at(bar, s), 0.22, -0.3)

        # ---------------- congas
        if busy or wide or system or bar in (4, 5):
            for s, f, v in ((3, 300, .6), (6, 410, .45), (11, 300, .55), (14, 410, .5)):
                if on(at(bar, s)):
                    perc.add(conga(f, v), at(bar, s), 0.34, 0.35 if f > 350 else -0.35)

        # ---------------- log drum
        pat = LD_LIGHT if (ask or more) else LD if (busy or wide or reveal or chat or system or gather) else None
        for s, iv, d in (pat or ()):
            x = at(bar, s)
            if on(x) and not (gather and s >= 12):
                f = hz(root) * 2 ** (iv / 12)
                bass.add(logdrum(f, d * S16 * 1.1, 0.85 if s == 0 else 0.7, bend=-0.03 if s == 14 else 0), x, 0.6)
        if bar == -3:
            bass.add(logdrum(hz(root), 3 * S16, 0.7), t0, 0.45)
        if logo:
            bass.add(logdrum(hz('Ab2'), 1.6, 1.0), t0, 0.55)

        # ---------------- rhodes
        hits = [(0, 5, 0.75), (7, 2, 0.55), (10, 4, 0.6)]
        if bar == -10:
            hits = [(0, 7, 0.7), (10, 4, 0.55)]
        if lost:
            hits = [(0, 14, 0.5)]
        if build:
            hits = []
        if bar == 0:
            hits = [(0, 14, 0.9)]
        if gather:
            hits = [(0, 12, 0.7)]
        if more:
            hits = [(0, 7, 0.7), (8, 7, 0.6)]
        if logo:
            hits = [(0, 16, 0.9)]
        if final:
            hits = [(0, 30, 0.75)]
        for s, d, v in hits:
            x = at(bar, s)
            if on(x):
                keys.add(stereo(sum(rhodes(hz(n), d * S16, v) for n in voic), flip=bool(s % 2)), x, 0.13)

        # ---------------- pad (from Amaka on)
        if reveal or chat or system or gather or more or logo or final:
            pv = [hz(n) for n in voic] + [hz(root) * 2]
            padb.add(pad(pv, (24 if final else 16) * S16, att=0.25 if bar == 0 else 0.5, rel=3.0 if final else 1.0,
                         bright=2200 if (logo or final) else 1600), t0, 0.3 if chat else 0.42)
        # ---------------- marimba counter-riff (keeps the chat and the system moving)
        if bar in (4, 5, 7, 8):
            for s, n in [(2, 'Eb5'), (5, 'C5'), (8, 'Ab4'), (11, 'Bb4'), (14, 'C5')]:
                keys.add(marimba(hz(n), 0.42, 0.3), at(bar, s), 0.09, 0.45)

    # beds and moves
    padb.add(pad([hz(n) for n in ['Ab3', 'C4', 'Eb4']], at(-8) - 0.2, att=1.2, rel=1.4, bright=1300), 0.0, 0.55)   # under the hook
    padb.add(pad([hz(n) for n in ['C3', 'G3', 'Bb3', 'Eb4']], DROP - s4['dimA'], att=0.6, rel=0.3, bright=900), s4['dimA'], 0.55)
    padb.add(swell(s3['push'][1] - s3['push'][0] + 0.4, 400, 3000, 0.35), s3['push'][0], 0.4)
    padb.add(swell(DROP - 0.55 - at(-1), 300, 6000, 0.5), at(-1), 0.4)                         # "What if..." leans in, then air for the pings
    padb.add(swell(s9['stops'][0] - at(6) + 0.1, 300, 7000, 0.5), at(6), 0.45)                 # into the system
    padb.add(pad([hz(n) for n in ['Eb3', 'G3', 'Bb3', 'C4', 'F4']], at(10) - s9['collapse'][1] + 0.3, att=0.3, rel=0.6, bright=2200),
             s9['collapse'][1] - 0.2, 0.6)
    padb.add(swell(s11['logo'] - s10['grow'][0], 400, 9000, 0.55), s10['grow'][0], 0.5)          # more time, growing -> logo
    # the dim muffles everything; the drop opens it again
    dA, dB = s4['dimA'], s4['dimB']

    def fc(t):
        if t < dA or t >= DROP - 0.02:
            return 18000
        return 18000 * (700 / 18000) ** min(1, (t - dA) / (dB - dA))
    keys.x = convolve(keys.x, reverb_ir(1.9)) * 0.28 + keys.x
    padb.x = convolve(padb.x, reverb_ir(2.4, bright=5000, seed=5)) * 0.35 + padb.x
    perc.x = convolve(perc.x, reverb_ir(0.9, bright=7000, seed=7)) * 0.12 + perc.x
    mus = sweep_lp(drums.x + bass.x + keys.x + padb.x + perc.x, fc)
    return mus + clock.x


# ------------------------------------------------------------------ sound design
def build_sfx():
    fx, room = Bus(DUR), Bus(DUR)

    def keyclicks(a, b, full, back):
        """one click per character as the composer types (or deletes) it, same curve as film.js"""
        last = full if back else 0
        for k in range(int((b - a) * 1000) + 1):
            x = a + k / 1000
            u = min(1.0, (x - a) / (b - a))
            cnt = int(np.ceil(full * (1 - u * u))) if back else max(0, min(full, int(np.floor(full * (u + .06 * np.sin(u * 19))))))
            if (back and cnt < last) or (not back and cnt > last):
                fx.add(click(RNG.uniform(0.6, 1.0), RNG.uniform(1700, 2600) if not back else 1400, 0.0035), x,
                       0.16 if back else 0.2, RNG.uniform(-0.2, 0.2))
            if back:
                last = min(last, cnt)
            else:
                last = max(last, cnt)

    for c in TL['sfx']:
        t, n, v = c['t'], c['name'], c.get('v', 1.0)
        if n == 'tap':
            fx.add(click(1.0, 1800, 0.003), t, 0.5 * v)
            fx.add(thump(160, 0.03, 0.6), t, 0.35 * v)
        elif n == 'swish_soft':
            fx.add(air(0.38, 450, 2400, 0.5), t - 0.08, 0.35 * v, 0.1)
        elif n == 'air_in':
            fx.add(air(0.6, 500, 3400, 0.6), t, 0.38, -0.1)
        elif n == 'air_out':
            fx.add(air(0.7, 3000, 420, 0.6), t, 0.38, 0.1)
            fx.add(thump(70, 0.2, 0.5), t + 0.5, 0.3)
        elif n == 'udu_low':        # Tobi's messages
            x = udu(hz('F3'), 0.9)
            fx.add(x, t, 0.5 * v, 0.18); room.add(x, t, 0.25 * v)
        elif n == 'udu_high':       # Amaka's replies
            x = udu(hz('Eb4'), 0.85)
            fx.add(x, t, 0.45 * v, -0.18); room.add(x, t, 0.25 * v)
            fx.add(marimba(hz('Eb6'), 0.12, 0.25), t + 0.01, 0.45 * v, -0.18)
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
            fx.add(filt(noise(nn), 'bp', (1200, 5200)) * am * np.sin(np.pi * np.clip(tt_ / d, 0, 1)) ** 0.6 * 0.5, t, 0.32, 0.15)
        elif n == 'thud':
            fx.add(thump(95, 0.1, v), t, 0.5)
        elif n == 'slap':
            nn = int(0.08 * SR); tt_ = np.arange(nn) / SR
            fx.add(filt(noise(nn), 'bp', (900, 4500)) * np.exp(-tt_ / 0.012) * 0.9, t, 0.45, 0.2)
            fx.add(thump(120, 0.06, 0.7), t, 0.4)
        elif n == 'tick':
            fx.add(marimba(hz('C6'), 0.35, 0.08), t, 0.3 * v, 0.4)
        elif n == 'typing':
            keyclicks(s4['typeA'], s4['typeB'], len(s4['text']), False)
        elif n == 'backspace':
            keyclicks(s4['backA'], s4['backB'], len(s4['text']), True)
        elif n == 'dots':
            nn = int(0.06 * SR); tt_ = np.arange(nn) / SR
            fx.add(np.sin(phase(600 + 500 * tt_ / 0.06)) * env(nn, 0.002, 0.02), t, 0.3, -0.2)
        elif n == 'ping_off':
            f = [cents(hz('Eb5'), 48), cents(hz('F5'), -38), cents(hz('Ab5'), 31)][c['i']]   # out of tune: not yet
            x = bell(f, 0.6, 0.5)
            fx.add(x, t, 0.32, (-0.4, 0, 0.4)[c['i']]); room.add(x, t, 0.4)
        elif n == 'drop':
            fx.add(sub_drop(70, 38, 1.4, 0.9), t, 0.55)
            nn = int(0.6 * SR); tt_ = np.arange(nn) / SR
            fx.add(filt(noise(nn), 'hp', 3000) * np.exp(-tt_ / 0.25) * 0.25, t, 0.2)
        elif n == 'motif_amaka':     # Eb5 F5 Ab5, the pings' notes in tune now: a quick answer to her name
            for i, note in enumerate(['Eb5', 'F5', 'Ab5']):
                x = marimba(hz(note), 0.8, 0.5)
                fx.add(x, t + i * 0.075, 0.26, (-0.15, 0, 0.15)[i]); room.add(x, t + i * 0.075, 0.4)
        elif n == 'chip':
            fx.add(marimba(hz('Ab5'), 0.3, 0.15), t + 0.05, 0.2, 0.35)
            fx.add(marimba(hz('Eb6'), 0.25, 0.12), t + 0.13, 0.16, 0.35)
        elif n == 'alert':
            for i, note in enumerate(['Ab5', 'Eb6']):
                x = bell(hz(note), 0.6, 0.6)
                fx.add(x, t + i * 0.12, 0.3, 0.1); room.add(x, t + i * 0.12, 0.35)
        elif n == 'stop':
            note = ['Ab2', 'C3', 'Eb3', 'F3', 'Ab3'][c['i']]
            fx.add(logdrum(hz(note), 0.55, 1.0), t, 0.28)
            fx.add(marimba(hz(note) * 4, 0.25, 0.2), t, 0.16, 0.3)
        elif n == 'shimmer':
            for i, note in enumerate(['Ab5', 'C6', 'Eb6', 'G6']):
                x = bell(hz(note), 0.3, 0.9)
                fx.add(x, t + i * 0.08, 0.16, (-0.3, -0.1, 0.1, 0.3)[i]); room.add(x, t + i * 0.08, 0.25)
        elif n == 'gather':
            d = s9['collapse'][1] - t
            fx.add(swell(d, 300, 8000, 0.6), t, 0.45)
            fx.add(thump(90, 0.12, 0.7), t + d, 0.4)
        elif n == 'fold':
            fx.add(thump(200, 0.04, 0.5), t + 0.3, 0.3)
            fx.add(marimba(hz(['C5', 'Eb5', 'Ab5'][c['i']]), 0.5, 0.25), t + 0.32, 0.22, -0.2 + 0.2 * c['i'])
        elif n == 'bloom':
            for i, note in enumerate(['Ab4', 'C5', 'Eb5', 'G5']):
                x = bell(hz(note), 0.35, 1.6)
                fx.add(x, t + i * 0.05, 0.14); room.add(x, t + i * 0.05, 0.3)
        elif n == 'gather_short':
            fx.add(air(0.5, 600, 3600, 0.5), t, 0.3)
        elif n == 'motif_selmo':     # "Sel-mo": C5 then Ab4 on the next beat
            for i, (note, dt) in enumerate([('C5', 0), ('Ab4', BEAT)]):
                x = bell(hz(note), 0.75, 1.3)
                fx.add(x, t + dt, 0.24, (-0.1, 0.1)[i]); room.add(x, t + dt, 0.35)
        else:
            raise SystemExit(f'no sound for cue {n}')
    fx.x += convolve(room.x, reverb_ir(1.2, bright=7000, seed=11)) * 0.5
    return fx.x


# ------------------------------------------------------------------ narration + mix
def load_vo():
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', VO_FILE, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'],
                       capture_output=True, check=True)
    x = np.frombuffer(r.stdout, np.float32).astype(np.float64)
    out = np.zeros(int(DUR * SR) + SR * 4)
    out[:len(x)] = x
    return filt(out, 'hp', 70)


def presence(vo):
    """0..1 'someone is speaking' curve at audio rate: fast attack, slow release, a little look-ahead."""
    blk = SR // 1000
    n = len(vo) // blk
    rms = np.sqrt((vo[:n * blk].reshape(n, blk) ** 2).mean(1) + 1e-12)
    p = np.clip((20 * np.log10(rms) + 50) / 16, 0, 1)
    p = maximum_filter1d(p, 60)                     # hold across the short gaps between words
    p = np.concatenate([p[40:], np.zeros(40)])      # 40 ms look-ahead: the bed is down before the word
    out = np.empty_like(p); cur = 0.0
    ka, kr = np.exp(-1 / 25), np.exp(-1 / 320)      # 25 ms attack, 320 ms release
    for i, v in enumerate(p):
        cur = v + (cur - v) * (ka if v > cur else kr)
        out[i] = cur
    return np.interp(np.arange(len(vo)) / blk, np.arange(n), out)


def rms_db(x):
    return 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-12)


def limiter(x, ceiling_db=-1.5, look=0.004, release=0.08):
    c = 10 ** (ceiling_db / 20)
    pk = maximum_filter1d(np.abs(x).max(1), int(look * SR) * 2 + 1)
    g = np.minimum(1, c / np.maximum(pk, 1e-9))
    out = np.empty_like(g); k = np.exp(-1 / (release * SR)); cur = 1.0
    for i in range(len(g)):
        cur = g[i] if g[i] < cur else g[i] + (cur - g[i]) * k
        out[i] = cur
    return x * out[:, None]


def wav(path, x):
    wavfile.write(path, SR, (np.clip(x, -1, 1) * 32767).astype(np.int16))


def main():
    n = int(DUR * SR)
    vo = load_vo()
    mus = build_music()[:n]
    sfx = build_sfx()[:n]
    vo = vo[:n]
    p = presence(vo)[:, None]
    speech = p[:, 0] > 0.5
    vo_st = np.stack([vo, vo], 1)
    vo_st *= 10 ** ((-19 - rms_db(vo[speech])) / 20)          # voice leads
    mus *= 10 ** ((-23.5 - rms_db(mus)) / 20)
    sfx *= 0.61                                                # fixed, so a change to one cue never moves the others
    # ducking: speech band down 12 dB, lows down 7 dB (the log drum keeps the groove); effects 7 dB / 3 dB
    lo = filt(mus, 'lp', 260)
    mus_d = lo * 10 ** (-7 * p / 20) + (mus - lo) * 10 ** (-12 * p / 20)
    lo = filt(sfx, 'lp', 300)
    sfx_d = lo * 10 ** (-3 * p / 20) + (sfx - lo) * 10 ** (-7 * p / 20)
    for name, x in (('vo', vo_st), ('music', mus_d), ('sfx', sfx_d)):
        wav(os.path.join(OUT, f'{name}.wav'), x)
    bed = mus_d + sfx_d
    print(f'voice over bed while speaking: {rms_db(vo_st[speech]) - rms_db(bed[speech]):.1f} dB '
          f'({speech.mean() * 100:.0f}% of the film has speech)')
    mix = vo_st + bed
    fo = int(0.6 * SR)
    mix[-fo:] *= np.linspace(1, 0, fo)[:, None] ** 1.5
    mix = limiter(filt(mix, 'hp', 28) * 1.5, -2.0)
    pre = os.path.join(OUT, 'mix_premaster.wav')
    wav(pre, mix)
    # loudness: two-pass EBU R128 to -14 LUFS integrated, -1 dBTP
    r = subprocess.run(['ffmpeg', '-hide_banner', '-i', pre, '-af', 'loudnorm=I=-14:TP=-1.0:LRA=11:print_format=json', '-f', 'null', '-'],
                       capture_output=True, text=True)
    js = json.loads(r.stderr[r.stderr.rindex('{'):r.stderr.rindex('}') + 1])
    af = (f"loudnorm=I=-14:TP=-1.0:LRA=11:measured_I={js['input_i']}:measured_TP={js['input_tp']}:measured_LRA={js['input_lra']}"
          f":measured_thresh={js['input_thresh']}:offset={js['target_offset']}:linear=true:print_format=json")
    r2 = subprocess.run(['ffmpeg', '-y', '-hide_banner', '-i', pre, '-af', af, '-ar', '48000', '-c:a', 'pcm_s24le',
                         os.path.join(OUT, 'mix.wav')], capture_output=True, text=True)
    js2 = json.loads(r2.stderr[r2.stderr.rindex('{'):r2.stderr.rindex('}') + 1])
    print('pass1', {k: js[k] for k in ('input_i', 'input_tp', 'input_lra')})
    print('pass2', {k: js2[k] for k in ('output_i', 'output_tp', 'output_lra', 'normalization_type')})


if __name__ == '__main__':
    main()
