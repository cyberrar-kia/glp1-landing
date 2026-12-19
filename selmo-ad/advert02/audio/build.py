"""Advert 02 ("Why are you still running your business without a website?"): sound design and final mix.
   node film/tools/export_timeline.js && python3 audio/build.py
   -> audio/out/{vo,sfx}.wav (stems), mix_premaster.wav, mix.wav (-14 LUFS integrated, -1 dBTP, 48 kHz stereo)

Narration: vo/narration_final.flac, the ElevenLabs take (voice "Amy", eleven_v4) assembled by vo/build_final.py,
imported unchanged (a 70 Hz high-pass only).
Real-world sounds (boutique bed, phone buzz, typing, laptop keys, screen tap, tote thud) are the licensed ElevenLabs
Sound Effects takes made for the first Selmo ad: ../film/audio/foley/, listed with prompts and generation ids in
its sources.json. Every other sound (interface ticks, pops, swells, the Selmo chime and sign-off) is synthesized
here from oscillators and noise with ../film/audio/dsp.py: no samples, no third-party audio.
No music yet (held at the client's request): the mix leaves room for a licensed track to be added later.
The effects duck under every phrase of the voice, so the narration always leads."""
import json, os, subprocess, sys
import numpy as np
from scipy.io import wavfile
from scipy.ndimage import maximum_filter1d

HERE = os.path.dirname(os.path.abspath(__file__))
V4 = os.path.normpath(os.path.join(HERE, '..', '..', 'film', 'audio'))
sys.path.insert(0, V4)
from dsp import *  # noqa: E402,F401,F403  (SR, Bus, filt, env, phase, noise, air, click, thump, swell, bell, marimba, udu ...)

OUT = os.path.join(HERE, 'out')
FOLEY = os.path.join(V4, 'foley')
os.makedirs(OUT, exist_ok=True)
TL = json.load(open(os.path.join(HERE, 'timeline.json')))
VO_FILE = os.path.join(HERE, '..', 'vo', 'narration_final.flac')
DUR = TL['duration']
DB = lambda d: 10 ** (d / 20)
R = np.random.default_rng(2026_12_19)

# ------------------------------------------------------------------ licensed foley (ElevenLabs Sound Effects)
SRC = json.load(open(os.path.join(FOLEY, 'sources.json')))
NORM = {'shop_day': ('rms', -20)}
NORM.update({n: ('pk', -1) for n in ('glass_tap', 'thumb_typing', 'keys', 'phone_buzz', 'tote_down')})
_FC = {}


def foley(name):
    if name not in _FC:
        r = subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(FOLEY, name + '.mp3'), '-ac', '2', '-ar', str(SR),
                            '-f', 'f32le', '-'], capture_output=True, check=True)
        x = np.frombuffer(r.stdout, np.float32).astype(np.float64).reshape(-1, 2)
        kind, ref = NORM[name]                    # the takes arrive at very different levels: level them first
        if kind == 'rms':
            m = x.mean(1); blk = SR // 20; n = len(m) // blk
            lvl = 20 * np.log10(np.median(np.sqrt((m[:n * blk].reshape(n, blk) ** 2).mean(1))) + 1e-12)
        else:
            lvl = 20 * np.log10(np.abs(x).max() + 1e-12)
        _FC[name] = x * DB(ref - lvl)
    return _FC[name]


def clip(name, start=0.0, dur=None, fi=0.02, fo=0.08, rate=1.0):
    x = foley(name)
    if rate != 1.0:
        idx = np.arange(0, len(x) - 1, rate)
        x = np.stack([np.interp(idx, np.arange(len(x)), x[:, c]) for c in (0, 1)], 1)
    i = int(start * SR)
    x = (x[i:] if dur is None else x[i:i + int(dur * SR)]).copy()
    nfi, nfo = min(len(x), int(fi * SR)), min(len(x), int(fo * SR))
    if nfi: x[:nfi] *= np.linspace(0, 1, nfi)[:, None]
    if nfo: x[-nfo:] *= np.linspace(1, 0, nfo)[:, None] ** 1.5
    return x


def amb(bus, name, t, dur, gain, fi=0.3, fo=0.5):
    x = clip(name, SRC[name].get('start', 0.0), dur + fo, fi, fo)
    bus.add(x, t, gain)


def hit(bus, name, t, gain, rate=1.0, dur=None, p=0.0):
    """a one-shot whose transient (SRC[name]['onset']) lands on t"""
    o = SRC[name].get('onset', 0.0) / rate
    x = clip(name, start=max(0.0, o - 0.03), dur=dur, fi=0.005, rate=rate)
    if p:
        x = x * np.array([1 - max(0, p), 1 + min(0, p)])
    bus.add(x, t - min(o, 0.03), gain)


# ------------------------------------------------------------------ original synthesized sounds
def blip(f0, f1, dur=0.09, dec=0.03):
    n = int(dur * SR)
    return np.sin(phase(np.geomspace(f0, f1, n))) * env(n, 0.002, dec)


def crinkle(dur, density=55, lo=1800, hi=9000):
    """paper / tissue rustle: a bed of band-passed noise with dense random crackles."""
    n = int(dur * SR); t = np.arange(n) / SR
    bed = filt(noise(n), 'bp', (lo, hi)) * (0.25 + 0.75 * np.abs(np.sin(np.pi * t / 0.37)) ** 2) * 0.35
    cr = np.zeros(n)
    for k in R.uniform(0, dur, int(density * dur)):
        i = int(k * SR); m = int(R.uniform(0.004, 0.02) * SR)
        if i + m < n:
            cr[i:i + m] += noise(m) * np.exp(-np.arange(m) / (m / 3)) * R.uniform(0.3, 1.0)
    x = bed + filt(cr, 'bp', (lo * 1.2, hi))
    e = np.clip(t / 0.05, 0, 1) * np.clip((dur - t) / 0.15, 0, 1)
    return x * e


def scratch(dur=0.22):
    """felt pen striking a number through: a short rough band of noise with a stroke envelope."""
    n = int(dur * SR); t = np.arange(n) / SR
    rough = 1 + 0.6 * np.sign(np.sin(2 * np.pi * 38 * t + R.uniform(0, 6)))
    x = filt(noise(n), 'bp', (1400, 5200)) * rough * np.sin(np.pi * t / dur) ** 0.7
    return x


def ringback(cycles=1):
    """a phone ringing out on the line (400 + 450 Hz, 0.4 on / 0.2 off / 0.4 on), heard small, as through a handset."""
    seg = []
    for _ in range(cycles):
        for on, off in ((0.4, 0.2), (0.4, 0.0)):
            n = int(on * SR); t = np.arange(n) / SR
            seg.append((np.sin(2 * np.pi * 400 * t) + np.sin(2 * np.pi * 450 * t)) * np.clip(t / 0.01, 0, 1) * np.clip((on - t) / 0.01, 0, 1))
            seg.append(np.zeros(int(off * SR)))
    return filt(filt(np.concatenate(seg), 'hp', 300), 'lp', 3400) * 0.5


BRAND = ['Ab5', 'C6', 'Eb6']                       # the Selmo chime (store live / order alert), shared with the first ad


def build_sfx():
    fx, room = Bus(DUR), Bus(DUR)
    s3, s5, s6, s8 = TL['s3'], TL['s5'], TL['s6'], TL['s8']
    for c in TL['sfx']:
        t, n, v, d, i = c['t'], c['name'], c.get('v', 1.0), c.get('dur', 0.0), c.get('i', 0)
        if n == 'hook_hit':                       # frame one: the question slams in
            fx.add(thump(56, 0.32, 1.0), t, 0.55)
            m = int(0.3 * SR)
            fx.add(filt(noise(m), 'lp', 1200) * np.exp(-np.arange(m) / SR / 0.06), t, 0.28)
            fx.add(click(1.0, 2600, 0.006), t, 0.3)
        elif n == 'shop_room':                    # her boutique, busy and alive
            amb(fx, 'shop_day', t, d, DB(-13), fi=0.04 if t < 0.1 else 0.3)
        elif n == 'push_through':
            fx.add(air(0.75, 500, 3800, 0.6), t - 0.15, 0.48 * v)
        elif n == 'hollow_tick':                  # the empty frame: a hollow knock
            x = udu(hz('C4'), 0.8)
            fx.add(x, t, 0.26, 0.2); room.add(x, t, 0.25)
        elif n == 'build_ticks':                  # the store builds itself, tile by tile, up the scale
            notes = ['Ab4', 'C5', 'Eb5', 'F5', 'Ab5', 'C6', 'Eb6', 'F6']
            for k, note in enumerate(notes):
                tk = t + d * k / len(notes)
                fx.add(marimba(hz(note), 0.55, 0.12), tk, 0.21, (k / (len(notes) - 1)) * 0.6 - 0.3)
                fx.add(click(0.6, 2400, 0.003), tk, 0.08)
        elif n == 'free_pop':                     # FREE pops on
            fx.add(blip(600, 1500, 0.1, 0.035), t, 0.24)
            for k, note in enumerate(BRAND):
                x = bell(hz(note), 0.4, 0.6)
                fx.add(x, t + 0.03 + k * 0.045, 0.13, (-0.2, 0, 0.2)[k]); room.add(x, t + 0.03 + k * 0.045, 0.2)
        elif n == 'clock_tick':                   # the five-minute timer
            k = 0
            while k * 0.25 < d:
                fx.add(click(0.8, (3000, 2300)[k % 2], 0.003), t + k * 0.25, 0.2, 0.25)
                k += 1
        elif n == 'riser':
            fx.add(swell(d, 300, 7000, 0.7), t, 0.22)
        elif n == 'whip':                         # scene change: a quick breath of air, no cartoon whoosh
            fx.add(air(0.32, 450, 3000, 0.7), t - 0.08, 0.24 * v)
        elif n == 'dm_notify':                    # Kemi's DM lands on Nkem's phone
            hit(fx, 'phone_buzz', t, 0.28, dur=0.6)
            x = blip(880, 1320, 0.12, 0.05)
            fx.add(x, t, 0.2); fx.add(blip(1320, 1760, 0.12, 0.06), t + 0.1, 0.16); room.add(x, t, 0.2)
        elif n == 'dm_in':                        # a message arrives in the thread
            x = udu(hz(('F3', 'G3', 'F3', 'Ab3')[i % 4]), 0.9)
            fx.add(x, t, 0.36 * v, 0.18); room.add(x, t, 0.18 * v)
        elif n == 'sheet_up':                     # her gallery slides up
            fx.add(air(0.32, 1400, 4800, 0.6), t - 0.05, 0.4, -0.1)
            fx.add(thump(160, 0.05, 0.6), t + 0.22, 0.4)
        elif n == 'photo_send':                   # six photos, one by one
            f = 520 * 2 ** (i / 24)
            fx.add(blip(f, f * 2.1, 0.09, 0.03), t, 0.28, 0.1)
            fx.add(air(0.3, 900, 4200, 0.4), t, 0.13, 0.2)
        elif n == 'typing':                       # thumbs on glass (the customer typing; later the WEBSITE comment)
            fx.add(clip('thumb_typing', SRC['thumb_typing'].get('start', 0), d + 0.1, 0.01, 0.06), t, 0.3)
        elif n == 'leave_tone':                   # "Ok, let me think about it": the sale walks away
            for k, (note, dt) in enumerate((('Eb5', 0.0), ('Bb4', 0.16))):
                nn = int(1.0 * SR); tt_ = np.arange(nn) / SR
                f = hz(note) * (1 - 0.03 * np.clip(tt_ / 0.8, 0, 1))
                x = (np.sin(phase(f)) + 0.25 * np.sin(phase(2 * f)) * np.exp(-tt_ / 0.1)) * env(nn, 0.004, 0.35)
                fx.add(x, t + dt, 0.18); room.add(x, t + dt, 0.25)
        elif n == 'reverse_swell':                # the photos lift out of the chat
            fx.add(swell(d, 300, 8000, 0.6), t, 0.9)
        elif n == 'snap':                         # ...and click into the store grid
            fx.add(thump(150, 0.05, 0.7), t, 0.3)
            fx.add(click(0.9, 2200, 0.004), t, 0.22)
            fx.add(marimba(hz('Eb6'), 0.5, 0.15), t + 0.02, 0.16)
        elif n == 'site_chime':                   # the store is live
            for k, note in enumerate(BRAND):
                x = bell(hz(note), 0.32, 0.8)
                fx.add(x, t + k * 0.06, 0.17, (-0.2, 0, 0.2)[k]); room.add(x, t + k * 0.06, 0.22)
        elif n == 'shimmer':                      # her phone turns to us
            for k, note in enumerate(['Eb6', 'G6', 'Bb6', 'Eb7']):
                x = bell(hz(note), 0.22, 0.5)
                fx.add(x, t + k * 0.04, 0.11, (-0.3, -0.1, 0.1, 0.3)[k]); room.add(x, t + k * 0.04, 0.16)
            fx.add(air(0.5, 2000, 7000, 0.35), t, 0.08)
        elif n == 'scroll':                       # a swipe up the store, with soft detents
            fx.add(air(d, 1100, 3200, 0.6), t, 0.45, 0.1)
            for k in range(5):
                fx.add(click(0.5, 2100, 0.003), t + d * (1 - (1 - k / 5) ** 1.6), 0.12, 0.2)
        elif n == 'ui_tick':
            fx.add(marimba(hz('C6'), 0.7, 0.1), t, 0.45 * v, 0.35)
        elif n == 'tap_add':                      # "Add to cart"
            hit(fx, 'glass_tap', t, 0.4)
            fx.add(marimba(hz('Ab5'), 0.6, 0.15), t + 0.03, 0.26, 0.2)
            fx.add(marimba(hz('Eb6'), 0.6, 0.18), t + 0.11, 0.26, 0.2)
        elif n == 'filter_down':                  # "But here's something...": the room goes quiet
            fx.add(air(0.7, 3200, 380, 0.5), t - 0.1, 0.14)
            fx.add(sub_drop(66, 40, 1.0, 0.7), t, 0.3)
        elif n == 'low_thud':                     # the five jobs appear
            fx.add(thump(70, 0.22, 1.0), t, 0.4)
        elif n == 'paper_scratch':                # inventory: counts struck through
            for k in range(3):
                fx.add(scratch(R.uniform(0.16, 0.24)), t + k * 0.24, 0.12, -0.3)
        elif n == 'keys':                         # invoices typed by hand
            fx.add(clip('keys', SRC['keys'].get('start', 0), d + 0.1, 0.01, 0.08), t, 0.7, 0.2)
        elif n == 'waiting_tick':                 # "did the transfer come in?"
            k = 0
            while k * 0.14 < d:
                fx.add(click(0.6, 1900, 0.003), t + k * 0.14, 0.36, -0.2)
                k += 1
        elif n == 'dial_tone':                    # arranging the pickup: a phone ringing out
            fx.add(ringback(1), t, 0.2, 0.25)
        elif n == 'ping_pile':                    # orders and messages pile up, faster and out of tune
            k, tk = 0, t
            pitches = [cents(hz('Eb5'), 40), cents(hz('F5'), -35), cents(hz('Ab5'), 30), cents(hz('C6'), -25), cents(hz('Bb5'), 45)]
            while tk < t + d - 0.05:
                x = bell(pitches[k % 5], 0.5, 0.35)
                g = 0.16 + 0.18 * (tk - t) / d
                fx.add(x, tk, g, R.uniform(-0.6, 0.6)); room.add(x, tk, g)
                k += 1
                tk += 0.42 * (0.84 ** k) + 0.06
        elif n == 'freeze_cut':                   # everything stops
            fx.add(thump(48, 0.3, 1.0), t, 0.45)
            fx.add(click(1.0, 3200, 0.004), t, 0.2)
        elif n == 'rise_tick':                    # each job lands in one place, up the scale
            note = ['Ab4', 'C5', 'Eb5', 'F5', 'Ab5'][i]
            fx.add(marimba(hz(note), 0.75, 0.3), t, 0.24, (i - 2) * 0.15)
            fx.add(thump(120, 0.05, 0.5), t, 0.16)
            room.add(marimba(hz(note), 0.75, 0.3), t, 0.25)
        elif n == 'dash_chord':                   # the dashboard
            fx.add(swell(0.6, 400, 6000, 0.5), t - 0.6, 0.14)
            for k, note in enumerate(['Ab4', 'C5', 'Eb5', 'G5']):
                x = bell(hz(note), 0.35, 1.6)
                fx.add(x, t + k * 0.05, 0.15); room.add(x, t + k * 0.05, 0.3)
        elif n == 'counter':                      # figures count up, fast then settling
            m = 22
            for k in range(m):
                tk = t + d * (1 - (1 - k / m) ** 2)
                fx.add(click(0.5, 2500, 0.003), tk, 0.1 + 0.04 * (k % 2), 0.3)
        elif n == 'whoosh_soft':
            fx.add(air(0.5, 600, 2800, 0.5), t - 0.1, 0.34)
        elif n == 'order_alert':                  # Selmo's notification (same two notes as the first ad)
            for k, note in enumerate(['Ab5', 'Eb6']):
                x = bell(hz(note), 0.6, 0.6)
                fx.add(x, t + k * 0.12, 0.28, 0.1); room.add(x, t + k * 0.12, 0.32)
        elif n == 'paper_rustle':                 # packing the order
            fx.add(crinkle(d), t, 0.16, -0.15)
        elif n == 'bag_snap':
            hit(fx, 'tote_down', t, 0.34, rate=1.08, dur=0.6)
        elif n == 'cta_hit':                      # the call to action
            fx.add(thump(62, 0.22, 1.0), t, 0.45)
            for k, note in enumerate(BRAND):
                fx.add(marimba(hz(note), 0.6, 0.4), t + 0.08 + k * 0.07, 0.18, (-0.15, 0, 0.15)[k])
        elif n == 'impact_soft':                  # the arrow points down to the button
            fx.add(thump(95, 0.08, 0.8), t, 0.26)
        elif n == 'timer_done':                   # five minutes: done
            x = bell(hz('Eb6'), 0.6, 0.7)
            fx.add(x, t, 0.22, 0.2); room.add(x, t, 0.25)
            fx.add(click(0.7, 2000, 0.003), t, 0.12)
        elif n == 'send_pop':                     # the comment posts
            fx.add(blip(520, 1100, 0.09, 0.03), t, 0.22, 0.1)
            fx.add(air(0.35, 900, 4200, 0.4), t, 0.12, 0.2)
        elif n == 'logo_hit':                     # Selmo: the sign-off of the first ad (C5 then Ab4)
            fx.add(thump(55, 0.4, 1.0), t, 0.5)
            for k, note in enumerate(['Ab3', 'Eb4', 'C5']):
                x = bell(hz(note), 0.4, 2.2)
                fx.add(x, t, 0.11, (-0.2, 0, 0.2)[k]); room.add(x, t, 0.28)
            for k, (note, dt) in enumerate((('C5', 0.12), ('Ab4', 0.66))):
                x = bell(hz(note), 0.7, 1.3)
                fx.add(x, t + dt, 0.2, (-0.1, 0.1)[k]); room.add(x, t + dt, 0.32)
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
    """0..1 'someone is speaking' curve: fast attack, slow release, a little look-ahead."""
    blk = SR // 1000
    n = len(vo) // blk
    rms = np.sqrt((vo[:n * blk].reshape(n, blk) ** 2).mean(1) + 1e-12)
    p = np.clip((20 * np.log10(rms) + 50) / 16, 0, 1)
    p = maximum_filter1d(p, 60)
    p = np.concatenate([p[40:], np.zeros(40)])
    out = np.empty_like(p); cur = 0.0
    ka, kr = np.exp(-1 / 25), np.exp(-1 / 320)
    for k, v in enumerate(p):
        cur = v + (cur - v) * (ka if v > cur else kr)
        out[k] = cur
    return np.interp(np.arange(len(vo)) / blk, np.arange(n), out)


def rms_db(x):
    return 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-12)


def limiter(x, ceiling_db=-1.5, look=0.004, release=0.08):
    c = DB(ceiling_db)
    pk = maximum_filter1d(np.abs(x).max(1), int(look * SR) * 2 + 1)
    g = np.minimum(1, c / np.maximum(pk, 1e-9))
    out = np.empty_like(g); k = np.exp(-1 / (release * SR)); cur = 1.0
    for j in range(len(g)):
        cur = g[j] if g[j] < cur else g[j] + (cur - g[j]) * k
        out[j] = cur
    return x * out[:, None]


def wav(path, x):
    wavfile.write(path, SR, (np.clip(x, -1, 1) * 32767).astype(np.int16))


def main():
    n = int(DUR * SR)
    vo = load_vo()[:n]
    sfx = build_sfx()[:n]
    p = presence(vo)[:, None]
    speech = p[:, 0] > 0.5
    vo_st = np.stack([vo, vo], 1)
    vo_st *= DB(-19 - rms_db(vo[speech]))                 # voice leads
    sfx *= 0.66                                            # fixed, so changing one cue never moves the others
    # ducking under the voice: effects' speech band down 6 dB, lows 3 dB (no music, so the effects carry the energy)
    lo = filt(sfx, 'lp', 300)
    sfx_d = lo * DB(-3 * p) + (sfx - lo) * DB(-6 * p)
    for name, x in (('vo', vo_st), ('sfx', sfx_d)):
        wav(os.path.join(OUT, f'{name}.wav'), x)
    print(f'voice over effects while speaking: {rms_db(vo_st[speech]) - rms_db(sfx_d[speech]):.1f} dB '
          f'({speech.mean() * 100:.0f}% of the film has speech)')
    mix = vo_st + sfx_d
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
