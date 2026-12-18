"""Builds the final narration from three ElevenLabs files in Amy's voice, all independently transcribed
(words_parts.json), and writes narration_v4_final.flac and words.json for align.py.
  - take A, the approved v4 narration;
  - the opening, re-voiced: take A whispered "It's midnight. Your next customer could be one message away from
    buying." The same words, full-voiced, replace its first 4.85 s (silent at the cut);
  - "Or comment AMAKA to get started.", added after "Tap the sign-up button below." in two inserted bars of the
    score (2 x 4 beats at 119.13 BPM), so everything after it, the logo included, keeps its place in the bar.
Nothing else in take A is touched.   python3 vo/build_final.py && python3 vo/align.py"""
import json, os, subprocess
import numpy as np
from scipy.io import wavfile
HERE = os.path.dirname(os.path.abspath(__file__))
SR = 44100
P = json.load(open(os.path.join(HERE, 'words_parts.json')))
TL = json.load(open(os.path.join(HERE, '..', 'audio', 'timeline.json')))


def load(f):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(HERE, f), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'],
                       capture_output=True, check=True)
    return np.frombuffer(r.stdout, np.float32).astype(np.float64)


def fade(x, a, b):          # a, b: fade-in and fade-out lengths in seconds
    x = x.copy(); na, nb = int(a * SR), int(b * SR)
    if na: x[:na] *= np.linspace(0, 1, na)
    if nb: x[-nb:] *= np.linspace(1, 0, nb)
    return x


A, H, C = load(P['takeA']['file']), load(P['hook']['file']), load(P['comment']['file'])
HOOK_TRIM = 0.03                  # the hook take's own lead-in, trimmed so "buying." clears "But" by a natural breath
HOOK_END = 4.85                   # where take A takes over (both are silent here)
INS_AT = 76.10                    # inside take A's silence between "below." (75.97) and "Selmo." (76.44)
INS = 8 * TL['beat']              # two bars
C_AT = 76.60                      # the comment line's file start on the final timeline (speech from 76.64)
C_GAIN = 10 ** (-0.8 / 20)        # matches take A's level on the CTA lines

n = len(A) + int(round(INS * SR))
out = np.zeros(n)
h = fade(H[int(HOOK_TRIM * SR):int((HOOK_TRIM + HOOK_END) * SR)], 0.01, 0.06)
out[:len(h)] += h
i0, i1 = int(HOOK_END * SR), int(INS_AT * SR)
out[i0:i1] += fade(A[i0:i1], 0.02, 0.02)
j = i1 + int(round(INS * SR))
out[j:j + len(A) - i1] += fade(A[i1:], 0.02, 0)
c0 = int(C_AT * SR)
out[c0:c0 + len(C)] += fade(C, 0.005, 0.08) * C_GAIN
assert np.abs(out).max() < 1
tmp = os.path.join(HERE, '_final.wav')
wavfile.write(tmp, SR, (np.clip(out, -1, 1) * 32767).round().astype(np.int16))
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', tmp, os.path.join(HERE, 'narration_v4_final.flac')], check=True)
os.remove(tmp)

r2 = lambda v: round(v, 3)
W = [dict(w=w['w'], s=r2(w['s'] - HOOK_TRIM), e=r2(w['e'] - HOOK_TRIM)) for w in P['hook']['words']]
W += [w for w in P['takeA']['words'] if HOOK_END <= w['s'] < INS_AT]
W += [dict(w=w['w'], s=r2(w['s'] + C_AT), e=r2(w['e'] + C_AT)) for w in P['comment']['words']]
W += [dict(w=w['w'], s=r2(w['s'] + INS), e=r2(w['e'] + INS)) for w in P['takeA']['words'] if w['s'] >= INS_AT]
json.dump({'source': 'ElevenLabs eleven_v4, voice V2eZElP7Lz5raPWtjrET (Amy - Conversational Ad & Commercial): '
                     'v4 take A, with the opening re-voiced (hook take 1) and the comment AMAKA line added (take 1); see build_final.py',
           'timings': 'independent eleven_scribe_v1 transcriptions of each downloaded file (words_parts.json), placed as spliced',
           'duration': r2(P['takeA']['duration'] + INS), 'words': W},
          open(os.path.join(HERE, 'words.json'), 'w'), indent=1, ensure_ascii=False)
print(len(W), 'words; narration', round(n / SR, 2), 's')
