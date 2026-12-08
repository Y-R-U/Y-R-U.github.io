# CC0 procedural hair: strand cards grown from the MPFB scalp with head/body collision, plus an opaque scalp cap.
# All styles share one greyscale+alpha atlas (tex/hair_gen.webp, made by textures.py):
#   columns 0..3 (u 0-1, v 0-0.75): straight, wavy, coily, dread/braid strands; band v 0.75-1: dense cap tile.
import bpy, bmesh, os, math, random
from mathutils import Vector
from mathutils.bvhtree import BVHTree

sys_path = os.path.dirname(os.path.abspath(__file__))
import sys as _s
if sys_path not in _s.path:
    _s.path.insert(0, sys_path)
import garments
from garments import Body, sstep

ONLY = [x for x in os.environ.get("HONLY", "").split(",") if x]
CAP_V = (0.02, 0.23)
FADE_V, FADE = (1 - 385.5 / 512, 1 - 393 / 512), 0.016  # atlas rows 385-393: alpha 0 -> 1


class Head:
    def __init__(self, B):
        self.B = B
        keep = [i for i in range(len(B.co)) if B.inbody[i]]
        polys = [p for p in B.polys if all(B.inbody[i] for i in p)]
        self.bvh = BVHTree.FromPolygons(B.co, polys)
        gi = B.obj.vertex_groups["scalp"].index
        sc = set(v.index for v in B.obj.data.vertices if any(g.group == gi and g.weight > 0.5 for g in v.groups))
        self.scalp = sc
        self.c = Vector((0.0, -0.035, 1.565))
        tris = []
        for p in polys:
            if sum(1 for i in p if i in sc) >= len(p) - 1:
                for k in range(1, len(p) - 1):
                    tris.append((p[0], p[k], p[k + 1]))
        self.tris = tris
        self.area = [((B.co[b] - B.co[a]).cross(B.co[c] - B.co[a])).length / 2 for a, b, c in tris]

    def sample(self, rnd, n, region=None):
        """Area-weighted roots on the scalp: (pos, normal)."""
        cum, s = [], 0.0
        for a in self.area:
            s += a
            cum.append(s)
        out, tries = [], 0
        import bisect
        while len(out) < n and tries < n * 30:
            tries += 1
            k = bisect.bisect(cum, rnd.random() * s)
            a, b, c = self.tris[min(k, len(self.tris) - 1)]
            u, v = rnd.random(), rnd.random()
            if u + v > 1:
                u, v = 1 - u, 1 - v
            B = self.B
            p = B.co[a] + (B.co[b] - B.co[a]) * u + (B.co[c] - B.co[a]) * v
            nn = (B.no[a] + (B.no[b] - B.no[a]) * u + (B.no[c] - B.no[a]) * v).normalized()
            if region and not region(p):
                continue
            out.append((p, nn))
        return out

    def push(self, p, margin):
        loc, nor, _, d = self.bvh.find_nearest(p)
        if loc is None:
            return p
        if (p - loc).dot(nor) < margin:
            return loc + nor * margin
        return p


def grow(H, root, nrm, rnd, L, seg, start, gravity, margin=0.006, stiff=0.0, noise=0.05, wave=(0, 0), curl=(0, 0),
         lift=0.0, comb=None):
    """Return strand points. start = initial direction (world), blended with the scalp normal by `lift`."""
    p = root + nrm * 0.002
    d = (start.normalized() * (1 - lift) + nrm * lift).normalized()
    pts = [p.copy()]
    ds = L / seg
    for k in range(seg):
        t = (k + 1) / seg
        g = Vector((0, 0, -1)) * gravity * (0.3 + 0.7 * t ** (1 + stiff * 3))
        if comb:
            g += comb(p, t)
        d = (d + g * 0.5 + Vector((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-1, 1))) * noise).normalized()
        p = H.push(p + d * ds, margin + 0.004 * t)
        pts.append(p.copy())
    if wave[0] or curl[0]:
        out = [pts[0]]
        ph = rnd.random() * 6.28
        for k in range(1, len(pts)):
            t = k / seg
            tan = (pts[k] - pts[k - 1]).normalized()
            side = tan.cross((pts[k] - H.c).normalized()).normalized()
            up = side.cross(tan).normalized()
            off = Vector()
            if wave[0]:
                off += side * wave[0] * math.sin(t * L * wave[1] + ph) * min(1, t * 3)
            if curl[0]:
                a = t * L * curl[1] + ph
                off += (side * math.cos(a) + up * math.sin(a)) * curl[0] * min(1, t * 4)
            out.append(H.push(pts[k] + off, margin))
        pts = out
    return pts


def card(bm, uv, H, pts, w0, w1, col, rnd, taper=True):
    """Ribbon along pts, flat against the head. col = atlas column 0..3."""
    u0 = col * 0.25 + rnd.uniform(0.0, 0.25 - 0.25 * min(1, w0 / 0.03) * 0.9)
    uw = 0.25 * min(1, w0 / 0.03) * 0.9
    n = len(pts)
    rows = []
    for k, p in enumerate(pts):
        tan = (pts[min(k + 1, n - 1)] - pts[max(k - 1, 0)]).normalized()
        side = tan.cross((p - H.c).normalized())
        if side.length < 1e-4:
            side = Vector((1, 0, 0))
        side.normalize()
        t = k / (n - 1)
        w = w0 + (w1 - w0) * t
        rows.append((bm.verts.new(p - side * w / 2), bm.verts.new(p + side * w / 2), t))
    for k in range(n - 1):
        a, b, _ = rows[k]
        c, d, _ = rows[k + 1]
        f = bm.faces.new([a, b, d, c])
        for l in f.loops:
            t = next(r[2] for r in rows if l.vert in r[:2])
            right = any(l.vert is r[1] for r in rows)
            l[uv].uv = (u0 + (uw if right else 0), 1 - t * 0.75)


def tube(bm, uv, H, pts, r0, rnd, sides=5):
    """Dread/braid: textured tube (atlas column 3)."""
    n = len(pts)
    rings = []
    for k, p in enumerate(pts):
        tan = (pts[min(k + 1, n - 1)] - pts[max(k - 1, 0)]).normalized()
        a = tan.cross(Vector((0, 0, 1)) if abs(tan.z) < 0.9 else Vector((1, 0, 0))).normalized()
        b = tan.cross(a).normalized()
        r = r0 * (1 - 0.35 * (k / (n - 1)) ** 3)
        rings.append([bm.verts.new(p + (a * math.cos(2 * math.pi * s / sides) + b * math.sin(2 * math.pi * s / sides)) * r)
                      for s in range(sides)])
    for k in range(n - 1):
        for s in range(sides):
            s2 = (s + 1) % sides
            f = bm.faces.new([rings[k][s], rings[k][s2], rings[k + 1][s2], rings[k + 1][s]])
            for l, (kk, ss) in zip(f.loops, [(k, s), (k, s + 1), (k + 1, s + 1), (k + 1, s)]):
                l[uv].uv = (0.75 + 0.25 * ss / sides, 1 - kk / (n - 1) * 0.75)


def cap(bm, uv, H, region, off=0.0025):
    """Opaque hair-coloured cap over the scalp region (stops bald gaps between cards)."""
    B = H.B
    def f(p, i):
        return region(p) if i in H.scalp or B.bonew(i, "head") > 0.9 else -1
    cb, _ = garments.shell(B, f, off, "cap")
    tmp = bpy.data.meshes.new("_c")
    cb.to_mesh(tmp)
    cb.free()
    start = len(bm.verts)
    bm.from_mesh(tmp)
    bpy.data.meshes.remove(tmp)
    uvl = bm.loops.layers.uv.verify()
    # distance from the cap's own edge (edge-walk): the last FADE metres use the atlas fade strip so the hairline
    # thins out instead of ending on a hard line
    bm.verts.ensure_lookup_table()
    cv = bm.verts[start:]
    dist = {v: (0.0 if v.is_boundary else 1.0) for v in cv}
    front = [v for v in cv if v.is_boundary]
    while front:
        nxt = []
        for v in front:
            for e in v.link_edges:
                o = e.other_vert(v)
                d = dist[v] + e.calc_length()
                if o in dist and d < dist[o] - 1e-6:
                    dist[o] = d
                    nxt.append(o)
        front = nxt
    for fa in bm.faces:
        if fa.verts[0] in dist:
            for l in fa.loops:
                c = l.vert.co
                u = (math.atan2(c.x, -(c.y - H.c.y)) / 6.283 * 3) % 1.0
                d = dist[l.vert]
                v = FADE_V[0] + (FADE_V[1] - FADE_V[0]) * d / FADE if d < FADE else CAP_V[0] + (CAP_V[1] - CAP_V[0]) * ((c.z * 6) % 1.0)
                l[uvl].uv = (u, v)


# hairline regions (>0 inside), head-local
def hairline(front=1.615, side=1.55, nape=1.47, temple=0.0):
    def f(p):
        y = p.y
        fz = front + (nape - front) * sstep(-0.1, 0.05, y)
        fz = fz - (front - side) * sstep(0.04, 0.075, abs(p.x)) * (1 - sstep(-0.02, 0.04, y)) - temple
        return p.z - fz
    return f


def sweep(H, r, up=0.5, back=0.3):
    """Direction that falls away from the face: radial, front roots swept back/sideways."""
    v = r - H.c
    v.z = 0
    if v.y < 0:
        v.y = -v.y * back + 0.02
        v.x *= 1.8
    return v.normalized() + Vector((0, 0, up))


def style_defs():
    D = Vector
    return {
        "mohawk": dict(label="Mohawk", n=130, cap=lambda p: min(0.03 - abs(p.x), hairline()(p)), region=lambda p: abs(p.x) < 0.026,
                       strand=lambda H, r, nn, rnd: grow(H, r, nn, rnd, rnd.uniform(0.09, 0.15), 6,
                                                         D((0, (r.y - H.c.y) * 2.5, 1)), -0.15, stiff=1, noise=0.03, lift=0.4),
                       w=(0.03, 0.006), col=0, shave=True),
        "wavy": dict(label="Wavy", n=190, cap=hairline(), region=None,
                     strand=lambda H, r, nn, rnd: grow(H, r, nn, rnd, rnd.uniform(0.3, 0.4), 8, sweep(H, r), 1.1,
                                                       noise=0.03, wave=(0.012, 22), lift=0.1),
                     w=(0.05, 0.034), col=1),
        "curly": dict(label="Curly", n=220, cap=hairline(), region=None,
                      strand=lambda H, r, nn, rnd: grow(H, r, nn, rnd, rnd.uniform(0.14, 0.22), 8, sweep(H, r, 0.8), 0.5,
                                                        margin=0.02, noise=0.08, curl=(0.014, 60), lift=0.4),
                      w=(0.042, 0.036), col=2),
        "pixie": dict(label="Pixie", n=200, cap=hairline(front=1.625), region=None,
                      strand=lambda H, r, nn, rnd: grow(H, r, nn, rnd, rnd.uniform(0.05, 0.085), 5,
                                                        D((0.6 if r.x < 0.02 else 0.3, -0.5 if r.y < -0.06 else 0.4, -0.2)), 0.3,
                                                        noise=0.08, lift=0.15),
                      w=(0.034, 0.02), col=0),
        "messy": dict(label="Messy", n=210, cap=hairline(), region=None,
                      strand=lambda H, r, nn, rnd: grow(H, r, nn, rnd, rnd.uniform(0.1, 0.22), 6,
                                                        sweep(H, r, 0.2) + D((rnd.uniform(-0.6, 0.6), rnd.uniform(-0.4, 0.6), rnd.uniform(-0.3, 0.5))), 0.7,
                                                        noise=0.2, lift=0.15),
                      w=(0.04, 0.026), col=1),
        "bun": dict(label="Bun", n=170, cap=hairline(), region=None, bun=D((0.0, 0.085, 1.6)),
                    strand=None, w=(0.036, 0.03), col=0),
        "dreads": dict(label="Dreads", n=62, cap=hairline(), region=None,
                       strand=lambda H, r, nn, rnd: grow(H, r, nn, rnd, rnd.uniform(0.26, 0.38), 7, sweep(H, r, 0.3, 0.6), 1.3,
                                                         margin=0.012, noise=0.04, lift=0.2),
                       tube=0.0085, col=3),
        "undercut": dict(label="Undercut", n=150, cap=hairline(side=1.62, nape=1.6, front=1.615), region=lambda p: p.z > 1.6,
                         strand=lambda H, r, nn, rnd: grow(H, r, nn, rnd, rnd.uniform(0.1, 0.16), 7,
                                                           D((0.8 if r.x > -0.01 else 0.3, 0.2, 0.2)), 0.35, noise=0.03, lift=0.3),
                         w=(0.04, 0.028), col=0),
    }


def build_style(H, sid, S, outdir):
    rnd = random.Random(hash(sid) & 0xffff)
    bm = bmesh.new()
    uv = bm.loops.layers.uv.verify()
    cap(bm, uv, H, S["cap"])
    uv = bm.loops.layers.uv.verify()
    for r, nn in H.sample(rnd, S["n"], S.get("region")):
        if S.get("bun"):
            bc = S["bun"]
            tgt = (bc - r)
            pts = grow(H, r, nn, rnd, max(0.02, tgt.length), 4, tgt, 0.0, noise=0.01, lift=0.0)
            card(bm, uv, H, pts, *S["w"], S["col"], rnd)
            continue
        pts = S["strand"](H, r, nn, rnd)
        if S.get("tube"):
            tube(bm, uv, H, pts, S["tube"], rnd)
        else:
            card(bm, uv, H, pts, *S["w"], S["col"], rnd)
    if S.get("bun"):
        bc = S["bun"]
        for k in range(40):
            a = rnd.random() * 6.283
            ax = Vector((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-1, 1))).normalized()
            b1 = ax.cross(Vector((0, 0, 1))).normalized()
            b2 = ax.cross(b1)
            rr = rnd.uniform(0.028, 0.04)
            pts = [bc + (b1 * math.cos(a + t * 0.5) + b2 * math.sin(a + t * 0.5)) * rr for t in range(7)]
            card(bm, uv, H, pts, 0.026, 0.02, 0, rnd)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    o = garments.to_object(bm, "hair_" + sid, lambda co: "helper-hair")
    return garments.write(H.B, o, outdir, "hair_" + sid, S["label"], set())


def build_all(body, outdir, B=None):
    B = B or Body(body)
    H = Head(B)
    out = []
    for sid, S in style_defs().items():
        if ONLY and sid not in ONLY:
            continue
        out.append(build_style(H, sid, S, outdir))
    return out


if __name__ == "__main__":
    import sys
    from bl_ext.blender_org.mpfb.services.humanservice import HumanService
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    out = args[0] if args else "/tmp/hairgen"
    for ob in list(bpy.data.objects):
        bpy.data.objects.remove(ob)
    body = HumanService.create_human(macro_detail_dict=dict(gender=0.5, age=0.5, muscle=0.5, weight=0.5, proportions=0.5,
                                                            height=0.5, cupsize=0.5, firmness=0.5,
                                                            race={"asian": 0.33, "caucasian": 0.33, "african": 0.33}))
    HumanService.add_builtin_rig(body, "game_engine")
    print("[hairgen]", build_all(body, out))
