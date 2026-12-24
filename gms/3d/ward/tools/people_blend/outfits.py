# Outfits: drape results -> low mesh + painted atlas. Uses the helpers in bake.py (passed in as K).
import glob
from common import *
import pickle
from mathutils.kdtree import KDTree
from garments import flat_waist, edges, boundary, smooth, ARM
OUTFITS = dict(scrubs=("scrubleg", "scrubtop"), pyjamas=("pyjleg", "pyjtop"), jumper=("jeans", "jumper"), tee=("jeans", "tee"), casual=dict(man=("denim", "hoodie"), woman=("denim", "knit")), coat=("nightleg", "coat"))
CLOTH = dict(denim="jeans", knit="jumper", nightleg="pyjleg")      # the same cloth, painted differently
HERO = np.array([.66, .29, .25])      # the washed-out red of the hero's own clothes
R = dict(front=(2, 262, 186, 248), back=(190, 262, 186, 248), sl=(379, 387, 131, 123), sr=(379, 262, 131, 123), ll=(2, 4, 148, 254), lr=(152, 4, 148, 254), shoe=(303, 132, 124, 126), badge=(431, 172, 78, 86), lany=(303, 118, 206, 10), band=(303, 100, 206, 14))
TRI = dict(top=2150, leg=1500, shoe=640)

def charts(H, G, kind, cen):
    """chart name per face and a uv function per chart from rest coordinates"""
    J = H["J"]; P = G["rest"]; B = H["bones"]
    if kind == "leg":
        def leg(s):
            a, b = J["thigh_" + s], J["foot_" + s]; sg = 1 if s == "l" else -1; z0, z1 = P[:, 2].min(), P[:, 2].max()
            def f(p):
                k = np.clip((a[2] - p[:, 2]) / (a[2] - b[2]), -.2, 1.1)[:, None]; c = a + (b - a) * k; q = p - c; an = np.arctan2(q[:, 1], -q[:, 0] * sg)     # seam on the inside, front half first
                return np.c_[(an % (2 * np.pi)) / (2 * np.pi), (p[:, 2] - z0) / (z1 - z0)]
            return f
        return np.where(cen["rest"][:, 0] > 0, "ll", "lr"), dict(ll=leg("l"), lr=leg("r"))
    arm = cen["W"][:, [i for i, b in enumerate(B) if b.startswith(ARM)]].sum(1) > .5; tor = G["W"][:, [i for i, b in enumerate(B) if b.startswith(ARM)]].sum(1) < .5; T = P[tor]; zs = np.linspace(T[:, 2].min(), T[:, 2].max(), 40); mid = abs(T[:, 0]) < .03
    yf = np.array([T[mid & (abs(T[:, 2] - z) < .03)][:, 1].min() if (mid & (abs(T[:, 2] - z) < .03)).any() else np.nan for z in zs]); yb = np.array([T[mid & (abs(T[:, 2] - z) < .03)][:, 1].max() if (mid & (abs(T[:, 2] - z) < .03)).any() else np.nan for z in zs])
    for y in (yf, yb):
        ok = ~np.isnan(y); y[:] = np.interp(zs, zs[ok], y[ok])
    top = J["neck_01"][2] - .09; yf = np.where(zs > top, np.interp(top, zs, yf), yf); yb = np.where(zs > top, np.interp(top, zs, yb), yb); ym = np.convolve(np.pad((yf + yb) / 2, 3, mode="edge"), np.ones(7) / 7, "valid")
    span = max(abs(T[:, 0]).max() + .8 * .11, .2); zl, zh = T[:, 2].min(), T[:, 2].max()
    def flat(front):
        def f(p):
            y = np.interp(p[:, 2], zs, yf if front else yb); d = np.maximum((p[:, 1] - y) if front else (y - p[:, 1]), 0); u = np.sign(p[:, 0]) * (abs(p[:, 0]) + .8 * d) * (1 if front else -1); return np.c_[.5 + .5 * np.clip(u / span, -1, 1), (p[:, 2] - zl) / (zh - zl)]
        return f
    def sleeve(s):
        a, b, c = (J[k + s] for k in ("upperarm_", "lowerarm_", "hand_")); l1 = np.linalg.norm(b - a); sg = 1 if s == "l" else -1; d1, d2 = (b - a) / l1, (c - b) / np.linalg.norm(c - b); m = (P[:, 0] > 0) == (s == "l"); m &= ~tor
        def sv(p): t1 = (p - a) @ d1; return np.where(t1 < l1, t1, np.maximum((p - b) @ d2 + l1, l1))
        s0, s1 = sv(P[m]).min(), sv(P[m]).max()
        def f(p):
            t = sv(p); ax_ = np.where((t < l1)[:, None], a + np.outer(t, d1), b + np.outer(t - l1, d2)); q = p - ax_; an = np.arctan2(q[:, 1], -q[:, 0] * sg - q[:, 2] * .3); return np.c_[(an % (2 * np.pi)) / (2 * np.pi), 1 - (t - s0) / (s1 - s0)]
        return f
    ch = np.where(arm, np.where(cen["rest"][:, 0] > 0, "sl", "sr"), np.where(cen["rest"][:, 1] < np.interp(cen["rest"][:, 2], zs, ym), "front", "back"))
    return ch, dict(front=flat(1), back=flat(0), sl=sleeve("l"), sr=sleeve("r"))

def noise(p, f, seed=0):
    r = np.random.default_rng(seed); o = 0
    for _ in range(6): d = r.standard_normal(3); o = o + np.sin(p @ d * f + r.uniform(0, 6))
    return o / 6

line = lambda d, w: np.exp(-(d / w) ** 2)
def paint(name, H, ch, p, f, uv):
    """albedo (n,3) and height in mm (n) from rest position p and distance to the hem f"""
    J = H["J"]; n = len(p); c = np.full((n, 3), .93); h = np.zeros(n); x, y, z = p.T; nz = J["neck_01"][2]; tor = np.isin(ch, ("front", "back")); fr = ch == "front"; sl = np.isin(ch, ("sl", "sr")); neck = tor & (z > nz - .22) & (np.hypot(x, 0) < .13)
    c *= (1 + .035 * noise(p, 38, 1) + .02 * noise(p, 130, 2))[:, None]
    def mul(m, k): c[:] = c * (1 - (1 - np.array(k)) * np.asarray(m, float)[:, None])
    def pocket(x0, x1, z0, z1):
        d = np.maximum(np.maximum(x0 - x, x - x1), np.maximum(z0 - z, z - z1)); on = fr & (d < .004); mul(line(d, .0022) * fr, .72); h[on] += .5; mul(line(z - z1 + .018, .0016) * (d < 0) * fr, .84)
    band = lambda w: sst(w + .002, w - .002, f)
    if name == "scrubtop":
        mul(neck * band(.020), .86); mul(line(f - .021, .0022) * neck, .70); h[neck & (f < .020)] += .8; hem = ~neck; mul(line(f - .024, .0018) * hem, .78); h[hem & (f < .024)] += .5
        pocket(.045, .135, nz - .235, nz - .125)
    if name == "scrubleg": mul(line(f - .024, .0018), .78); h[f < .024] += .5; mul(line(abs(uv[:, 0] - .5), .006), .82)
    if name == "nightleg": a = uv[:, 0] * .42; w = (a % .030) / .030; mul((w < .42) * 1., (.52, .60, .74)); mul(line(w - .72, .05), (.62, .68, .80)); mul(line(f - .022, .0018), .8)
    if name == "coat":
        c *= (1 + .05 * noise(p, 420, 4) + .03 * noise(p, 60, 6))[:, None]; zn = nz - .02; lap = np.clip((zn - z) / .24, 0, 1); xl = .070 * (1 - lap) + .012
        mul(line(x + .020, .0024) * fr * (z < nz - .22), .38); mul(line(x + .008, .0016) * fr * (z < nz - .22), .8); h[fr & (x > -.020)] += .9
        for s in (-1, 1): on = fr & (z < zn) & (z > nz - .26) & (s * x > 0); d = abs(s * x - xl); mul(on * line(d, .0024), .42); m = on & (s * x < xl); c[m] *= .86 if s < 0 else .92; h[m] -= .4; mul(on * (z > nz - .10) * line(s * x - .075 + (z - nz + .10) * .5, .002), .55)
        for i in range(3): d = np.hypot(x - .014, z - (nz - .285 - i * .125)); b = fr & (d < .011); c[b] = .20; mul(line(d - .0118, .0016) * fr, .5); h[b] += 1.6
        for s in (-1, 1): d = np.maximum(abs(x - s * .125 - (z - nz + .50) * .12 * s) - .058, abs(z - nz + .50) - .018); on = fr & (d < .003); mul(line(d, .002) * fr, .45); h[on] += .9
        mul(line(f - .028, .0018) * (~neck), .74); mul(sl * line(f - .055, .002), .66); mul(line(x, .0022) * (ch == "back"), .72)
    if name.startswith("pyj"):
        a = np.where(tor, uv[:, 0] * .64, uv[:, 0] * .42); q = .036; iu, iv = np.round(a / q), np.round(z / q); du = a - iu * q; dv = z - iv * q; on = (iu + iv) % 2 == 0; r = abs(du) + abs(dv); on &= ~(tor & (z > nz - .012)); mul(on * sst(.0088, .0062, r) * (1 - .75 * sst(.0046, .003, r)), (.50, .64, .80))
        if name == "pyjtop":
            mul(neck * band(.012), (.36, .48, .66)); h[neck & (f < .012)] += .9; mul(sl * band(.012), (.36, .48, .66)); pl = fr & (x > -.016) & (x < .016); h[pl] += .6; mul(line(abs(x) - .016, .002) * fr, .72); zt = nz - .035 - .125
            for i in range(4): d = np.hypot(x, z - (zt - .03 - i * .095)); b = fr & (d < .0072); c[b] = .97; mul(line(d - .0075, .0014) * fr, .55); h[b] += 1.2
            pocket(.05, .135, nz - .27, nz - .165); mul((~neck & tor) * line(f - .02, .0018), .8)
        else: mul(line(f - .022, .0018), .8)
    if name in ("jumper", "tee", "hoodie", "knit"):
        w = .022 if name == "tee" else .030; col = neck & (f < w); mul(line(f - w, .0024) * neck, .68); h[col] += .9
        if name != "tee":
            a = np.where(sl, uv[:, 0] * .30, np.where(tor, x, x)); rib = (~neck) & (f < .055) | col; mul(rib * (.5 + .5 * np.cos(a * 2 * np.pi / .0075)), .84); h[rib] += .5 * np.cos(a * 2 * np.pi / .0075)[rib]; mul(line(f - .056, .003) * ~neck, .74); mul(~rib * (.5 + .5 * np.cos(z * 2 * np.pi / .008)), .95)
        else: mul(line(f - .02, .0018) * ~neck, .8)
    if name == "hoodie":
        c[:] = c * HERO * (1 + .05 * noise(p, 300, 9))[:, None]
        zt, zb = nz - .335, nz - .475; w0 = np.interp(z, [zb, zt], [.125, .075]); d = np.maximum(ax_ := abs(x) - w0, np.maximum(zb - z, z - zt)); on = fr & (d < .004); mul(line(d, .0022) * fr, .62); mul(line(d + .007, .0014) * fr, .82); h[on] += 1.1; mul(fr * line(ax_ - .006, .006) * (z < zt) * (z > zb), .8)
        for s in (-1, 1): e = nz - .17 - (.012 if s > 0 else 0); q = abs(x - s * (.030 + .10 * np.clip(nz - .05 - z, 0, 1) * .12)); on = fr & (z > e); mul(on * line(q - .004, .0028), .62); m = on & (q < .0026); c[m] = (.93, .90, .82); h[m] += 1.4; m = fr & (abs(z - e) < .006) & (q < .0034); c[m] = (.55, .52, .46); h[m] += 1.2
    if name == "knit":
        base = HERO; cream, navy = np.array([.93, .89, .80]), np.array([.20, .26, .37]); c[:] = c * base; zz = np.where(sl, z - .012, z)
        for lo, hi, k in ((.150, .172, navy), (.180, .216, cream), (.224, .246, navy)): m = (tor | sl) & (zz < nz - lo) & (zz > nz - hi) & ~((f < .034) & neck); c[m] = c[m] / base * k
    if name in ("jeans", "denim"):
        c[:] = np.array([.27, .325, .41]) * (1 + .10 * noise(p, 26, 5) + .05 * noise(p, 160, 6))[:, None]; fd = np.exp(-((uv[:, 0] - .30) / .11) ** 2) * sst(.35, .60, z / J["thigh_l"][2]) * .9 + .45 * np.exp(-((z - J["calf_l"][2]) / .06) ** 2) * np.exp(-((uv[:, 0] - .28) / .12) ** 2); c[:] = c * (1 + .42 * fd[:, None]); se = line(uv[:, 0] - .5, .007); mul(se, .66); mul(line(abs(uv[:, 0] - .5) - .016, .0028), (1.25, 1.0, .72)); mul(line(f - .025, .0022), (.8, .72, .66)); h[f < .025] += .6; h += se * .8
    if name == "denim": c[:] = c * (1.42, 1.44, 1.42)
    return np.clip(c, 0, 1), h

def shoes(K, H, style):
    q = H["parts"]["shoes01"]; T = tri(q["faces"]); U = np.array([[q["uv"][i][j] for j in (0, k, k + 1)] for i, f in enumerate(q["faces"]) for k in range(1, len(f) - 1)]); V = q["V"].copy(); sock = (U[..., 0].min(1) > .832) & (U[..., 1].min(1) > .7)
    if style in ("slipper", "soft"):
        E = edges(T[~sock]); b = boundary(T[~sock], len(V)); keep = V.copy(); V = smooth(V, E, 9, .5, b); low = V[:, 2] < .02; V[low, 2] = keep[low, 2] * .85; V[~low] += K.mesh_normals(V, T[~sock])[~low] * .003
    if style == "trainer": n1 = K.mesh_normals(V, T[~sock]); m1 = (n1[:, 2] < -.45) & (V[:, 2] < .045); V[m1, 2] = V[~(V[:, 2] > .2)][:, 2].min()      # one flat rubber sole, no heel
    m = T[sock]; zmax = V[m][..., 2].min(1); T2k = np.r_[np.where(~sock)[0], np.where(sock)[0][zmax < .15]]; T, U, sock = T[T2k], U[T2k], sock[T2k]
    used = np.unique(T); mp = -np.ones(len(V), int); mp[used] = np.arange(len(used)); V, T = V[used], mp[T]
    V2, T2, U2 = K.decimate(V, T, U, TRI["shoe"]); lo, hi = np.zeros(2), np.ones(2); x, y, w, h = R["shoe"]; return dict(V=V2, T=T2, U0=U2, U=np.array((x + 4, y + 4)) + U2 * (w - 8, h - 8), hiV=V, hiT=T)
def shoe_paint(uv, style):
    d = f"{DATA}/clothes/shoes01"; im = load_img(d + "/shoes01_diffuse.png")[..., :3]; im = blur(im, im.shape[0] / 124 * .4); c = K_.sample(im, uv); L = c @ np.array([.3, .59, .11]); sock = (uv[:, 0] > .834) & (uv[:, 1] > .72); sole = (uv[:, 1] > .69) & ~sock; L = L / .36
    if style == "trainer": o = np.where(sole[:, None], (.90, .88, .83), np.array([.33, .38, .46]) * (.35 + .65 * L[:, None])); s = np.array([.88, .88, .86])
    elif style == "soft": o = np.where(sole[:, None], (.42, .40, .38), np.array([.90, .90, .90]) * (.92 + .10 * noise(np.c_[uv, uv[:, :1]], 150, 3))[:, None]); s = np.array([.86, .80, .72])
    elif style == "slipper": o = np.where(sole[:, None], (.36, .45, .50), np.array([.42, .53, .60]) * (.96 + .06 * noise(np.c_[uv, uv[:, :1]], 90, 3))[:, None]); s = np.array([.86, .87, .86])
    elif style == "nurse": o = np.array([.115, .125, .145]) * (.55 + .45 * L[:, None]); s = np.array([.80, .82, .84])
    else: o = np.array([.36, .235, .155]) * (.25 + .75 * L[:, None]); s = np.array([.25, .27, .31])
    o[sock] = (s * (.80 + .2 * np.clip(L / 1.9, 0, 1.1))[:, None])[sock]; return np.clip(o, 0, 1), sock

def trainer(c, q, sk):
    """white rubber round the foot, a white toe cap, laces and a stripe; q: where on the left shoe"""
    y0, y1 = q[~sk][:, 1].min(), q[~sk][:, 1].max(); t = (q[:, 1] - y0) / (y1 - y0); c = c.copy(); bins = np.clip((t * 24).astype(int), 0, 23); mid, wid = np.zeros(24), np.ones(24)
    for b in range(24):
        m = (bins == b) & ~sk
        if m.any(): mid[b] = (q[m, 0].min() + q[m, 0].max()) / 2; wid[b] = max(q[m, 0].max() - q[m, 0].min(), .02) / 2
    u = (q[:, 0] - np.interp(t * 24 - .5, np.arange(24), mid)); w = np.interp(t * 24 - .5, np.arange(24), wid); a = np.abs(u) / w; white = np.array((.90, .88, .83)); z = q[:, 2]; up_ = ~sk
    lace = up_ & (t > .30) & (t < .62) & (abs(u) < .021) & (z > .04); c[lace] = (.24, .28, .35); c[lace & (((t - .30) * 17) % 1 < .5)] = (.93, .91, .87)
    band = up_ & (t > .52) & (t < .80) & (z > .035) & (a > .45) & (abs((t - .66) * .27 - (z - .055) * .55 + .0) < .009); c[band] = white
    cap = up_ & (z < .052) & (t < .17); c[cap] = white * .97; e = up_ & (abs(z - .026 - .012 * np.clip(.2 - t, 0, 1) * 4) < .0018); c[up_ & (z < .026 + .012 * np.clip(.2 - t, 0, 1) * 4)] = white; c[e] = white * .62; return c

def ride(gt, gl, H):
    """below the hips a top moves exactly like the trousers under it, so it does not sink into the lap of somebody who sits"""
    B = H["bones"]; z = gt["rest"][:, 2]; hip = H["J"]["thigh_l"][2]; arm = gt["W"][:, [i for i, b in enumerate(B) if b.startswith(ARM)]].sum(1); k = .94 * sst(hip + .10, hip - .01, z) * (arm < .3)
    at = K_.locate(gt["sim"], gl["sim"], gl["T"]); W = smooth(at(gl["W"]), edges(gt["T"]), 26, .6); k = k[:, None]; gt["W"] = smooth(gt["W"] * (1 - k) + W * k, edges(gt["T"]), 5); gt["W"] /= gt["W"].sum(1, keepdims=True)

def build(K, name):
    global K_; K_ = K
    for sex in K.SEX: one(K, name, sex)

def one(K, name, sex):
    S, H = K.S, K.H[sex]; leg, top = OUTFITS[name][sex] if isinstance(OUTFITS[name], dict) else OUTFITS[name]; style = dict(scrubs="nurse", pyjamas="slipper", casual="trainer", coat="soft").get(name, "brown"); L = pickle.load(open(f"{WORK}/low.pkl", "rb"))
    Gs = {k: pickle.load(open(f"{WORK}/cloth_{sex}_{CLOTH.get(k, k)}.pkl", "rb")) for k in (leg, top)}; Gs[leg]["sim"] = flat_waist(Gs[leg]); gt = Gs[top]; ride(gt, Gs[leg], H); r0, zn = gt["rest"], H["J"]["neck_01"][2] - .19; sf = np.clip(sst(.13, .06, abs(r0[:, 2] - zn)) * (r0[:, 1] < H["J"]["neck_01"][1]) * sst(.17, .13, abs(r0[:, 0])) * sst(.015, .05, gt["f"]), 0, 1)[:, None]; Eg = edges(gt["T"])
    BF = tri([f for f in K.F0 if all(K.inb[v] for v in f)]); bv = H["V"].copy(); bm = (sst(.10, .05, abs(bv[:, 2] - zn)) * (bv[:, 1] < H["J"]["neck_01"][1]) * sst(.17, .13, abs(bv[:, 0])))[:, None]; Eb = edges(BF)
    for _ in range(60): bv = bv + (smooth(bv, Eb, 1, .5) - bv) * bm      # a plain chest to rest on, without the small forms
    tb = K.tree(bv, BF)
    for rnd in range(6):
        for _ in range(9): gt["sim"] = gt["sim"] + (smooth(gt["sim"], Eg, 1, .5) - gt["sim"]) * sf
        for i in np.where(sf[:, 0] > 0)[0]:
            a0, n0, _f, _d = tb.find_nearest(Vector(gt["sim"][i])); d0 = (Vector(gt["sim"][i]) - a0).dot(n0)
            if d0 < .007: gt["sim"][i] = gt["sim"][i] + np.array(n0) * (.007 - d0)
    tb = K.tree(H["V"], BF)                                    # then lift broadly wherever that sank into the real body
    for rnd in range(4):
        lift = np.zeros((len(r0), 1))
        for i in np.where(sf[:, 0] > 0)[0]:
            a0, n0, _f, _d = tb.find_nearest(Vector(gt["sim"][i])); lift[i] = max(0, .005 - (Vector(gt["sim"][i]) - a0).dot(n0))
        if lift.max() < .0005: break
        for _ in range(4): m = lift.copy(); np.maximum.at(m, Eg[:, 0], lift[Eg[:, 1]]); np.maximum.at(m, Eg[:, 1], lift[Eg[:, 0]]); lift = m
        for _ in range(8): lift = smooth(lift, Eg, 1, .5)
        gt["sim"] = gt["sim"] + lift * (0, -1, 0)
    print("[bake] chest lift left", lift.max())
    BT = tri([f for f in K.F0 if all(K.inb[v] for v in f)]); bt = K.tree(H["V"], BT); trees = {k: K.tree(g["sim"], g["T"]) for k, g in Gs.items()}
    SH = shoes(K, H, style); V, N, UV, F, J4, W4, KD, SRC, M = [], [], [], [], [], [], [], [], {k: [] for k in ("heavy", "slim", "old")}; off = 0
    col = np.full((S, S, 3), .5); nor = np.zeros((S, S, 3)); nor[..., 2] = 1; ok = np.zeros((S, S), bool)
    def emit(v, n, uv, f, w, kd, mo=None):
        nonlocal off
        j, ww = K.top4(w); V.append(v); N.append(n); UV.append(uv); F.append(f + off); J4.append(j); W4.append(ww); KD.append(np.broadcast_to(np.asarray(kd), (len(v), 4)) if np.ndim(kd) == 1 else kd); off += len(v)
        for k in M: M[k].append(np.zeros_like(v) if mo is None else mo[k])
    def hidden(P, Nn, tr, G, margin, reach=.09, back=.002):
        o = np.zeros(len(P), bool)
        for i in range(len(P)):
            h = tr.ray_cast(Vector(P[i] - Nn[i] * back), Vector(Nn[i]), reach)
            if h[0] is not None: t = G["T"][h[2]]; o[i] = G["f"][t].min() > margin
        return o
    for k in (leg, top):
        G = Gs[k]; kind = G["kind"]; bd = boundary(G["T"], len(G["sim"])); V2, T2, _ = K.decimate(G["sim"], G["T"], None, TRI[kind] - (100 if k == "jeans" else 200 if k == "denim" else 0)); 
        if kind == "leg":     # trouser hems rest on the shoe instead of cutting into it
            st = K.tree(SH["hiV"], SH["hiT"])
            for i in np.where(V2[:, 2] < .16)[0]:
                for _ in range(2):
                    a1, n1, _f, _d = st.find_nearest(Vector(V2[i])); d1 = (Vector(V2[i]) - a1).dot(n1)
                    if d1 < .005: V2[i] = V2[i] + np.array(n1) * (.005 - d1)
            bl = boundary(T2, len(V2)); El = edges(T2); lowv = V2[:, 2] < .13; bv = bl & (V2[:, 2] < .25)
            for sg in (1, -1): mb = bv & (V2[:, 0] * sg > 0); V2[mb, 2] = V2[mb, 2] * .3 + .7 * np.percentile(V2[mb, 2], 60)
            V2 = np.where(lowv[:, None], smooth(V2, El[bl[El[:, 0]] & bl[El[:, 1]]], 5), V2)
        at = K.locate(V2, G["sim"], G["T"]); cenP = V2[T2].mean(1); att = K.locate(cenP, G["sim"], G["T"]); cen = dict(rest=att(G["rest"]), W=att(G["W"]))
        ch, fn = charts(H, G, kind, cen); rest = at(G["rest"]); Up = np.zeros((len(T2), 3, 2))
        for c in np.unique(ch):
            m = ch == c; u = fn[c](rest[T2[m]].reshape(-1, 3)).reshape(-1, 3, 2)
            if c[0] in "sl": uu = u[..., 0]; uu[(uu.max(1) - uu.min(1) > .5)[:, None] & (uu < .5)] += 1; uu -= (uu.mean(1) > 1)[:, None] * 1.0; u[..., 0] = .10 + np.clip(uu, -.11, 1.11) * .80   # seam wraps, the strip has room for it
            x, y, w, h = R[c]; Up[m] = np.array((x + 5, y + 5)) + u * (w - 10, h - 10)
        ID, BC = K.raster(Up, S, S); mk = ID >= 0; q = K.interp(V2, T2, ID, BC); a2 = K.locate(q, G["sim"], G["T"]); hs = smooth(G["sim"], edges(G["T"]), 1, .3); hN = K.nrm(a2(K.mesh_normals(hs, G["T"]))); rp = a2(G["rest"]); fv = a2(G["f"]); tc = ch[ID[mk]]
        uvt = np.zeros((len(rp), 2))
        for c in fn: m = tc == c; uvt[m] = fn[c](rp[m]) if m.any() else 0
        be_ = boundary(T2, len(V2)); el = edges(T2); el = el[be_[el[:, 0]] & be_[el[:, 1]]]; ks = np.linspace(0, 1, 9)[None, :, None]; hem = (V2[el[:, 0]][:, None] * (1 - ks) + V2[el[:, 1]][:, None] * ks).reshape(-1, 3); kt = KDTree(len(hem))
        for i, v in enumerate(hem): kt.insert(v, i)
        kt.balance(); fv = np.array([kt.find(v)[2] for v in q]); c, h = paint(k, H, tc, q, fv, uvt); ao = K.ao_map(ID, BC, q, hN, [bt, trees[leg]] + ([trees[top]] if k == top else []), .16)[mk]; ao = np.clip(ao / np.percentile(ao, 97), 0, 1); ao = np.where((kind == 'leg') & (q[:, 2] < .34), np.maximum(ao, .82), ao); c = c * (.30 + .70 * ao[:, None] ** 1.1)
        E = edges(T2); lowN = K.nrm(at(K.mesh_normals(smooth(G["sim"], edges(G["T"]), 6, .5, bd), G["T"]))); tn = K.tangent_map(ID, BC, T2, V2, lowN, Up, hN, S); hm = np.zeros((S, S, 1)); hm[mk, 0] = h; hm = blur(K.fill(hm, mk, 3), .6)[..., 0]; gx, gy = np.gradient(hm, axis=1)[mk], np.gradient(hm, axis=0)[mk]; tn = K.nrm(tn * (1.15, 1.15, 1) + np.c_[-gx * .8, -gy * .8, gx * 0])
        col[mk] = c; nor[mk] = tn; ok |= mk
        w = K.fold_weights(at(G["W"]), H["bones"])
        if kind == "leg":
            for sd in ("_l", "_r"):      # hems hang from the shin, the shoe moves inside them
                for b in ("foot", "ball"): w[:, K.BI["calf" + sd]] += w[:, K.BI[b + sd]]; w[:, K.BI[b + sd]] = 0
        keep = np.ones(len(T2), bool)
        if k == leg: hd = hidden(V2, lowN, trees[top], Gs[top], *((.018, .22, .012) if top == "coat" else (.11, .11, .012))); keep = ~hd[T2].all(1)
        src, Tn, uv = K.weld_uv(T2[keep], Up[keep] / S); emit(V2[src], lowN[src], uv, Tn, w[src], (0, 0, 255, 255), {a: at(G["M"][a])[src] for a in M})
        # turned-in hems, so openings have thickness
        E3 = np.sort(np.vstack([T2[:, [0, 1]], T2[:, [1, 2]], T2[:, [2, 0]]]), 1); u, cn = np.unique(E3, axis=0, return_counts=True); be = {tuple(e) for e in u[cn == 1]}; first = {}
        for i, s in enumerate(src): first.setdefault(s, i)
        nb = {}
        for a, b in E: nb.setdefault(a, []).append(b); nb.setdefault(b, []).append(a)
        bs = sorted({v for e in be for v in e}); ix = {v: i for i, v in enumerate(bs)}; inn = []
        for v in bs: iv = [b for b in nb[v] if b not in ix] or nb[v]; d = K.nrm(V2[iv].mean(0) - V2[v]); d = K.nrm(d - lowN[v] * (d @ lowN[v])); inn.append(V2[v] - lowN[v] * .003 + d * .014)
        inn = np.array(inn); bs = np.array(bs); rf = []
        for t in T2[keep]:
            for i in range(3):
                a, b = t[i], t[(i + 1) % 3]
                if tuple(sorted((a, b))) in be: rf += [(ix[b], ix[a], ix[a] + len(bs)), (ix[b], ix[a] + len(bs), ix[b] + len(bs))]
        if k == leg: zt = V2[:, 2].max() - .03; rf = [r for r in rf if V2[bs[r[0] % len(bs)]][2] < zt]
        ru = np.array([uv[first[v]] if v in first else (0, 0) for v in bs]); mo = {a: np.tile(at(G["M"][a])[bs], (2, 1)) for a in M}; emit(np.vstack([V2[bs], inn]), np.vstack([K.nrm(-lowN[bs] * .2 + K.nrm(V2[bs] - inn)), K.nrm(-lowN[bs])]), np.vstack([ru, ru]), np.array(rf), np.tile(w[bs], (2, 1)), np.vstack([np.tile((0, 0, 205, 255), (len(bs), 1)), np.tile((0, 0, 90, 255), (len(bs), 1))]), mo)
    # shoes and socks
    sh = SH; left = sh["V"][sh["T"]].mean(1)[:, 0] > 0; ID, BC = K.raster(np.where(left[:, None, None], sh["U"], -99.), S, S); mk = ID >= 0; suv = (sh["U0"][ID[mk]] * BC[mk][..., None]).sum(1); c, sk = shoe_paint(suv, style); q = K.interp(sh["V"], sh["T"], ID, BC); c = trainer(c, q, sk) if style == "trainer" else c; hn = K.mesh_normals(sh["hiV"], sh["hiT"]); a2 = K.locate(q, sh["hiV"], sh["hiT"]); hN = K.nrm(a2(hn)); ground = np.array([(-1, -1, -.001), (1, -1, -.001), (1, 1, -.001), (-1, 1, -.001)], float)
    ao = K.ao_map(ID, BC, q, hN, [trees[leg], K.tree(sh["hiV"], sh["hiT"]), K.tree(ground, np.array([(0, 1, 2), (0, 2, 3)]))], .09)[mk]; col[mk] = c * (.4 + .6 * np.clip(ao * 1.15, 0, 1))[:, None]; ln = K.mesh_normals(sh["V"], sh["T"]); fa = np.cross(sh["V"][sh["T"][:, 1]] - sh["V"][sh["T"][:, 0]], sh["V"][sh["T"][:, 2]] - sh["V"][sh["T"][:, 0]]); flip = (fa * hn[[int(i) for i in K.locate_i(sh["V"][sh["T"]].mean(1), sh["hiV"])]]).sum(1) < 0; print('[bake] flipped shoe faces', flip.sum()); sh["T"][flip] = sh["T"][flip][:, ::-1]; sh["U"][flip] = sh["U"][flip][:, ::-1]; nor[mk] = K.nrm(K.tangent_map(ID, BC, sh["T"], sh["V"], ln, sh["U"], hN, S)); ok |= mk
    B4 = H["bones"]; a3 = K.locate(sh["V"], H["V"], BT); w = K.fold_weights(a3(H["W"]), B4); hd = hidden(sh["V"], ln, trees[leg], Gs[leg], .05); keep = ~hd[sh["T"]].all(1); src, Tn, uv = K.weld_uv(sh["T"][keep], sh["U"][keep] / S); emit(sh["V"][src], ln[src], uv, Tn, w[src], (0, 0, 255, 90))
    g = Gs[top]; tt = trees[top]; wg = K.fold_weights(g["W"], B4)
    def near(P): a = K.locate(P, g["sim"], g["T"]); return a(wg), {k: a(g["M"][k]) for k in M}
    if name == "scrubs":     # lanyard and badge
        nz = H["J"]["neck_01"]; zc = nz[2] - .285; path = []
        for s in (1, -1):
            pt = []
            for t in np.linspace(0, 1, 15):
                x = s * (.080 * (1 - t) ** 1.0 + .010 * t); z = nz[2] + .012 + (zc - nz[2] - .012) * t; h = tt.ray_cast(Vector((x, -1, z)), Vector((0, 1, 0))); pt.append(np.array(h[0]) if h[0] is not None else np.array((x, nz[1] - .03, z)))
            path.append(pt)
        back = []
        for a in np.linspace(0, math.pi, 11)[1:-1]:
            p = np.array((.082 * math.cos(a), path[0][0][1] + .012 + .085 * math.sin(a), path[0][0][2] + .020 * math.sin(a))); q1, n1, _, _ = tt.find_nearest(Vector(p)); back.append(np.array(q1))
        pts = np.array(path[0][::-1] + back + path[1]); nn = []
        for it in range(6):
            pts[1:-1] = pts[1:-1] * .4 + .3 * (pts[2:] + pts[:-2])
            for i in range(len(pts)):
                q1, n1, _, _ = tt.find_nearest(Vector(pts[i])); d = (Vector(pts[i]) - q1).dot(n1)
                if d < .0055: pts[i] = pts[i] + np.array(n1) * (.0055 - d)
        nn = np.array([np.array(tt.find_nearest(Vector(p))[1]) for p in pts]); nn = K.nrm(smooth(nn, np.c_[np.arange(len(nn) - 1), np.arange(1, len(nn))], 4)); tg = K.nrm(np.gradient(pts, axis=0)); sd = K.nrm(np.cross(tg, nn)); hw = .0075; vv = np.vstack([pts - sd * hw, pts + sd * hw]); nv = np.vstack([nn, nn]); m = len(pts); ff = np.array([t for i in range(m - 1) for t in ((i, i + m, i + 1), (i + 1, i + m, i + m + 1))]); fn2 = np.cross(vv[ff[0][1]] - vv[ff[0][0]], vv[ff[0][2]] - vv[ff[0][0]])
        if fn2 @ nv[ff[0][0]] < 0: ff = ff[:, ::-1]
        x, y, ww, h = R["lany"]; u = np.r_[np.linspace(0, 1, m), np.linspace(0, 1, m)]; uv = np.c_[x + 3 + u * (ww - 6), np.r_[np.full(m, y + 3.), np.full(m, y + h - 3.)]] / S; wn, mo = near(vv); emit(vv, nv, uv, ff, wn, (0, 0, 255, 60), mo); yy = (pts[0] + pts[-1]) / 2
        # card
        cw, chh, d = .029, .044, .0022; cc = yy + (0, -.004, -.052); vs, ns, us, fs = [], [], [], []; bx, by, bw, bh = R["badge"]
        for (a, b, n1) in (((1, 0, 0), (0, 0, 1), (0, -1, 0)), ((0, 1, 0), (0, 0, 1), (1, 0, 0)), ((0, -1, 0), (0, 0, 1), (-1, 0, 0)), ((1, 0, 0), (0, 1, 0), (0, 0, 1)), ((1, 0, 0), (0, -1, 0), (0, 0, -1))):
            a, b, n1 = map(np.array, (a, b, n1)); sz = np.array((cw, d, chh)); o = len(vs)
            for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1)): vs.append(cc + (a * i + b * j + n1) * sz); ns.append(n1); us.append((bx + bw * (.5 + .46 * i), by + bh * (.5 + .46 * j)) if n1[1] < 0 else (bx + 2, by + 2))
            fs += [(o, o + 1, o + 2), (o, o + 2, o + 3)]
        vs, ns, fs = np.array(vs), np.array(ns, float), np.array(fs); wn, mo = near(np.tile(cc, (len(vs), 1))); emit(vs, ns, np.array(us) / S, fs, wn, (0, 0, 255, 0), mo)
    if top in ("hoodie", "coat"):      # the hood, lying on the back: a roll round the neck that gets long and full behind
        n0 = H["J"]["neck_01"]; NA, m = 30, 11; vs, ns = [], []; aa = np.linspace(-math.pi, math.pi, NA + 1); x, y, w2, h2 = R["badge"]
        for a in aa:
            b = (.5 + .5 * math.cos(a)); q = b ** 1.6; d = np.array((math.sin(a), math.cos(a), 0.)); up = np.array((0, 0, 1.)); c = np.array((.080 * math.sin(a), n0[1] + .004 + (.066 if math.cos(a) > 0 else .072) * math.cos(a), n0[2] - .040 + .066 * b)); T0, D0 = .010 + .030 * q, .020 + .125 * q * (1 - .10 * abs(math.sin(a)))
            if top == "coat": c[2] -= .012 * (1 - b); c[:2] += d[:2] * .006; T0, D0 = .011 + .006 * b, .070 + .010 * b; q = .5
            for r0_, u0 in ((.0, -.012), (-.003, .010), (.001, .020 + .010 * q), (.45 * T0, .026 + .014 * q), (.95 * T0, .012 + .012 * q), (1.25 * T0, -.25 * D0), (1.30 * T0, -.55 * D0), (1.0 * T0, -.86 * D0), (.45 * T0, -1.0 * D0), (.02 * T0, -.90 * D0), (.0, -.4 * D0)): vs.append(c + d * r0_ + up * u0)
        vs = np.array(vs); idx = np.arange((NA + 1) * m).reshape(NA + 1, m)
        for it in range(3):
            for i in range(len(vs)):
                j = i % m
                if j in (0, 1, 2): continue
                q1, n1, _, _ = tt.find_nearest(Vector(vs[i])); d1 = (Vector(vs[i]) - q1).dot(n1)
                if d1 < .004: vs[i] = vs[i] + np.array(n1) * (.004 - d1)
            g3 = vs.reshape(NA + 1, m, 3); g3[1:-1] = g3[1:-1] * .6 + .2 * (g3[2:] + g3[:-2]); e = (g3[0] + g3[-1]) / 2; g3[0] = g3[-1] = e; vs = g3.reshape(-1, 3)
        fs = np.array([t for i in range(NA) for j in range(m) for a, b, c1, d1 in [(idx[i, j], idx[i + 1, j], idx[i + 1, (j + 1) % m], idx[i, (j + 1) % m])] for t in ((a, b, c1), (a, c1, d1))])
        P0 = vs.copy(); uvh = np.zeros((len(vs), 2)); rows = np.array([0, .06, .12, .19, .28, .42, .58, .74, .86, .95, 1.])
        uvh[:, 0] = np.repeat(np.linspace(0, 1, NA + 1), m); uvh[:, 1] = np.tile(rows, NA + 1); fs = fs[~np.isin(np.arange(len(fs)) // 2 % m, (m - 1,))]      # the underside is never seen
        nv = K.mesh_normals(P0, fs); s2 = (nv[idx[0]] + nv[idx[-1]]); nv[idx[0]] = nv[idx[-1]] = K.nrm(s2); cen0 = np.repeat(P0.reshape(NA + 1, m, 3).mean(1), m, 0)
        if ((P0 - cen0) * nv).sum() < 0: fs = fs[:, ::-1]; nv = -nv
        yy, xx = np.mgrid[0:h2, 0:w2]; u2, v2 = (xx + .5) / w2, (yy + .5) / h2; bk = .5 - .5 * np.cos(u2 * 2 * np.pi); sh = np.interp(v2, [0, .10, .17, .24, .40, .8, 1], [.34, .42, .80, 1, .98, .86, .55]); sh = sh * (1 - .20 * bk * np.exp(-((u2 - .5) / .012) ** 2)) * (1 - .22 * np.exp(-((v2 - .205) / .012) ** 2)); sh = sh * (1 + .05 * np.sin(u2 * 46) * bk * (v2 > .3)); ca = (HERO * .93 if top == "hoodie" else np.array([.80, .80, .80])) * sh[..., None]
        col[y:y + h2, x:x + w2] = ca; nor[y:y + h2, x:x + w2] = (0, 0, 1); ok[y:y + h2, x:x + w2] = True; wn, mo = near(P0); emit(P0, nv, np.c_[x + 2 + uvh[:, 0] * (w2 - 4), y + 2 + uvh[:, 1] * (h2 - 4)] / S, fs, wn, (0, 0, 255, 255), mo)
    if name == "pyjamas":    # wristband, left arm
        a, b = H["J"]["lowerarm_l"], H["J"]["hand_l"]; d = K.nrm(b - a); u = K.nrm(np.cross(d, (0, 0, 1.))); v1 = np.cross(d, u); n = 18; vs, ns, us = [], [], []; x, y, ww, h = R["band"]
        for j, t in enumerate((-.026, -.022, -.003, .001)):
            for i in range(n + 1):
                an = 2 * math.pi * i / n; r = u * math.cos(an) + v1 * math.sin(an); c = b + d * (t - .006); ht = bt.ray_cast(Vector(c + r * .06), Vector(-r), .08); p = np.array(ht[0]) if ht[0] is not None else c + r * .027; vs.append(p + r * (.0008 if j in (0, 3) else .0034)); ns.append(K.nrm(r + d * (-.8 if j == 0 else .8 if j == 3 else 0))); us.append((x + 3 + (ww - 6) * i / n, y + 2 + (h - 4) * j / 3))
        fs = np.array([t for j in range(3) for i in range(n) for k in [j * (n + 1) + i] for t in ((k, k + 1, k + n + 2), (k, k + n + 2, k + n + 1))]); vs, ns = np.array(vs), np.array(ns); f0 = np.cross(vs[fs[n * 2][1]] - vs[fs[n * 2][0]], vs[fs[n * 2][2]] - vs[fs[n * 2][0]])
        if f0 @ ns[fs[n * 2][0]] < 0: fs = fs[:, ::-1]
        a3 = K.locate(vs, H["V"], BT); emit(vs, ns, np.array(us) / S, fs, K.fold_weights(a3(H["W"]), B4), (0, 0, 255, 20), {k: a3(H["M"][k][0]) for k in M})
    bL = L["V"][sex]; bN = K.mesh_normals(bL, L["T"]); hd = hidden(bL, bN, tt, g, .036, .11); hidt = hd[L["T"]].all(1); P = K.Pack(); vis = ~hidt
    P.add("index", np.vstack(F).astype(np.uint16)); P.pos("pos", K.yup(np.vstack(V))); P.nor("nor", K.yup(np.vstack(N))); P.add("uv", np.round(np.vstack(UV).clip(0, 1) * 65535).astype(np.uint16), 1 / 65535, 2); P.add("joints", np.vstack(J4), None, 4); P.add("weights", np.vstack(W4), None, 4); P.add("kind", np.vstack(KD).astype(np.uint8), None, 4); P.add("hide", np.packbits(hidt), None, 1)
    P.add("sink", np.packbits(hidden(bL, bN, tt, g, .012, .11)[L["src"]]), None, 1)
    for k in ("heavy", "slim", "old"): P.pos("m_" + k, K.yup(np.vstack(M[k])))
    P.h.update(tris=int(sum(len(f) for f in F)), bodyTris=int(vis.sum()), rects=R, ground=float(np.vstack(V)[:, 2].min())); P.write(f"{OUT}/outfit_{sex}_{name}.bin"); print("[bake]", sex, name, "tris", P.h["tris"], "body left", P.h["bodyTris"], "ground", round(P.h["ground"], 4))
    save_img(K.fill(col, ok, 40), f"{OUT}/outfit_{sex}_{name}.webp", 82); nn = K.fill(nor, ok, 40); save_img(K.shrink(nn * .5 + .5, 384), f"{OUT}/outfit_{sex}_{name}_n.webp", 88)
