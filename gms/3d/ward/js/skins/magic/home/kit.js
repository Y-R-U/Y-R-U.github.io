// Shapes the magical home is furnished with: whatever mice carry home, and whatever grows when nobody mows.
import { tube, lathe, ball as roundBall, spline, noise, rng, rbox as bevelBox, plate, roundPoly, pillow, surf, xf, shade, leaf, cheapLeaf, blade, rock, root, flame, candle, mushroom, bone, rune, sprig, skull } from '../form.js';
import { hash } from '../../../twin/rig.js';
import { KINDS } from '../../../twin/kinds.js';
import * as THREE from 'three';
export { tube, lathe, spline, noise, rng, plate, roundPoly, pillow, surf, xf, shade, leaf, cheapLeaf, blade, rock, root, flame, candle, mushroom, bone, rune, sprig, skull, hash };
const least = Math.min, most = Math.max;
// there are hundreds of small things in here: they get by with fewer triangles than a single one in the ward
export const ball = (x, y = x, z = x, seg = 12) => { const m = most(x, y, z); return roundBall(x, y, z, least(seg, m < 0.03 ? 6 : m < 0.075 ? 8 : m < 0.13 ? 10 : 99)); };
export const rbox = (w, h, d, r, s, div) => !div && most(w, h, d) < 0.09 ? new THREE.BoxGeometry(w, h, d) : bevelBox(w, h, d, r, s, div && div.map(v => least(v, 3)));
// an eye that follows you (see ../form.js) without the back nobody sees. Only with live: true, for the few things in which something really lives
export function eye(k, r, color, { open = 0.8, ph = 0, seg = 12, live = false, ...o } = {}) {
  if (!live) return k;
  const g = xf(roundBall(1, 1, 1, least(seg, r < 0.02 ? 7 : r < 0.04 ? 8 : 12)), null, null, [r, r, r]), p = g.attributes.position, ix = g.index.array, keep = []; for (let i = 0; i < ix.length; i += 3) if (most(p.getZ(ix[i]), p.getZ(ix[i + 1]), p.getZ(ix[i + 2])) > -0.1 * r) keep.push(ix[i], ix[i + 1], ix[i + 2]); g.setIndex(keep);
  return k.add(g, color, { mode: 1, ph, val: (x, y) => y / r, u: () => [open, 0], ...o });
}
export const { sin, cos, PI, abs, min, max, sqrt, hypot, sign } = Math, X90 = [PI / 2, 0, 0];
export const OAK = '#6e5238', HONEY = '#86684a', DARK = '#433226', BARK = '#54463a', PALE = '#7d6d58', BRASS = '#a88648', IRON = '#40434a', STEEL = '#868d92', CREAM = '#cfc3a6', CHEESE = '#b39a68', RIND = '#6e3a2c', BLOOD = '#7a3028', TEAL = '#4a6a68', PLUM = '#54465c', MOSSY = '#5d6b3e';
export const BUTTONS = ['#6e4a34', '#5a6e68', '#a88648', '#c9bc9c', '#4c4a50', '#7d7f7a'];

// timber that was never planed: slightly swollen, grain along the longest side
export const wood = (k, w, h, d, c, o = {}, seed = 1) => k.add(shade(rbox(w, h, d, min(w, h, d) * 0.22), (x, y, z) => { const L = w > h && w > d ? x : h > d ? y : z, a = w > h && w > d ? y + z : h > d ? x + z : x + y; return 0.74 + 0.30 * noise(a * 38 + seed * 7, L * 3) + 0.12 * noise(seed, 3); }), c, { grain: 0.75, ...o });
export const post = (k, pts, r, c = OAK, o = {}) => k.add(tube(spline(pts, o.n || 6), typeof r === 'function' ? r : t => r * (1 + 0.16 * sin(t * 17 + pts[0][0] * 30)), { radial: o.radial || 7 }), c, { grain: 0.8, ...o });
export const legs = (k, w, d, h, r, c = OAK, splay = 0.03) => { for (const x of [-1, 1]) for (const z of [-1, 1]) post(k, [[x * (w / 2 + splay), 0, z * (d / 2 + splay)], [x * (w / 2 - 0.012), h * 0.5, z * (d / 2 + 0.008)], [x * w / 2, h, z * d / 2]], t => r * (1.25 - 0.35 * t + 0.12 * sin(t * 12)), c); };
// a plate when it is large, a worn stud when it is small
export function button(k, r, c, o = {}, holes = 0) {
  if (r > 0.06) return k.at(o.p, o.r, () => k.add(shade(lathe([[0, r * 0.10], [r * 0.62, r * 0.10], [r * 0.74, r * 0.20], [r * 0.95, r * 0.24], [r, r * 0.19], [r * 0.8, 0]], r > 0.09 ? 16 : 12, { crease: 40 }), (x, y, z) => 0.70 + 0.35 * noise(x * 40, z * 40)), '#77746a', { wet: true, grain: 0.7 }));
  k.at(o.p, o.r, () => { k.add(shade(lathe([[0, r * 0.10], [r * 0.62, r * 0.10], [r * 0.74, r * 0.20], [r * 0.90, r * 0.21], [r, r * 0.10], [r * 0.96, 0]], r > 0.18 ? 22 : r > 0.09 ? 16 : r > 0.05 ? 11 : 8, { crease: 50 }), (x, y, z) => 0.85 + 0.25 * y / (r * 0.2)), c, { wet: true, grain: 0.18 }); for (let i = 0; i < holes; i++) { const a = PI / 4 + i * 2 * PI / holes; k.add(lathe([[0, 0], [r * 0.10, 0]], r > 0.09 ? 6 : 4), '#170d0a', { grain: 0, p: [cos(a) * r * 0.24, r * 0.106, sin(a) * r * 0.24] }); } });
}
// bowl of the spoon at the origin, handle towards +y
export const spoon = (k, L, c = STEEL, o = {}) => k.at(o.p, o.r, () => { const w = L * 0.13; k.add(shade(ball(w, w * 1.45, w * 0.42, 8), (x, y, z) => z > 0 ? 0.72 : 1), c, { wet: true, grain: 0.12 }); k.add(tube(spline([[0, w * 1.3, 0], [0, L * 0.42, w * 0.35], [0, L * 0.72, w * 0.25], [0, L - w * 1.4, 0]], 7), t => w * (0.24 - 0.08 * sin(t * PI) + 0.26 * max(0, t - 0.72) / 0.28), { radial: 6 }), c, { wet: true, grain: 0.12, s: [1, 1, 0.6] }); });
export const coin = (k, r, c = BRASS, o = {}) => k.at(o.p, o.r, () => { k.add(lathe([[0, r * 0.14], [r * 0.8, r * 0.14], [r * 0.9, r * 0.2], [r, 0]], r > 0.06 ? 14 : 9, { crease: 40 }), c, { wet: true, grain: 0.3 }); });
export const thimble = (k, r, h, c = STEEL, o = {}) => k.at(o.p, o.r, () => k.add(shade(lathe([[r, 0], [r * 1.06, h * 0.06], [r * 0.98, h * 0.12], [r * 0.82, h * 0.86], [r * 0.6, h], [0, h * 1.02]], 14, { crease: 60 }), (x, y, z) => 0.7 + 0.42 * abs(sin(y / h * 26) * sin(Math.atan2(z, x) * 9))), c, { wet: true, grain: 0.15 }));
// a wedge or block of cheese: rind on the outside, holes in the cut faces
export function cheese(k, r, h, arc = 1.1, o = {}, seed = 1) {
  k.at(o.p, o.r, () => { const R = rng(seed + 5), n = max(3, Math.round(arc * 5)), out = [[0, 0]]; for (let i = 0; i <= n; i++) { const a = -arc / 2 + arc * i / n; out.push([cos(a) * r, sin(a) * r]); } k.add(shade(plate(out, h, r * 0.02), (x, y, z) => 0.86 + 0.2 * noise(x * 20, y * 20 + z * 9)), CHEESE, { grain: 0.25, glow: 0.05, p: [0, h / 2, 0], r: X90 });
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const t = 0.2 + 0.7 * R(), q = r * (0.05 + 0.08 * R()), a = s * arc / 2; k.add(ball(q, q, r * 0.012, 8), '#8f4f0c', { grain: 0.2, p: [cos(a) * r * t, h * (0.2 + 0.6 * R()), sin(a) * r * t], r: [0, -a, 0] }); } });
}
export const match = (k, L, o = {}, lit = false) => k.at(o.p, o.r, () => { k.add(rbox(L * 0.035, L, L * 0.035, 0.0008), '#d9b578', { grain: 0.5, p: [0, L / 2, 0] }); k.add(ball(L * 0.035, L * 0.055, L * 0.035, 7), '#2a2826', { grain: 0.5, p: [0, L, 0] }); if (lit) flame(k, 0, L * 1.02, 0, L * 0.2, L); });
export const book = (k, w, h, d, c, o = {}) => k.at(o.p, o.r, () => { k.add(rbox(w, h, d, 0.004), c, { grain: 0.55 }); k.add(rbox(w * 0.96, h * 0.74, d + 0.003, 0.002), '#e8d8b0', { grain: 0.5, p: [w * 0.03, 0, 0] }); for (const s of [-1, 1]) k.add(rbox(w * 0.06, h * 1.06, d * 1.01, 0.002), BRASS, { wet: true, grain: 0.2, p: [s * w * 0.32, 0, -0.001] }); });
// the mark that is on everything here: four claws, drawn once, in the plane z = 0
export const paw = (k, s, c, o = {}) => { for (let i = 0; i < 4; i++) k.add(tube([[(i - 1.5) * s * 0.40 + s * 0.16, s * (0.72 - 0.10 * abs(i - 1.4)), 0], [(i - 1.5) * s * 0.36, 0, s * 0.03], [(i - 1.5) * s * 0.30 - s * 0.14, -s * (0.70 - 0.08 * i), 0]], t => s * 0.075 * sin(PI * min(1, 0.12 + t * 0.9)), { radial: 4 }), '#1a1512', { grain: 0.4, ...o, glow: 0 }); };
// the fire in something's belly
export const blaze = (k, x, y, z, h, ph = 0) => { for (const [q, c, d] of [[1, '#ff5a10', 0], [0.62, '#ffa628', 0.012], [0.32, '#ffe27a', 0.022]]) k.add(lathe([[0, 0], [h * 0.20 * q, h * 0.16 * q], [h * 0.17 * q, h * 0.42 * q], [0, h * q]], 6, { crease: 180 }), c, { glow: 1, grain: 0, sway: (a, b) => 0.25 * (b - y) / h, p: [x, y, z + d], r: [0, ph * 6, 0.10 * sin(ph * 30)] }); };
const pelt = g => shade(g, (x, y, z, nx, ny) => 0.66 + 0.24 * ny + 0.42 * noise(x * 40 + z * 26, y * 30));
export { pelt };
export const tufts = (k, n, c, at, h = 0.09, w = 0.032, seed = 1, o = {}) => { const R = rng(seed + 11); for (let i = 0; i < n; i++) { const [p, r] = at(R(), R(), i); k.add(blade(h * (0.7 + 0.7 * R()), w, h * 0.5), c[R() * c.length | 0], { grain: 0.3, p, r, sway: 0.03, ...o }); } };
// the head of a rat looking along +z
export function mouse(k, s, { c = '#4c423b', sleep = false, eyes = '#ff8a3c', ph = 0.2, still = false } = {}) {
  c = '#4c423b'; const br = still ? { grain: 0.8 } : { mode: 2, ph, val: s * 0.02, grain: 0.8 }; k.add(pelt(ball(s * 0.42, s * 0.38, s * 0.50, 12)), c, br); k.add(pelt(lathe([[s * 0.32, 0], [s * 0.24, s * 0.30], [s * 0.11, s * 0.62], [0, s * 0.68]], 9, { crease: 180 })), c, { ...br, p: [0, -s * 0.08, s * 0.24], r: [PI / 2 + 0.12, 0, 0] }); k.add(ball(s * 0.055, s * 0.045, s * 0.045, 6), '#2a1d1b', { wet: true, p: [0, -s * 0.15, s * 0.90] });
  for (const q of [-1, 1]) { k.at([q * s * 0.30, s * 0.32, -s * 0.10], [-0.25, q * 0.6, -q * 0.45], () => { k.add(pelt(ball(s * 0.17, s * 0.20, s * 0.04, 8)), c, br); k.add(ball(s * 0.11, s * 0.13, s * 0.025, 7), '#5e4440', { ...br, grain: 0.4, p: [0, 0, s * 0.03] }); }); if (!sleep) k.at([q * s * 0.2, s * 0.07, s * 0.40], null, () => eye(k, s * 0.075, eyes, { live: true, open: 0.55, ph, seg: 8 })); }
  for (const q of [-1, 1]) k.add(lathe([[s * 0.030, 0], [0, s * 0.13]], 4), '#a8997a', { grain: 0.3, p: [q * s * 0.030, -s * 0.22, s * 0.80], r: [PI, 0, 0] });
}
// a mouth with teeth, x across, open by h
export function maw(k, w, h, n = 6, c = '#b5a98c', { live = false, ...o } = {}) { if (!live) return; k.add(plate(roundPoly([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], h * 0.4, 3), 0.008, 0.001), '#1c0a0c', { grain: 0.1, ...o }); const [x, y, z] = o.p || [0, 0, 0]; for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const t = (i + 0.5) / n - 0.5, L = h * (0.42 + 0.16 * sin(i * 2.6 + s)); k.add(lathe([[w / n * 0.40, 0], [0, L]], 4), c, { grain: 0.2, p: [x + t * w * 0.94, y + s * h * 0.48, z + 0.006], r: [s > 0 ? PI : 0, 0, 0], s: [1, 1, 0.5] }); } }
export const clump = (k, R, n, r, h, colors, o = {}) => { for (let i = 0; i < n; i++) { const a = R() * 6.283, q = r * sqrt(R()); k.add(blade(h * (0.55 + 0.7 * R()), 0.013 + 0.014 * R(), h * 0.45), colors[R() * colors.length | 0], { grain: 0.15, sway: 0.4, ...o, p: [cos(a) * q + (o.p?.[0] || 0), o.p?.[1] || 0, sin(a) * q + (o.p?.[2] || 0)], r: [0, a + 1.57 + R(), 0] }); } };
export const crystal = (k, h, r, c, o = {}) => k.add(lathe([[r * 0.7, 0], [r, h * 0.55], [0, h]], 5, { crease: 8 }), c, { wet: true, glow: 0.5, grain: 0, ...o });
// a flower that looks back: petals round a face
export function flower(k, r, c, o = {}, n = 7, mid = '#6b5c40') { k.at(o.p, o.r, () => { for (let i = 0; i < n; i++) k.add(cheapLeaf(r, r * 0.62), c, { grain: 0.1, glow: min(0.10, o.glow ?? 0), sway: o.sway ?? 0.1, r: [-0.25 - 0.2 * (i % 2), i * 2 * PI / n, 0] }); k.add(ball(r * 0.24, r * 0.14, r * 0.24, 7), mid, { grain: 0.8, sway: o.sway ?? 0.1 }); }); }

// ---- how things that stand on furniture come down: the same places as their real twins (js/places/real.js) ----
const turn = r => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...r)), V = new THREE.Vector3();
export function perched(def, upright = false) {
  const rigs = new Map(), build = def.build, poses = def.poses; const at = (P, r) => { const m = turn(r), b = new THREE.Box3(); for (let i = 0; i < P.length; i += 3) b.expandByPoint(V.set(P[i], P[i + 1], P[i + 2]).applyMatrix4(m)); return b; };
  return { ...def, build(k, e) { rigs.set(e.id, k.rig); build(k, e); }, poses(step, i) {
    const e = i.e, own = poses?.(step, i) || {}; if (!step) return own; const P = rigs.get(e.id).points(), b = new THREE.Box3().setFromArray(P), s = hash(e.id, 3) < 0.5 ? -1 : 1; if (step === 1) return { body: { p: [s * 0.025, 0, 0.02], r: [0, s * 0.35, 0] }, ...own };
    const r = upright ? [0.03, s * 0.6, s * 0.05] : [0.08, s * 0.5, -s * 1.5], q = at(P, r), x = (q.min.x + q.max.x) / 2, z = (q.min.z + q.max.z) / 2, bx = s * min(0.08, (b.max.x - b.min.x) / 2);
    if (step === 2 || !e.drop) return { body: { p: [-x * 0.6 + bx * 0.3, b.min.y - q.min.y, -z * 0.8], r }, ...own }; return { body: { p: [e.drop[0] - x, -q.min.y, e.drop[1] - z], r, floor: true }, ...own };
  } };
}
export const about = (r, pv) => { const q = new THREE.Vector3(...pv).applyMatrix4(turn(r)); return { p: [pv[0] - q.x, pv[1] - q.y, pv[2] - q.z], r }; };


// a skull with nobody at home, looking along +z
export function cranium(k, s, c = '#a59a80') { k.add(shade(ball(s * 0.46, s * 0.46, s * 0.55, 12), (x, y, z) => 0.62 + 0.45 * noise(x * 9 / s, y * 9 / s + z * 7 / s)), c, { grain: 0.6, p: [0, s * 0.55, -s * 0.05] }); k.add(rbox(s * 0.48, s * 0.30, s * 0.38, s * 0.1, 1), c, { grain: 0.6, p: [0, s * 0.18, s * 0.26] }); for (const q of [-1, 1]) k.add(ball(s * 0.145, s * 0.135, s * 0.10, 8), '#0a0807', { grain: 0, p: [q * s * 0.19, s * 0.50, s * 0.41] }); k.add(lathe([[s * 0.06, 0], [0, s * 0.15]], 3), '#0a0807', { grain: 0, p: [0, s * 0.28, s * 0.47] }); for (let i = -2; i <= 2; i++) k.add(rbox(s * 0.065, s * 0.10, s * 0.05, s * 0.015), '#8f8468', { grain: 0.5, p: [i * s * 0.09, s * 0.03, s * 0.43] }); }
// an iron lantern hanging from y + 1.5 s, the flame at y
export function cage(k, x, y, z, s, ph = 0, c = '#ff9a3a', f = {}) { const I = '#1f1e1f'; k.add(lathe([[0, -s * 0.72], [s * 0.42, -s * 0.70], [s * 0.50, s * 0.50], [0, s * 0.52]], 6, { crease: 30 }), c, { ...f, glow: 0.92, grain: 0, p: [x, y, z] }); k.add(lathe([[0, -s * 0.90], [s * 0.60, -s * 0.86], [s * 0.60, -s * 0.70], [s * 0.4, -s * 0.68]], 6, { crease: 30 }), I, { ...f, wet: true, grain: 0.7, p: [x, y, z] }); k.add(lathe([[s * 0.4, s * 0.48], [s * 0.72, s * 0.50], [s * 0.42, s * 0.86], [s * 0.12, s * 1.02], [s * 0.10, s * 1.20], [0, s * 1.22]], 6, { crease: 30 }), I, { ...f, wet: true, grain: 0.7, p: [x, y, z] }); for (let j = 0; j < 6; j++) { const a = j * PI / 3; k.add(tube([[cos(a) * s * 0.56, -s * 0.8, sin(a) * s * 0.56], [cos(a) * s * 0.58, s * 0.55, sin(a) * s * 0.58]], s * 0.055, { radial: 3, cap: false }), I, { ...f, grain: 0.6, p: [x, y, z] }); } k.add(tube([[x, y + s * 1.2, z], [x, y + s * 1.6, z]], s * 0.07, { radial: 3 }), I, { ...f }); }
