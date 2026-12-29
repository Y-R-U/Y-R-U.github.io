// The Hosemaster: nine metres of wet hide that wind on to an iron wheel, a head with brass jaws, and the water. One skin, one skeleton, one draw call.
// At rest the body lies straight along z from 0 to LONG, the wheel stands at WHEEL, the water lies at JET; view.js puts every piece where it belongs.
import * as THREE from 'three';
import { tube as fullTube, ball, lathe, noise, rng } from '../../props/geo.js';
import { M } from './material.js';
const { sin, cos, PI, abs, min, max, round } = Math, TAU = PI * 2, tube = (p, r, o = {}) => fullTube(p.map(q => q.isVector3 ? q : new THREE.Vector3(...q)), r, o), smooth = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const STEP = 0.20, N = 45, LONG = STEP * (N - 1), WHEEL = [0, 0, -4], JET = 20, J = 5, WIND = 0.345, RIM = 0.52;
export const BONES = [...Array.from({ length: N }, (_, i) => ['s' + i, [0, 0, i * STEP]]), ['wheel', WHEEL], ['head', [0, 0, LONG]], ['up', [0, 0.035, LONG + 0.10]], ['low', [0, -0.035, LONG + 0.10]], ['frL', [0.075, 0.03, LONG - 0.02]], ['frR', [-0.075, 0.03, LONG - 0.02]], ...Array.from({ length: J }, (_, i) => ['j' + i, [0, 0, JET + i]])];
const ID = Object.fromEntries(BONES.map((b, i) => [b[0], i])), C3 = new THREE.Color();
export const idOf = n => ID[n];
// how thick it is, tail to neck
export const girth = z => { const t = z / LONG; return 0.034 + 0.052 * smooth(0, 0.35, t) + 0.030 * smooth(0.40, 0.72, t) * (1 - smooth(0.80, 0.94, t)) - 0.012 * smooth(0.84, 0.95, t) + 0.016 * smooth(0.965, 1, t); };
class Skin {
  constructor() { this.pos = []; this.nor = []; this.col = []; this.fx = []; this.si = []; this.sw = []; this.ix = []; }
  // bone: index or (x, y, z) => [bone, bone, share of the second].   x: what the material wants to know, number or (x, y, z, i) => number.   k: darker or lighter
  add(g, colour, bone, kind, { p, r, s, x = 0, ao = 1, k = null } = {}) {
    if (p || r || s) g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...(p || [0, 0, 0])), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(r || [0, 0, 0]))), new THREE.Vector3(...(s || [1, 1, 1]))));
    const o = this.pos.length / 3, P = g.attributes.position, Q = g.attributes.normal, f = (v, ...a) => typeof v === 'function' ? v(...a) : v; C3.set(colour);
    for (let i = 0; i < P.count; i++) { const a = P.getX(i), b = P.getY(i), c = P.getZ(i), q = typeof bone === 'function' ? bone(a, b, c) : [bone, 0, 0], m = k ? k(a, b, c, i) : 1; this.pos.push(a, b, c); this.nor.push(Q.getX(i), Q.getY(i), Q.getZ(i)); this.col.push(C3.r * m, C3.g * m, C3.b * m); this.fx.push(kind, f(x, a, b, c, i), f(ao, a, b, c, i), 0); this.si.push(q[0], q[1], 0, 0); this.sw.push(1 - q[2], q[2], 0, 0); }
    for (const i of g.index ? g.index.array : Array(P.count).keys()) this.ix.push(o + i); return this;
  }
  done() { const g = new THREE.BufferGeometry(), F = (n, a, s) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, s)); F('position', this.pos, 3); F('normal', this.nor, 3); F('color', this.col, 3); F('fx4', this.fx, 4); F('skinWeight', this.sw, 4); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.si, 4)); g.setIndex(this.ix); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.8, 0), 4.6); g.userData.triangles = this.ix.length / 3; return g; }
}
const along = (x, y, z) => { const f = min(N - 1.001, max(0, z / STEP)), i = f | 0; return [i, i + 1, f - i]; };
function sheet(nu, nv, f, flip = false) { const pos = [], ix = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) pos.push(...f(i / nu, j / nv)); for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; if (flip) ix.push(a, b, d, a, d, c); else ix.push(a, d, b, a, c, d); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; }
// a round shell whose seam does not show
function shell(nu, nv, f) { const g = sheet(nu, nv, f), Q = g.attributes.normal; for (let j = 0; j <= nv; j++) { const a = j * (nu + 1), b = a + nu, x = Q.getX(a) + Q.getX(b), y = Q.getY(a) + Q.getY(b), z = Q.getZ(a) + Q.getZ(b), l = Math.hypot(x, y, z) || 1; for (const i of [a, b]) Q.setXYZ(i, x / l, y / l, z / l); } return g; }
const HIDE = '#1f231d', BRASS = '#7c5424', IRON = '#4a4744', GUM = '#4a1a18', HORN = '#c9b98e';
export function hose() {
  const S = new Skin(), R = rng(12);
  // ---- the body: folds, a paler belly, and here and there a swelling that has never gone down
  const lump = z => 1 + 0.05 * noise(z * 2.1, 4) + 0.10 * max(0, noise(z * 0.8 + 3, 1)) ** 2;
  S.add(shell(12, 92, (u, v) => { const z = LONG * v, a = u * TAU, r = girth(z) * lump(z) * (1 + 0.035 * noise(cos(a) * 2 + z * 3, sin(a) * 2)), q = v > 0.999 ? 0.9 : v < 0.001 ? 0.1 : 1; return [cos(a) * r * q, sin(a) * r * q * (sin(a) < 0 ? 0.90 : 1), z]; }), HIDE, along, M.hide, { x: (x, y, z) => max(0, -y) / girth(z), k: (x, y, z) => 0.85 + 0.35 * noise(z * 3, x * 20) });
  // a ridge of knots down the back, thinning out towards the tail
  for (let i = 0; i < 26; i++) { const z = LONG - 0.18 - i * 0.165 - 0.05 * R(), r = girth(z) * lump(z), h = 0.020 + 0.022 * R() * (1 - i / 30); S.add(ball(0.020 + 0.010 * R(), h, 0.038, 6), HIDE, along, M.hide, { p: [0.012 * (R() - 0.5), r * 0.97, z], r: [-0.35, 0, 0], k: () => 0.7 }); }
  // brass bands that hold it together, and two patches somebody has put on it, with the stitches
  for (const z of [1.15, 3.05, 4.85, 6.35, 7.55]) { const r = girth(z) * lump(z), b = along(0, 0, z); S.add(lathe([[r * 0.99, -0.028], [r * 1.10, -0.022], [r * 1.13, 0], [r * 1.10, 0.022], [r * 0.99, 0.028]], 14, { crease: 50 }), BRASS, b[2] > 0.5 ? b[1] : b[0], M.brass, { p: [0, 0, z], r: [PI / 2, 0, 0] }); S.add(ball(0.020, 0.024, 0.022, 6), BRASS, b[2] > 0.5 ? b[1] : b[0], M.brass, { p: [r * 0.6, r * 0.95, z] }); }
  for (const [z, a0] of [[5.62, 0.9], [7.02, 2.0]]) { S.add(sheet(5, 4, (u, v) => { const zz = z + (v - 0.5) * 0.20, a = a0 + (u - 0.5) * 1.5, r = girth(zz) * lump(zz) * (abs(u - 0.5) > 0.45 || abs(v - 0.5) > 0.45 ? 1.0 : 1.05) + 0.003; return [cos(a) * r, sin(a) * r, zz]; }, true), '#6b4a34', along, M.patch, { x: 0.5 }); for (let i = 0; i < 8; i++) { const e = i < 4 ? -1 : 1, zz = z + e * 0.095, a = a0 - 0.55 + (i % 4) * 0.37, r = girth(zz) * lump(zz) + 0.006; S.add(tube([[cos(a) * r, sin(a) * r, zz - 0.022], [cos(a + 0.1) * (r + 0.006), sin(a + 0.1) * (r + 0.006), zz], [cos(a + 0.05) * r, sin(a + 0.05) * r, zz + 0.022]], 0.0045, { radial: 3, cap: false }), '#c8b48a', along, M.horn, { x: 0.8 }); } }
  // ---- the head
  const H = ID.head, Z = LONG;
  S.add(shell(14, 8, (u, v) => { const a = u * TAU, z = Z - 0.03 + 0.235 * v, w = [0.080, 0.112, 0.132, 0.138, 0.134, 0.124, 0.112, 0.100, 0.060][round(v * 8)], h = [0.080, 0.100, 0.112, 0.112, 0.104, 0.092, 0.080, 0.070, 0.040][round(v * 8)]; return [cos(a) * w, sin(a) * h * (sin(a) < 0 ? 0.80 : 1), z]; }), HIDE, H, M.hide, { x: (x, y) => max(0, -y) / 0.12, k: (x, y, z) => 0.75 + 0.3 * noise(x * 30, z * 30) });
  // brows: two heavy folds that never look pleased; and behind them horn that has worn through
  for (const s of [-1, 1]) {
    S.add(tube([[s * 0.030, 0.108, Z + 0.175], [s * 0.078, 0.122, Z + 0.125], [s * 0.128, 0.094, Z + 0.070], [s * 0.138, 0.052, Z + 0.015]], t => 0.026 * sin(PI * (0.18 + 0.72 * t)) + 0.004, { radial: 6 }), HIDE, H, M.hide, { k: () => 0.65 });
    S.add(tube([[s * 0.082, 0.098, Z + 0.035], [s * 0.112, 0.160, Z - 0.030], [s * 0.120, 0.205, Z - 0.115]], t => 0.022 * (1 - t) ** 0.7 + 0.001, { radial: 5, cap: false }), HORN, H, M.horn, { x: (x, y) => smooth(0.10, 0.2, y) });
    S.add(ball(0.034, 0.034, 0.030, 11), '#ffffff', H, M.eye, { p: [s * 0.107, 0.062, Z + 0.112], r: [0, s * 0.80, 0], x: (a, b, c) => { const d = [sin(s * 0.80), 0, cos(s * 0.80)], v = [(a - s * 0.107) / 0.034, (b - 0.062) / 0.034, (c - Z - 0.112) / 0.030]; return Math.acos(min(1, max(-1, (v[0] * d[0] + v[2] * d[2]) / (Math.hypot(...v) || 1)))) / PI * 2; } });
    // a sail of torn hide on either side, folded back until it means it
    const F = ID[s > 0 ? 'frL' : 'frR']; S.add(sheet(6, 3, (u, v) => { const a = -1.15 + 2.3 * u, rib = u * 6 % 2 < 0.5 ? 1 : 0.80, l = (0.06 + 0.20 * v) * (1 - 0.25 * abs(u - 0.45) * 2) * (v > 0.9 ? rib : 1); return [s * (0.075 + l * 0.62), 0.03 + sin(a) * l, Z - 0.02 - 0.30 * v * v * 0.5 + 0.10 * cos(a) * v - 0.12 * v]; }, s < 0), '#4b2f2a', F, M.fin, { x: (x, y, z, i) => (i / 7 | 0) / 3, k: (x, y, z, i) => i % 7 % 2 ? 0.75 : 1.25 }); for (let i = 0; i < 4; i++) { const a = -0.95 + i * 0.62; S.add(tube([[s * 0.080, 0.03 + sin(a) * 0.05, Z - 0.02], [s * (0.075 + 0.16 * 0.62), 0.03 + sin(a) * 0.17, Z - 0.09 + 0.06 * cos(a)], [s * (0.075 + 0.235 * 0.62), 0.03 + sin(a) * 0.245, Z - 0.27 + 0.10 * cos(a)]], t => 0.0085 * (1 - 0.8 * t), { radial: 4, cap: false }), HIDE, F, M.hide, {}); }
    // rubber that has come loose under the chin
    S.add(tube([[s * 0.045, -0.075, Z + 0.10], [s * 0.060, -0.135, Z + 0.09], [s * 0.050, -0.205, Z + 0.06], [s * 0.068, -0.255, Z + 0.07]], t => 0.010 * (1 - 0.75 * t), { radial: 4, cap: false }), HIDE, H, M.hide, { k: () => 0.6 });
  }
  // the collar: a big old coupling with lugs to turn it by
  S.add(lathe([[0.070, -0.060], [0.098, -0.056], [0.102, -0.030], [0.092, -0.024], [0.092, 0.010], [0.104, 0.016], [0.106, 0.040], [0.080, 0.046]], 16, { crease: 35 }), BRASS, H, M.brass, { p: [0, 0, Z - 0.075], r: [PI / 2, 0, 0], s: [1, 1, 0.98] }); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + 0.6; S.add(ball(0.020, 0.028, 0.026, 6), BRASS, H, M.brass, { p: [cos(a) * 0.108, sin(a) * 0.105, Z - 0.075], r: [0, 0, a - PI / 2] }); }
  // brass jaws, the upper with a hook to it. Outside, inside, and what is set along the edge
  const jaw = (up, len, w0, h0) => { const s = up ? 1 : -1, y0 = s * 0.020, zz = Z + 0.105, W = v => w0 * (1 - 0.50 * v ** 1.6) * (v > 0.99 ? 0.35 : 1), Hh = v => h0 * (1 - 0.42 * v) * (v > 0.99 ? 0.4 : 1), drop = v => up ? -0.052 * smooth(0.72, 1, v) : 0.010 * v, B = ID[up ? 'up' : 'low'], pt = (u, v, k) => { const a = u * PI; return [cos(a) * W(v) * k, y0 + s * (sin(a) * Hh(v) * k) + drop(v), zz + len * v]; };
    S.add(sheet(10, 7, (u, v) => pt(u, v, 1), up), BRASS, B, M.brass, { x: (x, y, z) => (z - zz) / len, k: (x, y, z) => 0.8 + 0.3 * noise(x * 24, z * 18) }); S.add(sheet(8, 5, (u, v) => pt(u, v, 0.86), !up), GUM, B, M.gum, { x: (x, y, z) => 1 - (z - zz) / len }); S.add(sheet(1, 7, (u, v) => { const p = pt(0, v, 1 - 0.14 * u); return p; }, !up), BRASS, B, M.brass, { x: 1 }); S.add(sheet(1, 7, (u, v) => pt(1, v, 1 - 0.14 * u), up), BRASS, B, M.brass, { x: 1 });
    // rivets, and a seam of old green along the ridge
    for (const v of [0.12, 0.38, 0.62]) for (const u of [0.2, 0.8]) { const p = pt(u, v, 1.01); S.add(ball(0.0095, 0.0095, 0.0095, 5), BRASS, B, M.brass, { p, x: 1 }); }
    const n = 8; for (let i = 0; i < n; i++) for (const e of [0, 1]) { const v = 0.10 + 0.86 * i / (n - 1), p = pt(e, v, 0.92), l = (0.040 + 0.022 * R()) * (i === n - 1 ? 1.7 : i === n - 2 ? 1.25 : 1) * (up ? 1 : 0.85); if (R() < 0.1) continue; S.add(tube([[p[0], p[1] + s * 0.008, p[2]], [p[0] * 0.98, p[1] - s * l * 0.55, p[2] + 0.004], [p[0] * 0.90, p[1] - s * l, p[2] + 0.012 * (R() - 0.2)]], t => 0.0115 * (1 - t) ** 0.8 + 0.0003, { radial: 4, cap: false }), HORN, B, M.horn, { x: (x, y) => min(1, abs(y - p[1]) / l) }); }
  };
  jaw(true, 0.310, 0.108, 0.072); jaw(false, 0.275, 0.098, 0.052);
  // the throat: a ring, and black behind it
  S.add(lathe([[0.030, 0], [0.052, -0.012], [0.070, 0.010], [0.058, 0.030], [0.044, 0.024]], 12, { crease: 60 }), BRASS, H, M.brass, { p: [0, 0, Z + 0.135], r: [PI / 2, 0, 0] }); S.add(ball(0.080, 0.062, 0.030, 9), '#0a0605', H, M.gum, { p: [0, 0, Z + 0.110], x: 1.2 });
  // ---- the wheel: two iron rims with cleats, bowed spokes, a drum between them
  const W = ID.wheel, [wx, wy, wz] = WHEEL, w = (g, c, k, o = {}) => S.add(g, c, W, k, { ...o, p: [wx + (o.p?.[0] || 0), wy + (o.p?.[1] || 0), wz + (o.p?.[2] || 0)] });
  for (const s of [-1, 1]) {
    w(lathe([[RIM - 0.060, -0.020], [RIM, -0.026], [RIM, 0.026], [RIM - 0.060, 0.020], [RIM - 0.060, -0.020]], 26, { crease: 30 }), IRON, M.iron, { p: [s * 0.235, 0, 0], r: [0, 0, PI / 2] });
    for (let i = 0; i < 13; i++) { const a = i / 13 * TAU; w(ball(0.036, 0.020, 0.028, 5), IRON, M.iron, { p: [s * 0.235, cos(a) * RIM, sin(a) * RIM], r: [a, 0, 0], k: () => 0.75 }); }
    for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + 0.2 * s; w(tube([[s * 0.300, cos(a) * 0.05, sin(a) * 0.05], [s * 0.315, cos(a + 0.12) * 0.24, sin(a + 0.12) * 0.24], [s * 0.240, cos(a) * (RIM - 0.045), sin(a) * (RIM - 0.045)]], t => 0.024 - 0.006 * sin(PI * t), { radial: 5, cap: false }), IRON, M.iron, {}); }
    w(lathe([[0, 0.050], [0.040, 0.048], [0.060, 0.020], [0.095, 0.012], [0.095, -0.030], [0, -0.030]], 12, { crease: 40 }), s > 0 ? BRASS : IRON, s > 0 ? M.brass : M.iron, { p: [s * 0.310, 0, 0], r: [0, 0, -s * PI / 2] });
  }
  w(lathe([[0.225, -0.235], [0.215, -0.10], [0.220, 0.10], [0.225, 0.235]], 16, { crease: 180 }), IRON, M.iron, { r: [0, 0, PI / 2], k: () => 0.55 });
  // a crank that has turned by itself for years
  w(tube([[0.350, 0, 0], [0.400, 0, 0], [0.405, 0.16, 0.04], [0.400, 0.185, 0.045], [0.500, 0.190, 0.045]], 0.016, { radial: 5 }), IRON, M.iron, {}); w(lathe([[0, 0], [0.022, 0.004], [0.027, 0.045], [0.020, 0.090], [0, 0.094]], 8), '#5a3a22', M.horn, { p: [0.485, 0.190, 0.045], r: [0, 0, -PI / 2], x: 0.1 });
  // ---- water
  S.add(shell(9, 24, (u, v) => { const z = (J - 1) * v, a = u * TAU, r = 0.045 + 0.20 * v ** 1.2; return [cos(a) * r, sin(a) * r, JET + z]; }), '#bfe2ea', (x, y, z) => { const f = min(J - 1.001, max(0, z - JET)), i = f | 0; return [ID.j0 + i, ID.j0 + i + 1, f - i]; }, M.water, { x: (x, y, z) => (z - JET) / (J - 1) });
  return S.done();
}
let made = null; export const grownHose = () => made ||= hose(); export const forget = () => { made?.dispose(); made = null; };
