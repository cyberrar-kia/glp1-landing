"""Build the Advert 02 narration from two takes in the same voice (Amy, V2eZElP7Lz5raPWtjrET, eleven_v4).
- Opening line: the approved hook test take A (tests/hook_test_A.mp3), word times from its TTS alignment.
- Everything after it: full take B (full_takeB.mp3), word times from an independent Scribe transcript.
Silent beats are added only inside existing pauses between sentences, where the edit needs time
(customer leaving, the headache freeze, packing the order). Writes narration_final.flac and words.json."""
import json, subprocess, numpy as np
SR = 48000
def load(p):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True)
    return np.frombuffer(r.stdout, np.float32).copy()
hook = load('tests/hook_test_A.mp3'); B = load('full_takeB.mp3')
HOOK_WORDS = [('Why', .16, .32), ('are', .40, .48), ('you', .60, .72), ('still', .88, 1.20), ('running', 1.32, 1.44), ('your', 1.52, 1.60),
  ('business', 1.80, 2.00), ('without', 2.12, 2.24), ('a', 2.28, 2.32), ('website', 2.40, 3.12), ('when', 3.24, 3.28), ('you', 3.32, 3.36),
  ('can', 3.44, 3.52), ('create', 3.68, 3.84), ('one', 3.92, 4.08), ('for', 4.20, 4.32), ('FREE', 4.56, 4.853), ('in', 4.907, 4.96),
  ('less', 5.04, 5.12), ('than', 5.24, 5.36), ('five', 5.40, 5.68), ('minutes?', 5.76, 6.40)]
WB = [w for w in json.load(open('words_takeB_scribe.json'))['words'] if w['type'] == 'word']
assert [w['text'] for w in WB[:22]][-1] == 'minutes?' and WB[22]['text'] == 'Think'
HOOK_END = 6.50                      # hook take tail (breath decays by here)
B_FROM = (WB[21]['end'] + WB[22]['start']) / 2   # inside take B's pause before "Think"
# extra silence (s) inserted in the pause BEFORE the word at this index of take B (0-based, words after the hook)
def idx(seq):   # first index i>=22 where the words starting at i match seq
    for i in range(22, len(WB)):
        if [w['text'].strip('"').lower() for w in WB[i:i + len(seq)]] == seq: return i
    raise KeyError(seq)
GAPS = {idx(['think', 'about']): 0.10,                 # hook -> DM problem
        idx(['but', 'what', 'if']): 1.90,              # scene 3: the customer goes quiet
        idx(['but', "here's"]): 0.40,                  # store -> the other headache
        idx(['imagine', 'having']): 0.70,              # freeze, then everything converges
        idx(['if', "you're"]): 0.60,                   # scene 7: packing the order (was 2.20; shortened at client request)
        }
TAIL = 1.6
def fade(x, n=240):
    x = x.copy(); r = np.linspace(0, 1, n); x[:n] *= r; x[-n:] *= r[::-1]; return x
parts, words, t = [], [], 0.0
h = fade(hook[:int(HOOK_END * SR)]); parts.append(h)
words += [{'w': w, 's': round(s, 3), 'e': round(e, 3)} for w, s, e in HOOK_WORDS]; t = len(h) / SR
cuts = sorted(GAPS)
seg_start = B_FROM
for k, i in enumerate(cuts + [None]):
    seg_end = (WB[i - 1]['end'] + WB[i]['start']) / 2 if i is not None else len(B) / SR
    a, b = int(seg_start * SR), int(seg_end * SR)
    seg = fade(B[a:b]) if b - a > 480 else np.zeros(0, np.float32)   # the first gap sits right at the hook join
    lo = 22 if k == 0 else cuts[k - 1]; hi = i if i is not None else len(WB)
    for w in WB[lo:hi]:
        words.append({'w': w['text'], 's': round(t + w['start'] - seg_start, 3), 'e': round(t + w['end'] - seg_start, 3)})
    parts.append(seg); t += len(seg) / SR
    if i is not None:
        parts.append(np.zeros(int(GAPS[i] * SR), np.float32)); t += GAPS[i]
    seg_start = seg_end
parts.append(np.zeros(int(TAIL * SR), np.float32))
y = np.concatenate(parts)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'flac', 'narration_final.flac'], input=y.tobytes(), check=True)
json.dump(words, open('words.json', 'w'), indent=0)
print(f'narration_final.flac {len(y) / SR:.2f}s, {len(words)} words; last word ends {words[-1]["e"]:.2f}s')
