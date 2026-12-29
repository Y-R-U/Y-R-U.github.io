// The Hollow Log: a trunk that opens lengthwise at one end, fourteen roots to run on, and the three logs it lies among. One skin, one skeleton, one draw call.
import * as THREE from 'three';
import { tube as fullTube, ball, noise, rng } from '../../props/geo.js';
import { LOG as WOOD, bark, trunk, growth } from '../../places/bush/hollow.js';
import { M } from './material.js';
const { sin, cos, PI, abs, min, max, hypot } = Math, TAU = PI * 2, tube = (p, r, o = {}) => fullTube(p.map(q => q.isVector3 ? q : new THREE.Vector3(...q)), r, o), smooth = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const H = 0.80, R = 0.42, HINGE = 0.52, NOSE = 1.62, TAIL = -1.60, PAIRS = 7;
// along the body, back to front
export const SPINE = [['tail', -1.20], ['back', -0.72], ['mid', -0.18], ['neck', 0.32]];
export const LEGS = Array.from({ length: PAIRS * 2 }, (_, i) => { const s = i % 2 ? -1 : 1, k = i >> 1, z = -1.28 + k * 0.265 + (s > 0 ? 0.05 : -0.06), l = 1 + 0.16 * sin(i * 2.7 + 1) + (k === PAIRS - 1 ? 0.18 : 0); return { s, k, z, l, hip: [s * 0.30, H - 0.10, z], knee: [s * (0.30 + 0.44 * l), H + 0.40 * l * (0.8 + 0.3 * sin(i * 5.1)), z + 0.10 * sin(i * 1.9) + (k - 3) * 0.03], foot: [s * (0.66 + 0.48 * l), 0.03, z + 0.17 * sin(i * 3.1) + (k - 3) * 0.12] }; });
export const BONES = (() => { const l = [['mid', -1, [0, H, -0.18]], ['back', 0, [0, H, -0.72]], ['tail', 1, [0, H, -1.20]], ['neck', 0, [0, H, 0.32]], ['up', 3, [0, H, HINGE]], ['low', 3, [0, H, HINGE]]]; const near = z => z < -0.96 ? 2 : z < -0.45 ? 1 : z < 0.10 ? 0 : 3;
  LEGS.forEach((q, i) => { l.push(['hip' + i, near(q.z), q.hip]); l.push(['knee' + i, l.length - 1, q.knee]); l.push(['foot' + i, l.length - 1, q.foot]); }); for (let i = 0; i < 3; i++) l.push(['log' + i, -1, [0, 0, 0]]); return l; })();
const ID = Object.fromEntries(BONES.map((b, i) => [b[0], i])), C3 = new THREE.Color();
// how much of each piece of the spine is in a point at z
const spine = z => { const s = SPINE; if (z <= s[0][1]) return [ID.tail, 0, 0]; for (let i = 0; i < 3; i++) if (z < s[i + 1][1]) { const k = smooth(0.15, 0.85, (z - s[i][1]) / (s[i + 1][1] - s[i][1])); return [ID[s[i][0]], ID[s[i + 1][0]], k]; } return [ID.neck, 0, 0]; };
class Skin {
  constructor() { this.pos = []; this.nor = []; this.col = []; this.fx = []; this.si = []; this.sw = []; this.ix = []; }
  // bone: index or z => [bone, bone, share of the second].   x: what the material wants to know, a number or (x, y, z, i) => number
  add(g, bone, kind, { colour = null, x = 0, piece = 0, ao = 1, k = null } = {}) {
    const o = this.pos.length / 3, P = g.attributes.position, N = g.attributes.normal, rgb = g.attributes.rgb; if (colour) C3.set(colour);
    for (let i = 0; i < P.count; i++) { const a = P.getX(i), b = P.getY(i), c = P.getZ(i), q = typeof bone === 'function' ? bone(a, b, c) : [bone, 0, 0], m = k ? k(a, b, c) : 1; this.pos.push(a, b, c); this.nor.push(N.getX(i), N.getY(i), N.getZ(i)); if (rgb && !colour) this.col.push(rgb.getX(i) * m, rgb.getY(i) * m, rgb.getZ(i) * m); else this.col.push(C3.r * m, C3.g * m, C3.b * m); this.fx.push(kind, typeof x === 'function' ? x(a, b, c, i) : x, typeof ao === 'function' ? ao(a, b, c, i) : ao, piece); this.si.push(q[0], q[1], 0, 0); this.sw.push(1 - q[2], q[2], 0, 0); }
    for (const i of g.index ? g.index.array : Array(P.count).keys()) this.ix.push(o + i); return this;
  }
  done() { const g = new THREE.BufferGeometry(), F = (n, a, s) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, s)); F('position', this.pos, 3); F('normal', this.nor, 3); F('color', this.col, 3); F('fx4', this.fx, 4); F('skinWeight', this.sw, 4); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.si, 4)); g.setIndex(this.ix); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.6, 0), 3); g.userData.triangles = this.ix.length / 3; return g; }
}
// the outline of hollow.js laid along z at height H; a: 0 = its left side, a quarter = top
const skinAt = (a, z, v = 1) => { const [r, d] = bark(a, z, v, R); return [cos(a) * r, H + sin(a) * r * 0.96, z, d]; };
const BARK = [0.098, 0.068, 0.043], DEEP = [0.022, 0.014, 0.009], MOSS = [0.090, 0.115, 0.028], GUM = [0.075, 0.020, 0.012];
const hide = (a, z, d) => { const up = max(0, sin(a)), m = 0.75 * up * up * min(1, max(0, noise(z * 1.6 + 4, cos(a) * 2) * 2 + 0.25)) * (1 - d * 0.6), w = 0.85 + 0.4 * noise(z * 5, a * 3); return BARK.map((q, i) => { const c = q + (DEEP[i] - q) * d * 0.9; return (c + (MOSS[i] - c) * m) * w; }); };
// a grid of points, u across and v along
function sheet(nu, nv, f, flip = false) { const pos = [], col = [], x = [], ix = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const q = f(i / nu, j / nv); pos.push(q[0], q[1], q[2]); col.push(...q[3]); x.push(q[4]); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; if (flip) ix.push(a, b, d, a, d, c); else ix.push(a, d, b, a, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('rgb', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(ix); g.computeVertexNormals(); g.userData.x = x; return g; }
// the way the two halves have torn: how far up or down the split runs at z, on side s
const tear = (z, s) => 0.10 * noise(z * 4.2 + 1, s * 3) + 0.05 * sin(z * 17 + s) * (z > HINGE + 0.1 ? 1 : 0);
export function log() {
  const S = new Skin(), T = q => (a, b, c, i) => q.userData.x[i];
  // the closed part, back to front, and the torn end behind
  { const n = 16, g = sheet(n, 12, (u, v) => { const a = -u * TAU, z = TAIL + (HINGE + 0.06 - TAIL) * v + (v < 0.01 ? 0.11 * noise(cos(a) * 3, sin(a) * 3) : 0), q = skinAt(a, z); return [q[0], q[1], q[2], hide(a, z, q[3]), q[3]]; }); S.add(g, (x, y, z) => spine(z), M.bark, { x: T(g) });
    const e = sheet(n, 4, (u, v) => { const a = -u * TAU, k = [1, 0.86, 0.70, 0.55, 0.02][Math.round(v * 4)], q = skinAt(a, TAIL), z = TAIL + 0.11 * noise(cos(a) * 3, sin(a) * 3) + [0, -0.02, 0.05, 0.40, 0.55][Math.round(v * 4)]; return [q[0] * k, H + (q[1] - H) * k, z, v < 0.4 ? [0.30, 0.165, 0.070] : v < 0.6 ? [0.10, 0.05, 0.022] : [0.02, 0.012, 0.008], v]; }, true); S.add(e, (x, y, z) => spine(z), M.wood, { x: T(e) }); }
  // two halves of a mouth: bark outside, wet wood inside, and everything along the tear that used to hold it together
  for (const [name, s] of [['up', 1], ['low', -1]]) { const B = ID[name], L = NOSE - HINGE, at = (u, z) => { const a = s > 0 ? u * PI : -u * PI, t0 = tear(z, 1), t1 = tear(z, -1), e = 1 - abs(u * 2 - 1), q = skinAt(a, z); q[1] += (u < 0.5 ? t0 : t1) * (1 - smooth(0, 0.45, e)); return [q, a]; }, tip = (u, v) => v > 0.99 ? 0.10 * noise(u * 9 + s * 3, 2) : 0;
    const o = sheet(10, 6, (u, v) => { const z = HINGE + L * v + tip(u, v), [q, a] = at(u, z); return [q[0], q[1], z, hide(a, z, q[3]), q[3]]; }, s > 0); S.add(o, B, M.bark, { x: T(o) });
    const n = sheet(10, 6, (u, v) => { const z = HINGE + (L - 0.02) * v + tip(u, v), [q] = at(u, z), k = v > 0.98 ? 0.90 : 0.78 - 0.10 * (1 - v), rib = 1 + 0.05 * sin(z * 34 + 2 * sin(u * 9)); const d = 1 - v; return [q[0] * k * rib, H + (q[1] - H) * k * rib, z, v > 0.98 ? [0.13, 0.07, 0.03] : GUM.map(c => c * (0.5 + 0.8 * v)), d]; }, s < 0); S.add(n, B, M.gum, { x: T(n) });
    // lips of raw wood
    for (const e of [0, 1]) { const r = sheet(1, 8, (u, v) => { const z = HINGE + 0.04 + (L - 0.05) * v, [q] = at(e, z), k = 1.0 - 0.24 * u; return [q[0] * k, H + (q[1] - H) * k - s * 0.012 * sin(PI * u), z, [0.15 - 0.07 * u, 0.075 - 0.04 * u, 0.030 - 0.018 * u], 0.2]; }, (s > 0) === (e > 0)); S.add(r, B, M.wood, { x: 0.2 }); }
    // splinters. No two agree about where the mouth is
    const Q = rng(s > 0 ? 21 : 34); for (const e of [0, 1]) for (let i = 0; i < 11; i++) { const v = (i + 0.4 + 0.5 * Q()) / 11, z = HINGE + 0.14 + (L - 0.16) * v, [q] = at(e, z), long = (0.13 + 0.25 * Q() ** 1.5) * (0.65 + 0.6 * v), x = q[0] * (0.90 - 0.06 * Q()), y = H + (q[1] - H) * 0.9, lean = 0.05 * (Q() - 0.5); const g = tube([[x, y + s * 0.05, z], [x * 0.98, y - s * long * 0.5, z + lean], [x * (0.90 - 0.1 * Q()), y - s * long, z + lean * 2.4]], t => (0.030 + 0.022 * long * 4) * (1 - t) ** 0.8 + 0.0002, { radial: 4, cap: false }); S.add(g, B, M.tooth, { colour: i % 3 ? '#d8c39a' : '#a88a62', x: (a, b) => min(1, abs(b - y) / long) }); }
    for (let i = 0; i < 9; i++) { const u = 0.12 + 0.76 * i / 8, long = 0.14 + 0.20 * Q(), [q] = at(u, NOSE - 0.04), x = q[0] * 0.88, y = H + (q[1] - H) * 0.88; S.add(tube([[x, y, NOSE - 0.12], [x * 0.95, y - s * long * 0.25, NOSE + 0.02], [x * 0.78, y - s * long, NOSE + 0.07 + 0.05 * Q()]], t => 0.036 * (1 - t) ** 0.8 + 0.0002, { radial: 4, cap: false }), B, M.tooth, { colour: i % 2 ? '#d2bb90' : '#a58457', x: (a, b) => min(1, abs(b - y) / long) }); } }
  // what looks out of it, far back: more than two, and not in pairs
  for (const [x, y, z, r] of [[-0.11, 0.09, 0.78, 0.040], [0.09, 0.13, 0.72, 0.052], [0.18, 0.01, 0.82, 0.028], [-0.20, 0.00, 0.76, 0.034], [-0.01, 0.20, 0.78, 0.024], [0.02, 0.02, 0.72, 0.026], [-0.08, -0.08, 0.80, 0.020]]) { const g = ball(r, r, r * 0.8, 6); g.translate(x, H + y, z); S.add(g, ID.neck, M.eye, { colour: '#ffffff', x: (a, b, c) => hypot(a - x, b - H - y) / r, piece: 0 }); }
  { const g = sheet(12, 3, (u, v) => { const a = -u * TAU, k = [0.80, 0.55, 0.28, 0.01][Math.round(v * 3)]; return [cos(a) * R * k, H + sin(a) * R * k, HINGE + 0.12 - 0.22 * v, [0.10, 0.03, 0.01], 1]; }); S.add(g, ID.neck, M.gum, { x: 1 }); }
  // roots it walks on: up out of the flank, a knee, and down to a point that has worn itself sharp
  LEGS.forEach((q, i) => { const w = 0.90 + 0.35 * abs(sin(i * 4.1)), A = q.hip, K = q.knee, F = q.foot, j = k => 0.045 * sin(i * 7.3 + k * 5), hue = i % 3 ? '#4a3a2c' : '#3b2e24', mid = (a, b, t, o) => [a[0] + (b[0] - a[0]) * t + o * 0.5, a[1] + (b[1] - a[1]) * t + abs(o), a[2] + (b[2] - a[2]) * t + o];
    S.add(tube([[A[0] * 0.55, A[1] - 0.04, A[2]], A, mid(A, K, 0.5, j(1)), K], t => (0.092 - 0.044 * t) * w, { radial: 5 }), ID['hip' + i], M.root, { colour: hue, x: (x, y) => smooth(0.10, 0.0, abs(y - K[1])) * 0.8 });
    S.add(tube([[K[0] - q.s * 0.02, K[1] + 0.012, K[2]], mid(K, F, 0.3, j(2)), mid(K, F, 0.65, j(3)), [F[0], F[1] + 0.10, F[2]], [F[0] + q.s * 0.02, -0.03, F[2] + 0.015]], t => (0.056 * (1 - t) ** 0.8 + 0.006) * w, { radial: 4, cap: false }), ID['knee' + i], M.root, { colour: hue, x: (x, y) => smooth(0.12, 0.0, abs(y - K[1])) * 0.8 });
    if (i % 2 === (i >> 1) % 2) { const m = mid(K, F, 0.4, 0); S.add(tube([m, [m[0] + q.s * 0.10, m[1] - 0.02, m[2] + 0.06], [m[0] + q.s * 0.13, m[1] - 0.16, m[2] + 0.10]], t => 0.017 * (1 - 0.8 * t), { radial: 4 }), ID['knee' + i], M.root, { colour: hue }); } });
  // stumps, shelves and moss, as on the others: turned from along x to along z
  for (const { x, g } of growth(1, 0.65)) { if (x > 0.45) continue; const n = g.clone(); n.rotateY(-PI / 2); const P = n.attributes.position; for (let i = 0; i < P.count; i++) P.setY(i, P.getY(i) + H - WOOD.y); S.add(n, (a, b, c) => spine(c), M.wood, { x: 0 }); }
  // the three as they lie
  for (let v = 1; v <= 3; v++) { const B = ID['log' + (v - 1)], side = g => { g.rotateY(-PI / 2); return g; }; const N = 12, t = side(trunk(v, { n: N, m: 7 })), rows = t.attributes.position.count / N; S.add(t, B, M.bark, { piece: v, x: (x, y, z, i) => { const row = i / N | 0; return row < 5 || row > rows - 6 ? 0 : bark(Math.atan2(y - WOOD.y, x), z, v)[1]; }, ao: (x, y) => 0.55 + 0.45 * smooth(0, 0.35, y) }); for (const { g } of growth(v, 0.33)) S.add(side(g.clone()), B, M.wood, { piece: v }); }
  return S.done();
}
