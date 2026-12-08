# HEIRFRAME human pipeline. Run from the heirframe folder:
#   blender -b --python tools/humans/build_humans.py -- [--quick]
# Writes assets/humans/*.glb + humans.json (textures: tools/humans/textures.sh).
import bpy, bmesh, os, sys, json, math, time, tempfile
from mathutils import Vector

from bl_ext.blender_org.mpfb.services.humanservice import HumanService
from bl_ext.blender_org.mpfb.services.targetservice import TargetService
from bl_ext.blender_org.mpfb.entities.objectproperties import HumanObjectProperties
from bl_ext.blender_org.mpfb.entities.clothes.mhclo import Mhclo

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = os.path.abspath(os.path.join(HERE, "..", ".."))
OUT = os.path.join(GAME, "assets", "humans")
DATA = os.path.expanduser("~/Library/Application Support/Blender/5.3/extensions/.user/blender_org/mpfb/data")
SYS = os.path.expanduser("~/Library/Application Support/Blender/5.3/extensions/blender_org/mpfb/data")
ARGS = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
QUICK = "--quick" in ARGS
REUSE_GARMENTS = "--reuse-garments" in ARGS
GEN = os.path.join(tempfile.gettempdir(), "heirframe_garments")
sys.path.insert(0, HERE)

HAIR = ["short02", "short04", "bob02", "ponytail01", "long01", "afro01", "short01", "short03", "bob01", "braid01"]
OUTFITS = ["female_casualsuit01", "female_sportsuit01", "female_elegantsuit01",
           "male_casualsuit02", "male_worksuit01", "male_elegantsuit01",
           "female_casualsuit02", "male_casualsuit01", "male_casualsuit03", "male_casualsuit04", "male_casualsuit05",
           "male_casualsuit06"]
SHOES = ["shoes01", "shoes03", "shoes06", "shoes02", "shoes04", "shoes05"]
HATS = ["fedora01", "fedora_cocked"]
TWINS = {"shoes_shoes02": "shoes_shoes06", "shoes_shoes04": "shoes_shoes01", "shoes_shoes05": "shoes_shoes06"}
EYEBROWS, EYELASHES, EYES = "eyebrow001", "eyelashes01", "low-poly"

MACRO_BASE = dict(gender=0.5, age=0.5, muscle=0.5, weight=0.5, proportions=0.5, height=0.5, cupsize=0.5, firmness=0.5)
MACROS = [
    ("female", {"gender": 0.0}), ("male", {"gender": 1.0}),
    ("old", {"age": 0.875}),
    ("muscle_lo", {"muscle": 0.0}), ("muscle_hi", {"muscle": 1.0}),
    ("weight_lo", {"weight": 0.0}), ("weight_hi", {"weight": 1.0}),
    ("height_lo", {"height": 0.0}), ("height_hi", {"height": 1.0}),
    ("proportions", {"proportions": 1.0}),
    ("bust_lo", {"cupsize": 0.0}), ("bust_hi", {"cupsize": 1.0}),
    ("firm_lo", {"firmness": 0.0}), ("firm_hi", {"firmness": 1.0}),
]
LR = lambda s: ["l-" + s, "r-" + s]
FACE = [
    ("nose_width", ["nose-scale-horiz-%s"], ("decr", "incr")),
    ("nose_length", ["nose-scale-vert-%s"], ("decr", "incr")),
    ("nose_bridge", ["nose-hump-%s"], ("decr", "incr")),
    ("nose_tip", ["nose-point-%s"], ("down", "up")),
    ("eye_size", LR("eye-scale-%s"), ("decr", "incr")),
    ("eye_spacing", LR("eye-trans-%s"), ("in", "out")),
    ("brow_height", ["eyebrows-trans-%s"], ("down", "up")),
    ("brow_angle", ["eyebrows-angle-%s"], ("down", "up")),
    ("jaw_width", ["chin-bones-%s"], ("decr", "incr")),
    ("chin_length", ["chin-height-%s"], ("decr", "incr")),
    ("chin_out", ["chin-prominent-%s"], ("decr", "incr")),
    ("cheekbones", LR("cheek-bones-%s"), ("decr", "incr")),
    ("cheeks", LR("cheek-volume-%s"), ("decr", "incr")),
    ("lips", ["mouth-upperlip-volume-%s", "mouth-lowerlip-volume-%s"], ("decr", "incr")),
    ("mouth_width", ["mouth-scale-horiz-%s"], ("decr", "incr")),
    ("ears", LR("ear-scale-%s"), ("decr", "incr")),
    ("ears_out", LR("ear-wing-%s"), ("decr", "incr")),
    ("eye_bags", LR("eye-bag-%s"), ("decr", "incr")),
    ("cheek_hollow", LR("cheek-inner-%s"), ("decr", "incr")),
]
BODYX = [
    ("belly", ["stomach-pregnant-%s"], ("decr", "incr")),
    ("butt", ["buttocks-volume-%s"], ("decr", "incr")),
    ("breast_lift", ["breast-trans-%s"], ("down", "up")),
    ("double_chin", ["neck-double-%s"], ("decr", "incr")),
    ("pecs", ["torso-muscle-pectoral-%s"], ("decr", "incr")),
    ("vshape", ["torso-vshape-%s"], ("decr", "incr")),
    ("waist", ["measure-waist-circ-%s"], ("decr", "incr")),
    ("hips", ["hip-scale-horiz-%s"], ("decr", "incr")),
]
EXPR_DIR = os.path.join(SYS, "targets", "expression", "units", "caucasian")
# viseme / blink states (MakeHuman CC0 expression units); not sliders, driven by the page's talk timeline
VISEMES = [
    ("v_aa", [("mouth-open", 1.0)]),
    ("v_oo", [("mouth-pursing", 1.0)]),
    ("v_ee", [("mouth-retraction", 1.0), ("mouth-parling", 0.5)]),
    ("v_mbp", [("mouth-compression", 1.0)]),
    ("v_fv", [("mouth-elevation", 0.7)]),
    ("blink", [("eye-left-closure", 1.0), ("eye-right-closure", 1.0)]),
]
if QUICK:
    HAIR, OUTFITS, SHOES, FACE, BODYX = HAIR[:1], OUTFITS[:1], SHOES[:1], FACE[:2], BODYX[:1]
    MACROS = MACROS[:2]

KEEP_FINGERS = {"thumb_01", "thumb_02", "index_01", "middle_01", "ring_01", "pinky_01"}
EPS = 0.0015


def log(*a):
    print("[humans]", *a, flush=True)


def find_target(name):
    for root, _, files in os.walk(os.path.join(SYS, "targets")):
        if name + ".target.gz" in files:
            return os.path.join(root, name + ".target.gz")
    raise IOError(name)


def act(o):
    bpy.ops.object.select_all(action='DESELECT')
    o.select_set(True)
    bpy.context.view_layer.objects.active = o


t0 = time.time()
for o in list(bpy.data.objects):
    bpy.data.objects.remove(o)
body = HumanService.create_human(macro_detail_dict=dict(MACRO_BASE, race={"asian": 0.33, "caucasian": 0.33, "african": 0.33}))
body.name = "body"
rig = HumanService.add_builtin_rig(body, "game_engine")
rig.name = "rig"

assets = {}
import garments
from bl_ext.blender_org.mpfb.services.assetservice import AssetService
_find = AssetService.find_asset_absolute_path


def _find_gen(frag, sub="clothes"):
    p = os.path.join(GEN, os.path.basename(os.path.dirname(frag)) or "", os.path.basename(frag))
    return p if os.path.exists(p) else _find(frag, sub)


AssetService.find_asset_absolute_path = staticmethod(_find_gen)
if not (REUSE_GARMENTS and os.path.isdir(GEN)):
    import hairgen
    garments.ONLY = ["under_bra_briefs", "gown_ward"] if QUICK else garments.ONLY
    hairgen.ONLY = ["mohawk"] if QUICK else hairgen.ONLY
    GARMENTS = garments.build_all(body, GEN) + hairgen.build_all(body, GEN)
else:
    GARMENTS = [dict(id=d, label=None, mhclo=os.path.join(GEN, d, d + ".mhclo")) for d in sorted(os.listdir(GEN)) if os.path.isdir(os.path.join(GEN, d))]
with open(os.path.join(GEN, "labels.json"), "a+") as f:
    f.seek(0)
    try:
        GLABELS = json.load(f)
    except ValueError:
        GLABELS = {}
for g in GARMENTS:
    if g["label"]:
        GLABELS[g["id"]] = g["label"]
json.dump(GLABELS, open(os.path.join(GEN, "labels.json"), "w"))
log("garments", [g["id"] for g in GARMENTS], round(time.time() - t0, 1), "s")


def add(kind, name, path, atype):
    o = HumanService.add_mhclo_asset(path, body, asset_type=atype, subdiv_levels=0, material_type="MAKESKIN")
    o.name = name if name.startswith(kind + "_") or name.startswith("gown_") else f"{kind}_{name}"
    if kind == "mouth":
        o.name = name.replace("mouth_", "")  # "teeth" / "tongue" inside body.glb
    m = Mhclo(); m.load(path)
    assets[o.name] = dict(obj=o, kind=kind, id=name, delverts=set(m.delverts or []), mhclo=path)
    return o


add("eyes", "eyes", f"{DATA}/eyes/{EYES}/{EYES}.mhclo", "eyes")
add("brows", "brows", f"{DATA}/eyebrows/{EYEBROWS}/{EYEBROWS}.mhclo", "eyebrows")
add("lashes", "lashes", f"{DATA}/eyelashes/{EYELASHES}/{EYELASHES}.mhclo", "eyelashes")
for h in HAIR:
    add("hair", h, f"{DATA}/hair/{h}/{h}.mhclo", "hair")
for c in OUTFITS + SHOES + HATS:
    add("outfit" if c in OUTFITS else "head" if c in HATS else "shoes", c, f"{DATA}/clothes/{c}/{c}.mhclo", "Clothes")
for g in GARMENTS:
    pre = g["id"].split("_")[0]
    kind = pre if pre in ("under", "hair", "outer", "neck", "head", "face", "top", "lower", "mouth") else "outfit"
    add(kind, g["id"], g["mhclo"], "Clothes")
log("loaded", len(assets), "assets in", round(time.time() - t0, 1), "s")


# Skirt / gown / coat hems: MPFB fits lofted cloth to helper-skirt, which barely follows the legs. Re-skin below the
# waist join: pelvis share falls off with drop, the rest goes to the thigh on that side (both thighs near the centre
# line), and below the knee part of it moves to the calf so seated/striding legs carry the hem with them.
SKIRT_ZJ = {"lower_skirt_mini": 0.97, "lower_skirt_midi": 0.97, "gown_ward": 1.0, "gown_shift": 1.0,
            "outer_coat": 1.0, "outer_jacket": 1.0}


def sst(a, b, x):
    t = max(0.0, min(1.0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


def reskin_skirt(o, zj):
    names = {g.index: g.name for g in o.vertex_groups}
    get = lambda n: o.vertex_groups.get(n) or o.vertex_groups.new(name=n)
    knee = rig.data.bones["calf_l"].head_local.z
    hip = rig.data.bones["thigh_l"].head_local.z
    arm = ("upperarm", "lowerarm", "hand", "thumb", "index", "middle", "ring", "pinky", "clavicle")
    n = 0
    for v in o.data.vertices:
        co = v.co
        if co.z > zj + 0.005:
            continue
        old = {names[e.group]: e.weight for e in v.groups}
        if sum(w for k, w in old.items() if k.startswith(arm)) > 0.3:
            continue
        s = sst(zj - 0.05, hip - 0.15, co.z)  # hips stay with the pelvis so underwear hems don't poke out
        # sharp left/right split: centre-line cloth webs between the legs instead of staying put while a thigh
        # swings through it
        lr = sst(-0.008, 0.008, co.x)
        leg = s
        kc = 0.65 * sst(knee + 0.06, knee - 0.06, co.z)
        new = {"pelvis": 1 - leg, "thigh_l": leg * lr * (1 - kc), "thigh_r": leg * (1 - lr) * (1 - kc),
               "calf_l": leg * lr * kc, "calf_r": leg * (1 - lr) * kc}
        b = sst(zj + 0.005, zj - 0.05, co.z)
        tot = sum(old.values()) or 1.0
        mix = {k: old.get(k, 0) / tot * (1 - b) + new.get(k, 0) * b for k in set(old) | set(new)}
        mix = dict(sorted(mix.items(), key=lambda t: -t[1])[:4])
        ms = sum(mix.values()) or 1.0
        for e in list(v.groups):
            o.vertex_groups[e.group].remove([v.index])
        for k, w in mix.items():
            if w > 1e-4:
                get(k).add([v.index], w / ms, 'REPLACE')
        n += 1
    return n


for nm, a in assets.items():
    if a["id"] in SKIRT_ZJ:
        log("reskin", nm, reskin_skirt(a["obj"], SKIRT_ZJ[a["id"]]))

face_keys = {}
for slider, pats, ends in FACE + BODYX:
    for side, end in zip(("-", "+"), ends):
        ks = []
        for p in pats:
            tn = p % end
            k = TargetService.load_target(body, find_target(tn), weight=0.0, name="x_" + tn)
            ks.append((k.name, 1.0))
        face_keys[slider + side] = ks
for vname, parts in VISEMES:
    ks = []
    for tn, w in parts:
        k = TargetService.load_target(body, os.path.join(EXPR_DIR, tn + ".target.gz"), weight=0.0, name="x_" + tn)
        ks.append((k.name, w))
    face_keys[vname] = ks


def body_coords():
    k = body.shape_key_add(name="tmpmix", from_mix=True)
    co = [v.co.copy() for v in k.data]
    body.shape_key_remove(k)
    return co


def set_state(macro, face):
    for k, v in MACRO_BASE.items():
        HumanObjectProperties.set_value(k, macro.get(k, v), entity_reference=body)
    TargetService.reapply_macro_details(body)
    on = dict(face_keys.get(face, []))
    for ks in face_keys.values():
        for kn, _ in ks:
            body.data.shape_keys.key_blocks[kn].value = on.get(kn, 0.0)
    HumanService.refit(body)


def capture():
    return dict(
        body=body_coords(),
        assets={n: [v.co.copy() for v in a["obj"].data.vertices] for n, a in assets.items()},
        bones={b.name: b.head_local.copy() for b in rig.data.bones},
    )


states = [(name, m, None) for name, m in MACROS] + [(k, {}, k) for k in face_keys]
set_state({}, None)
base = capture()
deltas = {}
for name, m, f in states:
    set_state(m, f)
    c = capture()
    deltas[name] = dict(
        body=[a - b for a, b in zip(c["body"], base["body"])],
        assets={n: [a - b for a, b in zip(c["assets"][n], base["assets"][n])] for n in assets},
        bones={n: c["bones"][n] - base["bones"][n] for n in c["bones"]},
    )
    log("state", name, round(time.time() - t0, 1), "s")
set_state({}, None)

TargetService.bake_targets(body)
for m in list(body.modifiers):
    if m.type != 'ARMATURE':
        body.modifiers.remove(m)
for a in assets.values():
    for m in list(a["obj"].modifiers):
        if m.type != 'ARMATURE':
            a["obj"].modifiers.remove(m)

keys_used = {}


# teeth/tongue sit inside the head: only the jaw/mouth/viseme states and the macros move them visibly (keeps
# body.glb ~100 KB lighter than keying them for every face and body slider)
MOUTH_KEYS = {n for n, _ in MACROS} | {v for v, _ in VISEMES} | {
    s + e for s in ("jaw_width", "chin_length", "chin_out", "mouth_width", "lips") for e in "+-"}


def add_keys(obj, getter, only=None):
    names = []
    obj.shape_key_add(name="Basis", from_mix=False)
    for name in deltas:
        if only and name not in only:
            continue
        d = getter(deltas[name])
        if max((v.length for v in d), default=0) < EPS:
            continue
        k = obj.shape_key_add(name=name, from_mix=False)
        for i, v in enumerate(d):
            if v.length >= EPS * 0.25:
                k.data[i].co = k.data[i].co + v
        names.append(name)
    keys_used[obj.name] = names


add_keys(body, lambda d: d["body"])
for n, a in assets.items():
    add_keys(a["obj"], lambda d, n=n: d["assets"][n], MOUTH_KEYS if a["kind"] == "mouth" else None)

slots = [n for n, a in assets.items() if a["kind"] in ("outfit", "shoes", "under") and a["delverts"]]
hide = [0.0] * len(body.data.vertices)
for bit, n in enumerate(slots):
    for vi in assets[n]["delverts"]:
        if vi < len(hide):
            hide[vi] += float(1 << bit)
attr = body.data.attributes.new("_hide", 'FLOAT', 'POINT')
attr.data.foreach_set("value", hide)

meshes = [body] + [a["obj"] for a in assets.values()]


def merge_bones():
    dropped = {}
    for b in rig.data.bones:
        n = b.name
        for f in ("thumb", "index", "middle", "ring", "pinky"):
            if n.startswith(f + "_"):
                if n[:-2] not in KEEP_FINGERS:
                    p = b.parent
                    while p.name[:-2] not in KEEP_FINGERS and not p.name.startswith("hand"):
                        p = p.parent
                    dropped[n] = p.name
    for o in meshes:
        for src, dst in dropped.items():
            g = o.vertex_groups.get(src)
            if not g:
                continue
            gd = o.vertex_groups.get(dst) or o.vertex_groups.new(name=dst)
            for v in o.data.vertices:
                for e in v.groups:
                    if e.group == g.index and e.weight > 0:
                        gd.add([v.index], e.weight, 'ADD')
            o.vertex_groups.remove(g)
    act(rig)
    bpy.ops.object.mode_set(mode='EDIT')
    for n in dropped:
        eb = rig.data.edit_bones.get(n)
        if eb:
            rig.data.edit_bones.remove(eb)
    bpy.ops.object.mode_set(mode='OBJECT')
    return dropped


dropped = merge_bones()


def strip_helpers():
    act(body)
    gi = body.vertex_groups["body"].index
    keep = set(v.index for v in body.data.vertices if any(g.group == gi and g.weight > 0.5 for g in v.groups))
    bm = bmesh.new()
    bm.from_mesh(body.data)
    bm.verts.ensure_lookup_table()
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.index not in keep], context='VERTS')
    bm.to_mesh(body.data)
    bm.free()
    for g in list(body.vertex_groups):
        if g.name not in rig.data.bones:
            body.vertex_groups.remove(g)
    for a in assets.values():
        o = a["obj"]
        for g in list(o.vertex_groups):
            if g.name not in rig.data.bones:
                o.vertex_groups.remove(g)


strip_helpers()


def decimate_body(target_tris):
    """Decimate a key-less copy, then rebuild keys/weights/_hide by barycentric projection onto the full body."""
    global body
    from mathutils.bvhtree import BVHTree
    from mathutils.geometry import barycentric_transform
    full = body
    me = full.data
    kb = me.shape_keys.key_blocks
    basis = [v.co.copy() for v in kb[0].data]
    keyco = {k.name: [d.co - b for d, b in zip(k.data, basis)] for k in kb[1:]}
    nv = len(me.vertices)
    wts = [dict() for _ in range(nv)]
    gname = {g.index: g.name for g in full.vertex_groups}
    for v in me.vertices:
        for e in v.groups:
            wts[v.index][gname[e.group]] = e.weight
    hidev = [0] * nv
    me.attributes["_hide"].data.foreach_get("value", hidev)
    hidev = [int(h) for h in hidev]

    dec = full.copy()
    dec.data = me.copy()
    bpy.context.collection.objects.link(dec)
    act(dec)
    bpy.ops.object.shape_key_remove(all=True)
    for m in list(dec.modifiers):
        dec.modifiers.remove(m)
    head = dec.vertex_groups.new(name="_keep")
    hi = full.vertex_groups["head"].index if "head" in full.vertex_groups else -1
    nk = full.vertex_groups["neck_01"].index if "neck_01" in full.vertex_groups else -1
    for v in me.vertices:
        w = sum(e.weight for e in v.groups if e.group in (hi, nk))
        head.add([v.index], min(1.0, w), 'REPLACE')
    tri0 = sum(len(p.vertices) - 2 for p in me.polygons)
    mod = dec.modifiers.new("dec", 'DECIMATE')
    mod.decimate_type = 'COLLAPSE'
    mod.ratio = target_tris / tri0
    mod.use_symmetry = True
    mod.symmetry_axis = 'X'
    mod.vertex_group = "_keep"
    mod.invert_vertex_group = True
    mod.vertex_group_factor = 4.0
    bpy.ops.object.modifier_apply(modifier="dec")
    dec.vertex_groups.remove(dec.vertex_groups["_keep"])

    bm = bmesh.new()
    bm.from_mesh(me)
    bm.verts.ensure_lookup_table()
    tri = bmesh.ops.triangulate(bm, faces=bm.faces[:])["faces"]
    bm.faces.ensure_lookup_table()
    for i, v in enumerate(bm.verts):
        v.co = basis[i]
    tris_idx = [[v.index for v in f.verts] for f in bm.faces]
    tree = BVHTree.FromBMesh(bm)
    bm.free()

    dm = dec.data
    for g in list(dec.vertex_groups):
        dec.vertex_groups.remove(g)
    groups = {}
    out_keys = {n: [] for n in keyco}
    hide_out = []
    for v in dm.vertices:
        loc, _, fi, _ = tree.find_nearest(v.co)
        a, b, c = tris_idx[fi]
        pa, pb, pc = basis[a], basis[b], basis[c]
        bc = barycentric_transform(loc, pa, pb, pc, Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1)))
        w = [max(0.0, x) for x in bc]
        s = sum(w) or 1.0
        w = [x / s for x in w]
        for n, d in keyco.items():
            out_keys[n].append(d[a] * w[0] + d[b] * w[1] + d[c] * w[2])
        acc = {}
        for idx, ww in zip((a, b, c), w):
            for g, gw in wts[idx].items():
                acc[g] = acc.get(g, 0.0) + gw * ww
        top = sorted(acc.items(), key=lambda t: -t[1])[:4]
        ts = sum(t[1] for t in top) or 1.0
        for g, gw in top:
            if g not in groups:
                groups[g] = dec.vertex_groups.new(name=g)
            groups[g].add([v.index], gw / ts, 'REPLACE')
        hide_out.append(float(hidev[a] & hidev[b] & hidev[c]))
    dec.shape_key_add(name="Basis", from_mix=False)
    for n, ds in out_keys.items():
        k = dec.shape_key_add(name=n, from_mix=False)
        for i, d in enumerate(ds):
            k.data[i].co = k.data[i].co + d
    if "_hide" in dm.attributes:
        dm.attributes.remove(dm.attributes["_hide"])
    dm.attributes.new("_hide", 'FLOAT', 'POINT').data.foreach_set("value", hide_out)
    am = dec.modifiers.new("Armature", 'ARMATURE')
    am.object = rig
    bpy.data.objects.remove(full)
    dec.name = "body"
    body = dec
    return tri0, sum(len(p.vertices) - 2 for p in dm.polygons)


BODY_TRIS = 18000
log("decimate body", decimate_body(BODY_TRIS))


def tris(o):
    return sum(len(p.vertices) - 2 for p in o.data.polygons)


os.makedirs(OUT, exist_ok=True)


def export(objs, fn, normals=False, drop=None):
    bpy.ops.object.select_all(action='DESELECT')
    rig.select_set(True)
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = rig
    path = os.path.join(OUT, fn)
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_apply=False,
                              export_skins=True, export_morph=True, export_morph_normal=normals,
                              export_morph_tangent=False, export_tangents=False, export_animations=False,
                              export_materials='PLACEHOLDER', export_image_format='NONE', export_attributes=True,
                              export_yup=True, export_def_bones=False, export_try_sparse_sk=True,
                              export_extras=False, export_cameras=False, export_lights=False)
    sys.path.insert(0, HERE)
    import pack_glb
    return pack_glb.pack(path, path, drop or pack_glb.DROP)


report = {}
core = [body] + [a["obj"] for a in assets.values() if a["kind"] in ("eyes", "brows", "lashes", "mouth")]
report["body.glb"] = dict(bytes=export(core, "body.glb", True), tris={o.name: tris(o) for o in core})
for n, a in assets.items():
    if a["kind"] in ("hair", "outfit", "shoes", "under", "outer", "neck", "head", "face", "top", "lower") and n not in TWINS:
        report[n + ".glb"] = dict(bytes=export([a["obj"]], n + ".glb", drop=0.0012 if a["kind"] == "hair" else None),
                                  tris={n: tris(a["obj"])})

yup = lambda v: [round(v.x, 5), round(v.z, 5), round(-v.y, 5)]
bone_deltas = {}
for name, d in deltas.items():
    bd = {b: yup(v) for b, v in d["bones"].items() if b in rig.data.bones and v.length >= EPS}
    if bd:
        bone_deltas[name] = bd

LABELS = {
    "short02": "Crop", "short04": "Buzz", "short01": "Short", "short03": "Side sweep", "bob01": "Long bob", "braid01": "Braid", "bob02": "Bob", "ponytail01": "Ponytail", "long01": "Long", "afro01": "Afro",
    "female_casualsuit01": "Tee & shorts", "female_sportsuit01": "Sport", "female_elegantsuit01": "Dress",
    "male_casualsuit02": "Shirt & jeans", "male_worksuit01": "Workwear", "male_elegantsuit01": "Suit",
    "shoes01": "Sneakers", "shoes03": "Boots", "shoes06": "Flats", "shoes02": "Flats II", "shoes04": "Sneakers II",
    "shoes05": "Flats III", "fedora01": "Fedora", "fedora_cocked": "Cocked fedora", "female_casualsuit02": "Top & jeans",
    "male_casualsuit01": "Hoodie", "male_casualsuit03": "Tee & jeans", "male_casualsuit04": "Polo & chinos",
    "male_casualsuit05": "Shirt & shorts", "male_casualsuit06": "Jumper", "outer_jacket": "Jacket", "outer_coat": "Long coat",
    "neck_scarf": "Knit scarf", "head_beanie": "Beanie", "face_shades": "Shades", "lower_skirt_mini": "Mini skirt",
    "lower_skirt_midi": "Midi skirt", "lower_shorts": "Shorts", "top_tee": "Tee",
}
items = []
for n, a in assets.items():
    if a["kind"] in ("hair", "outfit", "shoes", "under", "outer", "neck", "head", "face", "top", "lower"):
        tx = "tex/" + n + (".webp" if a["kind"] == "hair" else ".jpg")
        if a["kind"] == "under":
            tx = "tex/fabric_knit.jpg"
        if a["kind"] == "hair" and a["id"].startswith("hair_"):
            tx = "tex/hair_gen.webp"
        tx = {"outer_jacket": "tex/fabric_canvas.jpg", "outer_coat": "tex/fabric_wool.jpg", "neck_scarf": "tex/fabric_knit.jpg",
              "head_beanie": "tex/fabric_knit.jpg", "face_shades": "tex/shades.jpg", "lower_skirt_mini": "tex/fabric_canvas.jpg",
              "lower_skirt_midi": "tex/fabric_wool.jpg", "lower_shorts": "tex/fabric_canvas.jpg", "top_tee": "tex/fabric_knit.jpg"}.get(n, tx)
        items.append(dict(id=n, kind=a["kind"], label=LABELS.get(a["id"], GLABELS.get(a["id"], a["id"])), glb=TWINS.get(n, n) + ".glb",
                          tex=tx, sheer=n.startswith("gown_"), covers=a["kind"] == "outfit" and not n.startswith("gown_"),
                          hide=(1 << slots.index(n)) if n in slots else 0))
size = lambda fn: os.path.getsize(os.path.join(OUT, fn))
humans = dict(
    version=1,
    body="body.glb",
    skins=[dict(id="skin_light", tex="tex/skin_light.jpg"), dict(id="skin_medium", tex="tex/skin_medium.jpg"),
           dict(id="skin_dark", tex="tex/skin_dark.jpg")],
    body_sliders=[["gender", "female", "male"], ["age", None, "old"], ["muscle", "muscle_lo", "muscle_hi"],
                  ["weight", "weight_lo", "weight_hi"], ["height", "height_lo", "height_hi"],
                  ["proportions", None, "proportions"], ["bust", "bust_lo", "bust_hi"], ["firmness", "firm_lo", "firm_hi"]]
                 + [[s, s + "-", s + "+"] for s, _, _ in BODYX],
    face_sliders=[[s, s + "-", s + "+"] for s, _, _ in FACE],
    visemes=[v for v, _ in VISEMES],
    items=items,
    boneDeltas=bone_deltas,
    tris={k: sum(v["tris"].values()) for k, v in report.items()},
    bytes={k: v["bytes"] for k, v in report.items()},
)
with open(os.path.join(OUT, "humans.json"), "w") as f:
    json.dump(humans, f, separators=(",", ":"))
manifest = dict(
    version=1,
    macros=[n for n, _ in MACROS],
    face=[[s, list(e)] for s, _, e in FACE + BODYX],
    keys=keys_used,
    boneDeltas=bone_deltas,
    hideSlots=slots,
    droppedBones=dropped,
    bones=[b.name for b in rig.data.bones],
    report=report,
)
with open(os.path.join(OUT, "build_report.json"), "w") as f:
    json.dump(manifest, f, indent=1)
for k, v in report.items():
    log(k, v)
log("done in", round(time.time() - t0, 1), "s")
