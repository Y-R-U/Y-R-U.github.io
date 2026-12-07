# CC0 garments authored from the MPFB base body (underwear sets, gowns).
# Imported by build_humans.py; standalone preview:
#   blender -b --python tools/humans/garments.py -- <outdir>
import bpy, bmesh, os, sys, math
from mathutils import Vector

from bl_ext.blender_org.mpfb.services.clothesservice import ClothesService

ONLY = [x for x in os.environ.get("GONLY", "").split(",") if x]
ARM_BONES = ("upperarm", "lowerarm", "hand", "thumb", "index", "middle", "ring", "pinky")


def sstep(a, b, x):
    t = max(0.0, min(1.0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


class Body:
    """Mixed-shape coords, normals, bone weights and adjacency of the base body."""

    def __init__(self, body):
        self.obj = body
        me = body.data
        k = body.shape_key_add(name="_gmix", from_mix=True)
        self.co = [d.co.copy() for d in k.data]
        body.shape_key_remove(k)
        bm = bmesh.new()
        bm.from_mesh(me)
        bm.verts.ensure_lookup_table()
        for v, c in zip(bm.verts, self.co):
            v.co = c
        bm.normal_update()
        self.no = [v.normal.copy() for v in bm.verts]
        bm.free()
        names = {g.index: g.name for g in body.vertex_groups}
        gi = body.vertex_groups["body"].index
        self.inbody = [False] * len(me.vertices)
        self.w = [None] * len(me.vertices)
        for v in me.vertices:
            d = {}
            for e in v.groups:
                d[names[e.group]] = e.weight
            self.inbody[v.index] = d.get("body", 0) > 0.5
            self.w[v.index] = d
        self.nbr = [[] for _ in me.vertices]
        for e in me.edges:
            a, b = e.vertices
            self.nbr[a].append(b)
            self.nbr[b].append(a)
        self.polys = [tuple(p.vertices) for p in me.polygons]

    def armw(self, i):
        w = self.w[i]
        return sum(v for k, v in w.items() if k.startswith(ARM_BONES))

    def bonew(self, i, *pre):
        return sum(v for k, v in self.w[i].items() if k.startswith(pre))


def shell(B, f, off, name, group="body"):
    """Body faces with any vertex f>0; outside verts snapped to the f=0 line; offset along normals."""
    n = len(B.co)
    val = [f(B.co[i], i) if B.inbody[i] else -1.0 for i in range(n)]
    faces = [p for p in B.polys if all(B.inbody[i] for i in p) and any(val[i] > 0 for i in p)]
    used = sorted({i for p in faces for i in p})
    face_nb = {}
    for p in faces:
        for i in p:
            face_nb.setdefault(i, set()).update(p)
    pos, nor = {}, {}
    for i in used:
        if val[i] > 0:
            pos[i], nor[i] = B.co[i].copy(), B.no[i].copy()
            continue
        acc, nacc, c = Vector(), Vector(), 0
        cand = [j for j in B.nbr[i] if val[j] > 0 and j in face_nb[i]] or [j for j in face_nb[i] if val[j] > 0]
        for j in cand:
            t = val[j] / (val[j] - val[i])
            acc += B.co[j].lerp(B.co[i], t)
            nacc += B.no[j].lerp(B.no[i], t)
            c += 1
        pos[i], nor[i] = acc / c, (nacc / c).normalized()
    bm = bmesh.new()
    vmap = {}
    for i in used:
        o = off(pos[i], i) if callable(off) else off
        vmap[i] = bm.verts.new(pos[i] + nor[i] * o)
    for p in faces:
        try:
            bm.faces.new([vmap[i] for i in p])
        except ValueError:
            pass
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=0.0015)
    bm.edges.ensure_lookup_table()
    long = [e for e in bm.edges if e.calc_length() > 0.04]
    if long:
        bmesh.ops.delete(bm, geom=long, context='EDGES')
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
    bmesh.ops.dissolve_degenerate(bm, edges=bm.edges[:], dist=0.0005)
    return bm, val


def cyl_uv(bm, tile=0.12, yc=-0.02):
    uv = bm.loops.layers.uv.verify()
    for f in bm.faces:
        ths = [math.atan2(l.vert.co.x, -(l.vert.co.y - yc)) for l in f.loops]
        t0 = ths[0]
        for l, th in zip(f.loops, ths):
            while th - t0 > math.pi:
                th -= 2 * math.pi
            while th - t0 < -math.pi:
                th += 2 * math.pi
            l[uv].uv = (th * 0.16 / tile, l.vert.co.z / tile)


def to_object(bm, name, groups):
    """groups: callable(co) -> vgroup name. Quads/tris are triangulated (MPFB wants one face type)."""
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    bm.verts.ensure_lookup_table()
    gn = [groups(v.co) for v in bm.verts]
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    vg = {}
    for i, g in enumerate(gn):
        if g not in vg:
            vg[g] = o.vertex_groups.new(name=g)
        vg[g].add([i], 1.0, 'REPLACE')
    for p in me.polygons:
        p.use_smooth = True
    return o


def solidify(bm, t):
    """Thin rim so hems read as fabric, not paper."""
    bm.normal_update()
    geom = bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=t)
    return bm


# ---------- underwear regions (base body, front = -Y) ----------
CROTCH, WAIST = 0.776, 1.004


def f_briefs(rise=0.935, cut=0.9, back=0.0):
    """Leg opening rises from the crotch to `cut` at the hip; back covers more."""
    def f(p, i):
        ax = abs(p.x)
        top = rise - p.z
        side = sstep(0.0, 0.16, ax)
        back_k = sstep(-0.02, 0.06, p.y)
        leg_z = CROTCH - 0.02 + (cut - CROTCH) * side - (0.09 + back) * back_k * side
        return min(top, p.z - leg_z) if ax < 0.24 else -1
    return f


def f_boxers(rise=0.95, hem=0.66):
    def f(p, i):
        return min(rise - p.z, p.z - hem) if abs(p.x) < 0.26 else -1
    return f


def f_bra(B, band=(1.105, 1.155), cup=1.0, strap=0.022, bikini=False):
    def f(p, i):
        ax = abs(p.x)
        excl = min(0.4 - B.armw(i), 0.35 - B.bonew(i, "neck", "head"))
        c = Vector((0.085 * (1 if p.x >= 0 else -1), -0.15, 1.2))
        r = (Vector((p.x, p.y * 0.6, p.z)) - Vector((c.x, c.y * 0.6, c.z))).length
        if bikini:
            cupf = min(0.075 - r, 1.25 - p.z - 1.1 * abs(ax - 0.085), -p.y - 0.06)
            bandf = min(p.z - 1.115, 1.135 - p.z)
            sx = 0.085 - (p.z - 1.25) * 0.5
            strapf = min(0.007 - abs(ax - sx), p.z - 1.2, -p.y + 0.02, 1.41 - p.z) if p.y < 0.02 else -1
            neck = min(0.007 - abs(p.z - (1.405 - ax * 0.25)), 0.06 - ax, p.y + 0.02)
            return min(max(cupf, bandf, strapf, neck), excl)
        cupf = 0.085 * cup - r
        bandf = min(p.z - band[0], band[1] - p.z)
        sx = 0.088 - 0.013 * sstep(-0.03, 0.03, p.y)
        strapf = min(strap / 2 - abs(ax - sx), p.z - 1.12)
        return min(max(cupf, bandf, strapf), excl)
    return f


def f_singlet(B, hem=0.88, scoop=1.32, back=1.37, strap=0.03):
    def f(p, i):
        ax = abs(p.x)
        zt = (back if p.y > 0.0 else scoop)
        zt = zt + (1.25 - zt) * sstep(0.1, 0.13, ax)
        strapf = min(strap - abs(ax - 0.088), 0.4 - B.bonew(i, "neck", "head"))
        return min(p.z - hem, max(zt - p.z, strapf), 0.4 - B.armw(i))
    return f


def build_underwear(B, outdir):
    """Each set is one mesh: (id, label, [(region fn, offset)], hide margin)."""
    sets = [
        ("under_bra_briefs", "Bra + briefs", [(f_bra(B), 0.004), (f_briefs(), 0.0035)]),
        ("under_bikini", "Bikini", [(f_bra(B, bikini=True), 0.004), (f_briefs(rise=0.9, cut=0.93, back=0.03), 0.0035)]),
        ("under_singlet_boxers", "Singlet + boxers", [(f_singlet(B), 0.008), (f_boxers(), 0.005)]),
        ("under_singlet_briefs", "Singlet + briefs", [(f_singlet(B), 0.008), (f_briefs(rise=0.95, cut=0.92), 0.0035)]),
        ("under_boxers", "Boxers", [(f_boxers(), 0.005)]),
        ("under_briefs", "Briefs", [(f_briefs(rise=0.95, cut=0.92), 0.0035)]),
    ]
    out = []
    for sid, label, parts in sets:
        if ONLY and sid not in ONLY:
            continue
        bm = bmesh.new()
        hide = set()
        for fn, off in parts:
            pbm, val = shell(B, fn, off, sid)
            tmp = bpy.data.meshes.new("_t")
            pbm.to_mesh(tmp)
            pbm.free()
            bm.from_mesh(tmp)
            bpy.data.meshes.remove(tmp)
            hide |= {i for i, v in enumerate(val) if v > 0.012}
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
        cyl_uv(bm, 0.05)
        o = to_object(bm, sid, lambda co: "body")
        out.append(write(B, o, outdir, sid, label, hide))
    return out


# ---------- gowns ----------
def hull2(pts):
    pts = sorted(set(pts))
    if len(pts) < 3:
        return pts
    cross = lambda o, a, b: (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
    lo, hi = [], []
    for p in pts:
        while len(lo) >= 2 and cross(lo[-2], lo[-1], p) <= 0:
            lo.pop()
        lo.append(p)
    for p in reversed(pts):
        while len(hi) >= 2 and cross(hi[-2], hi[-1], p) <= 0:
            hi.pop()
        hi.append(p)
    return lo[:-1] + hi[:-1]


YC = -0.02


def hull_radius(hull, th):
    """Distance from (0,YC) to the hull boundary along angle th (th=0 is front, -Y)."""
    d = (math.sin(th), -math.cos(th))
    best = 0.0
    n = len(hull)
    for k in range(n):
        ax, ay = hull[k][0], hull[k][1] - YC
        bx, by = hull[(k + 1) % n][0], hull[(k + 1) % n][1] - YC
        ex, ey = bx - ax, by - ay
        den = d[0] * ey - d[1] * ex
        if abs(den) < 1e-9:
            continue
        t = (ax * ey - ay * ex) / den
        u = (ax * d[1] - ay * d[0]) / den
        if t > 0 and -1e-6 <= u <= 1 + 1e-6:
            best = max(best, t)
    return best


class Envelope:
    """Convex-hull radius of the body (no arms) per height, with a 'hang' rule: cloth falls from the widest point."""

    def __init__(self, B, ztop, zbot, off, taper=0.25, nth=96, dz=0.01):
        self.nth, self.dz, self.ztop = nth, dz, ztop
        slabs = {}
        for i, c in enumerate(B.co):
            if not B.inbody[i] or B.armw(i) > 0.35 or c.z > ztop + dz or c.z < zbot - dz:
                continue
            slabs.setdefault(int(round((ztop - c.z) / dz)), []).append((round(c.x, 4), round(c.y, 4)))
        nz = int(round((ztop - zbot) / dz)) + 1
        self.R = []
        prev = None
        for k in range(nz):
            pts = slabs.get(k, []) + slabs.get(k - 1, []) + slabs.get(k + 1, [])
            h = hull2(pts) if len(pts) >= 3 else None
            row = []
            for t in range(nth):
                th = 2 * math.pi * t / nth - math.pi
                r = (hull_radius(h, th) if h else 0.0) + off
                if prev:
                    r = max(r, prev[t] - taper * dz)
                row.append(r)
            self.R.append(row)
            prev = row

    def r(self, z, th):
        k = max(0, min(len(self.R) - 1, int(round((self.ztop - z) / self.dz))))
        t = int(round((th + math.pi) / (2 * math.pi) * self.nth)) % self.nth
        return self.R[k][t]


def f_gown(B, zj, sleeve, neck_front, neck_back, opening):
    sh = {s: Vector((0.168 * s, -0.015, 1.342)) for s in (1, -1)}
    el = {s: Vector((0.313 * s, -0.013, 1.167)) for s in (1, -1)}

    def f(p, i):
        s = 1 if p.x >= 0 else -1
        neckw = B.bonew(i, "neck", "head")
        zcut = neck_front + (neck_back - neck_front) * sstep(-0.06, 0.04, p.y)
        nf = min(zcut - p.z, 0.45 - neckw)
        a = B.armw(i)
        ax_ = el[s] - sh[s]
        t = (p - sh[s]).dot(ax_) / ax_.length_squared
        sf = sleeve - t if sleeve > 0 else 0.02 - t - 0.25 * max(0, 1.3 - p.z)
        m = sstep(0.25, 0.6, a)
        f0 = min(p.z - zj, nf)
        f0 = f0 * (1 - m) + min(f0 + 1, sf) * m if a > 0.25 else f0
        if sleeve <= 0:
            f0 = min(f0, 0.12 + 0.05 * sstep(1.2, 1.3, p.z) - abs(p.x) if p.z > 1.22 else f0)
        if opening == "back":
            f0 = min(f0, max(abs(p.x) - 0.014, -p.y * 4 - 0.01))
        elif opening == "front":
            f0 = min(f0, max(abs(p.x) - 0.022, p.y * 4 + 0.03))
        if sleeve > 1:
            f0 = min(f0, 0.4 - B.bonew(i, "hand", "thumb", "index", "middle", "ring", "pinky"))
        return f0
    return f


def build_gown(B, outdir, gid, label, hem, sleeve, neck_front, neck_back, opening=None, off=0.014, flare=0.05, tile=0.16,
               zj=1.0, f=None):
    env = Envelope(B, 1.26, hem - 0.05, off)
    bm, val = shell(B, f or f_gown(B, zj, sleeve, neck_front, neck_back, opening), off, gid)
    for v in bm.verts:
        if v.co.z < 1.25:
            th = math.atan2(v.co.x, -(v.co.y - YC))
            rv = math.hypot(v.co.x, v.co.y - YC)
            re = env.r(v.co.z, th)
            k = sstep(1.25, 1.17, v.co.z)
            if re > rv and k > 0:
                s = (rv + (re - rv) * k) / max(rv, 1e-6)
                v.co.x *= s
                v.co.y = YC + (v.co.y - YC) * s
    for v in bm.verts:
        if v.is_boundary and abs(v.co.z - zj) < off * 0.6 and abs(v.co.x) < 0.24:
            v.co.z = zj
    ring = [v for v in bm.verts if abs(v.co.z - zj) < 0.004 and v.is_boundary and abs(v.co.x) < 0.24]
    if opening == "front":
        ring.sort(key=lambda v: (math.atan2(v.co.x, -(v.co.y - YC)) + 2 * math.pi) % (2 * math.pi))
    else:
        ring.sort(key=lambda v: math.atan2(v.co.x, -(v.co.y - YC)))
    closed = not opening
    rows = [ring]
    z = zj
    steps = max(2, int(round((zj - hem) / 0.03)))
    ths = [math.atan2(v.co.x, -(v.co.y - YC)) for v in ring]
    rad = [math.hypot(v.co.x, v.co.y - YC) for v in ring]
    for s in range(1, steps + 1):
        z = zj - (zj - hem) * s / steps
        row = []
        for k, th in enumerate(ths):
            r = max(env.r(z, th), rad[k] - 0.25 * (zj - hem) / steps) + flare * (s / steps) ** 2 * 0.3
            rad[k] = r
            row.append(bm.verts.new((r * math.sin(th), YC - r * math.cos(th), z)))
        rows.append(row)
    lofted = {tuple(round(c, 5) for c in v.co) for row in rows[1:] for v in row}
    for a, b in zip(rows, rows[1:]):
        n = len(a)
        for k in range(n if closed else n - 1):
            k2 = (k + 1) % n
            try:
                bm.faces.new([a[k], a[k2], b[k2], b[k]])
            except ValueError:
                pass
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    cyl_uv(bm, tile)
    # only the lofted skirt follows the skirt helper; sleeves hanging below zj keep arm weights
    o = to_object(bm, gid, lambda co: "helper-skirt" if tuple(round(c, 5) for c in co) in lofted else "body")
    return write(B, o, outdir, gid, label, set())


def build_gowns(B, outdir):
    return [g() for gid, g in [
        ("gown_ward", lambda: build_gown(B, outdir, "gown_ward", "Ward gown", hem=0.5, sleeve=0.32, neck_front=1.36, neck_back=1.40, opening="back")),
        ("gown_shift", lambda: build_gown(B, outdir, "gown_shift", "Pod shift", hem=0.68, sleeve=0, neck_front=1.33, neck_back=1.38, off=0.01)),
    ] if not ONLY or gid in ONLY]


def build_scarf(B, outdir):
    """Chunky knit loop round the neck with one tail down the front."""
    def f(p, i):
        return min(p.z - 1.36, 1.455 - p.z + 0.03 * sstep(-0.05, 0.05, p.y), 0.5 - B.armw(i), 0.6 - B.bonew(i, "head"))
    bm, _ = shell(B, f, 0.032, "scarf")
    for v in bm.verts:
        v.co.z += 0.008 * math.cos(math.atan2(v.co.x, -(v.co.y - YC)) * 5)
    edge = [v for v in bm.verts if v.is_boundary and v.co.z < 1.38 and v.co.y < -0.05 and 0.0 < v.co.x < 0.08]
    edge.sort(key=lambda v: v.co.x)
    if len(edge) >= 2:
        rows = [edge]
        for k in range(1, 9):
            rows.append([bm.verts.new(v.co + Vector((0.012 * k * 0.3, -0.012 - 0.004 * k, -0.035 * k))) for v in edge])
        for a, b in zip(rows, rows[1:]):
            for k in range(len(a) - 1):
                try:
                    bm.faces.new([a[k], a[k + 1], b[k + 1], b[k]])
                except ValueError:
                    pass
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    cyl_uv(bm, 0.05)
    return write(B, to_object(bm, "acc_scarf", lambda co: "body"), outdir, "neck_scarf", "Knit scarf", set())


def build_beanie(B, outdir):
    def f(p, i):
        return min(0.5 - B.bonew(i, "neck"), p.z - (1.612 - 0.1 * sstep(-0.04, 0.06, p.y))) if B.bonew(i, "head") > 0.5 else -1
    bm, _ = shell(B, f, 0.02, "beanie")
    for v in bm.verts:
        if v.co.z > 1.62:
            v.co.z += (v.co.z - 1.62) * 0.35
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    cyl_uv(bm, 0.04)
    return write(B, to_object(bm, "hat_beanie", lambda co: "body"), outdir, "head_beanie", "Beanie", set())


def build_glasses(B, outdir, gid="face_shades", label="Shades", r=(0.024, 0.018)):
    """Frame ring + dark lens per eye, bridge and temple arms. UV u<0.5 frame, u>0.5 lens."""
    def centroid(gn):
        gi = B.obj.vertex_groups[gn].index
        vs = [B.co[v.index] for v in B.obj.data.vertices if any(g.group == gi and g.weight > 0.5 for g in v.groups)]
        return sum(vs, Vector()) / len(vs)
    bm = bmesh.new()
    uv = bm.loops.layers.uv.verify()

    def tube(pts, rad, closed=False, sides=5):
        n = len(pts)
        rings = []
        for k, p in enumerate(pts):
            t = (pts[(k + 1) % n] - pts[k - 1]).normalized() if closed else (pts[min(k + 1, n - 1)] - pts[max(k - 1, 0)]).normalized()
            a = t.cross(Vector((0, 0, 1)) if abs(t.z) < 0.9 else Vector((1, 0, 0))).normalized()
            b = t.cross(a)
            rings.append([bm.verts.new(p + (a * math.cos(6.283 * s / sides) + b * math.sin(6.283 * s / sides)) * rad) for s in range(sides)])
        for k in range(n if closed else n - 1):
            for s in range(sides):
                f = bm.faces.new([rings[k][s], rings[k][(s + 1) % sides], rings[(k + 1) % n][(s + 1) % sides], rings[(k + 1) % n][s]])
                for l in f.loops:
                    l[uv].uv = (0.2, 0.5)
    for side in "lr":
        c = centroid(f"joint-{side}-eye")
        c = Vector((c.x, c.y - 0.03, c.z + 0.002))
        ring = [c + Vector((math.cos(a) * r[0], -0.006 * math.cos(a) ** 2 * (1 if c.x * math.cos(a) > 0 else -0.3), math.sin(a) * r[1]))
                for a in [6.283 * k / 16 for k in range(16)]]
        tube(ring, 0.0022, True)
        cv = bm.verts.new(c)
        lv = [bm.verts.new(p) for p in ring]
        for k in range(16):
            f = bm.faces.new([cv, lv[k], lv[(k + 1) % 16]])
            for l in f.loops:
                l[uv].uv = (0.8, 0.5)
        sx = 1 if c.x > 0 else -1
        hinge = c + Vector((sx * r[0], 0.0, 0.004))
        ear = centroid(f"joint-{side}-eye") + Vector((sx * 0.045, 0.1, 0.0))
        tube([hinge, hinge + Vector((sx * 0.012, 0.01, 0)), ear, ear + Vector((0, 0.012, -0.02))], 0.0018)
    cl, cr = centroid("joint-l-eye"), centroid("joint-r-eye")
    m = (cl + cr) / 2 + Vector((0, -0.034, 0.008))
    tube([Vector((cr.x + 0.022 * (1 if cl.x < cr.x else -1) * -1, m.y, m.z)), m, Vector((cl.x - 0.022 * (1 if cl.x > cr.x else -1), m.y, m.z))], 0.002)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    return write(B, to_object(bm, gid, lambda co: "body"), outdir, gid, label, set())


def build_outer(B, outdir):
    return [g() for gid, g in [
        ("outer_jacket", lambda: build_gown(B, outdir, "outer_jacket", "Jacket", hem=0.9, sleeve=1.78, neck_front=1.4,
                                            neck_back=1.47, opening="front", off=0.026, flare=0.0, tile=0.08)),
        ("outer_coat", lambda: build_gown(B, outdir, "outer_coat", "Long coat", hem=0.42, sleeve=1.78, neck_front=1.4,
                                          neck_back=1.47, opening="front", off=0.03, flare=0.03, tile=0.08)),
        ("neck_scarf", lambda: build_scarf(B, outdir)),
        ("head_beanie", lambda: build_beanie(B, outdir)),
        ("face_shades", lambda: build_glasses(B, outdir)),
    ] if not ONLY or gid in ONLY]


def f_band(B, top, zj):
    return lambda p, i: min(top - p.z, p.z - zj, 0.3 - B.armw(i)) if abs(p.x) < 0.26 else -1


def build_separates(B, outdir):
    """Liver tops/bottoms worn over underwear: skirts and a tee lofted like the gowns, shorts as a loose shell."""
    def shorts():
        bm, _ = shell(B, f_boxers(rise=1.02, hem=0.6), 0.016, "lower_shorts")
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
        cyl_uv(bm, 0.08)
        return write(B, to_object(bm, "lower_shorts", lambda co: "body"), outdir, "lower_shorts", "Shorts", set())
    return [g() for gid, g in [
        ("lower_skirt_mini", lambda: build_gown(B, outdir, "lower_skirt_mini", "Mini skirt", hem=0.66, sleeve=0, neck_front=0,
                                                neck_back=0, off=0.014, flare=0.05, tile=0.08, zj=0.97, f=f_band(B, 1.03, 0.97))),
        ("lower_skirt_midi", lambda: build_gown(B, outdir, "lower_skirt_midi", "Midi skirt", hem=0.42, sleeve=0, neck_front=0,
                                                neck_back=0, off=0.014, flare=0.035, tile=0.08, zj=0.97, f=f_band(B, 1.03, 0.97))),
        ("lower_shorts", shorts),
        ("top_tee", lambda: build_gown(B, outdir, "top_tee", "Tee", hem=0.9, sleeve=0.3, neck_front=1.37, neck_back=1.42,
                                       off=0.011, flare=0.0, tile=0.06)),
    ] if not ONLY or gid in ONLY]


def write(B, o, outdir, gid, label, hide):
    d = os.path.join(outdir, gid)
    os.makedirs(d, exist_ok=True)
    mh = ClothesService.create_mhclo_from_clothes_matching(
        B.obj, o, properties_dict=dict(name=gid, author="HEIRFRAME", license="CC0", description=label))
    mh.delverts = sorted(hide)
    mh.delete = bool(hide)
    path = os.path.join(d, gid + ".mhclo")
    mh.write_mhclo(path, also_export_obj=True, reference_scale=ClothesService.get_reference_scale(B.obj))
    bpy.data.objects.remove(o)
    return dict(id=gid, label=label, mhclo=path, tris=None)


def build_all(body, outdir):
    B = Body(body)
    return build_underwear(B, outdir) + build_gowns(B, outdir) + build_outer(B, outdir) + build_separates(B, outdir)


if __name__ == "__main__":
    from bl_ext.blender_org.mpfb.services.humanservice import HumanService
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    out = args[0] if args else "/tmp/garments"
    for ob in list(bpy.data.objects):
        bpy.data.objects.remove(ob)
    body = HumanService.create_human(macro_detail_dict=dict(gender=0.5, age=0.5, muscle=0.5, weight=0.5, proportions=0.5,
                                                            height=0.5, cupsize=0.5, firmness=0.5,
                                                            race={"asian": 0.33, "caucasian": 0.33, "african": 0.33}))
    HumanService.add_builtin_rig(body, "game_engine")
    print("[garments]", build_all(body, out))
