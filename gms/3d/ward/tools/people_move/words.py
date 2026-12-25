#!/usr/bin/env python3
"""When every word of the spoken lines is said, and what the mouth does. Offline: faster-whisper on the CPU for times, espeak-ng for sounds.
  uv run --offline --with faster-whisper python tools/people_move/words.py [set] [line...]     -> assets/voice/<set>/words.json
{ line: [key of the voice file, [start, stressed vowel, end, ...] of the words in the script (1/100 s), "M12A5..." mouth shapes: letter + 1/100 s since the one before] }
M closed  F lip to teeth  S teeth nearly closed  C the same, lips forward  A open  E half open  I wide  O round  U small and round  _ rest"""
import difflib, json, os, re, subprocess, sys
import numpy as np
from faster_whisper import WhisperModel
ROOT = os.path.dirname(os.path.abspath(__file__)) + '/../..'; SET = sys.argv[1] if len(sys.argv) > 1 else 'opening'; ONLY = sys.argv[2:]; DIR = f'{ROOT}/assets/voice/{SET}'; OUT = DIR + '/words.json'
TEXT = {}
def walk(o):
    for k, v in o.items():
        if isinstance(v, dict):
            if 'text' in v: TEXT[k] = v['text']
            else: walk(v)
LINES = f'{ROOT}/js/story/{SET}/lines.json'; walk(json.load(open(LINES if os.path.exists(LINES) else ROOT + '/js/story/lines.json')))
SHAPE = {**dict.fromkeys('mbp', 'M'), **dict.fromkeys('fv', 'F'), **dict.fromkeys('szntdlθðkɡŋgjɾxʔ', 'S'), **dict.fromkeys('ʃʒɹr', 'C'), **dict.fromkeys('aæɑʌɐ', 'A'), **dict.fromkeys('ɛəɜeɚ', 'E'), **dict.fromkeys('iɪ', 'I'), **dict.fromkeys('ɔɒo', 'O'), **dict.fromkeys('uʊw', 'U')}; VOWEL = 'AEIOU'
def sounds(w):
    ipa = {'a': 'ə', 'the': 'ðə', 'and': 'ənd', 'to': 'tə', 'of': 'əv'}.get(w.lower()) or subprocess.run(['espeak-ng', '-v', 'en-gb', '-q', '--ipa', w], capture_output=True, text=True).stdout.strip()
    l, stress, hit = [], None, False
    for c in ipa:
        if c == 'ˈ': hit = True; continue
        if c == 'ː' and l: l[-1][1] += .6; continue
        s = SHAPE.get(c)
        if not s: continue
        v = s in VOWEL and c != 'w'
        if v and hit and stress is None: stress = len(l)
        if l and l[-1][0] == s: l[-1][1] += .4; continue
        l.append([s, 1.5 if v else .85])
    return l or [['E', 1]], stress if stress is not None else next((i for i, x in enumerate(l) if x[0] in VOWEL), 0)
M = json.load(open(DIR + '/manifest.json')); FILE = {}
if M and 'key' not in next(iter(M.values())):      # remarks: groups of numbered lines, known in the game as set_group_number
    N = {}
    for g, l in M.items():
        for i, e in l.items(): N[f'{SET}_{g}_{i}'] = e; FILE[f'{SET}_{g}_{i}'] = e['file']; TEXT[f'{SET}_{g}_{i}'] = e['text']
    M = N
D = json.load(open(OUT)) if os.path.exists(OUT) else {}; m = WhisperModel('small.en', device='cpu', compute_type='int8'); norm = lambda w: re.sub(r"[^a-z0-9]", '', w.lower())
for k, e in M.items():
    text = TEXT.get(k) or TEXT.get(re.sub('_(man|woman)$', '', k))
    if e.get('voice', '').startswith('hero') or not text or ONLY and k not in ONLY or not ONLY and k in D and D[k][0] == e['key']: continue
    pcm = np.frombuffer(subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', f'{DIR}/{FILE.get(k, k + ".mp3")}', '-ac', '1', '-ar', '16000', '-f', 'f32le', '-'], capture_output=True).stdout, np.float32); end = len(pcm) / 16000
    env = np.array([np.sqrt((pcm[i:i + 320] ** 2).mean()) for i in range(0, max(1, len(pcm) - 320), 160)]); low = env.max() * .07; loud = lambda t: env[min(len(env) - 1, max(0, int(t * 100)))] > low
    want = re.findall(r"[^\W_]+(?:['’][^\W_]+)*", text); got = [w for s in m.transcribe(pcm, beam_size=5, language='en', word_timestamps=True, initial_prompt=text)[0] for w in s.words]
    T = [None] * len(want); sm = difflib.SequenceMatcher(None, [norm(w) for w in want], [norm(w.word) for w in got], autojunk=False)
    for a, b, n in sm.get_matching_blocks():
        for i in range(n): T[a + i] = [got[b + i].start, got[b + i].end]
    miss = sum(t is None for t in T); i = 0
    while i < len(T):          # not heard as written: share the time between the neighbours
        if T[i]: i += 1; continue
        j = i
        while j < len(T) and not T[j]: j += 1
        a = T[i - 1][1] if i else 0; b = T[j][0] if j < len(T) else end; tot = sum(len(w) for w in want[i:j]); c = 0
        for q in range(i, j): T[q] = [a + (b - a) * c / tot, a + (b - a) * (c + len(want[q])) / tot]; c += len(want[q])
        i = j
    W, V, last = [], [], 0
    for w, (a, b) in zip(want, T):
        a = max(a, last); b = max(b, a + .06)
        while a < b - .08 and not loud(a): a += .01
        while b > a + .08 and not loud(b): b -= .01
        S, st = sounds(w); tot = sum(x[1] for x in S); c = 0
        if V and a - last > .14: V.append(('_', last + .03))
        for n, (s, d) in enumerate(S):
            t = a + (b - a) * (c + d / 2) / tot
            if n == st: stress = t
            if s in 'MF':      # lips meet where the sound dips
                lo, hi = max(0, int((t - .05) * 100)), min(len(env), int((t + .05) * 100) + 1)
                if hi - lo > 2: t = (lo + int(env[lo:hi].argmin())) / 100 + .005
            V.append((s, t)); c += d
        W += [a, stress, b]; last = b
    V.append(('_', last + .05)); out, p = '', 0
    for s, t in V: t = max(round(t * 100), p + (1 if out else 0)); out += f'{s}{t - p}'; p = t
    D[k] = [e['key'], [round(x * 100) for x in W], out]; print(k, 'not heard as written:' if miss else 'ok', miss or '', flush=True)
json.dump({k: D[k] for k in M if k in D}, open(OUT, 'w'), separators=(',', ':'), ensure_ascii=False); print(os.path.getsize(OUT), 'bytes')
