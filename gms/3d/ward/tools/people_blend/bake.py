# Stage C: low meshes, atlases and packed files for the game -> assets/people/*
# Sources: MakeHuman system assets (CC0: base mesh, targets, skins, brows, hair, shoes01) and cloth cut from that base mesh by garments.py.
# Order: human.py, garments.py, bake.py; set PEOPLE_WORK to a scratch folder.
#   blender -b --python bake.py -- [body] [hair] [scrubs] [pyjamas] [jumper] [tee]
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
import pickle, glob, json, gzip
import pose
from garments import edges, boundary, smooth, ARM, field, SPEC

S = 512                                   # skin and outfit atlases; the game puts them side by side
HEAD, HAND, ARMR, CHEST, MOUTH, EYE = (0, 150, 512, 362), (0, 0, 170, 150), (170, 76, 240, 74), (170, 0, 240, 76), (411, 100, 40, 48), (412, 0, 100, 100)
BONES = ["Root", "pelvis", "spine_01", "spine_02", "spine_03", "neck_01", "head"] + [b + s for s in ("_l", "_r") for b in
         ("clavicle", "upperarm", "lowerarm", "hand", "thumb_01", "index_01", "middle_01", "ring_01", "pinky_01", "thigh", "calf", "foot", "ball")] + ["jaw", "eye_l", "eye_r", "lid_l", "lid_r"]
BI = {b: i for i, b in enumerate(BONES)}
H = {s: pose.load(s) for s in ("man", "woman")}
SEX = ("man", "woman")
A = {k: (H["man"][k] + H["woman"][k]) / 2 for k in ("V",)}
F0, inb = H["man"]["faces"], H["man"]["inbody"]

def fold_weights(W, names):
    O = np.zeros((len(W), len(BONES)))
    for i, b in enumerate(names):
        t = b
        if t not in BI: t = b.replace("_02", "_01").replace("_03", "_01")
        O[:, BI[t]] += W[:, i]
    return O
W0 = fold_weights(H["man"]["W"], H["man"]["bones"])

# ---------- helpers ----------
def raster(uv, w, h):
    """uv: T,3,2 in pixels (v up). -> triangle id and barycentrics per texel"""
    ID = -np.ones((h, w), int); BC = np.zeros((h, w, 3))
    for t, p in enumerate(uv):
        x0, y0 = np.floor(p.min(0) - .5).astype(int); x1, y1 = np.ceil(p.max(0) + .5).astype(int); x0, y0 = max(x0, 0), max(y0, 0); x1, y1 = min(x1, w), min(y1, h)
        if x1 <= x0 or y1 <= y0: continue
        a, b, c = p; d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
        if abs(d) < 1e-9: continue
        X, Y = np.meshgrid(np.arange(x0, x1) + .5, np.arange(y0, y1) + .5)
        v = ((X - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (Y - a[1])) / d; k = ((b[0] - a[0]) * (Y - a[1]) - (X - a[0]) * (b[1] - a[1])) / d; u = 1 - v - k
        e = -.02; m = (u >= e) & (v >= e) & (k >= e); sub = ID[y0:y1, x0:x1]; m &= sub < 0
        sub[m] = t; BC[y0:y1, x0:x1][m] = np.stack([u, v, k], -1)[m]
    return ID, BC
def fill(img, ok, it=10):
    img, ok = img.copy(), ok.copy()
    for _ in range(it):
        acc = np.zeros_like(img); n = np.zeros(ok.shape)
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
            s, o = np.roll(img, (dy, dx), (0, 1)), np.roll(ok, (dy, dx), (0, 1)); acc += s * o[..., None]; n += o
        new = ~ok & (n > 0); img[new] = acc[new] / n[new][:, None]; ok |= new
    return img
def interp(X, T, ID, BC):
    m = ID >= 0; t = T[ID[m]]; b = BC[m]; return (X[t] * b.reshape(len(b), 3, *[1] * (X.ndim - 1))).sum(1)
def nrm(v): return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
def tree(V, T): return BVHTree.FromPolygons(V.tolist(), T.tolist())
RNG = np.random.default_rng(3); DIRS = nrm(RNG.standard_normal((28, 3)))
def occlusion(P, N, trees, dist, n=28):
    o = np.zeros(len(P)); D = DIRS[:n]
    for i in range(len(P)):
        nn = N[i]; p = Vector(P[i] + nn * .003); c = 0
        for d in D:
            v = nrm(nn * 1.02 + d); v = Vector(v)
            for t in trees:
                h = t.ray_cast(p, v, dist)
                if h[0] is not None: c += 1 - .6 * h[3] / dist; break
        o[i] = 1 - c / n
    return o
def ao_map(ID, BC, P, N, trees, dist, step=2):
    """occlusion on every `step`-th texel, spread and blurred"""
    h, w = ID.shape; m = np.zeros((h, w), bool); m[::step, ::step] = True; m &= ID >= 0; full = np.zeros((h, w, 3)); fn = full.copy(); full[ID >= 0] = P; fn[ID >= 0] = N
    o = np.zeros((h, w, 1)); o[m, 0] = occlusion(full[m], fn[m], trees, dist); o = fill(o, m, 3 * step); return blur(o, .8 * step)[..., 0]
def decimate(V, T, UV, n, vg=None, factor=1.0):
    """UV per corner (T,3,2) or None -> V,T,UV"""
    m = bpy.data.meshes.new("d"); m.from_pydata(V.tolist(), [], T.tolist()); u = m.uv_layers.new(name="UVMap")
    if UV is not None: u.data.foreach_set("uv", UV.reshape(-1))
    o = bpy.data.objects.new("d", m); bpy.context.collection.objects.link(o)
    if len(m.polygons) != len(T): raise ValueError("lost faces")
    md = o.modifiers.new("d", "DECIMATE"); md.ratio = min(1, n / len(T)); md.use_collapse_triangulate = True
    if vg is not None:
        g = o.vertex_groups.new(name="k")
        for i, w in enumerate(vg):
            if w > 0: g.add([i], float(w), 'REPLACE')
        md.vertex_group = "k"; md.vertex_group_factor = factor
    e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); e.calc_loop_triangles()
    V2 = np.array([v.co[:] for v in e.vertices]); T2 = np.array([t.vertices[:] for t in e.loop_triangles]); L = np.array([t.loops[:] for t in e.loop_triangles])
    ul = np.empty(len(e.loops) * 2); e.uv_layers[0].data.foreach_get("uv", ul); U2 = ul.reshape(-1, 2)[L]; bpy.data.objects.remove(o); return V2, T2, U2
def locate(P, V, T):
    t = tree(V, T); I, B = np.zeros((len(P), 3), int), np.zeros((len(P), 3))
    for k, p in enumerate(P):
        q, _, f, _ = t.find_nearest(Vector(p)); a, b, c = V[T[f]]; v0, v1, v2 = b - a, c - a, np.array(q) - a
        d00, d01, d11, d20, d21 = v0 @ v0, v0 @ v1, v1 @ v1, v2 @ v0, v2 @ v1; d = max(d00 * d11 - d01 * d01, 1e-18); v = (d11 * d20 - d01 * d21) / d; w = (d00 * d21 - d01 * d20) / d
        b3 = np.clip([1 - v - w, v, w], 0, 1); I[k], B[k] = T[f], b3 / b3.sum()
    return lambda X: (X[I] * B.reshape(len(P), 3, *[1] * (X.ndim - 1))).sum(1)
def locate_i(P, V): return [int(np.argmin(((V - p) ** 2).sum(1))) for p in P]
def weld_uv(T, U, *keys):
    """split vertices along uv seams -> source vertex per new vertex, faces, uv per vertex"""
    k = np.c_[T.reshape(-1), np.round(U.reshape(-1, 2) * 4096).astype(int)]; u, first, inv = np.unique(k, axis=0, return_index=True, return_inverse=True)
    return u[:, 0], inv.reshape(-1, 3), U.reshape(-1, 2)[first]
def tangent_map(ID, BC, T, V, N, uvpx, hiN, size):
    """high normals (per covered texel) in the frame three.js derives from uv gradients"""
    e1, e2 = V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]; d1, d2 = uvpx[:, 1] - uvpx[:, 0], uvpx[:, 2] - uvpx[:, 0]; fn = np.cross(e1, e2)
    q1, q0 = np.cross(e2, fn), np.cross(fn, e1); Tg = q1 * d1[:, :1] + q0 * d2[:, :1]; Bt = q1 * d1[:, 1:] + q0 * d2[:, 1:]
    m = ID >= 0; t = ID[m]; n = nrm(interp(N, T, ID, BC)); s = np.sqrt(np.maximum((Tg ** 2).sum(1), (Bt ** 2).sum(1)))[:, None]; Tg, Bt = (Tg / np.maximum(s, 1e-12))[t], (Bt / np.maximum(s, 1e-12))[t]
    M = np.stack([Tg, Bt, n], -1) + np.eye(3) * 1e-6; x = nrm(np.linalg.solve(M, hiN[..., None])[..., 0]); x[x[:, 2] < .3] = (0, 0, 1); return x
def put(ID, X): o = np.zeros((*ID.shape, X.shape[-1])); o[ID >= 0] = X; return o
def top4(W):
    i = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, i, 1); w /= w.sum(1, keepdims=True); q = np.round(w * 255).astype(int); q[:, 0] += 255 - q.sum(1); return i.astype(np.uint8), q.astype(np.uint8)
def yup(V): return np.stack([V[..., 0], V[..., 2], -V[..., 1]], -1)
class Pack:
    def __init__(s): s.h, s.b = {"arrays": {}}, b""
    def add(s, name, a, scale=None, comp=1):
        a = np.ascontiguousarray(a); s.b += b"\0" * (-len(s.b) % 4); s.h["arrays"][name] = [a.dtype.name, len(s.b), a.size, comp] + ([scale] if scale else []); s.b += a.tobytes()
    def pos(s, name, P):  # int16, 0.1 mm for deltas / 1/16000 m for positions
        k = max(np.abs(P).max(), 1e-4) / 32000; s.add(name, np.round(P / k).astype(np.int16), k, 3)
    def nor(s, name, N): s.add(name, np.round(nrm(N) * 127).astype(np.int8), 1 / 127, 3)
    def write(s, path):
        h = json.dumps(s.h, separators=(",", ":")).encode(); h += b" " * (-len(h) % 4); d = np.uint32(len(h)).tobytes() + h + s.b
        z = gzip.compress(d, 9, mtime=0); open(path, "wb").write(z); print("[bake]", os.path.basename(path), len(z), "bytes"); return len(z)

# ---------- body ----------
def shrink(a, n):
    h = a.shape[0]; y, x = np.mgrid[0:n, 0:n]; a = blur(a, h / n * .42); return sample(a, np.c_[(x.ravel() + .5) / n, (y.ravel() + .5) / n]).reshape(n, n, -1)
def face_groups():
    """keep head, neck, upper chest and arms; new uv and rectangle for every kept face corner"""
    V = A["V"]; J = {k: (H["man"]["J"][k] + H["woman"]["J"][k]) / 2 for k in H["man"]["J"]}; armw = W0[:, [i for i, b in enumerate(BONES) if b.startswith(ARM)]].sum(1)
    s = np.zeros(len(V))
    for sd in "lr":
        a, b = J["upperarm_" + sd], J["lowerarm_" + sd]; m = (V[:, 0] > 0) == (sd == "l"); s[m] = ((V - a) @ nrm(b - a))[m]
    neckv = np.maximum(field(dict(H["man"]), dict(SPEC["pyjtop"], vdrop=.215, r0=.118)), field(dict(H["woman"]), dict(SPEC["pyjtop"], vdrop=.215, r0=.118)))
    out = []
    for f, uv in zip(F0, H["man"]["uv"]):
        if not all(inb[v] for v in f): continue
        c = np.mean(uv, 0); p = V[list(f)].mean(0); uv = np.array(uv)
        if p[2] < .4: continue
        if c[0] > .637 and c[1] > .14 and c[0] - .637 > (0.0) and uv[:, 0].min() > .637 and not (c[1] > .82): g = "head"
        elif .75 < c[0] and c[1] < .14: g = "mouth"
        elif c[0] < .16 and .54 < c[1] < .64 and uv[:, 0].max() < .152 and W0[f[0], BI["head"]] > .5: continue        # eye sockets
        elif .36 < c[0] < .764 and c[1] < .2: g = "hand"; uv = uv if p[0] > 0 else np.c_[1.124 - uv[:, 0], uv[:, 1]]
        elif armw[list(f)].mean() > .5:
            if s[list(f)].max() < .07: continue
            g = "arm"; uv = uv if p[0] > 0 else np.c_[.761 - uv[:, 0], uv[:, 1]]
        elif neckv[list(f)].min() < 0 and p[2] > J["spine_03"][2]: g = "chest"
        else: continue
        out.append((f, uv, g))
    return out

def warp(x, c, h, lo, hi, share):      # magnify |x-c|<h so that it gets `share` of the output range
    a = (hi - lo); y = np.where(x < c - h, (x - lo) / (c - h - lo) * (1 - share) * (c - h - lo) / (a - 2 * h), 0); s0 = (1 - share) * (c - h - lo) / (a - 2 * h)
    return np.where(x < c - h, y, np.where(x > c + h, s0 + share + (x - c - h) / (hi - c - h) * (1 - share - s0), s0 + (x - c + h) / (2 * h) * share))

def new_uv(groups):
    box = {}
    for f, uv, g in groups: b = box.setdefault(g, [np.full(2, 9.), np.full(2, -9.)]); b[0] = np.minimum(b[0], uv.min(0)); b[1] = np.maximum(b[1], uv.max(0))
    print("[bake] uv boxes", {k: (v[0].round(3).tolist(), v[1].round(3).tolist()) for k, v in box.items()})
    R = dict(head=HEAD, hand=HAND, arm=ARMR, chest=CHEST, mouth=MOUTH); out = []
    for f, uv, g in groups:
        lo, hi = box[g]; x, y, w, h = R[g]; pad = 3
        if g == "head": q = np.c_[warp(uv[:, 1], .4835, .125, lo[1], hi[1], .66), 1 - warp(uv[:, 0], .868, .085, lo[0], hi[0], .70)]
        else: q = (uv - lo) / (hi - lo)
        if g == "arm": q = q
        out.append(np.c_[x + pad + q[:, 0] * (w - 2 * pad), y + pad + q[:, 1] * (h - 2 * pad)])
    return out

def fit_bone(D, V, sel, axis_pivot, lo, hi):
    """turn a morph into (pivot, angle, per-vertex weight) of a rotation about x"""
    best = None; idx = np.where(np.linalg.norm(D, axis=1) > 2e-4)[0]; idx = idx[sel[idx]]
    for c in axis_pivot:
        for a in np.linspace(lo, hi, 25):
            q = V[idx] - c; ca, sa = math.cos(a), math.sin(a); e = np.c_[np.zeros(len(q)), q[:, 1] * (ca - 1) - q[:, 2] * sa, q[:, 1] * sa + q[:, 2] * (ca - 1)]
            w = np.clip((D[idx] * e).sum(1) / np.maximum((e * e).sum(1), 1e-10), 0, 1); r = ((D[idx] - e * w[:, None]) ** 2).sum()
            if best is None or r < best[0]: best = (r, c, a, w)
    r, c, a, w = best; W = np.zeros(len(V)); W[idx] = w; print("[bake] fit angle %.1f residual %.2f" % (math.degrees(a), math.sqrt(r / (D[idx] ** 2).sum()))); return c, a, W

def eye_info(h):
    o = {}
    for s in "lr":
        P = h["V"][h["groups"]["helper-%s-eye" % s]]; lo, hi = P.min(0), P.max(0); o[s] = ((lo + hi) / 2, (hi - lo)[0] / 2)
    return o

def skin_tex(name):
    d = f"{DATA}/skins/{name}"; f = [l.split(None, 1)[1].strip() for m in glob.glob(d + "/*.mhmat") for l in open(m) if l.startswith("diffuseTexture")][0]
    a = load_img(os.path.join(d, f))[..., :3]
    return a if a.shape[0] <= 2048 else a.reshape(a.shape[0] // 2, 2, a.shape[1] // 2, 2, 3).mean((1, 3))

def body():
    G = face_groups(); NU = new_uv(G); tris, corner_uv, orig_uv, grp = [], [], [], []
    for (f, uv, g), q in zip(G, NU):
        for k in range(1, len(f) - 1):
            i = [0, k, k + 1]; tris.append([f[j] for j in i]); corner_uv.append(q[i]); orig_uv.append(uv[i]); grp.append(g)
    T, U, O = np.array(tris), np.array(corner_uv), np.array(orig_uv); grp = np.array(grp)
    used = np.unique(T); mp = -np.ones(len(A["V"]), int); mp[used] = np.arange(len(used)); Tl = mp[T]
    V = A["V"][used]; print("[bake] body source tris", len(T), {g: int((grp == g).sum()) for g in np.unique(grp)})
    eyes = {s: eye_info(H[s]) for s in SEX}; ec = {k: (eyes["man"][k][0] + eyes["woman"][k][0]) / 2 for k in "lr"}
    # protect face features and finger tips while collapsing
    headw = W0[used, BI["head"]]; front = sst(.0, -.07, V[:, 1] - ec["l"][1] - .05) * headw; eyed = np.minimum(*[np.linalg.norm(V - ec[k], axis=1) for k in "lr"]); mouth = np.array([0, ec["l"][1] - .02, ec["l"][2] - .068])
    md = np.linalg.norm((V - mouth) * (1, .7, 1.4), axis=1); ear = headw * (abs(V[:, 0]) > .068) * (V[:, 1] > ec["l"][1] + .06)
    hand = W0[used][:, [i for i, b in enumerate(BONES) if b.startswith(ARM[2:])]].sum(1); inside = np.zeros(len(V)); inside[np.unique(Tl[grp == "mouth"])] = 1
    keep = np.clip(.25 + .45 * front + .9 * sst(.034, .02, eyed) + .7 * sst(.045, .02, md) + .12 * hand - .1 * ear, .05, 1) * (1 - .80 * inside); vg = 1 - keep
    BUD = 7450; V2, T2, U2 = decimate(V, Tl, U / S, BUD, vg, 5.0); U2 = U2 * S
    print("[bake] body low", len(V2), len(T2))
    loc = locate(V2, V, Tl); src, Tn, UVn = weld_uv(T2, U2 / S)
    P = Pack(); cz = {}
    BT = tri([f for f in F0 if all(inb[v] for v in f)])
    # face rig from MakeHuman's expression targets
    D = {k: (H["man"]["D"][k] + H["woman"]["D"][k]) / 2 for k in ("blinkL", "blinkR", "jawopen")}; Wf = np.zeros((len(A["V"]), 3)); rig = {}
    for j, s in enumerate("lr"):
        c, a, w = fit_bone(D["blink" + s.upper()], A["V"], inb & ((A["V"][:, 0] > 0) == (s == "l")), [ec[s] + (0, dy, 0) for dy in (0, .004, .008)], .2, 1.2); Wf[:, j] = w; rig["lid"] = a
        cz["lid" + s] = c - ec[s]
    c, a, w = fit_bone(D["jawopen"], A["V"], inb, [np.array([0, ec["l"][1] + y, ec["l"][2] + z]) for y in (.06, .075, .09, .105) for z in (-.05, -.03, -.01, .01)], .05, .7); Wf[:, 2] = w; rig["jaw"] = a; cz["jaw"] = c - ec["l"] * (0, 1, 1)
    Wl = loc(W0[used]); f3 = loc(Wf[used]); add = np.zeros_like(Wl); add[:, BI["lid_l"]], add[:, BI["lid_r"]], add[:, BI["jaw"]] = f3.T; s3 = np.clip(f3.sum(1), 0, 1)[:, None]; Wl = Wl * (1 - s3) + add
    joints, weights = top4(Wl[src])
    # eyeballs: a dome facing forward, uv = angle from the optical axis
    def dome(c, r):
        vs, us = [], []; rings, seg = [0, .12, .26, .40, .52, .75, 1.05, 1.4], 14
        for i, a in enumerate(rings):
            for k in range(1 if i == 0 else seg): t = 2 * math.pi * k / seg; vs.append((c[0] + r * math.sin(a) * math.cos(t), c[1] - r * math.cos(a), c[2] + r * math.sin(a) * math.sin(t))); us.append((.5 + .5 * min(a / .82, .97) * math.cos(t), .5 + .5 * min(a / .82, .97) * math.sin(t)))
        f = [(0, 1 + k, 1 + (k + 1) % seg) for k in range(seg)]
        for i in range(1, len(rings) - 1):
            p, q = 1 + (i - 1) * seg, 1 + i * seg
            for k in range(seg): l = (k + 1) % seg; f += [(p + k, q + k, q + l), (p + k, q + l, p + l)]
        return np.array(vs), np.array(us), np.array(f)
    nb = len(src); idx = [Tn]; pos = {s: [None] for s in SEX}; nor = {s: [None] for s in SEX}; uvs = [UVn]; kinds = [np.c_[np.full(nb, 255), np.zeros(nb), np.full(nb, 255), np.zeros(nb)]]; o = nb
    low, hiN = {}, {}
    for s in SEX:
        Vs = H[s]["V"]; low[s] = loc(Vs[used]); hiN[s] = mesh_normals(Vs, BT); pos[s][0] = low[s][src]; nor[s][0] = nrm(loc(hiN[s][used]))[src]
    for e in "lr":
        for s in SEX:
            c, r = eyes[s][e]; dv, du, df = dome(c, r); pos[s].append(dv); nor[s].append(nrm(dv - c))
        idx.append(df + o); n = len(dv); o += n; uvs.append((np.array(EYE[:2]) + 2 + du * (np.array(EYE[2:]) - 4)) / S); kinds.append(np.tile([0, 255, 255, 0], (n, 1)))
        joints = np.vstack([joints, np.tile([BI["eye_" + e], 0, 0, 0], (n, 1)).astype(np.uint8)]); weights = np.vstack([weights, np.tile([255, 0, 0, 0], (n, 1)).astype(np.uint8)])
    # a dark card behind the lips: the decimated mouth has gaps
    av_ = (low["man"] + low["woman"]) / 2; cnr = []; lip = {}
    for s in SEX:
        z = eyes[s]["l"][0][2] - .0685; t = tree(low[s], T2); hy = [t.ray_cast(Vector((x, -1, z)), Vector((0, 1, 0)))[0].y for x in (-.012, 0, .012)]; lip[s] = np.array((0, max(hy), z))
    for i, k in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
        for s in SEX: pos[s].append((lip[s] + (i * .019, .011, k * .011))[None]); nor[s].append(np.array([[0, -1., 0]]))
        q = (lip["man"] + lip["woman"]) / 2 + (i * .019, 0, k * .006); cnr.append(int(np.argmin(np.linalg.norm(av_[src] - q, axis=1))))
    idx.append(np.array([(0, 1, 2), (0, 2, 3)]) + o); o += 4; uvs.append(np.tile(np.array((MOUTH[0] + 20, MOUTH[1] + 24)) / S, (4, 1))); kinds.append(np.tile([0, 0, 20, 255], (4, 1))); joints = np.vstack([joints, np.tile([BI["head"], 0, 0, 0], (4, 1)).astype(np.uint8)]); weights = np.vstack([weights, np.tile([255, 0, 0, 0], (4, 1)).astype(np.uint8)])
    IDX = np.vstack(idx); P.add("index", IDX.astype(np.uint16)); P.add("uv", np.round(np.vstack(uvs) * 65535).clip(0, 65535).astype(np.uint16), 1 / 65535, 2); P.add("kind", np.vstack(kinds).astype(np.uint8), None, 4); P.add("joints", joints, None, 4); P.add("weights", weights, None, 4)
    J = {}
    for s in SEX:
        Vs = np.vstack(pos[s]); P.pos("pos_" + s, yup(Vs)); P.nor("nor_" + s, yup(np.vstack(nor[s])))
        j = {b: H[s]["J"][b] for b in BONES if b in H[s]["J"]}; e = eyes[s]
        for k in "lr": j["eye_" + k] = e[k][0]; j["lid_" + k] = e[k][0] + cz["lid" + k]
        j["jaw"] = e["l"][0] * (0, 1, 1) + cz["jaw"]; J[s] = {b: yup(np.array(v)).round(5).tolist() for b, v in j.items()}
        J[s]["tips"] = {b: yup(H[s]["JT"][b]).round(5).tolist() for b in ("ball_l", "ball_r", "hand_l", "hand_r", "head")}
        for k, d in {**{k: v for k, v in H[s]["D"].items() if k[-1] in "+-" or k == "smile"}, **{k: v[0] for k, v in H[s]["M"].items()}}.items():
            dl = loc(d[used])[src]
            if k in ("heavy", "slim", "old"): dl = np.vstack([dl] + [np.tile(d[H[s]["groups"]["helper-%s-eye" % e2]].mean(0), (n, 1)) for e2 in "lr"] + [dl[cnr]])
            else:   # sparse: only the vertices that move
                dl = np.vstack([dl] + [np.tile(d[H[s]["groups"]["helper-%s-eye" % e2]].mean(0), (n, 1)) for e2 in "lr"] + [dl[cnr]])
                m = np.where(np.linalg.norm(dl, axis=1) > 1.5e-4)[0]; P.add(f"mi_{s}_{k}", m.astype(np.uint16)); dl = dl[m]
            P.pos(f"m_{s}_{k}", yup(dl))
        P.h.setdefault("jointMorph", {})[s] = {k: {b: (yup(v[1][b])).round(5).tolist() for b in J[s] if b in v[1]} for k, v in H[s]["M"].items()}
    P.h.update(bones=BONES, joints=J, lidAngle=rig["lid"], jawAngle=rig["jaw"], tris=len(IDX), rects=dict(head=HEAD, hand=HAND, arm=ARMR, chest=CHEST, eye=EYE, mouth=MOUTH))
    # atlases
    far = np.full((1, 3, 2), -99.); lc = A["V"][T].mean(1)[:, 0]; l2 = V2[T2].mean(1)[:, 0]; cy = U2.mean(1); limb = (cy[:, 1] < HEAD[1] - 1) & (cy[:, 0] < ARMR[0] + ARMR[2]) & ~((cy[:, 0] > CHEST[0]) & (cy[:, 1] < CHEST[3]))
    ID, BC = raster(np.where(((lc < 0) & np.isin(grp, ("hand", "arm")))[:, None, None], far, U), S, S); lID, lBC = raster(np.where(((l2 < 0) & limb)[:, None, None], far, U2), S, S); m = ID >= 0; ouv = put(ID, (O[ID[m]] * BC[m][..., None]).sum(1)); g = np.full(ID.shape, "", object); g[m] = grp[ID[m]]
    # mirrored groups were flipped into the left side: sample the source there
    lashes = []
    for s in SEX:
        Vs = H[s]["V"]; hp = interp(Vs, T, ID, BC); hn = nrm(interp(hiN[s], T, ID, BC)); pm = put(ID, hp)
        ao = ao_map(ID, BC, hp, hn, [tree(Vs, BT)], .10)
        # distance to the lid margin and to the mouth line
        rim = boundary(Tl[grp == "head"], len(used)); rv = used[rim]; rv = rv[W0[rv, BI["head"]] > .5]; ed = np.full(ID.shape, 1.); up = np.zeros(ID.shape); ey = eyes[s]
        rimc = Vs[rv]; near = np.minimum(np.linalg.norm(rimc - ey["l"][0], axis=1), np.linalg.norm(rimc - ey["r"][0], axis=1)) < .022; rimc = rimc[near]; hd = np.minimum(*[np.linalg.norm(hp - ey[k][0], axis=1) for k in "lr"]) < .035
        dd = np.full(len(hp), 1.); uu = np.zeros(len(hp)); k = np.where(hd)[0]; dm = np.linalg.norm(hp[k][:, None] - rimc[None], axis=2); dd[k] = dm.min(1); ez = (ey["l"][0][2] + ey["r"][0][2]) / 2; uu[k] = rimc[dm.argmin(1)][:, 2] - ez; ed[m] = dd; up[m] = uu
        # brows projected from the CC0 brow cards
        bx0, by0, bx1, by1 = [int(v) for v in (150, 350, 362, 470)]; masks = []
        for i in range(1, 13):
            p = H[s]["parts"]["brow_%03d" % i]; bt = tri(p["faces"]); bu = np.array([[p["uv"][fi][j] for j in (0, k2, k2 + 1)] for fi, f in enumerate(p["faces"]) for k2 in range(1, len(f) - 1)]); t = tree(p["V"], bt)
            tx = [l.split(None, 1)[1].strip() for mm in glob.glob(os.path.dirname(p["path"]) + "/*.mhmat") for l in open(mm) if l.startswith("diffuseTexture")][0]; im = load_img(os.path.join(os.path.dirname(p["path"]), tx)); al = im[..., 3:]
            k0 = max(1, al.shape[0] // 512); al = blur(al, .5 * k0); z = p["V"]; ok = (abs(hp[:, 0]) < abs(z[:, 0]).max() + .004) & (hp[:, 2] > z[:, 2].min() - .004) & (hp[:, 2] < z[:, 2].max() + .004) & (hp[:, 1] < z[:, 1].max() + .01); v = np.zeros((len(hp), 1))
            for q in np.where(ok)[0]:
                h = t.ray_cast(Vector(hp[q] - hn[q] * .003), Vector(hn[q]), .02)
                if h[0] is not None:
                    a, b, c = p["V"][bt[h[2]]]; x = np.linalg.solve(np.c_[b - a, c - a, np.cross(b - a, c - a)], np.array(h[0]) - a); w = np.array([1 - x[0] - x[1], x[0], x[1]]); v[q] = sample(al, (bu[h[2]] * w[:, None]).sum(0)[None])[0]
            masks.append(put(ID, v)[..., 0])
        ys, xs = np.where(np.max(masks, 0) > .05); r = [int(xs.min() - 2), int(ys.min() - 2), int(xs.max() + 3), int(ys.max() + 3)]; P.h.setdefault("brow", {})[s] = r; pick3 = dict(man=(0, 7, 11), woman=(4, 2, 0))[s]
        for i, mk in enumerate(masks): print("[bake] brow", s, i + 1, round(float(mk.sum()), 1))
        save_img(np.stack([masks[i] for i in pick3], -1)[r[1]:r[3], r[0]:r[2]], f"{OUT}/brow_{s}.webp", 82)
        sheet = np.concatenate([mk[r[1]:r[3], r[0]:r[2]] for mk in masks], 0); save_img(np.stack([sheet] * 3, -1), f"{WORK}/brows_{s}.png")
        ln = mesh_normals(low[s], T2); lt = lID >= 0
        hnm = put(ID, hn); hnm = nrm(fill(hnm, m, 3)); tm = put(lID, tangent_map(lID, lBC, T2, low[s], put_n(ln, loc, hiN[s][used]), U2, hnm[lt], S)); tm[~lt] = (0, 0, 1)
        # pores and creases from the photograph's own detail
        for tone, src_name in dict(light=f"middleage_caucasian_{'male' if s == 'man' else 'female'}", fair=f"young_caucasian_{'male' if s == 'man' else 'female'}", medium=f"middleage_asian_{'male' if s == 'man' else 'female'}", dark=f"middleage_african_{'male' if s == 'man' else 'female'}", old=f"old_caucasian_{'male' if s == 'man' else 'female'}").items():
            tex = skin_tex(src_name); c = put(ID, sample(tex, ouv[m]))
            if tone == "light":
                L = c.mean(-1); Lf = fill(L[..., None], m, 8)[..., 0]; hgt = blur(Lf, .7) - blur(Lf, 3.0); gx = np.gradient(hgt, axis=1); gy = np.gradient(hgt, axis=0); hm = (g == "head") * 1.0; k2 = np.where(ed < .012, .3, 1) * (.35 + .65 * hm); det = np.stack([-gx * 5 * k2, -gy * 5 * k2, np.zeros_like(gx)], -1)
                earm = np.zeros(ID.shape); earm[m] = (abs(hp[:, 0]) > .066) & (g[m] == "head"); tm = tm * (1 - .8 * blur(earm[..., None], 3)) ; n = nrm(tm + det + np.array([0, 0, 1e-3])); nm = fill(n * .5 + .5, lt, 45); save_img(shrink(nm, 384), f"{OUT}/skin_{s}_n.webp", 88)
            lum = c.mean(-1, keepdims=True); tint = np.array([1.0, .86, .80]) if tone != "dark" else np.array([1.0, .90, .86])
            a = np.clip(.42 + .58 * (ao / max(ao[m].max(), .01)) ** .8, 0, 1)[..., None]; c = c * (a * (1 - tint) * 0 + tint ** (1.7 * (1 - a))) * a ** .42
            lash = np.exp(-(ed / np.where(up > .0, .0016, .0009)) ** 2) * np.where(up > .0, .78, .34); c = c * (1 - lash[..., None] * np.array([.86, .92, .95])); fold = np.exp(-((ed - .0) / .006) ** 2) * .10 * (up > 0); c = c * (1 - fold[..., None] * np.array([.6, 1, 1]))
            c[g == "mouth"] *= np.array([.42, .30, .30]); c = fill(c, m, 45); save_img(c, f"{OUT}/skin_{s}_{tone}.webp", 84)
            if tone == "light": cm = pm[..., 2]
        P.h.setdefault("face", {})[s] = dict(eye=[yup(ey["l"][0]).round(4).tolist(), round(float(ey["l"][1]), 5)])
    # where the lower face is, for stubble: mask from 3D position
    st = {}
    for s in SEX[:1]:
        hp = interp(H[s]["V"], T, ID, BC); e = eyes[s]["l"][0]; z = e[2] - hp[:, 2]; y = hp[:, 1] - e[1]; jawl = sst(.050, .066, z) * sst(.135, .11, z) * sst(.085, .055, y); mo = np.hypot(hp[:, 0] / .030, (z - .0685) / .0105); jawl *= sst(.85, 1.15, mo); chk = sst(.052 + .0, .078, z + sst(.045, .02, abs(hp[:, 0])) * .02 + sst(.03, .07, y) * .05); v = jawl * chk; b = put(ID, v[:, None]); b[g != "head"] = 0; st = blur(fill(b, m, 4), 4.5)
        save_img(np.repeat(st[150:, :], 3, -1).reshape(181, 2, 256, 2, 3).mean((1, 3)), f"{OUT}/stubble.webp", 70)
    P.write(f"{OUT}/body.bin"); pickle.dump(dict(V=low, T=T2, src=src, Tn=Tn, n=o, used=used, nb=nb, uv=UVn), open(f"{WORK}/low.pkl", "wb"))
def put_n(ln, loc, hn): return nrm(loc(hn))

# ---------- hair ----------
def hair():
    L = pickle.load(open(f"{WORK}/low.pkl", "rb")); W_, H_ = 512, 448; STR = 20
    for name, bud in dict(short01=2600, short02=2500, short03=1922, short04=1050, bob02=2248, long01=2600, ponytail01=2700, braid01=2800, afro01=2192).items():
        p = {s: H[s]["parts"]["hair_" + name] for s in SEX}; q = p["man"]; T = tri(q["faces"]); U = np.array([[q["uv"][i][j] for j in (0, k, k + 1)] for i, f in enumerate(q["faces"]) for k in range(1, len(f) - 1)])
        Va = (p["man"]["V"] + p["woman"]["V"]) / 2; V2, T2, U2 = decimate(Va, T, U, bud); lo, hi = U2.min((0, 1)), U2.max((0, 1))
        d = os.path.dirname(q["path"]); tx = [l.split(None, 1)[1].strip() for m in glob.glob(d + "/*.mhmat") for l in open(m) if l.startswith("diffuseTexture")][0]; im = load_img(os.path.join(d, tx))
        UN = np.stack([U2[..., 0], (STR + 2 + U2[..., 1] * (H_ - STR - 2)) / H_], -1)
        h, w = im.shape[:2]; g = im[..., :3] @ np.array([.3, .59, .11]); al = im[..., 3]; src_alpha = blur(al[..., None], h / 256); med = np.median(g[al > .6]); a1 = np.maximum(al, .02)[..., None]; flat = (blur(g[..., None] * a1, h / 70) / np.maximum(blur(a1, h / 70), .02))[..., 0]; g = np.clip(.60 * (g / med) ** .06 * (g / np.maximum(flat, .01)) ** 1.0, .15, 1.15)
        xs, ys = np.meshgrid((np.arange(W_) + .5) / W_, (np.arange(H_ - STR - 2) + .5) / (H_ - STR - 2)); k = h / (H_ - STR); src = np.stack([blur(g[..., None] * np.maximum(al, .02)[..., None], .45 * k)[..., 0], blur(np.maximum(al, .02)[..., None], .45 * k)[..., 0], al], -1); r = sample(src, np.c_[xs.ravel(), ys.ravel()]).reshape(H_ - STR - 2, W_, 3)
        tex = np.zeros((H_, W_, 4)); tex[STR + 2:, :, :3] = np.clip(r[..., :1] / r[..., 1:2], 0, 1); tex[STR + 2:, :, 3] = r[..., 1]; print("[bake] hair", name, "alpha mean", tex[..., 3].mean().round(2), "tris", len(T), len(T2))
        # lash strokes share the sheet
        r = np.random.default_rng(5); yy = (np.arange(STR) + .5) / STR; xx = np.arange(W_) + .5; la = np.repeat(sst(.30, .08, yy)[:, None], W_, 1)
        for i in range(84):
            x0 = (i + .5 + r.uniform(-.3, .3)) / 84 * W_; ln = r.uniform(.70, 1.0) * (.72 + .28 * np.sin(np.pi * min(1, .25 + x0 / W_))); lean = r.uniform(-3, 9) * (x0 / W_ - .3)
            la = np.maximum(la, np.exp(-((xx[None] - x0 - lean * yy[:, None]) / (1.7 * (1.05 - .75 * yy[:, None]))) ** 2) * (yy[:, None] < ln))
        la = la * sst(0, .25, xx / W_) * sst(1.01, .93, xx / W_)
        tex[:STR, :, :3] = .5; tex[:STR, :, 3] = np.clip(la * 1.2, 0, 1); tex[0, :, 3] = 1
        save_img(tex, f"{OUT}/hair_{name}.webp", 72, 80)
        src, Tn, UVn = weld_uv(T2, UN); loc = locate(V2, Va, T); n = len(src); P = Pack()
        lashV, lashUV, lTn, lkd = lash_strip(L, H_, STR); nl = len(lkd); J = H["man"]["J"]
        wt = np.zeros((n, len(BONES))); z = V2[src][:, 2]; hj = (H["man"]["J"]["head"][2] + H["woman"]["J"]["head"][2]) / 2; b = sst(hj + .0, hj - .10, z); wt[:, BI["head"]] = 1 - b; wt[:, BI["neck_01"]] = b * .5; wt[:, BI["spine_03"]] = b * .5
        avb = (L["V"]["man"] + L["V"]["woman"]) / 2; lw = np.zeros((nl, len(BONES))); bw = pickle_weights(L); kd = lkd; lw = bw[kd]
        jo, we = top4(np.vstack([wt, lw])); P.add("index", np.vstack([Tn, lTn + n]).astype(np.uint16)); P.add("uv", np.round(np.vstack([UVn, lashUV]).clip(0, 1) * 65535).astype(np.uint16), 1 / 65535, 2); P.add("joints", jo, None, 4); P.add("weights", we, None, 4)
        near = [int(np.argmin(np.linalg.norm(avb[L["src"]] - v, axis=1))) for v in V2[src]]; P.add("near", np.array(near + kd, np.uint16))
        c = tree(avb, L["T"]); depth = np.array([c.find_nearest(Vector(v))[3] or 0 for v in V2]); dn = np.clip(depth / max(np.percentile(depth, 80), .01), 0, 1)
        shade = np.r_[np.round((.62 + .38 * dn[src]) * 255), np.zeros(nl)]; P.add("shade", shade.astype(np.uint8), None, 1)
        for s in SEX:
            a = loc(p[s]["V"]); cen = a.mean(0); N = mesh_normals(p[s]["V"], T); hc = H[s]["J"]["head"] + (0, -.01, .07); N2 = nrm(nrm(a - hc) * .75 + nrm(loc(N)) * .45); P.pos("pos_" + s, yup(np.vstack([a[src], lashV[s]]))); P.nor("nor_" + s, yup(np.vstack([N2[src], nrm(lashV[s] - H[s]["J"]["head"])])))
        ht = tree(Va, T)
        def hair_alpha(h):
            a, b, c = Va[T[h[2]]]; x = np.linalg.solve(np.c_[b - a, c - a, np.cross(b - a, c - a)], np.array(h[0]) - a); w = np.array([1 - x[0] - x[1], x[0], x[1]]); return float(sample(src_alpha, (U[h[2]] * w[:, None]).sum(0)[None])[0, 0] > .5)
        vb, nb_ = avb, mesh_normals(avb, L["T"]); m = np.zeros(len(vb)); hw = bw_src(L)[:, BI["head"]]
        for i in np.where(hw > .3)[0]:
            h2 = ht.ray_cast(Vector(vb[i] - nb_[i] * .004), Vector(nb_[i]), .05); m[i] = hair_alpha(h2) if h2[0] is not None else 0
        E = edges(L["T"]); m = smooth(m, E, 2, .5); P.add("scalp", np.round(m[L["src"]] * 255).astype(np.uint8), None, 1); P.h["tris"] = len(Tn) + len(lTn); P.write(f"{OUT}/hair_{name}.bin")
def lash_strip(L, H_, STR):
    """upper lashes grown from the low mesh's own lid margin"""
    out, uv, f, kd = {s: [] for s in SEX}, [], [], []; av = (L["V"]["man"] + L["V"]["woman"]) / 2; m = 15
    for side in "lr":
        g = 1 if side == "l" else -1; o = len(kd); edge = {}
        for s in SEX:
            c, r = eye_info(H[s])[side]; tr = tree(L["V"][s], L["T"]); pts = []
            for dx in np.linspace(-.016, .018, 69):
                x = c[0] + g * dx; last = None; opened = False
                for z in np.arange(c[2] + .013, c[2] - .010, -.00025):
                    h = tr.ray_cast(Vector((x, -1, z)), Vector((0, 1, 0))); q = r * r - dx * dx - (z - c[2]) ** 2; ys = c[1] - math.sqrt(q) if q > 0 else c[1]
                    if h[0] is not None and h[0].y < ys + .0015: last = np.array(h[0])
                    elif last is not None: opened = True; break
                if opened: pts.append(last)
            pts = np.array(pts); t = np.linspace(0, 1, len(pts)); pts = np.stack([np.interp(np.linspace(.04, 1, m), t, pts[:, i]) for i in range(3)], 1)
            for _ in range(2): pts[1:-1] = (pts[2:] + pts[:-2]) / 4 + pts[1:-1] / 2
            edge[s] = pts
        w = (edge["man"] + edge["woman"]) / 2; print("[bake] lid edge", side, np.round((w[-1] - w[0]) * 1000, 1))
        cand = np.where((np.linalg.norm(av[L["src"]] - (eye_info(H["man"])[side][0] + eye_info(H["woman"])[side][0]) / 2, axis=1) < .03))[0]; pw = av[L["src"]][cand]
        for j, k in enumerate((0, .55, 1)):
            for i in range(m):
                t = i / (m - 1); kd.append(int(cand[np.argmin(np.linalg.norm(pw - w[i], axis=1))])); uv.append((.01 + .98 * t, (1.2 + k * (STR - 2.4)) / H_))
                for s in SEX: l = .0068 * (.5 + .5 * math.sin(math.pi * min(1, .12 + t * .8))); dr = nrm(np.array([g * (.1 + .45 * t), -1.0, -.25 + .75 * k * k])); out[s].append(edge[s][i] + np.array((0, -.0004, .0003)) + dr * l * k)
        for j in range(2):
            for i in range(m - 1): a = o + j * m + i; f += [(a, a + 1, a + m), (a + 1, a + m + 1, a + m)]
    return {s: np.array(v) for s, v in out.items()}, np.array(uv), np.array(f), kd
def bw_src(L):
    if "W" not in L: L["W"] = locate((L["V"]["man"] + L["V"]["woman"]) / 2, A["V"][L["used"]], remap(L))(W0[L["used"]])
    return L["W"]
def remap(L):
    G = face_groups(); mp = -np.ones(len(A["V"]), int); mp[L["used"]] = np.arange(len(L["used"])); return mp[tri([g[0] for g in G])]
def pickle_weights(L):
    d = gzip.decompress(open(f"{OUT}/body.bin", "rb").read()); n = int(np.frombuffer(d[:4], np.uint32)[0]); h = json.loads(d[4:4 + n]); a = h["arrays"]; b = d[4 + n:]; g = lambda k: np.frombuffer(b[a[k][1]:a[k][1] + a[k][2]], np.uint8).reshape(-1, 4); j, w = g("joints"), g("weights"); O = np.zeros((len(j), len(BONES)))
    for k in range(4): O[np.arange(len(j)), j[:, k]] += w[:, k] / 255
    return O[:L["nb"]]

if __name__ == "__main__":
    want = ARGS or ["body", "hair", "outfits"]
    if "body" in want: body()
    if "hair" in want: hair()
    import outfits
    for o in outfits.OUTFITS:
        if "outfits" in want or o in want: outfits.build(sys.modules[__name__], o)
