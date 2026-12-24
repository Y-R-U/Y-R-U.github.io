# python3 tools/story/changes.py   writes docs/LINE_CHANGES.md: what tools/story/old_voice remembers beside what is said now. The old recordings lie there too.
import json, os, re
G = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); O = G + '/tools/story/old_voice'
TITLE = {'opening': 'The opening', 'home': 'Going home', 'walks': 'The bush and the park', 'nights': 'Fetched, and back on the ward'}; FILES = {'nights': 'js/story/nights/lines.json', 'opening': 'js/story/lines.json', 'home': 'js/story/home/lines.json', 'walks': 'js/story/walks/lines.json'}
NAME = {'nurse': 'Nina', 'doctor': 'Dr Bello', 'visitor': 'Joan', 'guide': 'Gargle', 'hero': 'You', 'mum': 'Mum', 'dad': 'Dad', 'gnome': 'Grout', 'stranger': 'Marjorie', 'gardener': 'Merv', 'bear': 'Old Grumblewood'}
flat = lambda p: {k: dict(v, scene=s) for s, l in json.load(open(p))['scenes'].items() for k, v in l.items()}; cell = lambda t: t.replace('|', '\\|')
out = ['# Lines that were changed', '', 'After the first playtest (2026-12-24). Made by `python3 tools/story/changes.py`.', '',
  "Old Grumblewood: cut as the owner decided, see his own table. His voice is a new one; the old recordings are in `old_voice/bear` and `old_voice/walks`, the old voice is `bear_first` in `tools/story/voices_saved.json`.", '',
  'To bring a line back: put the old words back into the file named above its table, and copy its recording from `tools/story/old_voice/<set>/<id>.mp3` to `assets/voice/<set>/` (its entry is in the `manifest.json` beside it). Marjorie had another voice then; it is kept as `stranger_first` in `tools/story/voices_saved.json`.', '']
for s, f in FILES.items():
    a, b = flat(f'{O}/{s}/lines.json'), flat(f'{G}/{f}'); rows = [(l['scene'], l['who'], k, l['text'], b[k]['text'] if k in b else '*(removed)*') for k, l in a.items() if k not in b or b[k]['text'] != l['text']] + [(l['scene'], l['who'], k, '*(new)*', l['text']) for k, l in b.items() if k not in a]
    out += [f'## {TITLE[s]}', '', f'`{f}`, {len(rows)} lines', '', '| scene | who | id | before | now |', '|---|---|---|---|---|'] + [f'| {r[0]} | {NAME.get(r[1], r[1])} | `{r[2]}` | {cell(r[3])} | {cell(r[4])} |' for r in rows] + ['']
strings = lambda p, w: [m[1] or m[2] for m in re.findall(r"""(('(?:[^'\\]|\\.)*')|("(?:[^"\\]|\\.)*"))""", (lambda t: t[t.index(w):t.index('\n};', t.index(w))])(open(p).read())) if len(m[0]) > 12]
clean = lambda t: t[1:-1].replace("\\'", "'"); norm = lambda t: re.sub(r'[^a-z ]', '', t.lower())
out += ['## The officers, and what is heard on the way', '', 'Never recorded before. Only written the way people speak ("It is" became "It\'s"), before their voices were made.', '', '| before | now |', '|---|---|']
for old, new, w in [('officers_before.js', 'js/people/officers.js', 'export const LINES = '), ('after_before.js', 'js/game/after.js', 'export const HEARD = ')]:
    try: x, y = strings(f'{O}/{old}', w), strings(f'{G}/{new}', w)
    except ValueError: continue
    for p, q in zip(x, y):
        if clean(p) != clean(q): out.append(f'| {cell(clean(p))} | {cell(clean(q))} |')
import subprocess
def bear(p): t = open(p).read(); t = t[t.index('export const LINES = '):]; t = t[:t.index('\n};') + 3]; return json.loads(subprocess.run(['node', '--input-type=module', '-e', t + '; console.log(JSON.stringify(LINES))'], capture_output=True, text=True, check=True).stdout)
x, y = bear(O + '/bear_data_before.js'), bear(G + '/js/mobs/bear/data.js'); out += ['', '## Old Grumblewood, in and around the fight', '', '`js/mobs/bear/data.js`. An old recording is `old_voice/bear/<when>_<n>.mp3`; to bring a line back, put it into the list and give the file the number it has there.', '', '| when | n | before | now |', '|---|---|---|---|']
for g in x:
    for n, t in enumerate(x[g]): out.append(f'| {g} | {n} | {cell(t)} | {"stays" if t in y[g] else "*(removed)*"} |')
    out += [f'| {g} | | *(new)* | {cell(t)} |' for t in y[g] if t not in x[g]]
APPROVED = ['Go and bother a mouse. Lose to it. Learn something.', 'Hm. I nearly opened the other eye.', 'I have moss that hits harder than you.', 'No.', 'Soon. Do not rush. I have not rushed since the ice.', 'There you are. Stand up straight. This will hurt one of us.', 'You again. Still small.']
M = json.load(open(G + '/js/story/walks/lines.json'))['scenes']['mock']; NAME = {'1': 'very low (levels 1-4)', '2': 'low (5-11)', '3': 'middle (12-20)', '4': 'close (21-29)', '5': 'ready (30 and up: now he can be woken)'}
out += ['', '## DRAFT: Old Grumblewood on the level of the hero', '', 'Not recorded yet; in the game they are subtitles without a voice. At the first meeting one of them comes after "It is only pollen." and before "Off you go."; from then on he says one each time the hero comes near. None comes twice before all of its band were said. "tone approved": given by the owner.', '', '| band | line | |', '|---|---|---|']
out += [f'| {NAME[k[1]]} | {cell(l["text"])} | {"tone approved" if l["text"] in APPROVED else "new"} |' for k, l in M.items() if k[0] == 'b']
out += ['', 'Pestering within one visit. The first two times he says a line of the band, then:', ''] + [f'{i + 1}. {l["text"]}' for i, l in enumerate(l for k, l in M.items() if k[0] == 'p')] + ['4. *(only a breath)*', '5. *(he turns his back; after that nothing, until the hero has been away)*', '']
old = open(G + '/docs/LINE_CHANGES.md').read(); at = old.find('## To decide'); keep = '\n' + old[at:] if at >= 0 else ''   # written by hand
open(G + '/docs/LINE_CHANGES.md', 'w').write('\n'.join(out) + '\n' + keep); print(len(out), 'rows')
