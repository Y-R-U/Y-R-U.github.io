# The ten single hairs that float a few millimetres in front of the fringe of the braid (assets/people/hair_braid01.bin, in place): their triangles go, everything else keeps its number.
#   python3 tools/people_blend3/fringe.py      (may run again: then there is nothing left to take)
import array, collections, gzip, json, os, struct
F = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/people/hair_braid01.bin')); raw = gzip.open(F).read(); n = struct.unpack('<I', raw[:4])[0]; h = json.loads(raw[4:4 + n]); A = h['arrays']; body = raw[4 + n:]
def get(k, t): o, l = A[k][1:3]; a = array.array(t); a.frombytes(body[o:o + l * a.itemsize]); return a
I, P = get('index', 'H'), get('pos_woman', 'h'); s = A['pos_woman'][4]; N = len(P) // 3; up = list(range(N)); at = {}
def root(i):
    while up[i] != i: up[i] = up[up[i]]; i = up[i]
    return i
for i in range(N): up[root(i)] = root(at.setdefault(tuple(P[i * 3:i * 3 + 3]), i))
for t in range(0, len(I), 3): up[root(I[t])] = root(I[t + 1]); up[root(I[t + 1])] = root(I[t + 2])
part = collections.defaultdict(list)
for i in range(N): part[root(i)].append(i)
# a hair of its own: few points, and it reaches the forehead without being the lashes
loose = {r for r, l in part.items() if len(l) < 60 and max(P[i * 3 + 2] for i in l) * s > 0.10 and (max(P[i * 3 + 1] for i in l) - min(P[i * 3 + 1] for i in l)) * s > 0.05}
keep = array.array('H'); gone = 0
for t in range(0, len(I), 3):
    if root(I[t]) in loose: gone += 1
    else: keep.extend(I[t:t + 3])
out, H = b'', {}
for k, v in A.items():
    o, l = v[1:3]; size = {'uint16': 2, 'int16': 2, 'uint8': 1, 'int8': 1}[v[0]]; d = keep.tobytes() if k == 'index' else body[o:o + l * size]; H[k] = [v[0], len(out), len(d) // size, *v[3:]]; out += d + b'\0' * (-len(d) % 4)
h['arrays'] = H; h['tris'] = len(keep) // 3; j = json.dumps(h, separators=(',', ':')).encode(); j += b' ' * (-(4 + len(j)) % 4)
was = os.path.getsize(F); open(F, 'wb').write(gzip.compress(struct.pack('<I', len(j)) + j + out, 9, mtime=0)); print(len(loose), 'hairs,', gone, 'triangles,', was, '->', os.path.getsize(F), 'bytes')
