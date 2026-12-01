import * as THREE from 'three';
import { GeoWriter, mulberry, C, mul, mix } from './geo.js';
import { fountainWater } from './city.js';

// Reef world (D23): the city map dressed as a sea floor. Every building footprint becomes a rock shelf (top at the
// cut-away height, 4.45 m) with coral on it; everything above 4.45 m sinks under the lid exactly like a city roof.
// Same return shape as buildCity. win tags: -6 cut-away lid, -9 sways from its root (kelp, fans, tentacles), -10 bobs (jellies).

const YT = 4.42;
let T, CORAL, ROCK, JELLY;
const pick = (rnd, a) => a[Math.floor(rnd() * a.length) % a.length];
const jit = (c, rnd, k = 0.14) => mul(c, 1 - k + rnd() * k * 2);

// emits a polygon facing away from `ref` (a point); both = also the back face in col2
export function face(G, pts, col, ref, emit = 0, col2 = null) {
  const a = pts[0], b = pts[1], c = pts[2];
  const nx = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]);
  const ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]);
  const nz = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  let mx = 0, my = 0, mz = 0;
  for (const p of pts) { mx += p[0]; my += p[1]; mz += p[2]; }
  mx /= pts.length; my /= pts.length; mz /= pts.length;
  const out = nx * (mx - ref[0]) + ny * (my - ref[1]) + nz * (mz - ref[2]) >= 0;
  const fwd = out ? pts : [...pts].reverse();
  G.poly(fwd, col, emit);
  if (col2) G.poly([...fwd].reverse(), col2, emit);
}

export function limb(G, a, b, r0, r1, n, col) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const L = Math.hypot(d[0], d[1], d[2]) || 1;
  const ax = d.map((v) => v / L);
  const ref = Math.abs(ax[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  let u = [ax[1] * ref[2] - ax[2] * ref[1], ax[2] * ref[0] - ax[0] * ref[2], ax[0] * ref[1] - ax[1] * ref[0]];
  const ul = Math.hypot(...u); u = u.map((v) => v / ul);
  const v = [ax[1] * u[2] - ax[2] * u[1], ax[2] * u[0] - ax[0] * u[2], ax[0] * u[1] - ax[1] * u[0]];
  const P = (c, r, t) => [c[0] + (u[0] * Math.cos(t) + v[0] * Math.sin(t)) * r, c[1] + (u[1] * Math.cos(t) + v[1] * Math.sin(t)) * r, c[2] + (u[2] * Math.cos(t) + v[2] * Math.sin(t)) * r];
  for (let k = 0; k < n; k++) {
    const t0 = k / n * Math.PI * 2, t1 = (k + 1) / n * Math.PI * 2;
    G.quad(P(a, r0, t0), P(a, r0, t1), P(b, r1, t1), P(b, r1, t0), col);
  }
}

// Rounded, eroded outline of a rectangular footprint: corner radii rr[k] (corners: 0 = +x+z, 1 = -x+z, 2 = -x-z, 3 = +x-z),
// each point with its outward normal, an exterior weight (0 on a side shared with a neighbour) and a coherent bay depth.
export function outline(rnd, cx, cz, hw, hd, rr, ext, bay, sp) {
  const pts = [], ex = (s) => (ext ? (ext[s] ? 1 : 0) : 1);
  const C4 = [[1, 1, 0, 'e', 's'], [-1, 1, 0.5, 's', 'w'], [-1, -1, 1, 'w', 'n'], [1, -1, 1.5, 'n', 'e']];
  for (let k = 0; k < 4; k++) {
    const [sx, sz, a0, s0, s1] = C4[k], r = rr[k], ox = cx + sx * (hw - r), oz = cz + sz * (hd - r);
    const na = Math.max(1, Math.round(r * Math.PI / 2 / sp));
    const ec = Math.max(ex(s0), ex(s1));
    for (let i = 0; i < na; i++) {
      const a = (a0 + 0.5 * i / na) * Math.PI;
      pts.push({ x: ox + Math.cos(a) * r, z: oz + Math.sin(a) * r, nx: Math.cos(a), nz: Math.sin(a), e: ec });
    }
    const n = C4[(k + 1) % 4], r1 = rr[(k + 1) % 4];
    const x0 = ox + Math.cos((a0 + 0.5) * Math.PI) * r, z0 = oz + Math.sin((a0 + 0.5) * Math.PI) * r;
    const x1 = cx + n[0] * (hw - r1) + Math.cos(n[2] * Math.PI) * r1, z1 = cz + n[1] * (hd - r1) + Math.sin(n[2] * Math.PI) * r1;
    const L = Math.hypot(x1 - x0, z1 - z0), m = Math.max(1, Math.round(L / sp));
    const nx = Math.round(Math.cos((a0 + 0.5) * Math.PI)), nz = Math.round(Math.sin((a0 + 0.5) * Math.PI));
    for (let i = 0; i < m; i++) pts.push({ x: x0 + (x1 - x0) * i / m, z: z0 + (z1 - z0) * i / m, nx, nz, e: ex(s1) });
  }
  let s = 0;
  for (let i = 0; i < pts.length; i++) { const q = pts[(i + 1) % pts.length]; pts[i].s = s; s += Math.hypot(q.x - pts[i].x, q.z - pts[i].z); }
  // closed-loop sines (whole cycles round the perimeter) so the bays have no seam
  const f = (len) => Math.max(1, Math.round(s / len)) * Math.PI * 2 / s;
  const f1 = f(13 + rnd() * 8), f2 = f(5 + rnd() * 3), f3 = f(9 + rnd() * 5), p1 = rnd() * 6.3, p2 = rnd() * 6.3, p3 = rnd() * 6.3;
  for (const p of pts) {
    const w = 0.5 + 0.5 * (Math.sin(p.s * f1 + p1) * 0.65 + Math.sin(p.s * f2 + p2) * 0.35);
    p.bay = w * w * bay * p.e;
    p.crest = Math.sin(p.s * f3 + p3) * 0.7 + Math.sin(p.s * f2 * 1.7 + p1) * 0.3;
  }
  return pts;
}

// signed distance to a rounded rectangle (uniform radius r)
export const rsd = (x, z, cx, cz, hw, hd, r) => {
  const qx = Math.abs(x - cx) - (hw - r), qz = Math.abs(z - cz) - (hd - r);
  return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - r;
};

// jagged rock mass on a footprint: rings of outline points pulled inward per level (with bays and bulges), flat-shaded,
// with a fan top. levels: { y, i0, i1 (inset range), b (bay share), ii (inset on shared sides), jy, cap, cr (crest height) }
export function rockMass(G, rnd, cx, cz, hw, hd, levels, cols, topCol, sh = {}) {
  const r0 = sh.rr ?? 0.3, rr = Array.isArray(r0) ? r0 : [r0, r0, r0, r0];
  const O = outline(rnd, cx, cz, hw, hd, rr, sh.ext || null, sh.bay || 0, sh.sp || 2.4);
  const lim = Math.min(hw, hd) * 0.85;
  const rings = levels.map((L) => O.map((p) => {
    const ins = Math.min(lim, p.e * (L.i0 + rnd() * (L.i1 - L.i0) + p.bay * (L.b ?? 1)) + (1 - p.e) * (L.ii ?? 0) * (0.7 + rnd() * 0.6));
    return [p.x - p.nx * ins, L.y + (rnd() - 0.5) * (L.jy || 0) + p.crest * (L.cr || 0), p.z - p.nz * ins];
  }));
  const n = O.length;
  for (let l = 0; l < rings.length - 1; l++) {
    const A = rings[l], B = rings[l + 1], col = cols[Math.min(l, cols.length - 1)];
    const ref = [cx, (levels[l].y + levels[l + 1].y) / 2, cz];
    for (let k = 0; k < n; k++) {
      const k1 = (k + 1) % n;
      face(G, [A[k], A[k1], B[k1]], jit(col, rnd), ref);
      face(G, [A[k], B[k1], B[k]], jit(col, rnd), ref);
    }
  }
  const top = rings[rings.length - 1], yc = levels[levels.length - 1].y + (levels[levels.length - 1].cap || 0);
  for (let k = 0; k < n; k++) face(G, [top[k], top[(k + 1) % n], [cx, yc, cz]], jit(topCol, rnd, 0.1), [cx, -100, cz]);
  return { O, rings };
}

function tube(G, x, z, y0, y1, r0, r1, n, col, inner) {
  for (let k = 0; k < n; k++) {
    const a = k / n * Math.PI * 2, b = (k + 1) / n * Math.PI * 2;
    const p = (an, y, r) => [x + Math.cos(an) * r, y, z + Math.sin(an) * r];
    G.quad(p(b, y0, r0), p(a, y0, r0), p(a, y1, r1), p(b, y1, r1), col);
    G.quad(p(a, y1 - 1.2, r1 * 0.86), p(b, y1 - 1.2, r1 * 0.86), p(b, y1, r1 * 0.9), p(a, y1, r1 * 0.9), inner);
  }
  const pts = [];
  for (let k = n - 1; k >= 0; k--) { const a = k / n * Math.PI * 2; pts.push([x + Math.cos(a) * r1 * 0.87, y1 - 1.1, z + Math.sin(a) * r1 * 0.87]); }
  G.poly(pts, mul(inner, 0.5));
}

function branch(G, D, a, dir, len, r, depth, col, tip) {
  const b = [a[0] + dir[0] * len, a[1] + dir[1] * len, a[2] + dir[2] * len];
  limb(depth >= 2 ? G : D, a, b, r, r * 0.72, 5, col);
  if (depth <= 0) { D.cyl(b[0], b[2], b[1], b[1] + r * 1.1, r * 0.72, r * 0.3, 5, tip); return; }
  for (const s of [-1, 1]) {
    const ang = s * (0.45 + 0.25 * Math.sin(a[0] * 3 + depth));
    const ca = Math.cos(ang), sa = Math.sin(ang);
    const nd = [dir[0] * ca - dir[1] * sa * 0.6 + s * 0.18, dir[1] * ca + 0.1, dir[2] * ca + dir[0] * sa * 0.6 - s * 0.12];
    const l = Math.hypot(...nd);
    branch(G, D, b, nd.map((v) => v / l), len * 0.72, r * 0.7, depth - 1, col, tip);
  }
}

function fan(G, x, y0, z, yaw, R, col, rnd) {
  G.win = -9;
  const rx = Math.cos(yaw), rz = Math.sin(yaw), n = 7;
  const base = [x, y0, z];
  const P = (a, k) => [x + rx * Math.cos(a) * R * k, y0 + Math.sin(a) * R * 1.15 * k, z + rz * Math.cos(a) * R * k];
  for (let i = 0; i < n; i++) {
    const a0 = 0.2 + (Math.PI - 0.4) * i / n, a1 = 0.2 + (Math.PI - 0.4) * (i + 1) / n;
    const c = i % 2 ? col : mul(col, 0.82);
    face(G, [base, P(a0, 1), P(a1, 1)], c, [x - rz, y0, z + rx], 0, mul(c, 0.9));
  }
  G.win = 0;
  void rnd;
}

// 20-triangle jittered lump (coral polyp clumps, pebbles)
const ICO = (() => {
  const g = new THREE.IcosahedronGeometry(1, 0), p = g.attributes.position, out = [];
  for (let i = 0; i < p.count; i++) out.push([p.getX(i), p.getY(i), p.getZ(i)]);
  g.dispose();
  return out;
})();
export function knob(G, rnd, x, y, z, r, col, sq = 0.7) {
  const j = new Map();
  const P = (v) => { const k = v.map((q) => q.toFixed(2)).join(); if (!j.has(k)) j.set(k, 0.82 + rnd() * 0.36); const m = j.get(k); return [x + v[0] * r * m, y + v[1] * r * m * sq, z + v[2] * r * m]; };
  const sh = (v) => mul(col, 0.62 + 0.5 * (v[1] * 0.5 + 0.5));
  for (let i = 0; i < ICO.length; i += 3) {
    const a = ICO[i], b = ICO[i + 1], c = ICO[i + 2];
    G.triN(P(a), P(b), P(c), a, b, c, sh(a), sh(b), sh(c));
  }
}
function tuft(G, rnd, x, y, z, r) {
  knob(G, rnd, x, y, z, r, jit(C(pick(rnd, T.coral)), rnd), 0.75);
}

function anemone(G, D, rnd, x, z, y0, R, col, tipCol) {
  G.cyl(x, z, y0, y0 + R * 0.55, R * 0.62, R * 0.55, 10, mul(col, 0.7), { topCol: mul(col, 0.5) });
  const m = Math.round(10 + R * 7);
  D.win = -9;
  for (let k = 0; k < m; k++) {
    const a = k / m * Math.PI * 2 + rnd() * 0.2, rr = R * (0.25 + 0.3 * rnd());
    const sx = x + Math.cos(a) * rr, sz = z + Math.sin(a) * rr, sy = y0 + R * 0.55;
    const out = 0.45 + rnd() * 0.5, L = R * (0.6 + rnd() * 0.5);
    const e = [sx + Math.cos(a) * L * out, sy + L * (1 - out * 0.4), sz + Math.sin(a) * L * out];
    limb(D, [sx, sy, sz], e, R * 0.075, R * 0.03, 4, k % 3 ? col : tipCol);
  }
  D.win = 0;
}

// ---------------- building footprint → reef formation ----------------
function formation(G, D, b, lod) {
  const rnd = mulberry(b.seed ^ 0x51f15e);
  const cx = b.x, cz = b.z, hw = b.w / 2, hd = b.d / 2;
  const rock = C(pick(rnd, T.rock)), rock2 = mix(rock, C(0x4a5a5a), 0.3), top = mix(rock, C(0x7a6a5a), 0.25);
  const sand = C(0xb8aa86), ext = b.ext || null;
  // corners on the block's outside are rounded hard; corners against a neighbour stay nearly square so a block reads as one mass
  const CS = [['e', 's'], ['s', 'w'], ['w', 'n'], ['n', 'e']], m = Math.min(hw, hd);
  const expo = (k) => (ext ? (ext[CS[k][0]] ? 1 : 0) + (ext[CS[k][1]] ? 1 : 0) : 2);
  const rr = [0, 1, 2, 3].map((k) => (expo(k) === 2 ? Math.min(m * (0.5 + rnd() * 0.3), 6) : expo(k) === 1 ? 0.6 + rnd() * 1.0 : 0.25));
  const bay = 0.8 + rnd() * 1.4;
  if (lod === 2) {
    const h = 2.5 + b.h * 0.3 * rnd();
    const S = rockMass(G, rnd, cx, cz, hw, hd, [{ y: 0, i0: 0, i1: 0.5, b: 0.6 }, { y: h * 0.6, i0: 1.0, i1: 2.2, jy: 1, cr: 0.6 }, { y: h, i0: 2.0, i1: 3.5, jy: 1.2, cr: 1.2, cap: 0.4 }], [rock2, rock], top, { rr: rr.map((r) => Math.max(r, m * 0.4)), bay: bay * 1.5, sp: 3.2 });
    const n = 2 + Math.floor(rnd() * 3);
    for (let k = 0; k < n; k++) knob(G, rnd, cx + (rnd() - 0.5) * hw, h - 0.2, cz + (rnd() - 0.5) * hd, 1 + rnd() * 1.4, mix(C(pick(rnd, T.coral)), rock, 0.45), 0.55);
    void S;
    return;
  }
  // the shelf: 0 → ~4.4 m; an undercut foot, a bulge at mid height, eroded bays and a broken crest
  const S = rockMass(G, rnd, cx, cz, hw, hd, [
    { y: 0, i0: 0.05, i1: 0.3, b: 0.55 },
    { y: 1.2, i0: 0.5, i1: 0.85, b: 0.85, jy: 0.3 },
    { y: 2.5, i0: 0.0, i1: 0.3, b: 0.95, ii: 0.1, jy: 0.4 },
    { y: 3.6, i0: 0.6, i1: 1.0, ii: 0.5, jy: 0.3, cr: 0.35 },
    { y: YT - 0.3, i0: 1.3, i1: 1.9, ii: 1.1, jy: 0.25, cr: 0.8, cap: 0.6 },
  ], [rock2, mix(rock2, rock, 0.5), rock, mix(rock, top, 0.35)], top, { rr, ext, bay, sp: 2.9 });
  const O = S.O, TR = S.rings[S.rings.length - 1], yc = YT + 0.3, nO = O.length;
  const rm = Math.max(...rr), mIn = 1.4 + bay * 0.8;
  const pin = (x, z, mm = mIn) => {
    for (let i = 0; i < 14 && rsd(x, z, cx, cz, hw, hd, rm) > -mm; i++) { x = cx + (x - cx) * 0.85; z = cz + (z - cz) * 0.85; }
    return [x, z];
  };
  // height of the shelf top under (x, z): from the centre out to the crest ring
  const ty = (x, z) => {
    const a = Math.atan2(z - cz, x - cx);
    let bi = 0, bd = 9;
    for (let k = 0; k < nO; k++) { let d = Math.abs(Math.atan2(TR[k][2] - cz, TR[k][0] - cx) - a); if (d > Math.PI) d = Math.PI * 2 - d; if (d < bd) { bd = d; bi = k; } }
    const q = TR[bi], t = Math.min(1, Math.hypot(x - cx, z - cz) / (Math.hypot(q[0] - cx, q[2] - cz) || 1));
    return yc + (q[1] - yc) * t;
  };
  const room = (x, z) => -rsd(x, z, cx, cz, hw, hd, rm);
  // a low scree apron round the outside walls: the only rock past the footprint, under ankle height
  for (let k = 0; k < nO; k++) {
    const p = O[k], q = O[(k + 1) % nO];
    if (p.e < 0.5 || q.e < 0.5) continue;
    const A = S.rings[0][k], B = S.rings[0][(k + 1) % nO];
    const wa = 0.7 + p.bay * 0.35 + (Math.sin(p.s * 1.3) * 0.5 + 0.5) * 0.6, wb = 0.7 + q.bay * 0.35 + (Math.sin(q.s * 1.3) * 0.5 + 0.5) * 0.6;
    const c = mix(rock2, sand, 0.5);
    face(G, [[A[0], 0.32, A[2]], [B[0], 0.32, B[2]], [q.x + q.nx * wb, 0.02, q.z + q.nz * wb], [p.x + p.nx * wa, 0.02, p.z + p.nz * wa]], jit(c, rnd, 0.1), [cx, -50, cz]);
  }
  // boulders on the foot and the crest, and piles filling the rounded corners (all inside the footprint)
  const nbo = Math.round((b.w + b.d) / 3.4);
  for (let k = 0; k < nbo; k++) {
    const i = Math.floor(rnd() * nO), p = O[i], R = 0.8 + rnd() * 1.1, onTop = rnd() < 0.4;
    if (onTop) { const t = TR[i]; knob(G, rnd, t[0] - p.nx * 0.5, t[1] - 0.15, t[2] - p.nz * 0.5, R * 0.8, jit(k % 3 ? rock : top, rnd), 0.65); continue; }
    const ins = R * 0.65 + p.bay * 0.5;
    knob(G, rnd, p.x - p.nx * ins, R * 0.3, p.z - p.nz * ins, R, jit(k % 3 ? rock : rock2, rnd), 0.9);
  }
  for (let k = 0; k < 4; k++) {
    if (rr[k] < 2) continue;
    const sx = [1, -1, -1, 1][k], sz = [1, 1, -1, -1][k], kx = cx + sx * hw, kz = cz + sz * hd;
    const np = 2 + Math.floor(rnd() * 2);
    for (let j = 0; j < np; j++) {
      const t = 0.3 + j * 0.18 + rnd() * 0.1, R = Math.min(1.5, rr[k] * 0.3) * (0.7 + rnd() * 0.5);
      const x = kx - sx * rr[k] * t - sx * R * 0.4, z = kz - sz * rr[k] * t - sz * R * 0.4;
      knob(G, rnd, x + (rnd() - 0.5) * 0.8, R * 0.2, z + (rnd() - 0.5) * 0.8, R, jit(j % 2 ? rock : rock2, rnd), 0.7);
    }
  }
  const tx = (u) => cx + (u - 0.5) * (b.w - 2.6), tz = (v) => cz + (v - 0.5) * (b.d - 2.6);
  const P2 = (u, v, mm) => pin(tx(u), tz(v), mm);
  const tw = b.w - 2.6, td = b.d - 2.6;
  const col = C(pick(rnd, T.coral)), col2 = C(pick(rnd, T.coral));
  const maxH = Math.max(3, b.h * 0.72 - YT);
  const r = rnd();
  const style = r < 0.22 ? 'brain' : r < 0.4 ? 'stag' : r < 0.56 ? 'tubes' : r < 0.76 ? 'pinnacle' : r < 0.9 ? 'table' : 'garden';
  const glow = (c) => { G.ne = D.ne = c; };
  if (style === 'brain') {
    const n = tw * td > 90 ? 2 : 1;
    for (let k = 0; k < n; k++) {
      const c = k ? col2 : col, bc = mix(c, C(0xc8b090), 0.35);
      const [x, z] = n > 1 ? (tw < td ? P2(0.5, k ? 0.72 : 0.28) : P2(k ? 0.72 : 0.28, 0.4 + rnd() * 0.2)) : P2(0.5, 0.4 + rnd() * 0.2);
      const R = Math.min(Math.min(tw, td) * (n > 1 ? 0.3 : 0.42) * (0.85 + rnd() * 0.25), room(x, z) - 0.3);
      if (R < 0.8) continue;
      G.dome(x, ty(x, z) - R * 0.3, z, R, 18, 5, bc, { ribs: mul(bc, 0.86), ry: Math.min(maxH, R * (0.55 + rnd() * 0.2)) });
    }
  } else if (style === 'stag') {
    const n = Math.min(16, Math.max(5, Math.round(tw * td / 7)));
    const tip = mix(col, C(0xffffff), 0.45);
    for (let k = 0; k < n; k++) {
      const [x, z] = P2(0.1 + rnd() * 0.8, 0.1 + rnd() * 0.8);
      const d = [(rnd() - 0.5) * 0.7, 1, (rnd() - 0.5) * 0.7], l = Math.hypot(...d);
      glow(-0.9);
      branch(G, D, [x, ty(x, z) - 0.2, z], d.map((v) => v / l), Math.min(maxH * 0.42, 1.6 + rnd() * 1.6), 0.34, 2, col, tip);
      glow(0);
    }
  } else if (style === 'tubes') {
    const n = 3 + Math.floor(rnd() * 5);
    for (let k = 0; k < n; k++) {
      const R = 0.55 + rnd() * 0.6, H = Math.min(maxH, 2 + rnd() * 4.2);
      const c = k % 3 === 2 ? col2 : col;
      const [x, z] = P2(0.15 + rnd() * 0.7, 0.15 + rnd() * 0.7);
      tube(G, x, z, ty(x, z) - 0.3, YT + H, R, R * 1.22, 8, c, mul(c, 0.45));
    }
  } else if (style === 'pinnacle') {
    let y = YT, w2 = tw / 2, d2 = td / 2, [px, pz] = pin(cx, cz);
    const tiers = 2 + (rnd() < 0.5 ? 1 : 0), H = Math.min(maxH, 4 + rnd() * 6);
    for (let k = 0; k < tiers && w2 > 1.2 && d2 > 1.2; k++) {
      const h = H / tiers;
      w2 *= 0.62 + rnd() * 0.15; d2 *= 0.62 + rnd() * 0.15;
      [px, pz] = pin(px + (rnd() - 0.5) * w2 * 0.6, pz + (rnd() - 0.5) * d2 * 0.6, Math.max(w2, d2) * 0.8);
      const mm = Math.min(w2, d2);
      rockMass(G, rnd, px, pz, w2, d2, [{ y: y - 0.4, i0: 0, i1: 0.2 }, { y: y + h * 0.55, i0: 0.1, i1: 0.5, jy: 0.4, cr: 0.3 }, { y: y + h, i0: 0.4, i1: 1.0, jy: 0.6, cr: 0.5, cap: 0.3 }], [jit(rock, rnd), jit(mix(rock, top, 0.3), rnd)], top, { rr: mm * (0.55 + rnd() * 0.35), bay: mm * 0.35, sp: 1.6 });
      y += h;
    }
    G.dome(px, y - 0.2, pz, Math.min(w2, d2) * 0.8, 10, 3, col, { ribs: mul(col, 0.78), ry: Math.min(w2, d2) * 0.55 });
  } else if (style === 'table') {
    const n = 2 + Math.floor(rnd() * 3);
    for (let k = 0; k < n; k++) {
      const [x, z] = P2(0.2 + rnd() * 0.6, 0.2 + rnd() * 0.6), yP = YT + Math.min(maxH, 0.8 + rnd() * 3.2);
      const R = Math.min(1.4 + rnd() * 1.8, room(x, z) - 0.3);
      if (R < 0.8) continue;
      const c = k % 2 ? col2 : col;
      G.cyl(x, z, ty(x, z) - 0.2, yP, 0.32, 0.26, 5, mul(c, 0.65));
      G.cyl(x, z, yP, yP + 0.28, R * 0.92, R, 10, mul(c, 0.8), { topCol: mix(c, C(0xffffff), 0.15) });
    }
  } else {
    const n = 4 + Math.floor(rnd() * 5);
    for (let k = 0; k < n; k++) { const [x, z] = P2(0.15 + rnd() * 0.7, 0.15 + rnd() * 0.7); G.blob(x, ty(x, z) + 0.4, z, 0.8 + rnd() * 0.8, jit(C(pick(rnd, T.coral)), rnd), rnd, 0.9, true); }
  }
  // coral on the crest, so the top line breaks against the sand from far out
  const nrim = 2 + Math.floor(rnd() * 3);
  for (let k = 0; k < nrim; k++) {
    const i = Math.floor(rnd() * nO), p = O[i], t = TR[i];
    if (p.e < 0.5) continue;
    const x = t[0] - p.nx * 0.6, z = t[2] - p.nz * 0.6, c = C(pick(rnd, T.coral)), q = rnd();
    if (q < 0.4) {
      glow(-0.8);
      for (let j = 0; j < 2; j++) { const d = [(rnd() - 0.5) * 0.8 + p.nx * 0.25, 1, (rnd() - 0.5) * 0.8 + p.nz * 0.25], l = Math.hypot(...d); branch(G, D, [x + (rnd() - 0.5), t[1] - 0.2, z + (rnd() - 0.5)], d.map((v) => v / l), 1.8 + rnd() * 1.4, 0.32, 1, c, mix(c, C(0xffffff), 0.45)); }
      glow(0);
    } else if (q < 0.7) {
      for (let j = 0; j < 3; j++) { const R = 0.4 + rnd() * 0.35; tube(G, x + (rnd() - 0.5) * 1.4, z + (rnd() - 0.5) * 1.4, t[1] - 0.3, t[1] + 1.2 + rnd() * 2.2, R, R * 1.2, 7, c, mul(c, 0.45)); }
    } else fan(G, x, t[1] - 0.15, z, Math.atan2(p.nx, -p.nz), 1.4 + rnd() * 1.0, c, rnd);
  }
  // detail: a carpet of polyp clumps over the shelf, a sea fan on its rim, rubble spilling onto the sand
  if (lod === 0) {
    const nt = Math.round(tw * td / 4.5);
    const c3 = [col, col2, C(pick(rnd, T.coral))];
    glow(-0.55);
    for (let k = 0; k < nt; k++) {
      const [x, z] = P2(rnd(), rnd(), 1.0 + bay * 0.6);
      knob(D, rnd, x, ty(x, z) - 0.1, z, 0.4 + rnd() * 0.5, mix(jit(c3[k % 3], rnd), C(0x9a8a7a), 0.25), 0.55);
    }
    glow(0);
    if (rnd() < 0.55) {
      const i = Math.floor(rnd() * nO), p = O[i], t = TR[i];
      fan(D, t[0] - p.nx * 0.4, t[1] - 0.1, t[2] - p.nz * 0.4, Math.atan2(p.nx, -p.nz), 1.3 + rnd() * 1.1, C(pick(rnd, T.coral)), rnd);
    }
    for (let k = 0; k < nO; k++) {
      const p = O[k];
      if (p.e < 0.5 || rnd() < 0.86) continue;
      const out = 0.1 + rnd() * 1.3, R = 0.2 + rnd() * 0.35;
      knob(D, rnd, p.x + p.nx * out + (rnd() - 0.5), 0.04, p.z + p.nz * out + (rnd() - 0.5), R, jit(rnd() < 0.5 ? rock : rock2, rnd), 0.5);
      if (rnd() < 0.35) tuft(D, rnd, p.x - p.nx * 0.2, 0.2, p.z - p.nz * 0.2, 0.4 + rnd() * 0.45);
    }
  }
  // cut-away lid: the shelf's outline at the 3.6 m ring, a sand-coloured rim and a rock flat
  G.win = -6;
  const L3 = S.rings[3], y = 4.5, rim = mix(rock, C(0xbcae88), 0.5), lid = mix(top, C(0xa89a7c), 0.3);
  for (let k = 0; k < nO; k++) {
    const k1 = (k + 1) % nO, a = O[k], c = O[k1];
    const o0 = [L3[k][0] + a.nx * 0.2, y, L3[k][2] + a.nz * 0.2], o1 = [L3[k1][0] + c.nx * 0.2, y, L3[k1][2] + c.nz * 0.2];
    const i0 = [L3[k][0] - a.nx * 0.5, y, L3[k][2] - a.nz * 0.5], i1 = [L3[k1][0] - c.nx * 0.5, y, L3[k1][2] - c.nz * 0.5];
    face(G, [o0, o1, i1, i0], rim, [cx, -50, cz]);
    face(G, [i0, i1, [cx, y, cz]], jit(lid, rnd, 0.06), [cx, -50, cz]);
  }
  G.win = 0;
}

// ---------------- props ----------------
function jelly(G, rnd, l, halos, up = 0) {
  const y = 5.2 + up + rnd() * 2.4, r = 0.55 + rnd() * 0.35, c = C(pick(rnd, T.jelly));
  G.win = -10;
  G.dome(l.x, y, l.z, r, 8, 2, c, { ry: r * 0.75 });
  G.cyl(l.x, l.z, y - 0.12, y, r * 1.02, r, 8, mul(c, 0.7), { top: false });
  for (let k = 0; k < 5; k++) {
    const a = k / 5 * Math.PI * 2 + rnd(), rr = r * 0.55, L = 1.2 + rnd() * 1.2;
    const sx = l.x + Math.cos(a) * rr, sz = l.z + Math.sin(a) * rr;
    const p = [[sx, y - 0.05, sz], [sx + Math.cos(a) * 0.1, y - L * 0.5, sz + Math.sin(a) * 0.1], [sx - Math.cos(a) * 0.05, y - L, sz - Math.sin(a) * 0.05]];
    for (let s = 0; s < 2; s++) {
      const a0 = p[s], a1 = p[s + 1], w = 0.06 * (1 - s * 0.4);
      face(G, [[a0[0] - w, a0[1], a0[2]], [a0[0] + w, a0[1], a0[2]], [a1[0] + w, a1[1], a1[2]], [a1[0] - w, a1[1], a1[2]]], mul(c, 0.9), [l.x, a0[1], l.z - 5], 1.2, mul(c, 0.9));
    }
  }
  G.win = 0;
  // the bell glows: re-emit its top faces brighter by a small inner cap
  G.win = -10;
  G.cyl(l.x, l.z, y + r * 0.15, y + r * 0.45, r * 0.6, r * 0.25, 8, mix(c, C(0xffffff), 0.5), { emit: 2.2 });
  G.win = 0;
  halos.push(l.x, y + r * 0.3, l.z, 1.5);
}

function lanternCoral(G, rnd, l, halos) {
  const n = 3 + Math.floor(rnd() * 3), stalk = C(0x5a6a40), bulb = C(0xd8ff8a);
  for (let k = 0; k < n; k++) {
    const a = k / n * Math.PI * 2 + rnd(), rr = 0.25 + rnd() * 0.35, h = 0.9 + rnd() * 1.4;
    const x = l.x + Math.cos(a) * rr, z = l.z + Math.sin(a) * rr;
    G.win = -9;
    limb(G, [l.x, 0, l.z], [x, h, z], 0.09, 0.06, 4, stalk);
    G.cyl(x, z, h, h + 0.45, 0.2, 0.26, 6, bulb, { emit: 2.6, topCol: mix(bulb, C(0xffffff), 0.4) });
    G.win = 0;
    if (k % 2 === 0) halos.push(x, h + 0.25, z, 1.5);
  }
  G.blob(l.x, 0.15, l.z, 0.55, C(pick(rnd, T.rock)), rnd, 0.5);
}

function kelp(G, rnd, x, z, s) {
  const n = 3 + Math.floor(rnd() * 3), c0 = C(0x4e6a22), c1 = C(0x8aa63a);
  G.win = -9;
  for (let k = 0; k < n; k++) {
    const a = rnd() * Math.PI * 2, rr = rnd() * 0.6, bx = x + Math.cos(a) * rr, bz = z + Math.sin(a) * rr;
    const H = (5 + rnd() * 4) * s, seg = 6, tw = rnd() * 6;
    let prev = null;
    for (let i = 0; i <= seg; i++) {
      const t = i / seg, y = H * t, ang = tw + t * 2.2, w = 0.42 * (1 - 0.55 * t) * (0.8 + 0.4 * Math.sin(i * 2.1 + k));
      const ox = Math.sin(t * 3 + k) * 0.35 * t;
      const p0 = [bx + ox - Math.cos(ang) * w, y, bz - Math.sin(ang) * w], p1 = [bx + ox + Math.cos(ang) * w, y, bz + Math.sin(ang) * w];
      if (prev) {
        const col = mix(c0, c1, t);
        face(G, [prev[0], prev[1], p1, p0], col, [bx + Math.sin(ang) * 3, y, bz - Math.cos(ang) * 3], 0, mul(col, 0.82));
      }
      prev = [p0, p1];
    }
  }
  G.win = 0;
}

function seagrass(G, rnd, x, z) {
  G.win = -9;
  const c = mix(C(0x5f8a2e), C(0x86a83c), rnd());
  for (let k = 0; k < 5; k++) {
    const a = rnd() * Math.PI * 2, h = 0.9 + rnd() * 0.9, bx = x + (rnd() - 0.5) * 0.8, bz = z + (rnd() - 0.5) * 0.8;
    const dx = Math.cos(a) * 0.09, dz = Math.sin(a) * 0.09;
    face(G, [[bx - dx, 0, bz - dz], [bx + dx, 0, bz + dz], [bx + Math.sin(a) * 0.2, h, bz - Math.cos(a) * 0.2]], c, [bx + Math.sin(a), 0.5, bz - Math.cos(a)], 0, mul(c, 0.85));
  }
  G.win = 0;
}

function starfish(G, rnd, x, z) {
  const c = C(pick(rnd, [0xff6a3a, 0xe8404a, 0xffb040, 0xb050d0])), r = 0.3 + rnd() * 0.2, a0 = rnd() * 6;
  const P = (k, rr) => [x + Math.cos(a0 + k * Math.PI / 5) * rr, 0.08, z + Math.sin(a0 + k * Math.PI / 5) * rr];
  const pts = [];
  for (let k = 0; k < 10; k++) pts.push(P(k, k % 2 ? r * 0.38 : r));
  for (let k = 0; k < 10; k++) face(G, [[x, 0.12, z], pts[k], pts[(k + 1) % 10]], k % 2 ? c : mul(c, 0.85), [x, -5, z]);
}

function clam(G, D, rnd, s, halos) {
  const { x, z } = s, R = s.r * 0.86, n = 16;
  G.cyl(x, z, 0, 0.35, R + 0.4, R + 0.2, 12, C(T.rock[0]), { topCol: C(0x7c7a66) });
  const shell = C(0x6c7cc8), mantle = C(0x3ad0c0), rib = mul(shell, 0.75);
  const bowl = (flip, open) => {
    const P = (u, v) => {
      const a = u / n * Math.PI * 2, wav = 1 + 0.07 * Math.sin(a * 8);
      let px = Math.cos(a) * R * wav * Math.sin(v * Math.PI / 2), pz = Math.sin(a) * R * 0.78 * wav * Math.sin(v * Math.PI / 2);
      let py = (1 - Math.cos(v * Math.PI / 2)) * 1.1 + 0.15 * Math.sin(a * 8) * v;
      if (flip) {
        py = 2.0 - py * 0.85;
        const hz = -R * 0.78, dy = py - 1.25, dz = pz - hz, c = Math.cos(open), sn = Math.sin(open);
        pz = hz + dz * c - dy * sn; py = 1.25 + dz * sn + dy * c;
      }
      return [x + px, py + 0.3, z + pz];
    };
    const ref = flip ? [x, -50, z + R * 2] : [x, 50, z];
    for (let u = 0; u < n; u++) for (let v = 0; v < 3; v++) {
      const q = [P(u, v / 3), P(u + 1, v / 3), P(u + 1, (v + 1) / 3), P(u, (v + 1) / 3)];
      const c = u % 2 ? shell : rib;
      face(G, q, flip ? c : mantle, ref, flip ? 0 : 0.35, flip ? mantle : c);
    }
  };
  bowl(false, 0); bowl(true, 1.05);
  D.blob(x, 1.0, z, 0.55, C(0xf6e8ff), rnd, 1, true);
  D.cyl(x, z, 0.9, 1.1, 0.4, 0.3, 8, C(0xffffff), { emit: 2.4 });
  halos.push(x, 1.2, z, 3.2);
}

function spire(G, D, rnd, s) {
  const { x, z } = s, rock = C(pick(rnd, T.rock)), top = mix(rock, C(0x5f7a48), 0.4);
  rockMass(G, rnd, x, z, 2.3, 2.3, [{ y: 0, i0: 0, i1: 0.2 }, { y: 4, i0: 0.5, i1: 0.9, jy: 0.6 }, { y: 8.5, i0: 1.2, i1: 1.6, jy: 0.8 }, { y: 11, i0: 1.7, i1: 2.0, cap: 0.6 }], [rock, mul(rock, 0.9), mix(rock, top, 0.4)], top);
  const col = C(pick(rnd, T.coral));
  for (let k = 0; k < 5; k++) {
    const a = [x + (rnd() - 0.5) * 0.8, 11.2, z + (rnd() - 0.5) * 0.8], d = [(rnd() - 0.5) * 0.9, 1, (rnd() - 0.5) * 0.9], l = Math.hypot(...d);
    branch(G, D, a, d.map((v) => v / l), 1.4, 0.24, 2, col, mix(col, C(0xffffff), 0.45));
  }
  for (let k = 0; k < 4; k++) tuft(D, rnd, x + (rnd() - 0.5) * 2.4, 4 + rnd() * 4, z + (rnd() - 0.5) * 2.4, 0.4);
}

function plazaGarden(G, D, rnd, f) {
  const { x, z, r } = f, rock = C(pick(rnd, T.rock));
  G.basin(x, z, 0, 0.7, r - 1.4, r, 14, rock, mix(rock, C(0x6c8a52), 0.45));
  anemone(G, D, rnd, x, z, 0.1, r * 0.55, C(0xff7a9a), C(0xffd0e0));
  for (let k = 0; k < 5; k++) {
    const a = k / 5 * Math.PI * 2 + rnd(), rr = r - 0.7;
    G.dome(x + Math.cos(a) * rr, 0.55, z + Math.sin(a) * rr, 0.75, 8, 2, C(pick(rnd, T.coral)), { ry: 0.6 });
  }
}

// a sunken sailing ship lying across the central plaza's fountain footprint (r 7), with the gold statue's treasure.
// The hull stays inside the footprint; the masts give it a silhouette from far out; lanterns and portholes glow.
function wreck(G, D, rnd, f, halos) {
  const th = 0.72, roll = 0.42, sink = 0.35, K = 1.24;
  const ct = Math.cos(th), st = Math.sin(th), cr = Math.cos(roll), sr = Math.sin(roll);
  const W = ([u, y, v]) => { u *= K; y *= K; v *= K; const y1 = y * cr - v * sr, v1 = y * sr + v * cr; return [f.x + u * ct - v1 * st, y1 - sink, f.z + u * st + v1 * ct]; };
  const S = [[-6.0, 1.9, 2.9], [-4.5, 2.25, 2.6], [-2.0, 2.4, 2.25], [0.5, 2.38, 2.2], [3.0, 2.0, 2.3], [5.0, 1.15, 2.4], [6.4, 0.06, 2.7]];
  const sect = ([u, hb, gh]) => [[u, gh, -hb], [u, gh * 0.55, -hb * 1.02], [u, 0.4, -hb * 0.72], [u, 0, 0], [u, 0.4, hb * 0.72], [u, gh * 0.55, hb * 1.02], [u, gh, hb]];
  const wood = C(0x6e5a40), woodIn = C(0x3e3226), algae = C(0x5a7a40), lamp = C(0xffc860), port = C(0x9af0ff);
  for (let i = 0; i < S.length - 1; i++) {
    const A = sect(S[i]), B = sect(S[i + 1]);
    for (let j = 0; j < 6; j++) {
      if ((i === 4 && j >= 4) || (i === 3 && j === 5)) continue;
      const ref = W([(S[i][0] + S[i + 1][0]) / 2, 1.1, 0]);
      const mossy = j === 3 || j === 2;
      G.ne = mossy ? -0.5 : 0;
      const c = jit(mix(wood, algae, mossy ? 0.55 : 0.2 * (j % 2)), rnd, 0.08);
      face(G, [W(A[j]), W(A[j + 1]), W(B[j + 1]), W(B[j])], c, ref, 0, woodIn);
    }
  }
  G.ne = 0;
  // ribs where the starboard planks are gone, and a keel beam
  for (const u of [1.4, 2.0, 2.6, 3.2, 3.8, 4.4]) {
    const t = Math.max(0, (u - 3) / 2), hb = u < 3 ? 2.38 - (u - 0.5) * 0.15 : 2.0 + (1.15 - 2.0) * t, gh = 2.25;
    limb(G, W([u, 0.35, hb * 0.72]), W([u, gh * 0.55, hb * 1.02]), 0.12, 0.12, 4, woodIn);
    limb(G, W([u, gh * 0.55, hb * 1.02]), W([u, gh + 0.35, hb * 0.95]), 0.12, 0.07, 4, woodIn);
  }
  limb(G, W([-5.8, 0.05, 0]), W([6.2, 0.1, 0]), 0.2, 0.18, 4, woodIn);
  const tr = sect(S[0]);
  face(G, tr.map(W), mix(wood, algae, 0.2), W([-3, 1, 0]), 0, woodIn);
  // stern deck with missing planks
  for (let k = 0; k < 18; k++) {
    if (k === 3 || k === 7 || k === 8 || k === 13) continue;
    const u0 = -5.9 + k * 0.42, u1 = u0 + 0.36, hb = 2.0 + Math.min(k, 9) * 0.04, y = 2.15;
    face(G, [W([u0, y, -hb]), W([u1, y, -hb]), W([u1, y, hb]), W([u0, y, hb])], jit(mix(wood, C(0xb8a070), 0.45), rnd), W([u0, -5, 0]));
  }
  const box = (u0, y0, v0, u1, y1, v1, col, emit = 0) => {
    const P = [[u0, y0, v0], [u1, y0, v0], [u1, y0, v1], [u0, y0, v1], [u0, y1, v0], [u1, y1, v0], [u1, y1, v1], [u0, y1, v1]].map(W);
    const ref = W([(u0 + u1) / 2, (y0 + y1) / 2, (v0 + v1) / 2]);
    for (const q of [[4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]) face(G, q.map((i) => P[i]), jit(col, rnd, 0.06), ref, emit);
  };
  // a raised sterncastle with glowing windows and a stern lantern
  box(-6.0, 2.2, -1.7, -3.6, 4.3, 1.7, mix(wood, C(0x6a6050), 0.35));
  box(-6.15, 4.3, -1.85, -3.45, 4.55, 1.85, mul(wood, 0.75));
  for (const v of [-1.1, -0.35, 0.4, 1.15]) box(-6.08, 3.0, v - 0.22, -6.0, 3.7, v + 0.22, lamp, 1.8);
  for (const s of [-1, 1]) for (const u of [-5.4, -4.6, -3.95]) box(u - 0.2, 3.1, s * 1.7 - 0.05, u + 0.2, 3.55, s * 1.7 + 0.05, lamp, 1.6);
  const sl = W([-6.3, 4.9, 0]);
  limb(G, W([-6.0, 4.4, 0]), sl, 0.06, 0.06, 4, woodIn);
  G.cyl(sl[0], sl[2], sl[1] - 0.55, sl[1] - 0.05, 0.28, 0.22, 6, lamp, { emit: 2.6 });
  halos.push(sl[0], sl[1] - 0.3, sl[2], 3.2);
  // portholes along both sides
  for (const s of [-1, 1]) for (const u of [-2.6, -1.4, -0.2, 1.0]) {
    const hb = 2.25 * 1.05, y = 1.35, r = 0.2;
    const q = [W([u - r, y - r, s * hb]), W([u + r, y - r, s * hb]), W([u + r, y + r, s * hb]), W([u - r, y + r, s * hb])];
    if (s > 0 && u > 0.5) continue;
    face(G, q, port, W([u, y, 0]), 1.4);
  }
  // the main mast, leaning with the hull: crow's nest, a yard with a torn sail, rigging, a lantern at the top
  const mb = [0.6, 0.3, 0], mt = [0.75, 13.6, 0.15];
  limb(G, W(mb), W(mt), 0.34, 0.2, 6, mul(wood, 1.1));
  const cn = W([0.72, 9.8, 0.12]);
  G.cyl(cn[0], cn[2], cn[1] - 0.2, cn[1] + 0.55, 0.85, 1.05, 8, mul(wood, 0.95), { topCol: mul(wood, 0.7) });
  const yd0 = W([0.74, 8.6, -3.4]), yd1 = W([0.74, 8.9, 3.6]);
  limb(G, yd0, yd1, 0.16, 0.13, 5, mul(wood, 1.0));
  const ya = W([0.7, 5.4, -2.6]), yb = W([0.7, 5.5, 2.4]);
  limb(G, ya, yb, 0.14, 0.12, 5, mul(wood, 0.95));
  const cloth = C(0xc4603e), clothB = C(0x8a4430);
  G.win = -9;
  const strips = [[-3.2, -1.6, 4.1], [-1.5, 0.2, 2.3], [0.3, 1.6, 3.6], [1.7, 3.3, 1.5]];
  for (const [v0, v1, drop] of strips) {
    const t0 = [0.9, 8.6 + (v0 + 3.4) * 0.043, v0], t1 = [0.9, 8.6 + (v1 + 3.4) * 0.043, v1];
    const b0 = [1.2, t0[1] - drop, v0 + 0.15], b1 = [1.15, t1[1] - drop * 0.75, v1 - 0.2];
    face(G, [W(t0), W(t1), W(b1), W(b0)], jit(cloth, rnd, 0.08), W([3, 7, (v0 + v1) / 2]), 0, clothB);
  }
  G.win = 0;
  for (const [u, v] of [[-2.2, -2.3], [-2.2, 2.3], [3.0, -2.1], [2.4, 2.3]]) limb(G, W([0.74, 9.6, 0.1]), W([u, 2.3, v]), 0.05, 0.05, 3, woodIn);
  const ml = W([0.78, 13.9, 0.16]);
  G.cyl(ml[0], ml[2], ml[1] - 0.1, ml[1] + 0.45, 0.24, 0.2, 6, lamp, { emit: 2.8 });
  halos.push(ml[0], ml[1] + 0.2, ml[2], 4.2);
  // the foremast, snapped off near the bow
  const fb = [4.2, 0.4, 0], ft = [4.35, 5.6, 0.25];
  limb(G, W(fb), W(ft), 0.26, 0.2, 6, mul(wood, 1.05));
  for (let k = 0; k < 4; k++) { const a = k * 1.57 + 0.4, tp = W([4.35 + Math.cos(a) * 0.12, 5.6 + 0.4 + rnd() * 0.7, 0.25 + Math.sin(a) * 0.12]); limb(G, W([4.35 + Math.cos(a) * 0.15, 5.4, 0.25 + Math.sin(a) * 0.15]), tp, 0.09, 0.01, 3, mul(wood, 1.2)); }
  // the fallen top of the foremast on the sand, with its yard
  const fa = W([2.6, 1.6, -1.6]), fz = [f.x + Math.cos(th + 1.9) * 8.4, 0.3, f.z + Math.sin(th + 1.9) * 8.4];
  limb(G, [fa[0], 0.4, fa[2]], fz, 0.26, 0.2, 6, mix(wood, algae, 0.35));
  const fm = [(fa[0] + fz[0]) / 2, 0.35, (fa[2] + fz[2]) / 2], fd = [Math.cos(th + 1.9 + 1.57), Math.sin(th + 1.9 + 1.57)];
  limb(G, [fm[0] - fd[0] * 2.2, 0.25, fm[2] - fd[1] * 2.2], [fm[0] + fd[0] * 2.2, 0.25, fm[2] + fd[1] * 2.2], 0.13, 0.12, 4, mix(wood, algae, 0.45));
  // treasure: a chest at the gold statue's spot, spilling glowing coins
  const gold = C(0xe0b040);
  box(-0.8, 0.45, -0.55, 0.4, 1.25, 0.55, C(0x6a4422));
  box(-0.85, 1.25, -0.6, 0.45, 1.55, 0.6, C(0x7a5028));
  const cc = W([-0.2, 1.4, 0]);
  D.blob(cc[0], cc[1] + 0.15, cc[2], 0.55, gold, rnd, 0.5);
  G.cyl(cc[0], cc[2], cc[1], cc[1] + 0.35, 0.45, 0.3, 8, mix(gold, C(0xffffff), 0.3), { emit: 2.2 });
  halos.push(cc[0], cc[1] + 0.4, cc[2], 4.6);
  // barnacles, tube sponges and debris round the hull (low, so the crowds pass over it)
  G.ne = D.ne = -0.7;
  for (let k = 0; k < 6; k++) { const p = W([-4 + k * 1.7, 2.3, (rnd() - 0.5) * 3]); tuft(D, rnd, p[0], p[1], p[2], 0.35 + rnd() * 0.3); }
  for (let k = 0; k < 3; k++) { const p = W([1.5 + k * 1.2, 0.3, -1.2]); tube(D, p[0], p[2], p[1] - 0.2, p[1] + 1.2 + rnd(), 0.28, 0.34, 6, C(pick(rnd, T.coral)), C(0x302830)); }
  G.ne = D.ne = 0;
  // a ring of coral heads round the scour pit marks the landmark from far out
  for (let k = 0; k < 18; k++) {
    const a = k / 18 * Math.PI * 2 + rnd() * 0.2, rr = 9.2 + rnd() * 1.2, x = f.x + Math.cos(a) * rr, z = f.z + Math.sin(a) * rr, c = C(pick(rnd, T.coral));
    G.ne = -1.0;
    G.dome(x, 0, z, 0.6 + rnd() * 0.35, 8, 2, c, { ribs: mul(c, 0.8), ry: 0.45 + rnd() * 0.15 });
    G.ne = 0;
  }
  for (let k = 0; k < 14; k++) {
    const a = rnd() * Math.PI * 2, rr = 8 + rnd() * 4, x = f.x + Math.cos(a) * rr, z = f.z + Math.sin(a) * rr, q = rnd();
    if (q < 0.35) { const b = rnd() * 3; limb(D, [x, 0.28, z], [x + Math.cos(b) * 0.9, 0.28, z + Math.sin(b) * 0.9], 0.3, 0.3, 6, jit(C(0x5a4630), rnd)); }
    else if (q < 0.7) { const b = rnd() * 3, L = 1.2 + rnd() * 1.4, w = 0.18; face(D, [[x, 0.06, z], [x + Math.cos(b) * L, 0.06, z + Math.sin(b) * L], [x + Math.cos(b) * L - Math.sin(b) * w, 0.06, z + Math.sin(b) * L + Math.cos(b) * w], [x - Math.sin(b) * w, 0.06, z + Math.cos(b) * w]], jit(mix(wood, algae, 0.3), rnd), [x, -5, z]); }
    else { const b = rnd() * 3; limb(D, [x, 0.22, z], [x + Math.cos(b) * 1.4, 0.18, z + Math.sin(b) * 1.4], 0.2, 0.15, 6, C(0x2a2c2e)); }
  }
  return W([-0.2, 1.4, 0]);
}

// Large-scale sand variety shared by the ground paint and the props: seagrass meadows, rubble fields, bleached flats.
// Deterministic from the map; only open, walkable ground.
export function reefPatches(map) {
  const rnd = mulberry(map.seed * 131 + 7), H = map.size / 2 - map.edge - 2, out = [];
  const walk = (x, z) => !map.walkable || map.walkable(x, z), cf = map.fountains.find((f) => f.kind === 'grand') || { x: 0, z: 0 };
  for (let k = 0; k < 400 && out.length < 34; k++) {
    const x = (rnd() * 2 - 1) * H, z = (rnd() * 2 - 1) * H, r = 4 + rnd() * 7, q = rnd();
    if (!walk(x, z) || Math.hypot(x - cf.x, z - cf.z) < 12) continue;
    if (out.some((o) => Math.hypot(o.x - x, o.z - z) < o.r + r)) continue;
    out.push({ x, z, r, kind: q < 0.45 ? 'grass' : q < 0.75 ? 'rubble' : 'bleach', seed: Math.floor(rnd() * 1e9) });
  }
  return out;
}

export function buildReef(map, quality, themeObj) {
  T = themeObj; CORAL = T.coral; ROCK = T.rock; JELLY = T.jelly;
  void CORAL; void ROCK; void JELLY;
  const G = new GeoWriter(), D = new GeoWriter();
  const rnd = mulberry(map.seed * 31 + 11);
  const blds = [];
  let innerVerts = -1;
  for (const b of map.buildings) {
    if (b.outer && innerVerts < 0) innerVerts = G.verts;
    G.bld = D.bld = b.outer ? -1 : blds.length;
    if (!b.outer) blds.push({ x0: b.x - b.w / 2, z0: b.z - b.d / 2, x1: b.x + b.w / 2, z1: b.z + b.d / 2, top: b.h + 2, cut: 0, want: 0 });
    formation(G, D, b, b.outer ? 2 : 0);
  }
  G.bld = D.bld = -1;
  const halos = [];
  for (const l of map.lamps) { if (l.grand) lanternCoral(G, rnd, l, halos); else jelly(G, rnd, l, halos); }
  const planterAt = (t) => map.planters.some((p) => Math.hypot(p.x - t.x, p.z - t.z) < 0.6);
  for (const t of map.trees) {
    if (planterAt(t)) continue;
    if (t.street && rnd() < 0.45) fan(G, t.x, 0, t.z, rnd() * Math.PI, 1.0 + rnd() * 0.7, C(pick(rnd, T.coral)), rnd);
    else kelp(G, rnd, t.x, t.z, t.s);
  }
  let chest = null;
  for (const f of map.fountains) { if (f.kind === 'grand') chest = wreck(G, D, rnd, f, halos); else plazaGarden(G, D, rnd, f); }
  for (const s of map.statues) { if (s.kind === 'obelisk') spire(G, D, rnd, s); else if (s.kind === 'bandstand') clam(G, D, rnd, s, halos); }
  for (const p of map.planters) anemone(G, D, rnd, p.x, p.z, 0, p.r * 0.85, C(pick(rnd, [0xff8a3a, 0xc070ff, 0x40d8c0])), C(0xfff0c8));
  const H = map.size / 2 - map.edge - 1;
  const walk = (x, z) => !map.walkable || map.walkable(x, z);
  for (const b of map.blocks) {
    if (b.kind !== 'park') continue;
    for (let k = 0; k < 46; k++) {
      const x = b.x + (rnd() - 0.5) * (b.w - 7), z = b.z + (rnd() - 0.5) * (b.d - 7);
      if (walk(x, z)) seagrass(D, rnd, x, z);
    }
  }
  for (let k = 0; k < 220; k++) {
    const x = (rnd() * 2 - 1) * H, z = (rnd() * 2 - 1) * H;
    if (!walk(x, z)) continue;
    const q = rnd();
    if (q < 0.35) starfish(D, rnd, x, z);
    else if (q < 0.7) D.blob(x, 0.05, z, 0.25 + rnd() * 0.45, jit(C(pick(rnd, T.rock)), rnd), rnd, 0.45);
    else D.blob(x, 0.04, z, 0.18 + rnd() * 0.12, C(pick(rnd, [0xf2e6d6, 0xe8c8b8, 0xd8d0c0])), rnd, 0.4);
  }
  // meadows, rubble fields and shell flats on the open sand (the ground paint has the same patches)
  for (const p of reefPatches(map)) {
    const pr = mulberry(p.seed), n = Math.round(p.r * (p.kind === 'grass' ? 2.6 : 1.8));
    for (let k = 0; k < n; k++) {
      const a = pr() * Math.PI * 2, rr = Math.sqrt(pr()) * p.r * 0.8, x = p.x + Math.cos(a) * rr, z = p.z + Math.sin(a) * rr;
      if (!walk(x, z)) continue;
      if (p.kind === 'grass') seagrass(D, pr, x, z);
      else if (p.kind === 'rubble') knob(D, pr, x, 0.03, z, 0.15 + pr() * 0.4, jit(C(pick(pr, T.rock)), pr), 0.5);
      else if (pr() < 0.5) knob(D, pr, x, 0.02, z, 0.12 + pr() * 0.12, C(pick(pr, [0xf2e6d6, 0xe8c8b8, 0xd8d0c0, 0xf0d0c8])), 0.45);
      else starfish(D, pr, x, z);
    }
  }
  // jellyfish drifting over the open sand, well above the crowds
  for (let k = 0, m = 0; k < 60 && m < 14; k++) {
    const x = (rnd() * 2 - 1) * H, z = (rnd() * 2 - 1) * H;
    if (!walk(x, z) || map.lamps.some((l) => Math.hypot(l.x - x, l.z - z) < 8)) continue;
    jelly(G, rnd, { x, z }, halos, 2.5);
    m++;
  }
  const baseVerts = G.verts;
  G.append(D);
  for (let i = 0; i < blds.length; i++) if (G.tops[i] > 0) blds[i].top = G.tops[i];
  const geometry = G.build();
  const range = (n) => { const g = new THREE.BufferGeometry(); for (const k of Object.keys(geometry.attributes)) g.setAttribute(k, geometry.getAttribute(k)); g.setDrawRange(0, n); return g; };
  const reflGeometry = range(baseVerts), liteGeometry = range(baseVerts), reflCheap = range(innerVerts < 0 ? baseVerts : innerVerts);
  const { water, jets } = fountainWater(map);
  return { geometry, reflGeometry, liteGeometry, reflCheap, halos: new Float32Array(halos), water, jets, verts: G.verts, baseVerts, blds, props: [], bulbs: [], chest };
}
