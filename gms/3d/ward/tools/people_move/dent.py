# The dark oval on the back of all the women's clothes: a dent made in the bake (a hand resting on the hip) whose shadow is painted into the pictures too.
# js/people/move/mend.js lays the cloth flat; this takes the shadow out of the colour and the relief: assets/people/*.webp -> assets/people2/*.webp, and enters them in list.json.
# Already done to the pictures in assets/people: only for fresh ones.
#   python3 tools/people_move/dent.py     (needs Pillow and cwebp; after refine.py, which writes list.json anew)
import json, math, os, subprocess, tempfile
from PIL import Image
here = os.path.dirname(os.path.abspath(__file__)); A = os.path.normpath(os.path.join(here, '../../assets/people')); B = A + '2'; names = json.load(open(B + '/list.json'))
def solve(M, v):
    M = [r[:] + [x] for r, x in zip(M, v)]; n = len(M)
    for i in range(n):
        for j in range(n):
            if j != i: t = M[j][i] / M[i][i]; M[j] = [a - t * b for a, b in zip(M[j], M[i])]
    return [M[i][n] / M[i][i] for i in range(n)]
for f in ['casual', 'coat', 'jumper', 'pyjamas', 'scrubs', 'tee']:
    for end, q in [('', 82), ('_n', 88)]:
        n = f'outfit_woman_{f}{end}.webp'; im = Image.open(f'{A}/{n}').convert('RGB'); out = im.copy(); P, O = im.load(), out.load(); W, H = im.size
        cx, cy, rx, ry, s = 0.6195 * W, 0.327 * H, 0.030 * W, 0.040 * H, round(0.068 * W); area = [(x, y, (x + .5 - cx) / rx, (y + .5 - cy) / ry) for y in range(int(cy - 2 * ry), int(cy + 2 * ry)) for x in range(int(cx - 2 * rx), int(cx + 2 * rx))]
        ring = [(x, y, a, b) for x, y, a, b in area if 1.2 < math.hypot(a, b) < 1.7]; fit = []      # cloth from nearer the spine at the same height, its light fitted to the edge
        for c in range(3):
            M = [[0.0] * 3 for _ in range(3)]; v = [0.0] * 3
            for x, y, a, b in ring:
                g = (1, a, b); d = P[x, y][c] - P[x - s, y][c]
                for i in range(3):
                    v[i] += g[i] * d
                    for j in range(3): M[i][j] += g[i] * g[j]
            fit.append(solve(M, v))
        for x, y, a, b in area:
            k = min(1, max(0, (1.25 - math.hypot(a, b)) / 0.35)); k = k * k * (3 - 2 * k)
            if k: O[x, y] = tuple(int(min(255, max(0, P[x, y][c] * (1 - k) + (P[x - s, y][c] + fit[c][0] + fit[c][1] * a + fit[c][2] * b) * k + .5))) for c in range(3))
        with tempfile.TemporaryDirectory() as t: out.save(t + '/a.png'); subprocess.run(['cwebp', '-quiet', '-m', '6', '-exact', '-q', str(q), t + '/a.png', '-o', f'{B}/{n}'], check=True)
        if n not in names: names.append(n)
        print(n, os.path.getsize(f'{A}/{n}'), '->', os.path.getsize(f'{B}/{n}'))
json.dump(sorted(names), open(B + '/list.json', 'w'))
