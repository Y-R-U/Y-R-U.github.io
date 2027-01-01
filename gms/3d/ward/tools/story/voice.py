"""Voices for the story, from the local Qwen Voice Studio. One job at a time; waits while anything else uses the GPU.

  --set opening | home | walks | nights | hero | bear | gardener | ibis | sergeant | constable | bolster | after    which words (default opening); lines: js/story/lines.json, js/story/home/lines.json, js/story/walks/lines.json, and LINES in the files of GROUPS
  python3 tools/story/voice.py design [voice...]     make and save the voices of voices.json (skips those already saved)
  python3 tools/story/voice.py make [line...]        speak every line of js/story/lines.json that is new or changed
  uv run --offline --with faster-whisper python tools/story/voice.py check    transcribe (CPU) and compare with the script
  python3 tools/story/voice.py report                lengths, loudness, sizes; exit 1 if a line is missing, stale or odd
Takes that sound wrong to `check` are spoken again by `make <line>` with the next seed.
"""
import difflib, hashlib, json, os, re, subprocess, sys, time, urllib.request
H = os.path.dirname(os.path.abspath(__file__)); G = os.path.normpath(H + '/../..')
SET = 'opening'
if '--set' in sys.argv: i = sys.argv.index('--set'); SET = sys.argv[i + 1]; del sys.argv[i:i + 2]
# words that live in a module: { group: [line, ...] }; the manifest is { group: { number: line } }, what was tried is kept beside this file
GROUPS = {'bear': 'js/mobs/bear/data.js', 'gardener': 'js/people/gardener.js', 'ibis': 'js/mobs/ibis/data.js', 'sergeant': 'js/people/officers.js', 'constable': 'js/people/officers.js', 'bolster': 'js/mobs/station/training.js', 'after': 'js/game/after.js'}
UNIT = ['desmond', 'wren', 'walter', 'kit', 'ines']
GROUPS.update({'unit_' + k: 'js/people/unit.js' for k in UNIT})
# what is heard on the way (js/game/after.js) has several speakers
WHO = {**{'unit_' + k: {} for k in UNIT}, 'after': {'ward_2': 'nurse', 'ward': 'paramedic', 'station': 'sergeant', 'unit': 'nurse', 'unit_0': 'paramedic'}}
LINES, OUT = {'opening': G + '/js/story/lines.json', 'home': G + '/js/story/home/lines.json', 'walks': G + '/js/story/walks/lines.json', 'nights': G + '/js/story/nights/lines.json', 'hero': G + '/js/story/hero/lines.json'}.get(SET), G + '/assets/voice/' + SET
MF, VO, SAVED = f'{H}/{SET}_takes.json' if SET in GROUPS else OUT + '/manifest.json', H + '/voices.json', H + '/voices_saved.json'
TTS, SCR = 'http://127.0.0.1:7876', os.path.expanduser('~/.cache/ward-voice')
os.makedirs(SCR, exist_ok=True); os.makedirs(OUT, exist_ok=True)
load = lambda p, d=None: json.load(open(p)) if os.path.exists(p) else d
def save(p, d): json.dump(d, open(p, 'w'), indent=1, ensure_ascii=False)
def http(path, data=None, base=TTS):
    r = urllib.request.Request(base + path, data=json.dumps(data).encode() if data is not None else None, headers={'Content-Type': 'application/json'})
    return json.load(urllib.request.urlopen(r, timeout=60))
def busy():
    b = []
    for port in (7867, 7866):
        try:
            s = http('/api/status', base=f'http://127.0.0.1:{port}')
            if s.get('running_job_id') or s.get('worker_warm'): b.append(port)
        except Exception: pass
    if subprocess.run(['pgrep', '-x', 'mlxcel-server'], capture_output=True).stdout.strip(): b.append('mlxcel')
    if http('/api/status').get('active_job'): b.append('voice studio')
    return b
def speak(settings, text, wav):
    said = 0
    while b := busy():
        if not said: print('waiting for', b, flush=True); said = 1
        time.sleep(10)
    j = http('/api/generate', dict(settings, text=text)); k = j.get('id') or j.get('job_id')
    while True:
        s = http('/api/jobs/' + k)
        if s['status'] == 'complete': break
        if s['status'] in ('failed', 'cancelled', 'error', 'interrupted'): raise RuntimeError(s)
        time.sleep(.5)
    urllib.request.urlretrieve(TTS + s['audio_url'], wav); return k
def pitch(wav):
    import numpy as np
    x = np.frombuffer(subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', wav, '-ac', '1', '-ar', '16000', '-f', 's16le', '-'], capture_output=True).stdout, np.int16).astype(float); f = []
    for i in range(0, len(x) - 800, 400):
        s = x[i:i + 800]; s = s - s.mean()
        if (s ** 2).mean() < 300 ** 2: continue
        c = np.correlate(s, s, 'full')[799:]; k = 32 + int(np.argmax(c[32:240]))
        if c[k] > .4 * c[0]: f.append(16000 / k)
    return float(np.median(f)) if f else 0
def measure(p):
    d = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', p], capture_output=True, text=True).stdout)
    e = subprocess.run(['ffmpeg', '-hide_banner', '-i', p, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr
    i = re.findall(r'I:\s+(-?[\d.]+) LUFS', e); t = re.findall(r'Peak:\s+(-?[\d.]+) dBFS', e)
    return round(d, 2), float(i[-1]) if i else -99, float(t[-1]) if t else -99
# what is only spelled for the eye
SAY = {'HRRRAAAH! ...Pardon.': 'Hrraaaaah! ... Pardon.', 'RAAAUGH! That one was mostly pollen.': 'Raaaaaugh! That one was mostly pollen.', 'Hrmpf. All right. You will do.': 'Hrmf. All right. You will do.'}
def jobs():
    if SET in GROUPS:
        src = open(f'{G}/{GROUPS[SET]}').read(); word = 'HEARD' if SET == 'after' else 'LINES'; a = src.index(f'export const {word} = '); src = src[a:src.index('\n};', a) + 3]      # only the words: the rest of such a file may need the browser
        L = json.loads(subprocess.run(['node', '--input-type=module', '-e', src + '; console.log(JSON.stringify(' + word + '))'], capture_output=True, text=True, check=True).stdout)
        if SET in ('sergeant', 'constable'): L = L[SET]
        if SET.startswith('unit_'):
            me = SET[5:]; L = L[me]; ev = open(f'{G}/{GROUPS[SET]}').read(); ev = ev[ev.index('export const EVENINGS = ') + 7:]; ev = ev[:ev.index(';\n') + 1] if ';\n' in ev else ev
            for n, (who, t) in enumerate(json.loads(subprocess.run(['node', '--input-type=module', '-e', ev + '; console.log(JSON.stringify(EVENINGS))'], capture_output=True, text=True, check=True).stdout)):
                if who == me: yield 'evening', f'evening_{n}', me, t
        for g, ls in L.items():
            for n, t in enumerate(ls):
                if SET == 'after': t = t[1]
                yield g, f'{g}_{n}', WHO.get(SET, {}).get(f'{g}_{n}') or WHO.get(SET, {}).get(g) or SET.replace('unit_', ''), SAY.get(t, t)
        return
    L = load(LINES)
    for scene, ls in L['scenes'].items():
        for k, l in ls.items():
            if l.get('draft'): continue
            for v in (['hero_man', 'hero_woman'] if l['who'] == 'hero' else [l['who']]): yield scene, (k + '_' + v[5:] if l['who'] == 'hero' else k), v, l.get('say', l['text'])
key = lambda text, voice: hashlib.sha1((text + '|' + voice).encode()).hexdigest()[:12]
# Old Grumblewood is larger than anybody who could speak for him
DEEP = {'bear': 'aresample=24000,asetrate=21600,aresample=24000,bass=g=5:f=105:w=0.7,'}
def finish(wav, mp3, who=None):
    trim = 'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.04'
    # two passes, so that short lines come out as loud as long ones
    flt = f'{DEEP.get(who, "")}highpass=f={35 if who in DEEP else 60},{trim},areverse,{trim},areverse,apad=pad_dur=0.08'
    tmp = wav + '.t.wav'; subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-af', flt, '-ac', '1', tmp], check=True)
    _, i, p = measure(tmp); gain = -17 - i if i > -60 else 0
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', tmp, '-af', f'volume={gain:.2f}dB,alimiter=limit=0.8:level=false', '-ac', '1', '-ar', '24000', '-c:a', 'libmp3lame', '-b:a', '48k', '-map_metadata', '-1', '-write_xing', '1', mp3], check=True)
def design(names):
    V, S = load(VO), load(SAVED, {})
    for n in names or V:
        if n in S and not names: continue
        v = V[n]; best = None
        for seed in range(v['seed'], v['seed'] + 4):
            st = dict(mode='design', speaker='Ryan', language='English', instruct=v['instruct'], temperature=.9, top_p=1, top_k=50, repetition_penalty=1.05, speed=1, seed=seed)
            wav = f'{SCR}/design_{n}_{seed}.wav'; k = speak(st, v['text'], wav); f = pitch(wav); d = measure(wav)[0]; lo, hi = v['f0']; pace = len(v['text'].split()) / d
            off = max(0, lo - f, f - hi) / 20 + max(0, v.get('slow', 1.9) - pace) * 3 + max(0, pace - 3.8) * 3; print(n, seed, f'{f:.0f} Hz {d}s {pace:.1f} words/s off {off:.2f}', flush=True)
            if best is None or off < best[0]: best = (off, seed, k, st)
            if off == 0: break
        _, seed, k, st = best; r = http('/api/voices', dict(name=f'Ward · {n}', notes='Designed for WARD (yru gms/3d/ward).', settings=st, job_id=k, preserve_voice=True)); S[n] = dict(id=r['id'], seed=seed, settings=r['settings']); save(SAVED, S)
def make(only):
    S, M = load(SAVED, {}), load(MF, {}); want = {}
    for scene, k, v, text in jobs():
        want[k] = 1; h = key(text, S[v]['id']); old = M.get(k)
        if not only and old and old['key'] == h and os.path.exists(f'{OUT}/{k}.mp3'): continue
        if only and k not in only: continue
        n = old.get('take', 0) + 1 if old and only and old['key'] == h else 0
        for t in range(n, n + 4):
            wav = f'{SCR}/{k}.wav'; speak(dict(S[v]['settings'], seed=S[v]['settings']['seed'] + t), text, wav); finish(wav, f'{OUT}/{k}.mp3', v); d, i, p = measure(f'{OUT}/{k}.mp3'); w = len(text.split()); r = w / max(d, .1)
            print(k, v, f'{d}s {i} LUFS {r:.1f} words/s take {t}', flush=True)
            if 1.2 <= r <= 5 or w < 5 and .4 < d < 3.5: break
        M[k] = dict(scene=scene, voice=v, key=h, seconds=d, lufs=i, peak=p, take=t); save(MF, M)
    for k in [k for k in M if k not in want]: M.pop(k); os.path.exists(f'{OUT}/{k}.mp3') and os.remove(f'{OUT}/{k}.mp3')
    save(MF, M)
    if SET in GROUPS:
        N = {}; text = {k: t for _, k, _, t in jobs()}
        for k, e in M.items(): g, n = k.rsplit('_', 1); N.setdefault(g, {})[n] = dict(file=k + '.mp3', seconds=e['seconds'], key=e['key'], text=text[k])
        save(OUT + '/manifest.json', N)
def check():
    import numpy as np
    from faster_whisper import WhisperModel
    m = WhisperModel('small.en', device='cpu', compute_type='int8'); M = load(MF); words = lambda t: re.findall(r"[a-z']+", t.lower().replace('’', "'")); bad = []
    only = sys.argv[2:]
    for _, k, _, text in jobs():
        if k not in M or only and k not in only: continue
        pcm = np.frombuffer(subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', f'{OUT}/{k}.mp3', '-ac', '1', '-ar', '16000', '-f', 'f32le', '-'], capture_output=True).stdout, np.float32)
        heard = ' '.join(s.text.strip() for s in m.transcribe(pcm, beam_size=5, language='en')[0]); q = round(difflib.SequenceMatcher(None, words(text), words(heard)).ratio(), 2); M[k]['heard'] = q
        if q < .9: bad.append(k); print(q, k, '|', text, '|', heard, flush=True)
    save(MF, M); print(len(bad), 'to listen to:', *bad)
def report():
    M, S = load(MF, {}), load(SAVED, {}); total = size = 0; bad = []; by = {}
    for _, k, v, text in jobs():
        e = M.get(k)
        if not e or e['key'] != key(text, S[v]['id']) or not os.path.exists(f'{OUT}/{k}.mp3'): bad.append(k + ' missing or stale'); continue
        total += e['seconds']; size += os.path.getsize(f'{OUT}/{k}.mp3'); by.setdefault(v, []).append(e['seconds'])
        if not -20.5 <= e['lufs'] <= -14.5: bad.append(f"{k} loudness {e['lufs']}")
        if e['seconds'] > 14: bad.append(f"{k} long {e['seconds']}")
    for v, l in by.items(): print(f'{v:11} {len(l):3} lines {sum(l):6.1f} s')
    print(f'total {total:.0f} s, {size / 1e6:.2f} MB'); print('\n'.join(bad) or 'all present, in step with the script'); sys.exit(bool(bad))
{'design': lambda: design(sys.argv[2:]), 'make': lambda: make(sys.argv[2:]), 'check': check, 'report': report}[sys.argv[1]]()
