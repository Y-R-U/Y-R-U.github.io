# Stage F, on the packed people in assets/people themselves (points stay in their order, so skins, hair and cloth pictures keep fitting). Marks what it has done ("shoulders" in the header) and never does it twice.
# A shoulder that comes level out of the neck and turns down at a clear point, a slimmer upper arm, joints to match. Runs after bake.py, refine.py, cloth.py and fringe.py.
#   blender -b --python shoulders.py [-- FROM TO]      FROM, TO: folders, to try it out beside the real files
import os, sys, json, gzip, glob, shutil
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); ARGS = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []; SRC = ARGS[0] if ARGS else os.path.abspath(HERE + "/../../assets/people"); OUT = ARGS[1] if len(ARGS) > 1 else SRC
nrm = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9); sst = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
# out, up: the joint and the whole arm (m). ridge: how much the top of the shoulder rises more than that, by metres from the middle.
# wide, deep: thickness of the arm seen from the front and from the side, by metres down from the shoulder joint (minus above it); the last three count from the elbow
SHAPE = dict(
    man=dict(out=.002, up=.007, ridge=([.075, .10, .13, .16, .19, .22, .25], [0, -.006, -.006, 0, .004, .004, 0]), at=[-.05, 0, .04, .09, .16], wide=[1, .94, .85, .79, .81, .85, .92, 1], deep=[1, .90, .82, .81, .83, .86, .92, 1]),
    woman=dict(out=.011, up=.017, ridge=([.07, .09, .12, .14, .165, .19, .22], [0, -.001, .002, .007, .011, .010, .004]), at=[-.05, 0, .04, .09, .16], wide=[1, 1, .94, .90, .91, .93, .96, 1], deep=[1, .94, .88, .90, .92, .94, .96, 1]))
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
def normals(P, T):
    _, inv = np.unique(np.round(P * 2e4).astype(int), axis=0, return_inverse=True); inv = inv.ravel(); f = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); N = np.zeros((inv.max() + 1, 3))
    for k in range(3): np.add.at(N, inv[T[:, k]], f)
    return nrm(N)[inv]
B = []; HANDB = ("hand", "thumb", "index", "middle", "ring", "pinky"); ix = lambda s, *n: [i for i, b in enumerate(B) if b.endswith(s) and b.split("_")[0] in n]
def full(A): W = np.zeros((len(A["joints"]), len(B))); [np.add.at(W, (np.arange(len(W)), A["joints"][:, k]), A["weights"][:, k] / 255) for k in range(4)]; return W
def along(P, a, b, c):      # metres down the arm from the elbow, minus above it
    l1, l2 = np.linalg.norm(b - a), np.linalg.norm(c - b); d1, d2 = (b - a) / l1, (c - b) / l2; m = nrm(d1 + d2); u, v, w = (P - b) @ d1, (P - b) @ d2, (P - b) @ m; k = sst(-.03, .03, w); return u * (1 - k) + v * k
def shape(P, arm, J, sex, thin=True):      # arm: how much of a point belongs to the arm, left and right
    S = SHAPE[sex]; P0 = P; P = P.copy()
    for s, g in (("_l", 1), ("_r", -1)):
        a, b, c = (np.array(J[k + s]) for k in ("upperarm", "lowerarm", "hand")); w = arm[s]; on = P0[:, 0] * g > 0; x = np.abs(P0[:, 0]); y = P0[:, 1]; l1, l2 = np.linalg.norm(b - a), np.linalg.norm(c - b)
        top = sst(a[1] - .17, a[1] - .03, y); part = w + (1 - w) * sst(.05, abs(a[0]) + .02, x) * top; mv = np.outer(part, (g * S["out"], S["up"], 0)); mv[:, 1] += np.interp(x, *S["ridge"]) * sst(a[1] - .03, a[1] + .045, y)
        if thin:
            t = along(P0, a, b, c); d1, d2 = (b - a) / l1, (c - b) / l2; k = sst(-.03, .03, t)[:, None]; d = nrm(d1 * (1 - k) + d2 * k); ax = np.where(t[:, None] < 0, b + d1 * t[:, None], b + d2 * t[:, None]); q = P0 - ax; q -= d * (q * d).sum(1)[:, None]
            z = nrm(np.array([[0, 0, 1.]]) - d * d[:, 2:]); dz = z * (q * z).sum(1)[:, None]; at = [-l1 + v for v in S["at"]] + [0, l2 * .55, l2 * .86]; mv += (dz * (np.interp(t, at, S["deep"]) - 1)[:, None] + (q - dz) * (np.interp(t, at, S["wide"]) - 1)[:, None]) * w[:, None]
        P[on] += mv[on]
    return P
def main():
    p = SRC + "/body.bin"; h, A = read(p)
    if h.get("shoulders"): print("already done"); return
    os.makedirs(OUT, exist_ok=True); B[:] = h["bones"]; J0 = h["joints"]; T = A["index"].reshape(-1, 3); arms = lambda W: {s: W[:, ix(s, "upperarm", "lowerarm", *HANDB)].sum(1) for s in ("_l", "_r")}; W = arms(full(A)); J1 = {}
    for f in glob.glob(SRC + "/*"):
        if OUT != SRC: shutil.copy(f, OUT)
    for s in ("man", "woman"):
        P = A["pos_" + s]; Q = shape(P, W, J0[s], s); A["nor_" + s] = nrm(A["nor_" + s] + normals(Q, T) - normals(P, T)); A["pos_" + s] = Q; J = {k: v for k, v in J0[s].items()}; S = SHAPE[s]; J["tips"] = dict(J["tips"])
        for q, g in (("_l", 1), ("_r", -1)):
            m = np.array([g * S["out"], S["up"], 0])
            for k in ("upperarm", "lowerarm", *(HANDB[:1]), *(f + "_01" for f in HANDB[1:])):
                if k + q in J: J[k + q] = (np.array(J[k + q]) + m).round(5).tolist()
                if k + q in J["tips"]: J["tips"][k + q] = (np.array(J["tips"][k + q]) + m).round(5).tolist()
        J1[s] = J
    h["joints"] = J1; h["shoulders"] = 1; print("body", write(OUT + "/body.bin", h, A))
    for p in sorted(glob.glob(SRC + "/outfit_*.bin")):
        h, C = read(p); name = os.path.basename(p)[7:-4]; s = name.split("_")[0]; T = C["index"].reshape(-1, 3); P = C["pos"]; Q = shape(P, arms(full(C)), J0[s], s); C["nor"] = nrm(C["nor"] + normals(Q, T) - normals(P, T)); C["pos"] = Q; h["shoulders"] = 1; print(name, os.path.getsize(p), "->", write(OUT + "/" + os.path.basename(p), h, C))
    # long hair lies on the shoulder
    for p in sorted(glob.glob(SRC + "/hair_*.bin")):
        h, H = read(p); n = 0
        for s in ("man", "woman"): P = H["pos_" + s]; z = np.zeros(len(P)); Q = shape(P, {"_l": z, "_r": z}, J0[s], s, False); n = max(n, np.abs(Q - P).max()); H["pos_" + s] = Q
        h["shoulders"] = 1; print(os.path.basename(p), "mm", (n * 1000).round(1), write(OUT + "/" + os.path.basename(p), h, H))
main()
