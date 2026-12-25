# The same two faults in the pictures of the clothes (assets/people/outfit_*.webp, in place): see cloth.py. Once only, on pictures that still have them (ONLY=pyjamas: one kind of outfit).
#   python3 tools/people_blend3/pictures.py      (needs Pillow and cwebp)
import math, os, subprocess, tempfile
from PIL import Image
A = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/people')); ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(min(1, max(0, (x - a) / (b - a))))
for s in ['man', 'woman']:
    for f in ['casual', 'coat', 'jumper', 'pyjamas', 'scrubs', 'tee'] if not os.environ.get('ONLY') else [os.environ['ONLY']]:
        for end, q in [('', 82), ('_n', 88)]:
            p = f'{A}/outfit_{s}_{f}{end}.webp'; im = Image.open(p).convert('RGB'); W, H = im.size; src = im.copy(); P, O = src.load(), im.load(); was = os.path.getsize(p)
            if end:      # relief on the chest: what is left is a fifth of it
                for cx in (.113, .257) if s == 'woman' else (.117, .253):
                    cy = .159 if s == 'woman' else .172; r = .046 * W
                    for y in range(int(cy * H - r), int(cy * H + r) + 1):
                        for x in range(int(cx * W - r), int(cx * W + r) + 1):
                            k = 0.8 * ss(1, .55, math.hypot(x + .5 - cx * W, y + .5 - cy * H) / r)
                            if k > 0: O[x, y] = tuple(round(a + (b - a) * k) for a, b in zip(P[x, y], (128, 128, 255)))
            x0, x1, y0, sh = .526, .582, .372, .060      # the knot: cloth from beside it, soft at the edges
            for y in range(int(y0 * H), int(.498 * H)):
                for x in range(int((x0 - .012) * W), int((x1 + .012) * W)):
                    u = (x + .5) / W; k = ss(x0 - .012, x0, u) * ss(x1 + .012, x1, u) * ss(y0, y0 + .02, (y + .5) / H)
                    if k > 0: c = P[x - round(sh * W), y]; O[x, y] = tuple(round(a + (b - a) * k) for a, b in zip(P[x, y], c))
            if f == 'pyjamas' and not end:      # streaks on the shoulders, where the sleeve's piece ends: the middle value of a wide window
                for y in range(0, 28):      # and the dark filling between front and back that reached into the seam of the shoulder
                    for x in range(189, 214): k = ss(214, 210, x) * ss(28, 24, y); O[x, y] = tuple(round(a + (b - a) * k) for a, b in zip(P[x, y], P[215, y]))
                for top in (0, 124):
                    for y in range(top, top + 14):
                        row = [P[x, y] for x in range(377, 512)]
                        for i in range(len(row)):
                            l = sorted(row[max(0, i - 9):i + 10], key=sum); k = ss(top + 14, top + 9, y); O[377 + i, y] = tuple(round(a + (b - a) * k) for a, b in zip(row[i], l[len(l) // 2]))
            with tempfile.TemporaryDirectory() as t: im.save(t + '/a.png'); subprocess.run(['cwebp', '-quiet', '-m', '6', '-exact', '-q', str(q), t + '/a.png', '-o', p], check=True)
            print(os.path.basename(p), was, '->', os.path.getsize(p))
