# Stage B: loose clothes cut from the relaxed body surface and draped with Blender's cloth solver -> WORK/cloth_<sex>_<name>.pkl
#   blender -b --python garments.py -- [sex] [garment...]
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
import pickle, time
import pose

FULL = dict(sleeve=1.0)
SPEC = {   # sleeve = share of the arm (0..1), hem heights relative to crotch / ankle, ease = extra cloth
    "scrubtop":  dict(kind="top", neck="v", vdrop=.105, r0=.074, sleeve=.40, hem=.014, ext=.055, off=.013, hang=.02, arm=.35, ease=.02),
    "scrubleg":  dict(kind="leg", hem=.086, off=.011, hang=.075, ease=.018),
    "pyjtop":    dict(kind="top", neck="v", vdrop=.125, r0=.073, sleeve=.80, hem=.014, ext=.075, off=.014, hang=.015, arm=.12, ease=.025),
    "pyjleg":    dict(kind="leg", hem=.085, off=.012, hang=.06, ease=.022),
    "jumper":    dict(kind="top", neck="crew", vdrop=.0, r0=.070, sleeve=.985, hem=.015, off=.012, hang=.09, arm=.17, ease=.03, stiff=3),
    "jeans":     dict(kind="leg", hem=.078, off=.006, hang=.055, ease=.012, stiff=6),
    "hoodie":    dict(kind="top", neck="crew", vdrop=.0, r0=.076, sleeve=1.0, hem=.004, off=.016, hang=.10, arm=.20, ease=.04, stiff=4),
    "coat":      dict(kind="top", neck="crew", vdrop=.0, r0=.080, sleeve=1.02, hem=.010, ext=.25, off=.024, hang=.05, arm=.14, ease=.03, stiff=9),
    "tee":       dict(kind="top", neck="crew", vdrop=.02, r0=.072, sleeve=.36, hem=.014, ext=.03, off=.009, hang=.05, arm=.2, ease=.018),
}
ARM = ("upperarm", "lowerarm", "hand", "thumb", "index", "middle", "ring", "pinky")

def field(H, sp):
    V, J, B, W = H["V"], H["J"], H["bones"], H["W"]
    armw = W[:, [i for i, b in enumerate(B) if b.startswith(ARM)]].sum(1); handw = W[:, [i for i, b in enumerate(B) if b.startswith(ARM[2:])]].sum(1)
    headw = W[:, B.index("head")]
    crotch = J["thigh_l"][2] - .075; x, y, z = V.T; ax = abs(x)
    if sp["kind"] == "leg":
        waist = J["pelvis"][2] + .075
        return np.where(armw > .3, -1, np.minimum(waist - z, z - sp["hem"]))
    n0 = J["neck_01"]; n1 = J["head"]; d = (n1 - n0) / np.linalg.norm(n1 - n0)
    q = V - n0; q = q - np.outer(q @ d, d); r = np.hypot(q[:, 0], q[:, 1] * .92 + (.004 if sp["neck"] == "v" else 0))
    neck = np.where((V - n0) @ d < -.045, 1, r - sp["r0"]); neck = np.where(z > n0[2] + .09, -1, neck)
    if sp["vdrop"]:
        top = n0[2] + .035; zv = n0[2] - .035 - sp["vdrop"]; hw = sp["r0"] + .004; L = math.hypot(hw, top - zv)
        v = (ax * (top - zv) - (z - zv) * hw) / L
        if sp["neck"] == "crew": v = np.hypot(ax, (z - n0[2] - .02)) - sp["r0"] - sp["vdrop"]
        neck = np.where(y < n0[1] - .012, np.minimum(neck, v), neck)
    neck = np.where(headw > .5, -1, neck)
    s = np.zeros(len(V)); T = 0
    for side in "lr":
        a, b, c = J["upperarm_" + side], J["lowerarm_" + side], J["hand_" + side]; l1, l2 = np.linalg.norm(b - a), np.linalg.norm(c - b)
        m = (x > 0) == (side == "l"); t1 = (V - a) @ (b - a) / l1; t2 = (V - b) @ (c - b) / l2 + l1; s[m] = np.where(t1 < l1, t1, np.maximum(t2, l1))[m]; T = l1 + l2
    f = np.minimum(neck, z - (crotch + sp["hem"])); arm = np.where(armw > .5, sp["sleeve"] * T - s, 1)
    return np.minimum(np.where(armw > .5, neck, f), arm)

def shell(H, f, off):
    """Clip the body to f>0 on exact contours; every vertex remembers the body vertices it came from."""
    V, inb = H["V"], H["inbody"]; T0 = tri([p for p in H["faces"] if all(inb[v] for v in p)]); N = mesh_normals(V, T0)
    vm, src, polys = {}, [], []
    def vert(a, b, t):
        k = (a, b)
        if k not in vm: vm[k] = len(src); src.append((a, b, t))
        return vm[k]
    for p in H["faces"]:
        if not all(inb[v] for v in p) or not any(f[v] > 0 for v in p): continue
        loop = []
        for k in range(len(p)):
            a, b = p[k], p[(k + 1) % len(p)]
            if f[a] > 0: loop.append(vert(a, a, 0.))
            if (f[a] > 0) != (f[b] > 0):
                i, j = min(a, b), max(a, b); loop.append(vert(i, j, min(.97, max(.03, f[i] / (f[i] - f[j])))))
        if len(loop) >= 3: polys.append(loop)
    src = np.array(src); a, b, t = src[:, 0].astype(int), src[:, 1].astype(int), src[:, 2:3]
    mix = lambda X: X[a] * (1 - t) + X[b] * t
    return dict(T=tri(polys), rest=mix(V), nrm=mix(N), W=mix(H["W"]), f=np.maximum(mix(f[:, None])[:, 0], 0),
                M={k: mix(v[0]) for k, v in H["M"].items()})

def clean(G):     # weld tiny edges, drop stray islands
    T = G["T"]; P = G["rest"]; rep = np.arange(len(P))
    E = np.unique(np.sort(np.vstack([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), 1), axis=0)
    for i, j in E[np.linalg.norm(P[E[:, 0]] - P[E[:, 1]], axis=1) < .006]:
        while rep[i] != i: i = rep[i]
        while rep[j] != j: j = rep[j]
        rep[max(i, j)] = min(i, j)
    for i in range(len(rep)):
        while rep[i] != rep[rep[i]]: rep[i] = rep[rep[i]]
    T = rep[T]; T = T[(T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 2] != T[:, 0])]
    lab = np.arange(len(P))
    while True:
        m = lab[T].min(1); l2 = lab.copy()
        for k in range(3): np.minimum.at(l2, T[:, k], m)
        if (l2 == lab).all(): break
        lab = l2
    u, c = np.unique(lab[T[:, 0]], return_counts=True); T = T[np.isin(lab[T[:, 0]], u[c > 200])]
    used = np.unique(T); mp = -np.ones(len(P), int); mp[used] = np.arange(len(used))
    return pick(G, used, mp[T])

def pick(G, idx, T):
    o = {"T": T}
    for k, v in G.items():
        if k == "M": o[k] = {n: x[idx] for n, x in v.items()}
        elif k != "T": o[k] = v[idx]
    return o

def subdiv(G):
    T = G["T"]; n = len(G["rest"]); E = np.sort(np.vstack([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), 1); U, inv = np.unique(E, axis=0, return_inverse=True); inv = inv.ravel()
    m = len(T); a, b, c = inv[:m] + n, inv[m:2 * m] + n, inv[2 * m:] + n
    T2 = np.vstack([np.c_[T[:, 0], a, c], np.c_[a, T[:, 1], b], np.c_[c, b, T[:, 2]], np.c_[a, b, c]])
    f = lambda X: np.concatenate([X, (X[U[:, 0]] + X[U[:, 1]]) / 2])
    o = {"T": T2}
    for k, v in G.items():
        if k == "M": o[k] = {q: f(x) for q, x in v.items()}
        elif k != "T": o[k] = f(v)
    return o

def edges(T): return np.unique(np.sort(np.vstack([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), 1), axis=0)
def boundary(T, n):
    E = np.sort(np.vstack([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), 1); u, c = np.unique(E, axis=0, return_counts=True); b = np.zeros(n, bool); b[u[c == 1].ravel()] = True; return b
def smooth(X, E, it, k=.5, fix=None):
    X = X.copy(); n = len(X); c = np.zeros(n); np.add.at(c, E[:, 0], 1); np.add.at(c, E[:, 1], 1)
    for _ in range(it):
        S = np.zeros_like(X); np.add.at(S, E[:, 0], X[E[:, 1]]); np.add.at(S, E[:, 1], X[E[:, 0]]); m = S / np.maximum(c, 1).reshape(-1, *[1] * (X.ndim - 1))
        d = (m - X) * k; d[c == 0] = 0
        if fix is not None: d[fix] = 0
        X += d
    return X

def polar_hang(P, m, c, d, top, taper, fade):
    """Tailored cut: along axis d from c, the radius never shrinks faster than `taper` below its widest point."""
    q = P[m] - c; t = q @ d; q = q - np.outer(t, d); u = np.array([1., 0, 0]); u -= d * (u @ d); u /= np.linalg.norm(u); w = np.cross(d, u)
    r = np.hypot(q @ u, q @ w); a = np.arctan2(q @ w, q @ u); NA, NT = 48, int((t.max() - top) / .008) + 2
    ia = ((a + np.pi) / (2 * np.pi) * NA).astype(int) % NA; it = np.clip(((t - top) / .008).astype(int), 0, NT - 1); R = np.zeros((NT, NA)); ok = t >= top
    np.maximum.at(R, (it[ok], ia[ok]), r[ok])
    for _ in range(3): R = np.maximum(R, np.where(R == 0, (np.roll(R, 1, 1) + np.roll(R, -1, 1)) / 2, 0))
    R = np.maximum(R, (np.roll(R, 1, 1) + np.roll(R, -1, 1)) / 2 * .995)
    for k in (1, 2, 3, 4, 5, 6): R = np.maximum(R, (np.roll(R, k, 1) + np.roll(R, -k, 1)) / 2 * math.cos(k * 2 * math.pi / NA))
    for k in range(1, NT): R[k] = np.maximum(R[k], R[k - 1] - taper * .008)
    for _ in range(4): R = (R + np.roll(R, 1, 1) + np.roll(R, -1, 1)) / 3
    fa = (a + np.pi) / (2 * np.pi) * NA - .5; i0 = np.floor(fa).astype(int); k = fa - i0
    want = R[it, i0 % NA] * (1 - k) + R[it, (i0 + 1) % NA] * k
    g = np.where(ok, 1 + np.maximum(want / np.maximum(r, 1e-4) - 1, 0) * sst(0, fade, t - top), 1)
    P = P.copy(); P[m] = P[m] + q * (g - 1)[:, None]; return P

def cut(H, sp, G):
    J, B = H["J"], H["bones"]; P = G["rest"] + G["nrm"] * sp["off"]; E = edges(G["T"]); bd = boundary(G["T"], len(P))
    arm = G["W"][:, [i for i, b in enumerate(B) if b.startswith(ARM)]].sum(1) > .5; crotch = J["thigh_l"][2] - .075
    if sp["kind"] == "top":
        c = np.array([0, J["spine_02"][1] - .0, J["spine_03"][2] + .02]); P = polar_hang(P, ~arm, c, np.array([0, 0, -1.]), 0, sp["hang"], .08)
        for s in "lr":
            m = arm & ((P[:, 0] > 0) == (s == "l")); a, b = J["upperarm_" + s], J["hand_" + s]; L = np.linalg.norm(b - a); el = J["lowerarm_" + s]
            for p, q, m2 in ((a, el, m & (P[:, 2] >= el[2])), (el, b, m & (P[:, 2] < el[2]))):
                if m2.sum() > 30: d = (q - p) / np.linalg.norm(q - p); P = polar_hang(P, m2, p, d, .06 if p is a else 0, sp["arm"], .06)
    else:
        for s in "lr":
            m = (P[:, 0] > 0) == (s == "l"); a, b = J["thigh_" + s], J["foot_" + s]; d = (b - a) / np.linalg.norm(b - a)
            P = polar_hang(P, m, a, d, .09, sp["hang"], .1)
    if sp.get("ext"): z0 = P[:, 2]; P = P.copy(); P[~arm, 2] -= (sp["ext"] * sst(crotch + .22, crotch, z0))[~arm]
    BE = E[bd[E[:, 0]] & bd[E[:, 1]]]
    x0 = np.sign(G["rest"][:, 0]); leg = sp["kind"] == "leg"
    BT = tri([p for p in H["faces"] if all(H["inbody"][v] for v in p)]); t = BVHTree.FromPolygons(H["V"].tolist(), BT.tolist())
    for it in range(5):
        P = smooth(P, BE, 2); P = smooth(P, E, 5, .5, bd)
        if leg: low = P[:, 2] < crotch - .02; P[low, 0] = x0[low] * np.maximum(x0[low] * P[low, 0], .008)
        for i, p in enumerate(P):
            q, n, _, _ = t.find_nearest(Vector(p), .06)
            if q is not None:
                k = (Vector(p) - q).dot(n)
                if k < sp["off"] * .8: P[i] = p + np.array(n) * (sp["off"] * .8 - k)
    return P

def to_obj(n, V, T):
    m = bpy.data.meshes.new(n); m.from_pydata(V.tolist(), [], T.tolist()); o = bpy.data.objects.new(n, m); bpy.context.collection.objects.link(o)
    for p in m.polygons: p.use_smooth = True
    return o

def flat_waist(u):      # the waistband must not print through the top
    z = u["rest"][:, 2]; k = sst(z.max() - .13, z.max() - .03, z)[:, None]; return u["sim"] * (1 - k) + (u["rest"] - u["nrm"] * .012) * k

def drape(H, sp, G, under, frames=46):
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    inb = H["inbody"]; BT = tri([p for p in H["faces"] if all(inb[v] for v in p)])
    sc = bpy.context.scene; sc.frame_start = 1; sc.frame_end = frames
    cols = [to_obj("body", H["V"], BT)] + [to_obj("under%d" % i, flat_waist(u), u["T"]) for i, u in enumerate(under)]
    for c in cols:
        c.modifiers.new("c", "COLLISION"); c.collision.thickness_outer = .0035; c.collision.thickness_inner = .02; c.collision.cloth_friction = 8; c.collision.damping = .6
    E = edges(G["T"]); bd = boundary(G["T"], len(G["rest"]))
    V = cut(H, sp, G); G["cut"] = V
    o = to_obj("cloth", V, G["T"]); vg = o.vertex_groups.new(name="pin")
    if sp["kind"] == "leg": pin = np.where(G["f"] * 0 + G["rest"][:, 2] > G["rest"][:, 2].max() - .045)[0]
    else: pin = np.where((G["nr"] < .012))[0]
    for i in pin: vg.add([int(i)], .9, 'REPLACE')
    m = o.modifiers.new("cl", "CLOTH"); s = m.settings; st = sp.get("stiff", 1)
    s.quality = 7; s.mass = .22; s.tension_stiffness = s.compression_stiffness = 14; s.shear_stiffness = 5; s.bending_stiffness = .12 * st; s.air_damping = 2.2
    s.tension_damping = s.compression_damping = 12; s.shear_damping = 12; s.bending_damping = 1.0
    s.vertex_group_mass = "pin"; s.pin_stiffness = 1; s.shrink_min = -sp["ease"]
    c = m.collision_settings; c.collision_quality = 4; c.distance_min = .0035; c.use_self_collision = True; c.self_distance_min = .003; c.self_friction = 4
    if os.environ.get('NOSIM'): return V
    t0 = time.time()
    for f in range(1, frames + 1):
        sc.frame_set(f)
        if f % 15 == 1: print('[frame]', f, round(time.time() - t0, 1), flush=True)
    ev = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); em = ev.to_mesh(); P = np.empty(len(em.vertices) * 3); em.vertices.foreach_get("co", P); P = P.reshape(-1, 3)
    P = smooth(P, E, 2, .4, bd); P = smooth(P, E[bd[E[:, 0]] & bd[E[:, 1]]], 3)
    # the solver bunches cloth over the nipples and the waistband underneath; ease those spots out
    r = G["rest"]; J = H["J"]; soft = np.zeros(len(P))
    if sp["kind"] == "top":
        soft = np.exp(-((r[:, 2] - J["thigh_l"][2] - .11) / .09) ** 2) + sst(.22, .10, abs(r[:, 2] - J["neck_01"][2] + .19)) * (r[:, 1] < J["neck_01"][1]) * sst(.17, .13, abs(r[:, 0]))
        soft = np.clip(soft, 0, 1)
    for _ in range(22): P = P + (smooth(P, E, 1, .5, bd) - P) * soft[:, None]
    # keep a safe distance from skin and from the layer below
    for V2, T2, d in [(H["V"], BT, .005)] + [(flat_waist(u), u["T"], .005) for u in under]:
        t = BVHTree.FromPolygons(V2.tolist(), T2.tolist())
        for i, p in enumerate(P):
            q, n, _, _ = t.find_nearest(Vector(p), .05)
            if q is not None:
                k = (Vector(p) - q).dot(n)
                if k < d: P[i] = p + np.array(n) * (d - k)
    return P

def make(H, sex, name, under):
    sp = SPEC[name]; t = time.time(); f = field(H, sp); G = clean(shell(H, f, 0)); G = subdiv(G)
    if sp["kind"] == "top":
        n0 = H["J"]["neck_01"]; G["nr"] = np.where((G["rest"][:, 2] > n0[2] - .02) & (np.hypot(G["rest"][:, 0], G["rest"][:, 1] - n0[1]) < .12), G["f"], 9)
    E = edges(G["T"]); G["W"] = smooth(G["W"], E, 10); G["W"] /= G["W"].sum(1, keepdims=True)
    if sp["kind"] == "top":      # below the hips the panel rides on the thighs, so it lies in the lap when seated
        B = H["bones"]; z, x = G["rest"][:, 2], G["rest"][:, 0]; hip = H["J"]["thigh_l"][2]; arm = G["W"][:, [i for i, b in enumerate(B) if b.startswith(ARM)]].sum(1); k = sst(hip + .06, hip - .07, z) * (arm < .3) * np.where(G["nrm"][:, 1] < 0, .92, .7); lr = sst(-.045, .045, x); L = np.zeros_like(G["W"]); L[:, B.index("thigh_l")], L[:, B.index("thigh_r")] = lr, 1 - lr
        k = k[:, None]; G["W"] = smooth(G["W"] * (1 - k) + L * k, E, 6); G["W"] /= G["W"].sum(1, keepdims=True)
    G["M"] = {k: smooth(v, E, 12) for k, v in G["M"].items()}
    G["sim"] = drape(H, sp, G, under); G["kind"] = sp["kind"]
    pickle.dump(G, open(f"{WORK}/cloth_{sex}_{name}.pkl", "wb")); print("[cloth]", sex, name, len(G["rest"]), "verts", round(time.time() - t, 1), "s", flush=True); return G

SETS = [("scrubleg", "scrubtop"), ("pyjleg", "pyjtop", "coat"), ("jeans", "jumper", "tee", "hoodie")]
if __name__ == "__main__":
    for sex in ([a for a in ARGS if a in ("man", "woman")] or ["man", "woman"]):
        H = pose.load(sex); want = [a for a in ARGS if a in SPEC]
        for leg, *tops in SETS:
            if want and not set(want) & {leg, *tops}: continue
            p = f"{WORK}/cloth_{sex}_{leg}.pkl"
            L = pickle.load(open(p, "rb")) if want and leg not in want and os.path.exists(p) else make(H, sex, leg, [])
            for t in tops:
                if not want or t in want: make(H, sex, t, [L])
