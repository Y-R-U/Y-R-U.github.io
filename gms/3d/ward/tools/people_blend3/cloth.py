# Stage E, on the packed clothes in assets/people themselves (points stay in their order, so everything else keeps fitting). Marks what it has done ("smooth" in the header) and never does it twice.
# The points on the chest under every top, and the knot in the hem in the middle of the back, both left by the bake. pictures.py takes them out of the relief and the colour.
#   blender -b --python cloth.py      after bake.py, refine.py and dent.py
import os, sys, json, gzip, glob
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); DIR = os.path.abspath(HERE + "/../../assets/people")
nrm = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9); sst = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def read(p):
    d = gzip.decompress(open(p, "rb").read()); n = int(np.frombuffer(d[:4], np.uint32)[0]); h = json.loads(d[4:4 + n]); b = d[4 + n:]; A = {}
    for k, v in h["arrays"].items(): a = np.frombuffer(b, np.dtype(v[0]), v[2], v[1]).copy(); a = a.reshape(-1, v[3]) if v[3] > 1 else a; A[k] = a * v[4] if len(v) > 4 else a
    return h, A
def write(p, h, A):
    h = dict(h); old = h["arrays"]; h["arrays"] = {}; b = b""
    for k, a in A.items():
        t, _, _, comp, *sc = old[k]
        if sc: s = max(np.abs(a).max(), 1e-4) / 32000 if t == "int16" else sc[0]; a = np.round((nrm(a) if t == "int8" else a) / s); sc = [s]
        a = np.ascontiguousarray(a.astype(t)); b += b"\0" * (-len(b) % 4); h["arrays"][k] = [t, len(b), int(a.size), comp] + sc; b += a.tobytes()
    j = json.dumps(h, separators=(",", ":")).encode(); j += b" " * (-len(j) % 4); z = gzip.compress(np.uint32(len(j)).tobytes() + j + b, 9, mtime=0); open(p, "wb").write(z); return len(z)
def welded(P): _, inv = np.unique(np.round(P * 2e4).astype(int), axis=0, return_inverse=True); return inv.ravel()
def normals(P, T, inv):
    f = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); N = np.zeros((inv.max() + 1, 3))
    for k in range(3): np.add.at(N, inv[T[:, k]], f)
    return nrm(N)[inv]
def sleeve(names, side, js, ws, t):
    """a cuff goes with the forearm and gives a little with the hand, never with a thumb. t: metres past the wrist"""
    lo, ha = names.index("lowerarm" + side), names.index("hand" + side); w = float(sum(x for j, x in zip(js, ws) if j != lo)); k = int(round(min(w / 255, .45 * sst(-.05, .01, t)) * 255)); return np.array([lo, ha, 0, 0]), np.array([255 - k, k, 0, 0])
def bands(C, B, J, names, rects):
    """the women's sleeves end in rags where the bake lost their hem: a clean cuff goes over them, and what is ragged stays inside it"""
    P = C["pos"]; bones = [i for i, b in enumerate(names) if b.split("_")[0] in ("lowerarm", "hand", "thumb")]; S = B["pos_woman"]; wa = (B["weights"] * np.isin(B["joints"], bones)).sum(1) > 160; ca = (C["weights"] * np.isin(C["joints"], bones)).sum(1) > 120; N = 16; new = {k: [] for k in C}; o = len(P); tris = []
    for q, rect in (("_l", rects["sl"]), ("_r", rects["sr"])):
        b, c = (np.array(J["woman"][k + q]) for k in ("lowerarm", "hand")); d = (c - b) / np.linalg.norm(c - b); u = nrm(np.cross(d, (0, 0, 1.))); v = np.cross(d, u); side = 1 if q == "_l" else -1
        polar = lambda V: ((V - c) @ d, np.arctan2((V - c) @ v, (V - c) @ u), np.hypot((V - c) @ v, (V - c) @ u)); gap = lambda x, y: np.abs(np.arctan2(np.sin(x - y), np.cos(x - y))); k = np.where(wa & (S[:, 0] * side > .1))[0]; st, sa, sr = polar(S[k]); m = np.where(ca & (P[:, 0] * side > .1))[0]; t, a, r = polar(P[m]); m, t, a, r = (x[r < .07] for x in (m, t, a, r))
        ang = np.arange(N) / N * 2 * np.pi; skin = lambda x, y: next(sr[z].max() for w in (1, 1.5, 2.2, 3.5, 8) for z in [(np.abs(st - y) < .014 * w) & (gap(sa, x) < .40 * w)] if z.any()); cloth = lambda x: max([r[i] for i in range(len(m)) if abs(t[i] + .072) < .022 and gap(a[i], x) < .40] or [0])
        soft = lambda l: (np.roll(l, 1) + 2 * l + np.roll(l, -1)) / 4; top = soft(np.array([max(cloth(x), skin(x, -.07) + .004) for x in ang])); end = soft(np.array([max(skin(x, .004), skin(x, -.012)) for x in ang])); mid = np.maximum(end + .0046, top * .30 + end * .70 + .002)
        rows = [(-.078, top - .0015, 26, 255), (-.071, top + .0026, 25, 255), (-.034, np.maximum((top + .0026) * .5 + mid * .5, soft(np.array([skin(x, -.034) for x in ang])) + .005), 21, 255), (.000, mid, 17, 255), (.0045, mid - .0016, 16, 235), (.0030, end + .0022, 16, 150), (-.022, soft(np.array([skin(x, -.022) for x in ang])) + .0015, 16, 80)]
        for j, (y, rr, px, sh) in enumerate(rows):
            for i in range(N + 1):
                x = ang[i % N]; w = c + d * y + (u * np.cos(x) + v * np.sin(x)) * rr[i % N]; n = k[np.argmin(((S[k] - w) ** 2).sum(1))]; f = abs((i / N * 2) % 2 - 1)
                new["pos"].append(w); new["nor"].append((0, 0, 1)); new["uv"].append(((rect[0] + rect[2] * (.30 + .40 * f)) / 512, (rect[1] + px) / 512)); new["kind"].append((0, 0, sh, 255)); jj, ww = sleeve(names, q, B["joints"][n], B["weights"][n], y); new["joints"].append(jj); new["weights"].append(ww)
                for z in ("heavy", "slim", "old"):
                    if "m_" + z in new: new["m_" + z].append(B["m_woman_" + z][n])
                if j and i: e = o + j * (N + 1) + i; g = [(e - N - 2, e - N - 1, e - 1), (e - 1, e - N - 1, e)]; tris.extend(g)
        o += len(rows) * (N + 1)
        # the rags: inside
        for i in range(len(m)):
            if t[i] > -.070: j = int(round((a[i] % (2 * np.pi)) / (2 * np.pi) * N)) % N; y = min(t[i], -.006); z = np.interp(y, [-.070, -.034, 0], [top[j], rows[2][1][j], mid[j]]) - .0030; P[m[i]] = c + d * y + (u * np.cos(a[i]) + v * np.sin(a[i])) * min(max(r[i], skin(a[i], y) + .001), z); n = k[np.argmin(((S[k] - P[m[i]]) ** 2).sum(1))]; C["joints"][m[i]], C["weights"][m[i]] = sleeve(names, q, B["joints"][n], B["weights"][n], y)
    T = np.array(tris); V = np.array(new["pos"]); n0 = len(P);
    for k in new:
        if k != "index" and new[k]: C[k] = np.vstack([C[k], np.array(new[k])])
    return T
def main():
    _, B = read(DIR + "/body.bin"); J = _["joints"]
    for p in sorted(glob.glob(DIR + "/outfit_*.bin")):
        h, C = read(p); name = os.path.basename(p)[7:-4]; s = name.split("_")[0]
        if h.get("smooth"): print(name, "already done"); continue
        P = C["pos"]; n1 = len(P); Q = P.copy(); U = C["uv"]; T = C["index"].reshape(-1, 3); inv = welded(P); n = inv.max() + 1; first = np.zeros(n, int); first[inv] = np.arange(len(P)); outer = C["kind"][:, 2] > 230
        keys = ["pos"] + [k for k in ("m_heavy", "m_slim", "m_old") if k in C]; X = np.hstack([C[k][first] for k in keys]); X0 = X.copy(); y = 1.143 if s == "woman" else 1.225; x = .084 if s == "woman" else .068; q = X0[:, :3]; w = np.zeros(n)
        front = np.zeros(n, bool); front[inv[outer]] = True
        for g in (1, -1): w = np.maximum(w, np.exp(-(((q[:, 0] - g * x) ** 2 + (q[:, 1] - y) ** 2) / (.036 if s == "woman" else .045) ** 2)) * (q[:, 2] > .04) * front)
        w = sst(.12, .55, w); near = np.where(front & (q[:, 2] > .02) & (abs(q[:, 1] - y) < .16))[0]; r = .030 if s == "woman" else .036
        # every point goes to a curved sheet through the cloth around it, forward and back only, so that the pattern does not slide
        for i in np.where(w > .01)[0]:
            d = q[near, :2] - q[i, :2]; g = np.exp(-(d ** 2).sum(1) / r ** 2); m = g > .02; d = d[m] / r; F = np.c_[np.ones(len(d)), d, d ** 2, d[:, :1] * d[:, 1:]]; M = F.T @ (F * g[m, None]) + np.eye(6) * 1e-4; c = np.linalg.solve(M, F.T @ (X0[near][m] * g[m, None]))[0]
            for k in range(2, X.shape[1], 3): X[i, k] += (c[k] - X0[i, k]) * w[i]
        for i, k in enumerate(keys): C[k] = X[inv, i * 3:i * 3 + 3]
        # her hood lies under her long hair, not through it
        if name in ("woman_coat", "woman_casual"):
            H = read(DIR + "/hair_long01.bin")[1]["pos_woman"]; V = C["pos"]
            for i in np.where((V[:, 2] < -.03) & (V[:, 1] > 1.24) & (abs(V[:, 0]) < .16))[0]:
                m = (abs(H[:, 0] - V[i, 0]) < .022) & (abs(H[:, 1] - V[i, 1]) < .022) & (H[:, 2] < 0)
                if m.any(): z = H[m, 2].min() + .012; V[i, 2] = z - (z - V[i, 2]) * .12 if V[i, 2] < z else V[i, 2]
        # corners a hair above their piece of the picture, where no colour reaches
        for k in ("front", "back", "sl", "sr"): a, b, c, e = h["rects"][k]; X2, Y2 = U[:, 0] * 512, U[:, 1] * 512; m = (X2 > a - .5) & (X2 < a + c + .5) & (Y2 > b + e - 1.2) & (Y2 < b + e + 2) & outer; U[m, 1] = (b + e - 1.2) / 512
        # the hem behind: each layer of it through the sound cloth on both sides
        P1 = C["pos"].copy(); bad = 0
        for lay in np.unique(C["kind"][:, 2]):
            back = (C["kind"][:, 2] == lay) & (P[:, 2] < -.045) & (U[:, 0] > .50) & (U[:, 0] < .62) & (U[:, 1] > .49) & (U[:, 1] < .60); m = back & (abs(P[:, 0]) < .024); r = back & (abs(P[:, 0]) >= .024) & (abs(P[:, 0]) < .075)
            if m.sum() < 2 or r.sum() < 6: continue
            f = lambda i: np.c_[np.ones(len(i)), P[i, 0] * 20, (P[i, 0] * 20) ** 2, (U[i, 1] - .53) * 20, ((U[i, 1] - .53) * 20) ** 2]; a, b = np.where(r)[0], np.where(m)[0]; F = f(a); L = np.linalg.solve(F.T @ F + np.eye(5) * 1e-3, F.T); G = f(b); fit = lambda V: G @ (L @ V[a])
            if lay > 230: v = fit(P); k = sst(.60, .56, U[b, 1])[:, None]; C["pos"][b, 1:] += ((v - P[b])[:, 1:] * k).clip(-.012, .012); bad += len(b)
            else: v = fit(P); C["pos"][b, 1:] += (v - P[b])[:, 1:].clip(-.012, .012); bad += len(b)
        if s == "woman" and name.split("_")[1] in ("jumper", "casual", "coat"):
            n0 = len(P); TB = bands(C, B, J, _["bones"], h["rects"]); V = C["pos"]
            for half in np.array_split(TB, 2):      # outside is where the points of the first rows look away from the arm
                A3 = V[half[:64]]; f = np.cross(A3[:, 1] - A3[:, 0], A3[:, 2] - A3[:, 0]); mid = V[half].mean((0, 1)); TB[(TB >= half.min()).all(1) & (TB <= half.max()).all(1)] = half if (f * (A3.mean(1) - mid)).sum() > 0 else half[:, ::-1]
            C["index"] = np.concatenate([C["index"].reshape(-1), TB.reshape(-1)]); P = np.vstack([P, V[n0:]]); C["nor"][n0:] = 0; h["tris"] = len(C["index"]) // 3
        C["nor"] = nrm(C["nor"] + normals(C["pos"], C["index"].reshape(-1, 3), welded(P)) - (normals(P, T, welded(P)) if len(P) == n1 else np.vstack([normals(P[:n1], T, inv), np.zeros((len(P) - n1, 3))]))); h["smooth"] = 1; print(name, "chest moved mm", (np.linalg.norm(P1 - P[:n1], axis=1).max() * 1000).round(1), "hem", bad, "points mm", (np.linalg.norm(C["pos"][:n1] - P1, axis=1).max() * 1000).round(1), "bytes", os.path.getsize(p), "->", write(p, h, C))
main()
