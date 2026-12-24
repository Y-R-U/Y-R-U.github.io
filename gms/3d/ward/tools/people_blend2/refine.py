# Stage D: corrects the packed people without baking them again. Reads assets/people (body.bin, outfit_*.bin), writes assets/people2 and its list.json.
# The game has had its result in assets/people since 24 Dec 2026: run it on fresh files from bake.py (or on the ones in git before that day), never on its own result.
# Point order stays the same, so hair, skins and cloth pictures of assets/people keep fitting.
#   blender -b --python refine.py -- [woman_scrubs man_scrubs ...]      (nothing = every outfit)
import os, sys, json, gzip, glob, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
HERE = os.path.dirname(os.path.abspath(__file__)); SRC = os.path.abspath(HERE + "/../../assets/people"); OUT = SRC + "2"; os.makedirs(OUT, exist_ok=True)
ARGS = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
sst = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
nrm = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)

# inward, down (m), thickness at shoulder, upper arm, forearm, and size of the hand
SHAPE = dict(woman=dict(inw=.021, down=.009, sh=.70, up=.87, fore=.92, hand=.95), man=dict(inw=.004, down=.002, sh=.93, up=.97, fore=1., hand=1.))
SMILE = dict(woman=.34, man=.30)      # the bodies were made with .24 / .20, and blend/index.js adds .10 to .22 of its own

def read(p):
    d = gzip.decompress(open(p, "rb").read()); n = int(np.frombuffer(d[:4], np.uint32)[0]); h = json.loads(d[4:4 + n]); b = d[4 + n:]; A = {}
    for k, v in h["arrays"].items(): a = np.frombuffer(b, np.dtype(v[0]), v[2], v[1]).copy(); a = a.reshape(-1, v[3]) if v[3] > 1 else a; A[k] = a * v[4] if len(v) > 4 else a
    return h, A
def write(p, h, A):
    h = dict(h); old = h["arrays"]; h["arrays"] = {}; b = b""
    for k, a in A.items():
        t, _, _, comp, *sc = old[k]
        if sc:
            s = max(np.abs(a).max(), 1e-4) / 32000 if t == "int16" else sc[0]; a = np.round((nrm(a) if t == "int8" else a) / s); sc = [s]
        a = np.ascontiguousarray(a.astype(t)); b += b"\0" * (-len(b) % 4); h["arrays"][k] = [t, len(b), int(a.size), comp] + sc; b += a.tobytes()
    j = json.dumps(h, separators=(",", ":")).encode(); j += b" " * (-len(j) % 4); z = gzip.compress(np.uint32(len(j)).tobytes() + j + b, 9, mtime=0); open(p, "wb").write(z); print("[refine]", os.path.basename(p), len(z), "bytes")
def normals(P, T):
    _, inv = np.unique(np.round(P * 2e4).astype(int), axis=0, return_inverse=True); inv = inv.ravel(); f = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); N = np.zeros((inv.max() + 1, 3))
    for k in range(3): np.add.at(N, inv[T[:, k]], f)
    return nrm(N)[inv]
def full(A, n): W = np.zeros((len(A["joints"]), n)); [np.add.at(W, (np.arange(len(W)), A["joints"][:, k]), A["weights"][:, k] / 255) for k in range(4)]; return W
def top4(W): i = np.argsort(-W, 1, kind="stable")[:, :4]; w = np.take_along_axis(W, i, 1); w /= w.sum(1, keepdims=True); q = np.round(w * 255).astype(int); q[:, 0] += 255 - q.sum(1); i[q == 0] = 0; return i, q

B = []; HANDB = ("hand", "thumb", "index", "middle", "ring", "pinky")
ix = lambda s, *n: [i for i, b in enumerate(B) if b.endswith(s) and b.split("_")[0] in n]
def along(P, a, b, c):      # metres down the arm from the elbow, minus above it
    l1, l2 = np.linalg.norm(b - a), np.linalg.norm(c - b); d1, d2 = (b - a) / l1, (c - b) / l2; m = nrm(d1 + d2); u, v, w = (P - b) @ d1, (P - b) @ d2, (P - b) @ m; k = sst(-.03, .03, w); return u * (1 - k) + v * k
def weights(P, W, J):      # one soft hinge at the elbow and one at the wrist, equal on all sides
    W = W.copy()
    for s in ("_l", "_r"):
        a, b, c = (np.array(J[k + s]) for k in ("upperarm", "lowerarm", "hand")); t = along(P, a, b, c); L = np.linalg.norm(c - b); u, l = ix(s, "upperarm")[0], ix(s, "lowerarm")[0]; h = ix(s, *HANDB)
        both = W[:, u] + W[:, l]; near = (abs(t) < .09) & (W[:, h].sum(1) < .01); k = sst(-.052, .046, t); W[near, u], W[near, l] = (both * (1 - k))[near], (both * k)[near]
        hw = W[:, h].sum(1); both = hw + W[:, l]; m = (both > .9) & (t > .5 * L); k = np.maximum(sst(L - .062, L + .022, t), hw * (t > L)); o = ix(s, "hand")[0]; less = m & (hw > 1e-3); f = np.where(less, k * both / np.maximum(hw, 1e-3), 1); W[:, h] *= f[:, None]; none = m & (hw <= 1e-3); W[none, o] = (k * both)[none]; W[m, l] = (both * (1 - k))[m]
    return W / W.sum(1, keepdims=True)

def shape(P, W, J, sex):
    """moves points (with their weights) as if the body had been made with these arms; W None = the joints themselves"""
    S = SHAPE[sex]; P = P.copy()
    for s, g in (("_l", 1), ("_r", -1)):
        a, b, c = (np.array(J[k + s]) for k in ("upperarm", "lowerarm", "hand")); arm = W[:, ix(s, "upperarm", "lowerarm", *HANDB)].sum(1); hand = W[:, ix(s, *HANDB)].sum(1); on = P[:, 0] * g > 0
        l1, l2 = np.linalg.norm(b - a), np.linalg.norm(c - b); t = along(P, a, b, c); th = np.interp(t, [-l1 - .02, -l1 + .05, -.08, 0, l2 * .7, l2], [S["sh"], (S["sh"] + S["up"]) / 2, S["up"], (S["up"] + S["fore"]) / 2, S["fore"], (S["fore"] + 1) / 2])
        d1, d2 = (b - a) / l1, (c - b) / l2; k = sst(-.03, .03, t)[:, None]; ax = np.where(t[:, None] < 0, b + d1 * t[:, None], b + d2 * t[:, None]); q = P - ax; q -= (d1 * (1 - k) + d2 * k) * (q * (d1 * (1 - k) + d2 * k)).sum(1)[:, None]
        thin = q * (th - 1)[:, None] * (arm * (1 - hand))[:, None]; size = (P - c) * (S["hand"] - 1) * hand[:, None]
        x = np.abs(P[:, 0]); top = sst(a[1] - .17, a[1] - .03, P[:, 1]); part = arm + (1 - arm) * sst(.045, abs(a[0]) + .01, x) * top
        P[on] += (thin + size + np.outer(part, (-g * S["inw"], -S["down"], 0)))[on]
    return P
def joints(J, sex):
    J = {k: v for k, v in J.items()}; n = [b for b in J if b != "tips"]; P = np.array([J[b] for b in n]); W = np.zeros((len(n), len(B)))
    for i, b in enumerate(n): W[i, B.index(b)] = 1
    for i, b in enumerate(n):
        if b.startswith("clavicle"): W[i] = 0; W[i, B.index("spine_03")] = 1
    Q = shape(P, W, J, sex); o = {b: Q[i].round(5).tolist() for i, b in enumerate(n)}; o["tips"] = dict(J["tips"]); s = SHAPE[sex]
    for h in ("hand_l", "hand_r"): o["tips"][h] = (np.array(o[h]) + (np.array(J["tips"][h]) - J[h]) * s["hand"]).round(5).tolist()
    for k in ("clavicle_l", "clavicle_r"): o[k] = J[k]
    return o

# ---------- lids ----------
EDGE = ([-13.5, -12, -10.3, -7.6, -4, 7, 9.3, 11, 12, 13.5], [0, .3, .62, .86, 1, 1, .9, .74, .45, 0])      # how far the edge of the lid follows, by mm outward from the middle of the eye
def lids(P, W, J):
    """the lining behind the edge of the upper lid closes with it; it used to stay open and was dragged across the eye"""
    W = W.copy(); hd = B.index("head")
    for s, g in (("_l", 1), ("_r", -1)):
        q = (P - J["eye" + s]) * (g, 1, 1) * 1000; e = np.interp(q[:, 0], *EDGE); top = np.interp(q[:, 0], [-10.5, -7.6, -4, 0, 3.5, 6.8, 9, 11.8], [-1., 1.4, 2.7, 3.3, 3.2, 2.6, 1.8, -.6]); l = B.index("lid" + s)
        m = (np.linalg.norm(q, axis=1) < 24) & (q[:, 1] > top - .3) & (q[:, 1] < top + 1.) & (q[:, 2] > 5) & (W[:, l] < e) & (np.linalg.norm(q, axis=1) < 17.2); W[m] = 0; W[m, l] = e[m]; W[m, hd] = 1 - e[m]
    return W
def lashes(H, J):      # they took their weights from that lining as well
    n = len(H["uv"]); W = full(H, len(B)); hd = B.index("head")
    for k, (s, g) in enumerate((("_l", 1), ("_r", -1))):
        i = np.arange(n - 90 + k * 45, n - 45 + k * 45); x = np.tile(np.mean([(H["pos_" + x][i[:15], 0] - J[x]["eye" + s][0]) * g * 1000 for x in SX], 0), 3); e = np.interp(x, *EDGE); W[i] = 0; W[i, B.index("lid" + s)] = e; W[i, hd] = 1 - e
    H["joints"], H["weights"] = top4(W)

# ---------- mouth ----------
def mouth(h, A):
    """two rows of teeth and a tongue; upper row on the head, the rest on the jaw"""
    n = len(A["uv"]); T = A["index"].reshape(-1, 3); W = full(A, len(B)); jw = W[:, B.index("jaw")]; card = np.arange(n - 4, n); er = h["rects"]["eye"]; NX = np.array((-1, -.82, -.62, -.42, -.20, .20, .42, .62, .82, 1)); NS = 9; V = {s: [] for s in SX}; uv, kd, jo, fs = [], [], [], []; o = n
    seam = {}
    for s in SX:
        P = A["pos_" + s]; m = (abs(P[:, 0]) < .004) & (jw > .6) & (P[:, 2] > h["joints"][s]["eye_l"][2]); m[card] = False; i = np.where(m)[0]; i = i[np.argmax(P[i, 1])]; c = P[card].mean(0); seam[s] = np.array((0, P[i, 1], c[2] + .011)); lip = i
    white = (np.array(er[:2]) + np.array(er[2:]) * (.5, .13)) / 512; red = A["uv"][lip]
    at = lambda i, nx: NX[i] if nx == NS else i / nx * 2 - 1      # no lower tooth in the very middle: move/mouth.js finds the lips there
    def grid(rows, nx, bone, uvs, shades):
        nonlocal o; r = len(rows)
        for s in SX:
            for x0, y0, z0, bend in rows:
                for i in range(nx + 1): a = at(i, nx); V[s].append(seam[s] + (a * x0, y0, z0 - bend * a * a))
        for j in range(r):
            for i in range(nx + 1): a = abs(at(i, nx)); uv.append(uvs[j]); kd.append((0, 0, shades[j] * (1 - .74 * a ** 1.4), 110)); jo.append(B.index(bone))
        for j in range(r - 1):
            for i in range(nx): p = o + j * (nx + 1) + i; q = p + nx + 1; fs.extend([(p, q, p + 1), (p + 1, q, q + 1)])
        o += r * (nx + 1)
    grid([(.0195, .0110, -.0085, .012), (.0195, .0045, -.0068, .012), (.0190, -.0040, -.0062, .012)], NS, "head", [red, white, white], [70, 165, 185])
    grid([(.0168, .0002, -.0086, .011), (.0172, -.0060, -.0088, .011), (.0172, -.0120, -.0100, .011)], NS, "jaw", [white, white, red], [120, 100, 50])
    grid([(.0105, -.0040, -.0300, .000), (.0135, .0000, -.0210, .001), (.0125, -.0006, -.0145, .003), (.0085, -.0080, -.0118, .004)], 4, "jaw", [red] * 4, [50, 100, 135, 90])
    m = o - n; kd = np.array(kd).round(); jo = np.array(jo); T = np.vstack([T, fs])
    out = {}
    for k, a in A.items():
        if k == "index": a = T.reshape(-1)
        elif k == "uv": a = np.vstack([a, uv])
        elif k == "kind": a = np.vstack([a, kd])
        elif k == "joints": a = np.vstack([a, np.c_[jo, np.zeros((m, 3), int)]])
        elif k == "weights": a = np.vstack([a, np.tile((255, 0, 0, 0), (m, 1))])
        elif k[:4] == "pos_": a = np.vstack([a, V[k[4:]]]); a[card] = seam[k[4:]] + np.array([(-.021, -.024, -.027), (.021, -.024, -.027), (.021, .013, -.027), (-.021, .013, -.027)])
        elif k[:4] == "nor_":
            v = np.array(V[k[4:]]); N = nrm(np.c_[v[:, 0] * 30, np.zeros(m), np.ones(m)]); N[-20:] = nrm(np.array([(0, 1., .25)] * 20)); a = np.vstack([a, N])
        elif k[:2] == "m_":
            s, q = k[2:].split("_"); i = A.get(f"mi_{s}_{q}")
            if i is None: a = np.vstack([a, np.tile(a[card].mean(0), (m, 1))])
            else:
                on = np.isin(i, card); mv = a[on].sum(0) / 4
                if on.any() and np.linalg.norm(mv) > 1e-4: a = np.vstack([a, np.tile(mv, (m, 1))])
        out[k] = a
    for k in list(out):
        if k[:3] == "mi_" and len(out["m_" + k[3:]]) > len(out[k]): out[k] = np.r_[out[k], np.arange(n, o)]
    print("[refine] mouth", m, "points", len(fs), "triangles"); return out

# ---------- skin under cloth ----------
def covered(P, N, Wb, C, Cp, Wc, J, hem, T):
    """an arm is only covered by a sleeve and a trunk only by the trunk of the cloth: the test in bake.py let the tunic beside a hanging arm count"""
    arm = [i for i, b in enumerate(B) if b.split("_")[0] in ("upperarm", "lowerarm") + HANDB]; ab, ac = Wb[:, arm].sum(1), Wc[:, arm].sum(1); fa = ac[T].mean(1); sleeve = BVHTree.FromPolygons(Cp.tolist(), T[fa > .3].tolist()); trunk = BVHTree.FromPolygons(Cp.tolist(), T[fa < .97].tolist())
    o = np.zeros(len(P), bool); end = {}
    for s in ("_l", "_r"): a, b, c = (np.array(J[k + s]) for k in ("upperarm", "lowerarm", "hand")); m = (ac > .97) & ((Cp[:, 0] > 0) == (s == "_l")); end[s] = (along(P, a, b, c), along(Cp[m], a, b, c).max() if m.any() else -9)
    for i in range(len(P)):
        isarm = ab[i] > .5
        if isarm:
            t, e = end["_l" if P[i, 0] > 0 else "_r"]
            if t[i] > e - hem: continue
        h = (sleeve if isarm else trunk).ray_cast(Vector(P[i] - N[i] * .012), Vector(N[i]), .12); o[i] = h[0] is not None
    return o

SX = ("man", "woman")
def main():
    h, A = read(SRC + "/body.bin"); B[:] = h["bones"]; T = A["index"].reshape(-1, 3); J0 = h["joints"]; J1 = {s: joints(J0[s], s) for s in SX}; W0 = full(A, len(B)); W1 = np.mean([weights(A["pos_" + s], W0, J0[s]) for s in SX], 0); hd = h["arrays"]; P1 = {}
    W1 = lids(np.mean([A["pos_" + s] for s in SX], 0), W1, {k: np.mean([J0[s][k] for s in SX], 0) for k in ("eye_l", "eye_r")})
    for p in sorted(glob.glob(SRC + "/hair_*.bin")): hh, H = read(p); lashes(H, J0); write(OUT + "/" + os.path.basename(p), hh, H)
    for s in SX:
        P = A["pos_" + s]; Q = P.copy(); i = A[f"mi_{s}_smile"]; Q[i] -= A[f"m_{s}_smile"] * SMILE[s]; Q = shape(Q, W0, J0[s], s); A["nor_" + s] = nrm(A["nor_" + s] + normals(Q, T) - normals(P, T)); A["pos_" + s] = P1[s] = Q
    A["joints"], A["weights"] = top4(W1); h["joints"] = J1; nT = len(T); A = mouth(h, A); h["tris"] = len(A["index"]) // 3; write(OUT + "/body.bin", h, A)
    todo = ARGS or [os.path.basename(p)[7:-4] for p in sorted(glob.glob(SRC + "/outfit_*.bin"))]
    for name in todo:
        s = name.split("_")[0]; hc, C = read(f"{SRC}/outfit_{name}.bin"); Tc = C["index"].reshape(-1, 3); W = full(C, len(B)); P = C["pos"]; Q = shape(P, W, J0[s], s); C["nor"] = nrm(C["nor"] + normals(Q, Tc) - normals(P, Tc)); C["pos"] = Q; W2 = weights(P, W, J0[s]); C["joints"], C["weights"] = top4(W2)
        N = A["nor_" + s]; nh, ns = len(C["hide"]) * 8, len(C["sink"]) * 8; old = np.unpackbits(C["hide"]).astype(bool); osink = np.unpackbits(C["sink"]).astype(bool); nv = min(ns, len(P1[s])); L = np.zeros(len(A["pos_" + s]), bool); K = L.copy()
        L[:nv] = covered(P1[s][:nv], N[:nv], W1[:nv], C, Q, W2, J1[s], .030, Tc); K[:nv] = covered(P1[s][:nv], N[:nv], W1[:nv], C, Q, W2, J1[s], .006, Tc)
        k = min(nh, nT); new = old.copy(); new[:k] &= L[T[:k]].all(1); snew = osink.copy(); snew[:nv] &= K[:nv]; C["hide"] = np.packbits(new); C["sink"] = np.packbits(snew); hc["bodyTris"] = int(nT - new[:k].sum()); print("[refine]", name, "skin triangles back", int(old.sum() - new.sum()), "sink", int(osink.sum() - snew.sum()), "body left", hc["bodyTris"]); write(f"{OUT}/outfit_{name}.bin", hc, C)
    json.dump(sorted(os.path.basename(p) for p in glob.glob(OUT + "/*.*") if not p.endswith(".json")), open(OUT + "/list.json", "w"))
main()
