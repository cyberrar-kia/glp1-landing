"""v4: builds the score, the sound design and the final mix for the Selmo ad from timeline.json and the narration.
   node tools/export_timeline.js && python3 audio/build.py
   -> audio/out/{vo,music,sfx}.wav (stems), mix_premaster.wav, mix.wav (-14 LUFS, -1 dBTP)
Narration: the ElevenLabs take in vo/ (voice "Amy"), imported unchanged apart from clip gain on the opening whisper.
Foley: real-world sounds generated with ElevenLabs Sound Effects (audio/foley/, sources.json lists each prompt and
generation). Music and the interface/brand sounds (Amaka's motif, the Selmo sign-off) are synthesized here from
oscillators and noise: no samples, no third-party audio. The music and effects duck under every phrase of the voice."""
import json, os, subprocess, sys
import numpy as np
from scipy.io import wavfile
from scipy.ndimage import maximum_filter1d
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from dsp import *  # noqa

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'out')
FOLEY = os.path.join(HERE, 'foley')
os.makedirs(OUT, exist_ok=True)
TL = json.load(open(os.path.join(HERE, 'timeline.json')))
VO_FILE = os.path.join(HERE, '..', 'vo', 'narration_elevenlabs_v4_takeA.mp3')
DUR = TL['duration']
BEAT = 60 / TL['bpm']
S16 = BEAT / 4
DROP = TL['drop']
s1, s3, s4, s5, s7, s8, s9, s10, s12, s13 = (TL[k] for k in ('s1', 's3', 's4', 's5', 's7', 's8', 's9', 's10', 's12', 's13'))
LOGO = s13['logo']


def at(bar, step=0.0):
    """time of a 16th step inside a bar; bar 0 starts at the drop ("Meet Amaka")."""
    return DROP + (bar * 16 + step) * S16


# ------------------------------------------------------------------ form (bars from the drop)
def section(bar):
    for name, last in (('intro', -9), ('travel', -7), ('busy', -4), ('lost', -2), ('build', -1), ('reveal', 1), ('where', 2),
                       ('chat', 7), ('morning', 9), ('rise', 10), ('system', 18), ('gather', 21), ('fold', 22), ('more', 24),
                       ('cta', 27)):
        if bar <= last:
            return name
    return 'logo'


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
    if bar >= 28:
        return 'Abmaj9'
    return MINOR[(bar + 12) % 4] if bar < 0 else MAJOR[bar % 4]


def stereo(x, w=0.85, flip=False):
    return np.stack([x * w, x], 1) if flip else np.stack([x, x * w], 1)


# ------------------------------------------------------------------ music
def build_music():
    drums, bass, keys, padb, perc, clock = (Bus(DUR) for _ in range(6))
    LD = [(0, 0, 3), (3, 0, 2), (6, 7, 2), (10, 0, 2), (12, 12, 2), (14, 7, 2)]
    LD_LIGHT = [(0, 0, 3), (6, 7, 2), (10, 0, 2)]
    stop = LOGO - 0.03                                   # the CTA groove stops dead on the logo
    for bar in range(-11, 31):
        t0 = at(bar)
        if t0 > DUR:
            break
        sec = section(bar)
        root, voic = CH[chord_at(bar)]
        groove = sec in ('busy', 'reveal', 'where', 'chat', 'system', 'gather', 'cta')

        def on(x):
            return 0 <= x < DUR and not (sec == 'cta' and x >= stop) and not (sec == 'fold' and x < s10['collapse'][1] - .05)

        # ---------------- shaker
        if groove or sec in ('travel', 'rise', 'more') or (sec == 'lost' and bar == -3):
            for s in range(16):
                x = at(bar, s)
                if not on(x) or (sec == 'lost' and x > s4['dimA'] + 1.0) or (sec in ('travel', 'rise') and s % 2) or (sec == 'more' and bar == 23 and s % 2):
                    continue
                acc = 0.42 if s % 4 == 2 else (0.26 if s % 2 else 0.16)
                g = 0.55 if sec in ('travel', 'rise') else 0.68 if sec in ('chat', 'more') else 0.82
                perc.add(shaker(acc, 0.03 + 0.02 * (s % 4 == 2)), x + (0.006 if s % 2 else 0), g, 0.3 if s % 2 else -0.15)
        # a quiet clock while the customer waits
        if sec in ('lost', 'build'):
            for s in range(0, 16, 2):
                x = at(bar, s)
                if s4['dimA'] + 0.2 < x < s5['push'][0]:
                    clock.add(click(0.5, 2600, 0.003), x, 0.3, 0.4 if (s // 2) % 2 else -0.4)

        # ---------------- kick
        steps = ()
        if groove:
            steps = (0, 4, 8, 12)
        if bar == 0:
            steps = (0,)
        if sec == 'rise':
            steps = (8, 12)
        if sec == 'more' and bar == 24:
            steps = (0, 8)
        for s in steps:
            x = at(bar, s)
            if on(x):
                drums.add(kick(0.75 if sec == 'chat' else 0.92), x, 0.55)
        if bar in (0, 11, 25):
            drums.add(kick(1.0), t0, 0.62)                 # downbeats that land a section

        # ---------------- clap / rim
        if groove and bar not in (0,):
            for s in (4, 12):
                if on(at(bar, s)):
                    drums.add(clap(0.8), at(bar, s), 0.34 if sec == 'chat' else 0.46, 0.05)
        if sec in ('intro', 'travel') and bar >= -10:
            for s in (4, 12):
                if on(at(bar, s)):
                    drums.add(rim(0.55), at(bar, s), 0.24 if sec == 'intro' else 0.3, -0.2)
        if sec in ('busy', 'chat', 'cta'):
            for s in (7, 15):
                if on(at(bar, s)):
                    drums.add(rim(0.35), at(bar, s), 0.2, -0.3)
        if bar == 21:                                        # "all working together": a clap run into the fold
            for s in range(8, 16):
                drums.add(clap(0.4 + 0.04 * s), at(bar, s), 0.2 + 0.02 * (s - 8), 0.05 * (-1) ** s)

        # ---------------- congas
        if sec in ('busy', 'system', 'cta') or bar in (5, 6, 20, 21):
            for s, f, v in ((3, 300, .6), (6, 410, .45), (11, 300, .55), (14, 410, .5)):
                if on(at(bar, s)):
                    perc.add(conga(f, v), at(bar, s), 0.32, 0.35 if f > 350 else -0.35)

        # ---------------- log drum
        pat = LD_LIGHT if sec in ('travel', 'more') or bar == 0 else LD if groove else None
        for s, iv, d in (pat or ()):
            x = at(bar, s)
            if on(x):
                f = hz(root) * 2 ** (iv / 12)
                bass.add(logdrum(f, d * S16 * 1.1, 0.85 if s == 0 else 0.7, bend=-0.03 if s == 14 else 0), x, 0.6)

        # ---------------- rhodes
        hits = [(0, 5, 0.75), (7, 2, 0.55), (10, 4, 0.6)]
        if sec == 'intro':
            hits = [(0, 10, 0.55)] if bar >= -10 else []
        if sec == 'lost':
            hits = [(0, 14, 0.5)]
        if sec in ('build', 'rise'):
            hits = []
        if bar == 0:
            hits = [(0, 14, 0.9)]
        if sec == 'morning':
            hits = [(0, 12, 0.6)] if bar == 8 else [(0, 7, 0.5), (8, 6, 0.45)]
        if sec == 'fold':
            hits = []
        if sec == 'more':
            hits = [(0, 7, 0.7), (8, 7, 0.6)]
        if sec == 'logo':
            hits = [(0, 30, 0.7)] if bar == 28 else []
        for s, d, v in hits:
            x = at(bar, s)
            if on(x):
                keys.add(stereo(sum(rhodes(hz(n), d * S16, v) for n in voic), flip=bool(s % 2)), x, 0.13)
        # the message crossing the city: a rising marimba line, one note per 8th
        if sec == 'travel':
            line = ['C5', 'Eb5', 'F5', 'Ab5', 'C6', 'Ab5', 'F5', 'Eb5'] if bar == -8 else ['F5', 'Ab5', 'C6', 'Eb6', 'F6', 'Eb6', 'C6', 'Ab5']
            for i, n in enumerate(line):
                keys.add(marimba(hz(n), 0.45, 0.32), at(bar, i * 2), 0.07, -0.4 + 0.1 * i)

        # ---------------- pad
        if sec in ('reveal', 'where', 'chat', 'morning', 'system', 'gather', 'more', 'cta') or bar == 28:
            pv = [hz(n) for n in voic] + [hz(root) * 2]
            padb.add(pad(pv, (40 if bar == 28 else 16) * S16, att=0.25 if bar in (0, 11, 25) else 0.5, rel=3.2 if bar == 28 else 1.0,
                         bright=2200 if sec in ('cta', 'logo') else 1600), t0, 0.28 if sec == 'chat' else 0.4)
        # ---------------- marimba counter-riff (keeps the chat and the platform moving)
        if bar in (5, 6, 13, 14, 17, 18, 26, 27):
            for s, n in [(2, 'Eb5'), (5, 'C5'), (8, 'Ab4'), (11, 'Bb4'), (14, 'C5')]:
                if on(at(bar, s)):
                    keys.add(marimba(hz(n), 0.42, 0.3), at(bar, s), 0.085, 0.45)

    # beds and moves
    padb.add(pad([hz(n) for n in ['F3', 'Ab3', 'C4', 'Eb4']], at(-8) + 0.3, att=0.9, rel=1.4, bright=1100), 0.0, 0.5)     # midnight
    padb.add(pad([hz(n) for n in ['Db3', 'F3', 'Ab3', 'C4']], at(-6) - at(-8), att=0.6, rel=0.6, bright=1500), at(-8), 0.4)  # the city
    padb.add(pad([hz(n) for n in ['C3', 'G3', 'Bb3', 'Eb4']], DROP - s4['dimA'], att=0.6, rel=0.3, bright=900), s4['dimA'], 0.55)
    padb.add(swell(DROP - 0.55 - at(-1), 300, 6000, 0.5), at(-1), 0.4)                         # "What if..." leans in
    padb.add(swell(at(11) - at(10) + 0.2, 300, 7500, 0.55), at(10) - 0.2, 0.45)                 # into the platform
    padb.add(swell(s10['collapse'][1] - s10['together'][0], 300, 8000, 0.5), s10['together'][0], 0.4)
    padb.add(swell(at(25) - at(24), 400, 8000, 0.5), at(24), 0.42)                              # into the CTA
    bass.add(sub_drop(62, 40, 2.4, 0.9), LOGO, 0.5)                                            # the logo lands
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


# ------------------------------------------------------------------ foley (ElevenLabs Sound Effects, chosen takes)
_FCACHE = {}


def foley(name):
    if name not in _FCACHE:
        path = os.path.join(FOLEY, name + '.mp3')
        r = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True)
        x = np.frombuffer(r.stdout, np.float32).astype(np.float64).reshape(-1, 2)
        kind, ref = NORM[name]                            # takes arrive at very different levels: level them first
        if kind == 'rms':
            m = x.mean(1); blk = SR // 20; n = len(m) // blk
            e = np.sqrt((m[:n * blk].reshape(n, blk) ** 2).mean(1)); lvl = 20 * np.log10(np.median(e) + 1e-12)
        else:
            lvl = 20 * np.log10(np.abs(x).max() + 1e-12)
        _FCACHE[name] = x * 10 ** ((ref - lvl) / 20)
    return _FCACHE[name]


# ambiences to a -20 dBFS median level, one-shots and typing to a -1 dBFS peak; the cue gains below are set from there
NORM = {n: ('rms', -20) for n in ('night_room', 'night_city', 'shop_day', 'morning')}
NORM.update({n: ('pk', -1) for n in ('glass_tap', 'thumb_typing', 'keys', 'phone_buzz', 'tote_down', 'tape', 'label_slap', 'moto_away')})
DB = lambda d: 10 ** (d / 20)


def clip(name, start=0.0, dur=None, fi=0.02, fo=0.08, rate=1.0):
    x = foley(name)
    if rate != 1.0:                                       # varispeed (pitch and time together), for variety on repeats
        idx = np.arange(0, len(x) - 1, rate)
        x = np.stack([np.interp(idx, np.arange(len(x)), x[:, c]) for c in (0, 1)], 1)
    i = int(start * SR)
    x = x[i:] if dur is None else x[i:i + int(dur * SR)]
    x = x.copy()
    nfi, nfo = min(len(x), int(fi * SR)), min(len(x), int(fo * SR))
    if nfi:
        x[:nfi] *= np.linspace(0, 1, nfi)[:, None]
    if nfo:
        x[-nfo:] *= np.linspace(1, 0, nfo)[:, None] ** 1.5
    return x


SRC = json.load(open(os.path.join(FOLEY, 'sources.json')))   # per sound: the take and where its useful part starts


def amb(fx, name, t, dur, gain, fi=0.4, fo=0.6):
    """an ambience bed for dur seconds; looped with a crossfade if the take is shorter"""
    o = SRC[name].get('start', 0.0)
    x = foley(name)[int(o * SR):]
    need = int((dur + fo) * SR)
    if len(x) < need:
        xf = int(0.5 * SR)
        out = x.copy()
        while len(out) < need:
            r = np.linspace(0, 1, xf)[:, None]
            out = np.concatenate([out[:-xf], out[-xf:] * (1 - r) + x[:xf] * r, x[xf:]])
        x = out
    x = x[:need].copy()
    nfi, nfo = int(fi * SR), int(fo * SR)
    x[:nfi] *= np.linspace(0, 1, nfi)[:, None]
    x[-nfo:] *= np.linspace(1, 0, nfo)[:, None]
    fx.add(x, t, gain)


def hit(fx, name, t, gain, rate=1.0, dur=None):
    """a one-shot: its transient (SRC[name]['onset']) lands on t"""
    o = SRC[name].get('onset', 0.0) / rate                # in the varispeeded clip's own time
    fx.add(clip(name, start=max(0.0, o - 0.03), dur=dur, fi=0.005, rate=rate), t - min(o, 0.03), gain)


# ------------------------------------------------------------------ sound design
def build_sfx():
    fx, room = Bus(DUR), Bus(DUR)
    seen = {}
    for c in TL['sfx']:
        t, n, v, d = c['t'], c['name'], c.get('v', 1.0), c.get('dur', 0)
        seen[n] = seen.get(n, 0) + 1
        if n in ('reply', 'incoming') and seen[n] > 2:
            v *= 0.63                         # the chat keeps moving, but the message sounds step back after the first two
        if n == 'night_room':
            amb(fx, 'night_room', t, d, DB(-14), fi=0.05 if t < 0.1 else 0.5)
        elif n == 'night_city':
            amb(fx, 'night_city', t, d, DB(-11))
        elif n == 'shop_day':
            amb(fx, 'shop_day', t, d, DB(-13), fi=0.25)
        elif n == 'morning':
            amb(fx, 'morning', t, d, DB(-11), fi=0.8, fo=0.9)
        elif n == 'open_hit':                 # frame one: the split slams shut
            fx.add(thump(58, 0.35, 1.0), t, 0.55)
            fx.add(filt(noise(int(0.25 * SR)), 'lp', 900) * np.exp(-np.arange(int(0.25 * SR)) / SR / 0.05), t, 0.25)
        elif n == 'glass_tap':
            hit(fx, 'glass_tap', t, 0.3 * v)
        elif n == 'thumb_typing':
            fx.add(clip('thumb_typing', SRC['thumb_typing'].get('start', 0), d + 0.1, 0.01, 0.06), t, 0.3)
        elif n == 'backspace':
            fx.add(clip('thumb_typing', SRC['thumb_typing'].get('start', 0) + 1.3, d + 0.05, 0.01, 0.06, rate=1.08), t, 0.22)
        elif n == 'keys':
            fx.add(clip('keys', SRC['keys'].get('start', 0), d + 0.1, 0.01, 0.08), t, 0.26)
        elif n == 'phone_buzz':
            hit(fx, 'phone_buzz', t, 0.42, dur=1.15)
        elif n == 'tote_down':
            hit(fx, 'tote_down', t, 0.42 * v, rate=(1.0, 0.94, 1.06)[c['i']], dur=0.8)
        elif n == 'tape':
            hit(fx, 'tape', t, 0.36, dur=1.1)
        elif n == 'label_slap':
            hit(fx, 'label_slap', t, 0.4, dur=0.7)
        elif n == 'moto_away':
            hit(fx, 'moto_away', t, 0.3, dur=4.5)
        elif n == 'msg_send':                 # a soft upward pop: the message leaves
            nn = int(0.09 * SR); x = np.sin(phase(np.linspace(520, 1100, nn))) * env(nn, 0.002, 0.03)
            fx.add(x, t, 0.22, 0.1); fx.add(air(0.35, 900, 4200, 0.4), t, 0.14, 0.2)
        elif n == 'whip':                     # camera whips: breath of air, low and short (no whoosh)
            fx.add(air(0.26, 500, 2200, 0.5), t - 0.05, 0.16 * v, 0.1)
        elif n == 'ping_off':
            f = [cents(hz('Eb5'), 48), cents(hz('F5'), -38), cents(hz('Ab5'), 31)][c['i']]   # out of tune: not yet
            x = bell(f, 0.6, 0.5)
            fx.add(x, t, 0.3, (-0.4, 0, 0.4)[c['i']]); room.add(x, t, 0.4)
        elif n == 'drop':
            fx.add(sub_drop(70, 38, 1.4, 0.9), t, 0.55)
            nn = int(0.6 * SR); tt_ = np.arange(nn) / SR
            fx.add(filt(noise(nn), 'hp', 3000) * np.exp(-tt_ / 0.25) * 0.25, t, 0.18)
        elif n == 'motif_amaka':              # Eb5 F5 Ab5: the pings' notes, in tune now
            for i, note in enumerate(['Eb5', 'F5', 'Ab5']):
                x = marimba(hz(note), 0.8, 0.5)
                fx.add(x, t + i * 0.075, 0.26, (-0.15, 0, 0.15)[i]); room.add(x, t + i * 0.075, 0.4)
        elif n == 'channel':                  # each channel lights: her motif, one note each
            x = marimba(hz(['Eb5', 'F5', 'Ab5'][c['i']]), 0.5, 0.35)
            fx.add(x, t, 0.2, (-0.35, 0, 0.35)[c['i']]); room.add(x, t, 0.3)
        elif n == 'incoming':                 # Tobi's messages
            x = udu(hz('F3'), 0.9)
            fx.add(x, t, 0.4 * v, 0.18); room.add(x, t, 0.2 * v)
        elif n == 'reply':                    # Amaka's replies
            x = udu(hz('Eb4'), 0.85)
            fx.add(x, t, 0.36 * v, -0.18); room.add(x, t, 0.2 * v)
        elif n == 'tick':
            fx.add(marimba(hz('C6'), 0.35, 0.08), t, 0.28 * v, 0.4)
        elif n == 'card':                     # the payment link card settles
            fx.add(thump(150, 0.05, 0.6), t, 0.3); fx.add(marimba(hz('Ab5'), 0.3, 0.2), t + 0.04, 0.14, 0.2)
        elif n == 'order_alert':              # Selmo's notification: Ab5 then Eb6, once
            for i, note in enumerate(['Ab5', 'Eb6']):
                x = bell(hz(note), 0.6, 0.6)
                fx.add(x, t + i * 0.12, 0.28, 0.1); room.add(x, t + i * 0.12, 0.32)
        elif n == 'push_through':
            fx.add(air(0.75, 500, 3800, 0.55), t, 0.26)
        elif n == 'confirm':
            fx.add(marimba(hz('Eb6'), 0.4, 0.15), t, 0.2, 0.3)
        elif n == 'store_live':
            for i, note in enumerate(['Ab5', 'C6', 'Eb6']):
                x = bell(hz(note), 0.28, 0.8)
                fx.add(x, t + i * 0.06, 0.15, (-0.2, 0, 0.2)[i]); room.add(x, t + i * 0.06, 0.2)
        elif n == 'counter_flick':
            fx.add(click(0.7, 2400, 0.004), t, 0.22 * v, 0.3); fx.add(click(0.5, 2000, 0.004), t + 0.045, 0.16 * v, 0.3)
        elif n == 'paper_slide':              # the invoice goes back into the chat
            fx.add(air(0.3, 1800, 5000, 0.45), t, 0.14, -0.2); fx.add(marimba(hz('C6'), 0.3, 0.12), t + 0.22, 0.14, -0.2)
        elif n == 'payment_success':          # money arrives: a warm two-note answer to the alert
            for i, note in enumerate(['Eb5', 'Ab5']):
                x = bell(hz(note), 0.55, 0.9)
                fx.add(x, t + i * 0.09, 0.24); room.add(x, t + i * 0.09, 0.3)
        elif n == 'stop':
            note = ['Ab2', 'C3', 'Eb3', 'F3', 'Ab3'][c['i']]
            fx.add(logdrum(hz(note), 0.55, 1.0), t, 0.26)
            fx.add(marimba(hz(note) * 4, 0.25, 0.2), t, 0.15, 0.3)
        elif n == 'gather':
            dd = s10['collapse'][1] - t
            fx.add(swell(dd, 300, 8000, 0.6), t, 0.4)
            fx.add(thump(90, 0.12, 0.7), t + dd, 0.4)
        elif n == 'bloom':
            for i, note in enumerate(['Ab4', 'C5', 'Eb5', 'G5']):
                x = bell(hz(note), 0.35, 1.6)
                fx.add(x, t + i * 0.05, 0.13); room.add(x, t + i * 0.05, 0.28)
        elif n == 'cta_hit':
            fx.add(thump(64, 0.2, 1.0), t, 0.42)
            for i, note in enumerate(['Eb5', 'F5', 'Ab5']):   # her motif once more, as the invitation opens
                fx.add(marimba(hz(note), 0.6, 0.4), t + 0.1 + i * 0.075, 0.18, (-0.15, 0, 0.15)[i])
        elif n == 'pill':
            fx.add(click(0.8, 1900, 0.004), t, 0.24); fx.add(marimba(hz('Ab5'), 0.35, 0.15), t + 0.02, 0.16)
        elif n == 'logo_hit':
            fx.add(thump(55, 0.4, 1.0), t, 0.5)
            for i, note in enumerate(['Ab3', 'Eb4', 'C5']):
                x = bell(hz(note), 0.4, 2.2)
                fx.add(x, t, 0.12, (-0.2, 0, 0.2)[i]); room.add(x, t, 0.3)
        elif n == 'motif_selmo':              # "Sel-mo": C5 then Ab4 on the next beat
            for i, (note, dt) in enumerate([('C5', 0), ('Ab4', BEAT)]):
                x = bell(hz(note), 0.75, 1.3)
                fx.add(x, t + dt, 0.24, (-0.1, 0.1)[i]); room.add(x, t + dt, 0.35)
        else:
            raise SystemExit(f'no sound for cue {n}')
    fx.x += convolve(room.x, reverb_ir(1.2, bright=7000, seed=11)) * 0.5
    return fx.x


# ------------------------------------------------------------------ narration + mix
WORDS = json.load(open(os.path.join(HERE, '..', 'vo', 'words.json')))


def load_vo():
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', VO_FILE, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'],
                       capture_output=True, check=True)
    x = np.frombuffer(r.stdout, np.float32).astype(np.float64)
    out = np.zeros(int(DUR * SR) + SR * 4)
    out[:len(x)] = x
    # clip gain on the whispered opening, so it reads on a phone speaker: "It's midnight." +10 dB, the next line +5 dB
    g = np.ones_like(out)
    w = WORDS['words']

    def span(i0, i1, db):
        a, b = int((w[i0]['s'] - 0.06) * SR), int((w[i1]['e'] + 0.12) * SR)
        g[a:b] = np.maximum(g[a:b], 10 ** (db / 20))
    span(0, 1, 10)                                                         # "It's midnight."
    k = next(i for i in range(2, len(w)) if w[i]['w'].endswith('.'))      # the next sentence
    span(2, k, 5)
    g = np.convolve(g, np.ones(int(0.04 * SR)) / int(0.04 * SR), 'same')       # no steps
    return filt(out * g, 'hp', 70)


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
