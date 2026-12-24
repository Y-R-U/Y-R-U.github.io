# Relaxed rest pose for the MPFB bodies: arms hanging near the body, soft hands, feet under the hips.
from common import *
import pickle

def aim(a, b): return Vector(a).rotation_difference(Vector(b)).to_matrix()
def ax(axis, deg): return Matrix.Rotation(math.radians(deg), 3, Vector(axis))

def relax(H):
    h = {k: Vector(v) for k, v in H["head"].items()}; tl = {k: Vector(v) for k, v in H["tail"].items()}
    par = dict(zip(H["bones"], H["parents"])); R = {}; nh = {}
    I = Matrix.Identity(3)
    def put(b, r):
        p = par[b]; R[b] = r; nh[b] = h[b].copy() if p is None or p not in R else nh[p] + R[p] @ (h[b] - h[p])
    for b in H["bones"]:
        s = 1 if b.endswith("_l") else -1; r = R.get(par[b], I)
        if b.startswith("clavicle"): r = ax((0, 1, 0), 4.0 * s)          # shoulders drop
        elif b.startswith("upperarm"):
            d = h["lowerarm" + b[-2:]] - h[b]; a = math.radians(17); r = ax((0, 0, 1), 0 * s) @ aim(d, (math.sin(a) * s, -.03, -math.cos(a)))
        elif b.startswith("lowerarm"):
            d = h["hand" + b[-2:]] - h[b]; a = math.radians(7); r = ax((0, 0, 1), 12 * s) @ aim(R["upperarm" + b[-2:]] @ d, (math.sin(a) * s, -.30, -.95)) @ R["upperarm" + b[-2:]]
        elif b.startswith("hand"): r = ax((1, 0, 0), 6) @ ax((0, 1, 0), 3 * s) @ r
        elif b.split("_")[0] in ("index", "middle", "ring", "pinky"):
            f, k = b.split("_")[0], int(b.split("_")[1]); hb = "hand" + b[-2:]
            across = (R[hb] @ (h["index_01" + b[-2:]] - h["pinky_01" + b[-2:]])).normalized()
            c = {"index": (12, 20, 12), "middle": (17, 24, 15), "ring": (22, 26, 17), "pinky": (25, 26, 17)}[f][k - 1]
            if k == 1:
                pn = across.cross(R[hb] @ (h["middle_01" + b[-2:]] - h[hb])).normalized()
                fan = {"index": 8, "middle": 0, "ring": -8, "pinky": -15}[f] * s
                r = Matrix.Rotation(math.radians(fan), 3, pn) @ r
            r = Matrix.Rotation(math.radians(c * -1), 3, across * s) @ r
        elif b.startswith("thumb"):
            k = int(b.split("_")[1]); hb = "hand" + b[-2:]
            fwd = (R[hb] @ (h["middle_01" + b[-2:]] - h[hb])).normalized()
            across = (R[hb] @ (h["index_01" + b[-2:]] - h["pinky_01" + b[-2:]])).normalized()
            if k == 1: r = Matrix.Rotation(math.radians(-24 * s), 3, fwd.cross(across) * s) @ r
            else: r = Matrix.Rotation(math.radians(-10), 3, across * s) @ r
        elif b.startswith("thigh"):
            d = h["foot" + b[-2:]] - h[b]; r = aim(d, (.012 * s, d.y * .35, d.z)); r = ax((0, 0, 1), -5 * s) @ r
        elif b.startswith("calf"): r = R[par[b]]
        elif b.startswith("foot"): r = ax((0, 0, 1), 3 * s)
        put(b, r)
    M = []
    for b in H["bones"]:
        m = np.eye(4); m[:3, :3] = np.array(R[b]); m[:3, 3] = np.array(nh[b] - R[b] @ h[b]); M.append(m)
    M = np.array(M); W = H["W"]
    A = np.einsum('vb,bij->vij', W, M); un = W.sum(1) < .5; A[un] = np.eye(4)
    app = lambda P, A: np.einsum('vij,vj->vi', A[:, :3, :3], P) + A[:, :3, 3]
    V = app(H["V"], A); lift = -V[H["inbody"]][:, 2].min(); V[:, 2] += lift
    rot = lambda D: np.einsum('vij,vj->vi', A[:, :3, :3], D)
    H = dict(H); H["Vraw"] = H["V"]; H["V"] = V
    H["D"] = {k: rot(d) for k, d in H["D"].items()}
    mm = {}
    for k, (d, b, p) in H["M"].items():
        jb = {n: np.array(R[n] @ Vector(x)) for n, x in b.items()}
        mm[k] = (rot(d), jb, p)
    H["M"] = mm; H["A"] = A; H["R"] = R; H["lift"] = lift
    H["J"] = {b: np.array(nh[b]) + (0, 0, lift) for b in nh}
    H["JT"] = {b: np.array(nh[b] + R[b] @ (tl[b] - h[b])) + (0, 0, lift) for b in nh}
    for n, p in H["parts"].items():        # hair and shoes only follow rigid regions
        if n.startswith("shoes"):
            P = p["V"].copy(); L = P[:, 0] > 0
            for m, f in ((L, "foot_l"), (~L, "foot_r")): T = M[H["bones"].index(f)]; P[m] = P[m] @ T[:3, :3].T + T[:3, 3]
            p["V"] = P
        p["V"] = p["V"] + (0, 0, lift)
    return H

def load(sex): return relax(pickle.load(open(f"{WORK}/human_{sex}.pkl", "rb")))
