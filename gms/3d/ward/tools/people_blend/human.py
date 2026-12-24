# Stage A: MPFB adult man/woman in a relaxed rest pose, with weights, morph deltas and fitted CC0 parts -> WORK/human_<sex>.npz
#   blender -b --python human.py
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
import pickle
from bl_ext.blender_org.mpfb.services.humanservice import HumanService
from bl_ext.blender_org.mpfb.services.targetservice import TargetService
from bl_ext.blender_org.mpfb.entities.objectproperties import HumanObjectProperties

HAIRS = ["short01", "short02", "short03", "short04", "bob01", "bob02", "long01", "ponytail01", "braid01", "afro01"]
MAC = dict(
    man=dict(gender=1.0, age=0.58, muscle=0.52, weight=0.5, proportions=0.62, height=0.5, cupsize=0.5, firmness=0.5, race=dict(asian=.12, caucasian=.7, african=.18)),
    woman=dict(gender=0.0, age=0.56, muscle=0.47, weight=0.47, proportions=0.62, height=0.52, cupsize=0.42, firmness=0.55, race=dict(asian=.18, caucasian=.64, african=.18)))
LR = lambda s, w: [("l-" + s, w), ("r-" + s, w)]
BASEFACE = dict(   # small corrections to MakeHuman's stock face
    man=[("eye-left-opened-up", .35), ("eye-right-opened-up", .35), ("mouth-corner-puller", .20), ("eyebrows-left-inner-up", .35), ("eyebrows-right-inner-up", .35), ("eyebrows-left-up", .15), ("eyebrows-right-up", .15)] + LR("eye-bag-decr", .4),
    woman=[("mouth-corner-puller", .24), ("eyebrows-left-inner-up", .25), ("eyebrows-right-inner-up", .25), ("eyebrows-left-up", .12), ("eyebrows-right-up", .12)] + LR("eye-bag-decr", .5))
FACE = {
    "nosew": (["nose-scale-horiz-decr"], ["nose-scale-horiz-incr"]), "nosel": (["nose-scale-vert-decr"], ["nose-scale-vert-incr"]),
    "nosehump": (["nose-hump-decr"], ["nose-hump-incr"]), "eyesp": (["l-eye-trans-in", "r-eye-trans-in"], ["l-eye-trans-out", "r-eye-trans-out"]),
    "brow": (["eyebrows-trans-down"], ["eyebrows-trans-up"]), "jaw": (["chin-bones-decr"], ["chin-bones-incr"]),
    "chin": (["chin-height-decr"], ["chin-height-incr"]), "cheek": (["l-cheek-volume-decr", "r-cheek-volume-decr"], ["l-cheek-volume-incr", "r-cheek-volume-incr"]),
    "bones": (["l-cheek-bones-decr", "r-cheek-bones-decr"], ["l-cheek-bones-incr", "r-cheek-bones-incr"]),
    "lips": (["mouth-upperlip-volume-decr", "mouth-lowerlip-volume-decr"], ["mouth-upperlip-volume-incr", "mouth-lowerlip-volume-incr"]),
    "mouthw": (["mouth-scale-horiz-decr"], ["mouth-scale-horiz-incr"]), "chinout": (["chin-prominent-decr"], ["chin-prominent-incr"])}

paths = {}
for r, _, fs in os.walk(SYS + "/targets"):
    for f in fs:
        if f.endswith(".target.gz"):
            k = f[:-10]
            if k not in paths or "caucasian" in r: paths[k] = os.path.join(r, f)

def build(sex):
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    body = HumanService.create_human(macro_detail_dict=dict(MAC[sex]))
    rig = HumanService.add_builtin_rig(body, "game_engine")
    parts = {}
    def add(name, path, t):
        parts[name] = (HumanService.add_mhclo_asset(path, body, asset_type=t, subdiv_levels=0, material_type="MAKESKIN"), path)
    for h in HAIRS: add("hair_" + h, f"{DATA}/hair/{h}/{h}.mhclo", "hair")
    for i in range(1, 13): add("brow_%03d" % i, f"{DATA}/eyebrows/eyebrow%03d/eyebrow%03d.mhclo" % (i, i), "eyebrows")
    add("lash", f"{DATA}/eyelashes/eyelashes01/eyelashes01.mhclo", "eyelashes")
    add("eyes", f"{DATA}/eyes/high-poly/high-poly.mhclo", "eyes")
    for s in ("shoes01", "shoes06", "shoes03"): add(s, f"{DATA}/clothes/{s}/{s}.mhclo", "Clothes")
    keys = {}
    def key(t):
        if t not in keys: keys[t] = TargetService.load_target(body, paths[t], weight=0.0, name="x_" + t).name
        return body.data.shape_keys.key_blocks[keys[t]]
    def coords():
        k = body.shape_key_add(name="tmp", from_mix=True); a = np.empty(len(k.data) * 3); k.data.foreach_get("co", a); body.shape_key_remove(k); return a.reshape(-1, 3)
    for t, w in BASEFACE[sex]: key(t).value = w
    HumanService.refit(body)
    base = coords()
    def delta(ts, w=1.0):
        old = [key(t).value for t in ts]
        for t in ts: key(t).value += w
        d = coords() - base
        for t, o in zip(ts, old): key(t).value = o
        return d
    D = {}
    for n, (lo, hi) in FACE.items(): D[n + "-"] = delta(lo); D[n + "+"] = delta(hi)
    D["blinkL"] = delta(["eye-left-closure"]); D["blinkR"] = delta(["eye-right-closure"]); D["jawopen"] = delta(["mouth-open"]); D["smile"] = delta(["mouth-corner-puller"])
    getpart = lambda: {n: np.array([v.co[:] for v in o.data.vertices]) for n, (o, _) in parts.items()}
    P0 = getpart(); B0 = {b.name: np.array(b.head_local) for b in rig.data.bones}
    def macro(**kw):
        for k, v in kw.items(): HumanObjectProperties.set_value(k, v, entity_reference=body)
        TargetService.reapply_macro_details(body)
        for t, w in BASEFACE[sex]: key(t).value = w
        HumanService.refit(body)
        r = coords() - base, {b.name: np.array(b.head_local) - B0[b.name] for b in rig.data.bones}, {n: p - P0[n] for n, p in getpart().items()}
        for k in kw: HumanObjectProperties.set_value(k, MAC[sex][k], entity_reference=body)
        TargetService.reapply_macro_details(body); HumanService.refit(body); return r
    M = {"heavy": macro(weight=.78), "slim": macro(weight=.27), "old": macro(age=.93)}
    me = body.data
    names = {g.index: g.name for g in body.vertex_groups}
    bones = [b.name for b in rig.data.bones]; bi = {n: i for i, n in enumerate(bones)}
    W = np.zeros((len(me.vertices), len(bones))); inb = np.zeros(len(me.vertices), bool); grp = {}
    for v in me.vertices:
        for e in v.groups:
            n = names[e.group]
            if n in bi: W[v.index, bi[n]] = e.weight
            elif n == "body": inb[v.index] = e.weight > .5
            elif e.weight > .5: grp.setdefault(n, []).append(v.index)
    W /= np.maximum(W.sum(1, keepdims=True), 1e-9)
    uvl = me.uv_layers.active.data
    out = dict(V=base, faces=[tuple(p.vertices) for p in me.polygons], uv=[[tuple(uvl[l].uv) for l in p.loop_indices] for p in me.polygons],
               W=W, bones=bones, parents=[b.parent.name if b.parent else None for b in rig.data.bones], inbody=inb, groups=grp, D=D, M=M,
               head=B0, tail={b.name: np.array(b.tail_local) for b in rig.data.bones}, parts={})
    for n, (o, p) in parts.items():
        m = o.data; u = m.uv_layers.active.data
        out["parts"][n] = dict(V=P0[n], faces=[tuple(f.vertices) for f in m.polygons], uv=[[tuple(u[l].uv) for l in f.loop_indices] for f in m.polygons], path=p)
    pickle.dump(out, open(f"{WORK}/human_{sex}.pkl", "wb"))
    print("[human]", sex, base[inb].min(0), base[inb].max(0), "verts", inb.sum(), "groups", sorted(grp)[:60], "bones", bones, "parts", {n: len(q["faces"]) for n, q in out["parts"].items()})
for s in ("man", "woman"): build(s)
