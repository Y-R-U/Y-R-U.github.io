// Shapes of the magical bush. A thing is drawn once per kind and variant and used wherever that kind stands, so 187 things load quickly.
import * as THREE from 'three';
import { Form, tube as formTube, lathe, spline, noise, rng, surf, shade, xf, plate, roundPoly, flame, rune } from '../form.js';
import { ball, rbox } from '../form.js';
export const tube = (p, r, o) => formTube(p.map(q => q.isVector3 ? q : new THREE.Vector3(...q)), r, o);
import { hash } from '../../../twin/rig.js';
import { KINDS } from '../../../twin/kinds.js';
import { landAt, groundAt, PATHS, CLEARING } from '../../../places/bush/plan.js';
export { THREE, Form, lathe, spline, noise, rng, surf, shade, xf, plate, roundPoly, flame, rune, ball, rbox, hash };
export const { sin, cos, PI, abs, min, max, sqrt, hypot, atan2, floor } = Math, X90 = [PI / 2, 0, 0], TAU = PI * 2;
export const WOOD = '#4d443a', WOODD = '#332d27', IRON = '#2c2f31', BONE = '#a39a84', INK = '#0d0d0c', COLD = '#8fd6bd', EMBER = '#ff8a35';
// what `grain` says about a surface: see world.js
export const LEAF = 4.12, CRACK = 6.85, MOSSY = 2.8;
export const mixc = (a, b, t) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();

// Leaves: many in one go, each folded along its rib and bent at the tip (4 triangles), flat and rounded (`round`), or with a soft outline for near the eye (shape 'lance', 8 triangles). l = { p, r: [rx, ry, rz] or d: direction it points, n: which way its face looks, L, W, c, glow, sway }
const col = new THREE.Color(), M = new THREE.Matrix4(), E = new THREE.Euler(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), Q = new THREE.Vector3(), S = new THREE.Vector3();
const OUT = { lance: [[0, 0], [-0.34, 0.20], [0.34, 0.20], [-0.5, 0.46], [0.5, 0.46], [-0.30, 0.78], [0.30, 0.78], [0, 1], [0, 0.46]], fold: [[0, 0], [-0.5, 0.42], [0.5, 0.42], [0, 1], [0, 0.42]], round: [[0, 0], [-0.5, 0.5], [0.5, 0.5], [0, 1], [0, 0.5], [-0.38, 0.84], [0.38, 0.84], [-0.34, 0.16], [0.34, 0.16]] }, IDX = { lance: [0, 1, 8, 1, 3, 8, 3, 5, 8, 5, 7, 8, 7, 6, 8, 6, 4, 8, 4, 2, 8, 2, 0, 8], fold: [0, 1, 4, 0, 4, 2, 1, 3, 4, 4, 3, 2], round: [0, 7, 4, 7, 1, 4, 1, 5, 4, 5, 3, 4, 3, 6, 4, 6, 2, 4, 2, 8, 4, 8, 0, 4] };
export function leaves(list, { fold = 0.3, bend = 0.35, round = false, shape = round ? 'round' : 'fold' } = {}) {
  const O = OUT[shape], I = IDX[shape], n = O.length, P = new Float32Array(list.length * n * 3), N = new Float32Array(P.length), C = new Float32Array(list.length * n * 4), U = new Float32Array(list.length * n * 2), W = new Float32Array(U.length), ix = [];
  list.forEach((l, k) => {
    if (l.d) { Z.set(...l.d).normalize(); Y.set(...(l.n || [0, 1, 0])); X.crossVectors(Y, Z); if (X.lengthSq() < 1e-6) X.set(1, 0, 0); X.normalize(); Y.crossVectors(Z, X); M.makeBasis(X, Y, Z); } else { E.set(...l.r, 'YXZ'); M.makeRotationFromEuler(E); }
    const w = l.W ?? l.L * 0.5, b = (l.bend ?? bend) * l.L, f = (l.fold ?? fold) * w; col.set(l.c); const wind = (k * 0.618) % 1, sway = l.sway ?? 0.5;
    O.forEach(([x, z], i) => { const o = (k * n + i) * 3, rib = abs(x) < 1e-6, q = rib ? (z === 0 ? 0.5 : z === 1 ? 1.12 : 0.72) : 0.98; Q.set(x * w, abs(x) * 2 * f - b * z * z, z * l.L).applyMatrix4(M); P[o] = Q.x + l.p[0]; P[o + 1] = Q.y + l.p[1]; P[o + 2] = Q.z + l.p[2]; Q.set(rib ? 0 : -Math.sign(x) * (l.fold ?? fold) * 1.2, 1, (l.bend ?? bend) * 2 * z).normalize().transformDirection(M); if (l.sn) Q.multiplyScalar(0.45).add(S.set(...l.sn)).normalize(); N[o] = Q.x; N[o + 1] = Q.y; N[o + 2] = Q.z;
      const c = (k * n + i) * 4, s = q * (l.k ?? 1); C[c] = col.r * s; C[c + 1] = col.g * s; C[c + 2] = col.b * s; C[c + 3] = 1 - (l.glow || 0) * (l.tip ? z : 1); const u = (k * n + i) * 2; U[u] = sway * (0.4 + 0.6 * z); U[u + 1] = wind; W[u] = 0; W[u + 1] = l.grain ?? LEAF; });
    for (const i of I) ix.push(k * n + i);
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setAttribute('color', new THREE.BufferAttribute(C, 4)); g.setAttribute('uv1', new THREE.BufferAttribute(W, 2)); g.setIndex(ix); return g;
}
// puts ready geometry (as from leaves()) into the part being built
export function lay(k, g) { const m = k.m; if (!m.equals(ID)) g.applyMatrix4(m); const key = k.name + '|flora'; if (!k.lists.has(key)) k.lists.set(key, []); k.lists.get(key).push(g); return k; }
const ID = new THREE.Matrix4();
export const cane = (k, pts, r0, r1, c, o = {}) => k.add(tube(pts.length > 2 && !o.straight ? spline(pts, o.n || 6) : pts, t => r0 + (r1 - r0) * t, { radial: o.radial || 5 }), c, { grain: 0.8, ...o });

// ---- a form out of shared shapes ----
// draw(k, v, e?) is run once per variant; more(k, e) for the little that differs from one to the next (litter that has to lie on its own bit of hill)
const cache = new Map(), GROUND = Symbol('ground');
export function form(kind, { variants = v => v, draw, more = null, poses, light = null }) {
  return { light: light || undefined, poses,
    build(k, e) {
      onLand(k.rig, e); const v = variants(e.facts.variant || 1, e), key = kind + v; let c = cache.get(key);
      if (!c) { const f = new Form({ body: new THREE.Group() }); draw(f, v); c = { opts: f.opts, lists: [...f.lists].map(([n, l]) => [n, l.length > 1 ? join(l) : l[0]]) }; cache.set(key, c); }
      for (const [n, o] of c.opts) k.opts.set(n, { ...o }); for (const [n, g] of c.lists) k.lists.set(n, [g]); more?.(k, e, v);
    } };
}
function join(l) { const names = ['position', 'normal', 'color', 'uv', 'uv1'], g = new THREE.BufferGeometry(); let n = 0, m = 0; for (const x of l) { n += x.attributes.position.count; m += x.index.count; } const ix = new Uint32Array(m); for (const a of names) { const s = l[0].attributes[a].itemSize, d = new Float32Array(n * s); let o = 0; for (const x of l) { d.set(x.attributes[a].array, o); o += x.attributes[a].array.length; } g.setAttribute(a, new THREE.BufferAttribute(d, s)); } let o = 0, b = 0; for (const x of l) { const q = x.index.array; for (let i = 0; i < q.length; i++) ix[o + i] = q[i] + b; o += q.length; b += x.attributes.position.count; } g.setIndex(new THREE.BufferAttribute(ix, 1)); return g; }
export { join };
// The rig puts things at height 0 and lets pieces land on a flat floor. Here the floor is the hill. If the shared rig learns about hills itself, `rig.groundAt` is there and this steps back.
function onLand(rig, e) {
  rig.object.position.y = groundAt(e.x, e.z); if (rig.groundAt || rig[GROUND]) return; rig[GROUND] = true; const p = rig.object.position; p.set = function (x, y, z) { this.x = x; this.y = groundAt(x, z); this.z = z; return this; }; p.set(e.x, 0, e.z);
  const land = rig.landing; rig.landing = function (q, i, to) { const s = land.call(this, q, i, to), c = cos(this.e.rot), n = sin(this.e.rot), x = s.p.x + q.pivot.x, z = s.p.z + q.pivot.z; s.p.y += groundAt(this.e.x + x * c + z * n, this.e.z - x * n + z * c) - groundAt(this.e.x, this.e.z); return s; };
}
// height of the land at a spot of a thing's own, seen from its foot
export const rise = (e, x, z) => { const c = cos(e.rot), s = sin(e.rot); return landAt(e.x + x * c + z * s, e.z - x * s + z * c) - groundAt(e.x, e.z); };
// leaves lying about after a blow, from step `from` on
export function litter(k, e, from, r, n, cols, { L = 0.12, W = 0.6, seed = 1, glow = 0, round = false } = {}) {
  const R = rng(seed + (hash(e.id, from) * 999 | 0)), l = []; for (let i = 0; i < n; i++) { const a = R() * TAU, q = r * (0.45 + 0.9 * R()), x = cos(a) * q, z = sin(a) * q, s = L * (0.7 + 0.6 * R()); l.push({ p: [x, rise(e, x, z) + 0.018 + 0.014 * R(), z], r: [0.06, R() * TAU, 0], L: s, W: s * W, c: cols[i % cols.length], bend: 0.05, fold: 0.12, sway: 0.03, glow }); }
  k.part('fall' + from, { hidden: true, pivot: [0, 0, 0], flat: true, size: 0.01 }); lay(k, leaves(l, { round }));
}
export const fallen = s => ({ fall1: { s: s > 0 ? 1 : 0 }, fall2: { s: s > 1 ? 1 : 0 }, fall3: { s: s > 2 ? 1 : 0 } });
export function spiral(r, turns, { y = 0, z = 0, grow = 1, n = 9, s = 1 } = {}) { const P = [], N = Math.round(turns * n); for (let i = 0; i <= N; i++) { const t = i / N, a = t * turns * TAU, q = r * (1 - t) ** grow; P.push([s * (cos(a) * q), y + sin(a) * q, z]); } return P; }
// which way to turn to look at the nearest path
const near = PATHS.flatMap(p => p.line); export const facing = (x, z) => { let b = 1e9, q = null; for (const p of near) { const d = (p[0] - x) ** 2 + (p[1] - z) ** 2; if (d < b) { b = d; q = p; } } if (hypot(CLEARING.x - x, CLEARING.z - z) < 12) q = [CLEARING.x, CLEARING.z]; return atan2(q[0] - x, q[1] - z); };
void X; void KINDS; void xf;
