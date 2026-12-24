// Shapes of the hero's tool in the magical world: old steel, leather, bone. Metres, grip at the origin, +y up the handle, +z the working edge.
// Every part is one stiff piece that slides out of the grip (tool.js). Each names a material, the tier it first appears at, and how far it turns on the way.
import * as THREE from 'three';
export const SLOT = { wood: 0, steel: 1, iron: 2, glow: 3, hide: 4, bone: 5, straw: 6, flame: 7 };
const { PI, sin, cos, abs, max, min, hypot } = Math, TAU = PI * 2, V = new THREE.Vector3();
const ss = (a, b, x) => { x = min(1, max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k;
const hash = n => { const s = sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

// A list of triangles: position, normal, edge (1 = ground bright by use)
class Piece {
  constructor() { this.p = []; this.n = []; this.e = []; }
  tri(a, b, c, na, nb, nc) {
    if (!na) { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = hypot(...n); if (l < 1e-12) return this; na = nb = nc = n.map(x => x / l); }
    this.p.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]); this.n.push(...na, ...nb, ...nc); this.e.push(a[3] || 0, b[3] || 0, c[3] || 0); return this;
  }
  quad(a, b, c, d, n) { return n ? this.tri(a, b, c, n[0], n[1], n[2]).tri(a, c, d, n[0], n[2], n[3]) : this.tri(a, b, c).tri(a, c, d); }
  map(f, fn = f) { for (let i = 0; i < this.p.length; i += 3) { V.fromArray(this.p, i); f(V); V.toArray(this.p, i); V.fromArray(this.n, i); fn(V); V.normalize().toArray(this.n, i); } return this; }
  at(x, y, z) { return this.map(v => v.set(v.x + x, v.y + y, v.z + z), () => {}); }
  turn(axis, a) { return this.map(v => v.applyAxisAngle(axis, a)); }
  add(q) { this.p.push(...q.p); this.n.push(...q.n); this.e.push(...q.e); return this; }
}
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
// A plate: f(u, v) -> [z, y, half thickness, edge]; u and v run from 0 to 1
function sheet(nu, nv, f) {
  const o = new Piece(), g = [[], []]; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const [z, y, t, e] = f(i / nu, j / nv); g[0].push([t, y, z, e]); g[1].push([-t, y, z, e]); }
  const w = nu + 1; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * w + i, b = a + 1, c = a + w + 1, d = a + w; o.quad(g[0][a], g[0][d], g[0][c], g[0][b]); o.quad(g[1][a], g[1][b], g[1][c], g[1][d]); }
  const rim = (a, b) => o.quad(g[0][a], g[0][b], g[1][b], g[1][a]); for (let i = 0; i < nu; i++) { rim(i, i + 1); rim(nv * w + i + 1, nv * w + i); } for (let j = 0; j < nv; j++) { rim((j + 1) * w, j * w); rim(j * w + nu, (j + 1) * w + nu); } return o;
}
// A bar along a path in the plane of y and z: path(k) -> [y, z], r(k) -> [across, in the plane]
function sweep(n, sides, path, r, { flat = false, phase = 0.5, edge = 0 } = {}) {
  const o = new Piece(), R = [], N = []; for (let i = 0; i <= n; i++) {
    const k = i / n, a = path(max(0, k - 0.01)), b = path(min(1, k + 0.01)), c = path(k), l = hypot(b[0] - a[0], b[1] - a[1]) || 1, ty = (b[0] - a[0]) / l, tz = (b[1] - a[1]) / l, [p, q] = r(k), ring = [], nor = [];
    for (let s = 0; s < sides; s++) { const w = (s + phase) / sides * TAU, x = cos(w), y = sin(w); ring.push([x * p, c[0] - y * q * tz, c[1] + y * q * ty, edge]); const m = hypot(x / p, y / q); nor.push([x / p / m, -y / q / m * tz, y / q / m * ty]); } R.push(ring); N.push(nor);
  }
  for (let i = 0; i < n; i++) for (let s = 0; s < sides; s++) { const t = (s + 1) % sides; o.quad(R[i][s], R[i][t], R[i + 1][t], R[i + 1][s], flat ? null : [N[i][s], N[i][t], N[i + 1][t], N[i + 1][s]]); }
  for (let s = 1; s < sides - 1; s++) { o.tri(R[0][0], R[0][s + 1], R[0][s]); o.tri(R[n][0], R[n][s], R[n][s + 1]); } return o;
}
// Turned on the lathe, smooth round, hard along the profile
function lathe(p, sides = 12, { flat = false } = {}) {
  const o = new Piece(); for (let i = 0; i < p.length - 1; i++) { const [r0, y0, e0] = p[i], [r1, y1, e1] = p[i + 1], l = hypot(r1 - r0, y1 - y0) || 1, nr = (y1 - y0) / l, ny = (r0 - r1) / l;
    for (let s = 0; s < sides; s++) { const a = s / sides * TAU, b = (s + 1) / sides * TAU, P = (r, y, w, e) => [cos(w) * r, y, sin(w) * r, e], n = w => [cos(w) * nr, ny, sin(w) * nr]; o.quad(P(r0, y0, a, e0), P(r1, y1, a, e1), P(r1, y1, b, e1), P(r0, y0, b, e0), flat ? null : [n(a), n(a), n(b), n(b)]); } } return o;
}
const box = (x, y, z, c = 0.006) => { const o = new Piece(), k = [[x, y - c, z - c], [x - c, y, z - c], [x - c, y - c, z]]; const f = (s, g) => { for (const m of [1, -1]) { const q = g(m); m * s > 0 ? o.quad(...q) : o.quad(q[3], q[2], q[1], q[0]); } };
  f(1, m => [[m * x, -k[0][1], k[0][2]], [m * x, -k[0][1], -k[0][2]], [m * x, k[0][1], -k[0][2]], [m * x, k[0][1], k[0][2]]]); f(1, m => [[-k[1][0], m * y, k[1][2]], [k[1][0], m * y, k[1][2]], [k[1][0], m * y, -k[1][2]], [-k[1][0], m * y, -k[1][2]]]); f(1, m => [[k[2][0], -k[2][1], m * z], [k[2][0], k[2][1], m * z], [-k[2][0], k[2][1], m * z], [-k[2][0], -k[2][1], m * z]]);
  const bev = (a, b, c2, d, want) => { const u = V.fromArray(b).sub(new THREE.Vector3(...a)), v = new THREE.Vector3(...c2).sub(new THREE.Vector3(...a)); u.clone().cross(v).dot(want) > 0 ? o.quad([...a, 1], [...b, 1], [...c2, 1], [...d, 1]) : o.quad([...d, 1], [...c2, 1], [...b, 1], [...a, 1]); };
  for (const p of [1, -1]) for (const q of [1, -1]) { bev([p * x, q * (y - c), z - c], [p * x, q * (y - c), c - z], [p * (x - c), q * y, c - z], [p * (x - c), q * y, z - c], new THREE.Vector3(p, q, 0)); bev([p * x, y - c, q * (z - c)], [p * x, c - y, q * (z - c)], [p * (x - c), c - y, q * z], [p * (x - c), y - c, q * z], new THREE.Vector3(p, 0, q)); bev([x - c, p * y, q * (z - c)], [c - x, p * y, q * (z - c)], [c - x, p * (y - c), q * z], [x - c, p * (y - c), q * z], new THREE.Vector3(0, p, q)); }
  for (const p of [1, -1]) for (const q of [1, -1]) for (const s of [1, -1]) { const a = [p * x, q * (y - c), s * (z - c), 1], b = [p * (x - c), q * y, s * (z - c), 1], d = [p * (x - c), q * (y - c), s * z, 1]; p * q * s > 0 ? o.tri(a, b, d) : o.tri(a, d, b); } return o; };
const both = f => [f(1), f(-1)], join = l => l.reduce((a, b) => a.add(b), new Piece());

// ---- shared pieces
// leather wound round a core, in a few lengths so that it can slide out like the rest
const grip = (a, b, r) => ['hide', (() => { const p = [[r * 0.82, a]], n = Math.round((b - a) / 0.0085); for (let i = 0; i <= n; i++) p.push([r * (i % 2 ? 1.06 : 0.93) * (1 - 0.07 * cos(i / n * TAU)), a + (b - a) * i / n]); p.push([r * 0.82, b]); return lathe(p, 10).map(v => { v.x *= 0.86; }, () => {}); })()];
const ringOf = (kind, r, y, h, tier = 0) => [kind, lathe([[r * 0.8, y - h], [r * 1.12, y - h, 0.9], [r * 1.24, y - h * 0.35], [r * 1.24, y + h * 0.35], [r * 1.12, y + h, 0.9], [r * 0.8, y + h]], 12), tier];
// a knuckle of bone at the end of the handle
const knuckle = (y, s = 1) => ['bone', lathe([[0.001, y - 0.030 * s], [0.013 * s, y - 0.026 * s], [0.021 * s, y - 0.014 * s, 0.5], [0.0195 * s, y - 0.002 * s], [0.013 * s, y + 0.008 * s], [0.015 * s, y + 0.016 * s]], 10).map(v => { v.x *= 0.85 + 0.2 * abs(v.z) / 0.02; }, () => {})];
const pole = (a, b, r, sway = 0) => ['wood', sweep(10, 8, k => [mix(a, b, k), sway * sin(k * PI)], k => { const q = r * (1.1 - 0.18 * sin(k * PI) + 0.05 * sin(k * 23)); return [q, q * 1.12]; })];
// strokes cut into the metal, filled with light: [z, y, z, y] lists in units of s
const MARKS = [[[0, -1, 0, 1], [0, 0.9, 0.55, 0.35], [0, 0.2, 0.55, -0.35]], [[0, -1, 0, 1], [-0.5, 0.55, 0.5, -0.1]], [[-0.4, -1, -0.4, 1], [-0.4, 1, 0.45, 0.35], [0.45, 0.35, -0.4, -0.2]], [[0, -1, 0, 1], [-0.5, 0.95, 0, 0.35], [0.5, 0.95, 0, 0.35]], [[-0.45, -1, 0.45, 0], [0.45, 0, -0.45, 1]]];
const cut = (x, z0, y0, z1, y1, w) => { const l = hypot(z1 - z0, y1 - y0) || 1, a = -(y1 - y0) / l * w, b = (z1 - z0) / l * w, q = [[x, y0 - 0, z0], [x, y0 + b, z0 + a], [x, y1 + b, z1 + a], [x, y1 - b, z1 - a], [x, y0 - b, z0 - a]].slice(1), o = new Piece(); const n = x > 0 ? [1, 0, 0] : [-1, 0, 0]; o.quad(q[0], q[1], q[2], q[3], [n, n, n, n]); return o; };
const mark = (i, x, y, z, s, tier = 0) => ['glow', join(MARKS[i % MARKS.length].map(([a, b, c, d]) => cut(x, z + a * s, y + b * s, z + c * s, y + d * s, max(0.0009, s * 0.12)))), tier];
const marks = (list, tier = 0) => list.flatMap(([i, x, y, z, s]) => both(k => mark(i, x * k, y, z, s, tier)));

const FORMS = {
  sword: () => {
    const Y0 = 0.085, L = 0.69, nick = y => hash(Math.round(y * 160)) > 0.86 ? 0.0022 + 0.002 * hash(Math.round(y * 160) + 3) : 0;
    const half = y => { const k = (y - Y0) / L; return (0.0315 - 0.0075 * k) * (1 - ss(0.86, 1.0, k) * 0.97) * (1 + 0.05 * ss(0.12, 0, k)); };
    // three plates that lie into each other with slanting seams
    const blade = (a, b) => sheet(8, Math.max(4, Math.round((b - a) / 0.017)), (u, v) => { const s = u * 2 - 1, q = abs(s), slope = s * 0.016, y = mix(a > Y0 ? a + slope : a, b < Y0 + L ? b + slope : b, v), w = half(y); const t = q > 0.99 ? 0.0004 : q > 0.7 ? 0.0052 : q > 0.45 ? 0.0066 : q > 0.2 ? 0.0064 : 0.0040; return [s * (w - (q > 0.99 ? nick(y + (s > 0 ? 0.4 : 0)) : 0)), y, t * (1 - 0.35 * (y - Y0) / L) * min(1, w / 0.012), q > 0.99 ? 1 : 0]; });
    return { core: [0, 0.078, 0, 0.019], parts: [
      grip(-0.088, 0.052, 0.0165), ringOf('bone', 0.0165, -0.092, 0.006), ringOf('bone', 0.0165, 0.052, 0.005), ['iron', lathe([[0.001, -0.142], [0.016, -0.138, 0.6], [0.023, -0.122, 0.7], [0.021, -0.108], [0.013, -0.098]], 8, { flat: true })],
      ['iron', sweep(12, 6, k => { const z = (k * 2 - 1) * 0.098; return [0.071 - 0.9 * z * z + 26 * z ** 4, z]; }, k => { const q = abs(k * 2 - 1); return [0.0105 - 0.003 * q + 0.004 * ss(0.86, 1, q), 0.0115 - 0.004 * q + 0.005 * ss(0.86, 1, q)]; }, { flat: true, edge: 0.55 })],
      ['iron', box(0.0135, 0.019, 0.026, 0.005).at(0, 0.073, 0)],
      ['steel', blade(Y0, 0.335), 0, 0], ['steel', blade(0.338, 0.562), 0, 0], ['steel', blade(0.565, Y0 + L), 0, 0],
      ...marks([[0, 0.0070, 0.150, 0, 0.0095], [1, 0.0069, 0.187, 0, 0.0095], [2, 0.0067, 0.224, 0, 0.0095], [3, 0.0065, 0.261, 0, 0.0095]]), ...marks([[4, 0.0060, 0.385, 0, 0.0085], [0, 0.0059, 0.418, 0, 0.0085], [2, 0.0057, 0.451, 0, 0.0085]], 2), ...marks([[1, 0.0052, 0.59, 0, 0.0075], [3, 0.0051, 0.62, 0, 0.0075]], 3),
      ringOf('iron', 0.0185, -0.02, 0.004, 1), ...both(k => ['iron', sweep(6, 5, q => [0.075 + 0.062 * q, k * (0.034 + 0.006 * sin(q * PI))], q => [0.0055 * (1 - 0.8 * q), 0.0055 * (1 - 0.7 * q)], { flat: true, edge: 0.6 }), 2]),
      ...both(k => ['steel', sweep(6, 4, q => [0.118 + 0.05 * q, k * (0.031 + 0.017 * q - 0.004 * q * q)], q => [0.0042 * (1 - q) + 0.0003, 0.010 * (1 - q) + 0.0003], { flat: true, phase: 0, edge: 0.8 }), 4]), mark(4, 0.0142, 0.073, 0, 0.011, 4), mark(4, -0.0142, 0.073, 0, 0.011, 4),
    ] };
  },
  axe: () => {
    const Yh = 0.4, blade = (z0, z1, hid = 0) => sheet(7, 12, (u, v) => { const s = v * 2 - 1, out = 0.158 - 0.030 * s * s - (s < 0 ? 0.012 * s * s : 0), z = mix(z0, z1, u) * (out / 0.158), k = max(0, z - 0.02) / 0.138, h = s < 0 ? 0.034 + 0.115 * k ** 1.55 : 0.034 + 0.068 * k ** 1.7, last = u > 0.99 && !hid; const nk = last && hash(v * 31 + 2) > 0.72 ? 0.0028 : 0; return [z - nk, Yh + s * h, last ? 0.0005 : mix(0.017, 0.0055, min(1, k * 1.25)), last ? 1 : abs(s) > 0.99 ? 0.6 : 0]; });
    return { core: [0, Yh, 0, 0.017], parts: [
      pole(-0.13, 0.455, 0.0135, 0.010), grip(-0.10, 0.07, 0.0175), knuckle(-0.135), ringOf('bone', 0.0165, 0.078, 0.005), ['iron', box(0.0185, 0.044, 0.028, 0.006).at(0, Yh, 0.002)], ['iron', sweep(5, 5, k => [Yh + 0.004 - 0.022 * k * k, -0.024 - 0.062 * k], k => [0.0135 * (1 - 0.75 * k), 0.020 * (1 - 0.8 * k)], { flat: true, edge: 0.7 })],
      ['steel', blade(0.022, 0.086, 1), 0, 0], ['steel', blade(0.084, 0.158), 0, 0], ['iron', lathe([[0.011, 0.44], [0.015, 0.445, 0.6], [0.013, 0.468], [0.001, 0.474]], 8, { flat: true })],
      ...marks([[1, 0.0185 * 0.78, Yh + 0.012, 0.050, 0.013], [2, 0.0185 * 0.78, Yh - 0.022, 0.053, 0.012]]), ...marks([[0, 0.0110, Yh - 0.014, 0.080, 0.012], [3, 0.0108, Yh + 0.022, 0.080, 0.012]], 2), ...marks([[4, 0.0192, Yh, 0.002, 0.016]], 3),
      ringOf('iron', 0.0155, 0.33, 0.005, 1), ringOf('iron', 0.0155, 0.20, 0.004, 2), ...both(k => ['iron', sweep(5, 4, q => [Yh + k * (0.044 - 0.004 * q), 0.012 + 0.052 * q], q => [0.010 * (1 - 0.8 * q), 0.0065 * (1 - 0.6 * q)], { flat: true, edge: 0.7 }), 3]), ['steel', sweep(5, 4, q => [0.472 + 0.066 * q, 0], q => [0.0085 * (1 - 0.95 * q), 0.0085 * (1 - 0.95 * q)], { flat: true, phase: 0, edge: 0.6 }), 4],
    ] };
  },
  pick: () => {
    const Yh = 0.41, tine = (k, a, b) => sweep(6, 4, q => { const u = mix(a, b, q); return [Yh + 0.012 - 0.066 * u ** 2.2, k * 0.24 * u]; }, q => { const u = mix(a, b, q), w = 1 - 0.94 * u ** 1.5; return [0.0175 * w, 0.0225 * w]; }, { flat: true, phase: 0, edge: b > 0.9 ? 0.9 : 0.25 });
    return { core: [0, Yh + 0.014, 0, 0.02], parts: [
      pole(-0.13, 0.45, 0.0135, -0.006), grip(-0.10, 0.07, 0.0175), knuckle(-0.135), ringOf('bone', 0.0165, 0.078, 0.005), ['iron', box(0.0225, 0.034, 0.036, 0.007).at(0, Yh + 0.008, 0)], ...both(k => ['steel', tine(k, 0.12, 0.56), 0, 0]), ...both(k => ['steel', tine(k, 0.55, 1), 0, 0]),
      ...marks([[4, 0.0230, Yh + 0.008, 0, 0.017]]), ...marks([[0, 0.0126, Yh + 0.004, 0.062, 0.0075], [1, 0.0126, Yh + 0.004, -0.062, 0.0075]], 2), ...both(k => ['iron', sweep(1, 6, q => [Yh + 0.008, k * (0.082 + 0.010 * q)], () => [0.0195, 0.0245], { flat: true, edge: 0.8 }), 1]), ringOf('iron', 0.0155, 0.34, 0.005, 1), ringOf('iron', 0.0155, 0.20, 0.004, 2),
      ['iron', lathe([[0.012, 0.445], [0.017, 0.452, 0.7], [0.012, 0.472], [0.001, 0.49]], 8, { flat: true }), 3], ...marks([[2, 0.0085, Yh - 0.014, 0.135, 0.0065], [3, 0.0085, Yh - 0.014, -0.135, 0.0065]], 3), ['bone', sweep(5, 5, q => [0.33 - 0.03 * q, 0.012 + 0.03 * q], q => [0.006 * (1 - 0.9 * q), 0.006 * (1 - 0.9 * q)]), 4],
    ] };
  },
  hammer: () => {
    const Yh = 0.36, half = k => sweep(7, 8, q => [Yh, k * mix(0.012, 0.102, q)], q => { const r = q < 0.2 ? 0.037 : q < 0.5 ? 0.040 : q > 0.97 ? 0.047 : 0.053; return [r, r * 1.04]; }, { flat: true, edge: 0.45 });
    return { core: [0, Yh + 0.055, 0, 0.02], parts: [
      pole(-0.13, 0.39, 0.0145), grip(-0.10, 0.07, 0.0185), knuckle(-0.135, 1.1), ringOf('bone', 0.0175, 0.078, 0.005), ['iron', box(0.034, 0.046, 0.026, 0.008).at(0, Yh, 0)], ...both(k => ['steel', half(k), 0, 0]), ['iron', lathe([[0.014, 0.40], [0.020, 0.405, 0.7], [0.016, 0.424], [0.001, 0.43]], 8, { flat: true })],
      ...marks([[0, 0.0345, Yh, 0, 0.022]]), ...marks([[1, 0.0495, Yh, 0.071, 0.013], [2, 0.0495, Yh, -0.071, 0.013]], 2), ...both(k => ['iron', sweep(1, 8, q => [Yh, k * (0.036 + 0.012 * q)], () => [0.0445, 0.0465], { flat: true, edge: 0.8 }), 1]), ringOf('iron', 0.0165, 0.29, 0.006, 1), ringOf('iron', 0.0165, 0.20, 0.004, 2),
      ...both(k => ['iron', sweep(1, 8, q => [Yh, k * (0.092 + 0.008 * q)], () => [0.0545, 0.0565], { flat: true, edge: 0.9 }), 3]), ['steel', sweep(5, 4, q => [0.42 + 0.055 * q, 0], q => [0.012 * (1 - 0.95 * q), 0.012 * (1 - 0.95 * q)], { flat: true, phase: 0, edge: 0.7 }), 4],
    ] };
  },
  shield: () => {
    const wide = t => 0.212 * (1 - (1 - t) ** 2.1) ** 0.72, bow = (x, y) => 0.075 - 1.0 * x * x - 0.28 * y * y, low = -0.32, top = x => 0.285 - 0.035 * sin(PI * min(1, abs(x) / 0.21 * 0.85));
    // boards side by side, each its own piece; f lies on the bowed face
    const board = (a, b) => { const o = new Piece(), n = 12, F = [], B = []; for (let j = 0; j <= n; j++) for (const u of [a, (a + b) / 2, b]) { const t = j / n, x = u * wide(max(0.02, t)), y = mix(low, top(x), t); F.push([x, y, bow(x, y) + 0.002 * sin(u * 40), j === 0 || j === n || u === a || u === b ? 0.35 : 0]); B.push([x, y, bow(x, y) - 0.016]); }
      for (let j = 0; j < n; j++) for (let i = 0; i < 2; i++) { const p = j * 3 + i; o.quad(F[p], F[p + 1], F[p + 4], F[p + 3]); o.quad(B[p + 1], B[p], B[p + 3], B[p + 4]); } for (let j = 0; j < n; j++) { const p = j * 3; o.quad(B[p], F[p], F[p + 3], B[p + 3]); o.quad(F[p + 2], B[p + 2], B[p + 5], F[p + 5]); } for (let i = 0; i < 2; i++) { const p = n * 3 + i; o.quad(F[p], F[p + 1], B[p + 1], B[p]); } return o; };
    const band = (x0, y0, x1, y1, w, n = 8, lift = 0.006) => { const o = new Piece(), l = hypot(x1 - x0, y1 - y0), a = -(y1 - y0) / l * w, b = (x1 - x0) / l * w, P = (k, s, h) => { const x = mix(x0, x1, k) + a * s, y = mix(y0, y1, k) + b * s; return [x, y, bow(x, y) + h, s && h > 0.003 ? 0.6 : 0]; }; for (let i = 0; i < n; i++) { const p = i / n, q = (i + 1) / n; o.quad(P(p, 1, lift), P(p, -1, lift), P(q, -1, lift), P(q, 1, lift)); o.quad(P(p, -1, lift), P(p, -1.25, 0), P(q, -1.25, 0), P(q, -1, lift)); o.quad(P(p, 1.25, 0), P(p, 1, lift), P(q, 1, lift), P(q, 1.25, 0)); } return o; };
    const rim = s => { const o = new Piece(), n = 14, R = []; for (let i = 0; i <= n; i++) { const t = max(0.004, i / n), x = s * wide(t), y = mix(low, top(x), i / n), z = bow(x, y); R.push([[x * 0.955, y, z + 0.007, 0.3], [x + s * 0.007, y - 0.004, z + 0.004, 1], [x + s * 0.007, y - 0.004, z - 0.019, 0.3], [x * 0.955, y, z - 0.020]]); } for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) s > 0 ? o.quad(R[i][j], R[i][j + 1], R[i + 1][j + 1], R[i + 1][j]) : o.quad(R[i + 1][j], R[i + 1][j + 1], R[i][j + 1], R[i][j]); return o; };
    const stud = (x, y) => { const z = bow(x, y) + 0.005; return lathe([[0.0075, 0], [0.006, 0.004, 0.7], [0.001, 0.0065, 0.7]], 6, { flat: true }).turn(X, PI / 2).at(x, y, z); }, flatMark = (i, x, y, s, tier) => ['glow', join(MARKS[i].map(([a, b, c, d]) => { const p = [x + a * s, y + b * s], q = [x + c * s, y + d * s], l = hypot(q[0] - p[0], q[1] - p[1]), u = -(q[1] - p[1]) / l * s * 0.11, w = (q[0] - p[0]) / l * s * 0.11, at = (e, k) => [e[0] + u * k, e[1] + w * k, bow(e[0], e[1]) + 0.0075]; return new Piece().quad(at(p, 1), at(p, -1), at(q, -1), at(q, 1)); })), tier];
    return { flat: true, core: [0, 0.01, 0.115, 0.034], parts: [
      ['hide', sweep(8, 6, k => [mix(-0.075, 0.075, k), 0.03 - 0.05 * sin(k * PI)], () => [0.014, 0.008])], ['wood', board(-0.97, -0.58)], ['wood', board(-0.575, -0.2)], ['wood', board(-0.195, 0.195), 0, 0], ['wood', board(0.2, 0.575)], ['wood', board(0.58, 0.97)], ...both(k => ['iron', rim(k)]),
      ['iron', band(-0.198, 0.115, 0.198, 0.115, 0.016)], ['iron', band(-0.170, -0.085, 0.170, -0.085, 0.014)], ['steel', lathe([[0.066, -0.004], [0.066, 0.003, 0.9], [0.052, 0.008], [0.044, 0.024], [0.026, 0.040, 0.3], [0.001, 0.046, 0.8]], 12, { flat: true }).turn(X, PI / 2).at(0, 0.012, bow(0, 0.012)), 0, 0], ['iron', join([[-0.17, 0.115], [-0.085, 0.115], [0.085, 0.115], [0.17, 0.115], [-0.14, -0.085], [0.14, -0.085], [-0.075, -0.085], [0.075, -0.085]].map(p => stud(...p)))],
      flatMark(0, 0, 0.19, 0.022, 0), flatMark(4, 0, -0.17, 0.022, 0), flatMark(1, 0.105, 0.02, 0.020, 2), flatMark(2, -0.105, 0.02, 0.020, 2), ['iron', band(0, -0.27, 0, -0.06, 0.010), 1], ['iron', band(0, 0.08, 0, 0.245, 0.010), 1], flatMark(3, 0.1, 0.19, 0.018, 3), flatMark(3, -0.1, 0.19, 0.018, 3),
      ['steel', sweep(5, 4, q => [0.012, 0.115 + 0.06 * q], q => [0.016 * (1 - 0.95 * q), 0.016 * (1 - 0.95 * q)], { flat: true, phase: 0, edge: 0.7 }), 4],
    ] };
  },
  rod: () => {
    const L = 1.35, bend = y => 0.12 * max(0, (y - 0.3) / (L - 0.3)) ** 2, length = (a, b, r0, r1) => sweep(6, 7, k => { const y = mix(a, b, k); return [y, bend(y)]; }, k => { const r = mix(r0, r1, k); return [r, r]; }), eye = y => sweep(8, 4, k => [y + 0.009 * sin(k * TAU), bend(y) + 0.013 + 0.009 * cos(k * TAU)], () => [0.0014, 0.0014]);
    return { core: [0, L - 0.735, 0.29, 0.02], parts: [
      pole(-0.22, 0.12, 0.0145), grip(-0.09, 0.09, 0.0175), knuckle(-0.225, 0.95), ringOf('bone', 0.0165, 0.098, 0.005), ['wood', length(0.12, 0.55, 0.0092, 0.0074), 0, 0], ['wood', length(0.55, 0.96, 0.0074, 0.0055), 0, 0], ['wood', length(0.96, L, 0.0055, 0.0032), 0, 0], ['iron', sweep(1, 10, k => [0.15, 0.028 + 0.03 * k], () => [0.028, 0.028], { flat: true, edge: 0.5 }).turn(Y, PI / 2).at(-0.043, 0, 0.043)], ['iron', sweep(4, 5, k => [0.15 - 0.026 * k, 0.062], () => [0.004, 0.004])],
      ['straw', sweep(14, 4, k => [L - 0.005 - 0.72 * k, 0.12 + 0.17 * sin(min(1, k * 1.25) * PI / 2)], () => [0.0011, 0.0011])], ['bone', lathe([[0.001, 0.022], [0.007, 0.012], [0.010, 0], [0.006, -0.014], [0.001, -0.022]], 8).at(0, L - 0.74, 0.29)], ['steel', sweep(9, 5, k => [L - 0.765 - 0.045 * min(1, k * 1.8) + 0.028 * ss(0.55, 1, k), 0.29 + 0.022 * ss(0.4, 0.8, k)], k => [0.0024 * (1 - 0.8 * ss(0.8, 1, k)), 0.0024 * (1 - 0.8 * ss(0.8, 1, k))])],
      ...[0.36, 0.62, 0.88, 1.12, 1.33].map(y => ['iron', eye(y)]), ...[0.55, 0.96].map(y => ['iron', sweep(1, 7, k => [y - 0.012 + 0.024 * k, bend(y)], () => [0.0098 - y * 0.002, 0.0098 - y * 0.002], { flat: true, edge: 0.6 }), 1]), ...marks([[0, 0.0148, 0.075 + 0.115, 0, 0.0001]], 4), ...marks([[1, 0.0092, 0.23, 0, 0.008], [2, 0.0090, 0.265, 0, 0.008]]), ...marks([[3, 0.0088, 0.31, 0.001, 0.0075], [0, 0.0086, 0.345, 0.001, 0.0075]], 2), ringOf('iron', 0.0155, 0.115, 0.006, 2),
    ] };
  },
  lantern: () => {
    const Yh = -0.17, bar = i => sweep(6, 4, k => [mix(Yh - 0.082, Yh + 0.078, k), 0.052 + 0.012 * sin(k * PI)], () => [0.0042, 0.0042], { flat: true, edge: 0.6 }).turn(Y, i / 6 * TAU);
    return { core: [0, Yh - 0.005, 0, 0.04], glowCore: true, parts: [
      ['iron', sweep(12, 6, k => [-0.032 + 0.045 * sin(k * PI), -0.045 * cos(k * PI)], () => [0.0048, 0.0048], { flat: true, edge: 0.4 }).turn(Y, PI / 2)], ['hide', sweep(5, 8, k => [0.013, mix(-0.024, 0.024, k)], () => [0.0095, 0.0095]).turn(Y, PI / 2)], ...both(k => ['iron', sweep(3, 5, q => [mix(-0.030, Yh + 0.10, q), k * (0.045 - 0.006 * q)], () => [0.0045, 0.0045], { flat: true, edge: 0.4 }).turn(Y, PI / 2)]),
      ['iron', lathe([[0.001, Yh - 0.098], [0.054, Yh - 0.098, 0.6], [0.060, Yh - 0.090, 0.7], [0.057, Yh - 0.080, 0.4], [0.040, Yh - 0.078], [0.001, Yh - 0.078]], 6, { flat: true })], ['iron', lathe([[0.001, Yh + 0.074], [0.064, Yh + 0.074, 0.4], [0.068, Yh + 0.081, 0.9], [0.044, Yh + 0.100, 0.3], [0.022, Yh + 0.113, 0.6], [0.019, Yh + 0.128], [0.001, Yh + 0.134]], 6, { flat: true })], ...Array.from({ length: 6 }, (_, i) => ['iron', bar(i), i % 2 ? 1 : 0]),
      ['bone', lathe([[0.017, Yh - 0.078], [0.018, Yh - 0.052], [0.016, Yh - 0.040, 0.4], [0.001, Yh - 0.042]], 9)], ['flame', lathe([[0.001, Yh - 0.043], [0.010, Yh - 0.036], [0.0165, Yh - 0.018], [0.013, Yh + 0.006], [0.005, Yh + 0.030], [0.001, Yh + 0.044]], 9), 0, 0], ringOf('iron', 0.056, Yh - 0.003, 0.004, 2), ['iron', lathe([[0.001, Yh - 0.130], [0.009, Yh - 0.112, 0.7], [0.018, Yh - 0.097]], 6, { flat: true }), 2], ...marks([[4, 0.0552, Yh - 0.089, 0, 0.007]], 3), ...marks([[1, 0.0325, Yh + 0.104, 0, 0.007]], 4),
    ] };
  },
  broom: () => {
    const Yh = -0.62, twig = i => { const a = i * 2.39996, r = 0.018 + 0.060 * ((i * 0.618) % 1), l = 0.25 + 0.07 * hash(i); return sweep(4, 3, k => [Yh + 0.03 - l * k, 0.012 + r * ss(0, 0.8, k) + 0.008 * sin(k * 5 + i)], k => [0.0046 * (1 - 0.7 * k), 0.0046 * (1 - 0.7 * k)], { flat: true }).turn(Y, a).map(v => { v.x *= 0.62; }, () => {}); };
    return { core: [0, 0.685, 0, 0.018], down: true, parts: [
      pole(Yh + 0.02, 0.02, 0.0125, 0.004), pole(0, 0.66, 0.0125, 0.008), grip(-0.09, 0.09, 0.0168), ['bone', lathe([[0.011, 0.652], [0.016, 0.660, 0.4], [0.017, 0.676], [0.010, 0.690], [0.001, 0.694]], 9)], ...Array.from({ length: 5 }, (_, j) => ['straw', join(Array.from({ length: 9 }, (_, i) => twig(j * 9 + i)))]),
      ['straw', lathe([[0.014, Yh + 0.055], [0.024, Yh + 0.03], [0.032, Yh - 0.03], [0.048, Yh - 0.12], [0.040, Yh - 0.17], [0.001, Yh - 0.18]], 10).map(v => { v.x *= 0.6; }, () => {})], ['hide', lathe([[0.02, Yh + 0.036], [0.0285, Yh + 0.032], [0.0285, Yh + 0.018], [0.031, Yh + 0.016], [0.031, Yh + 0.004], [0.024, Yh]], 10).map(v => { v.x *= 0.72; }, () => {})], ringOf('iron', 0.033, Yh - 0.028, 0.0045, 1), ringOf('iron', 0.0135, Yh + 0.085, 0.006, 2), ringOf('iron', 0.0135, 0.12, 0.005, 2), ...marks([[0, 0.0128, 0.19, 0.005, 0.009], [2, 0.0126, 0.23, 0.006, 0.009], [1, 0.0124, 0.27, 0.007, 0.009]]), ...marks([[3, 0.0122, 0.34, 0.008, 0.009], [4, 0.0122, 0.38, 0.008, 0.009]], 3),
    ] };
  },
  key: () => {
    const Yh = 0.3; return { core: [0, -0.115, 0, 0.022], parts: [
      ['iron', sweep(5, 8, k => [mix(-0.062, Yh + 0.018, k), 0], k => [0.0108 - 0.002 * k, 0.0108 - 0.002 * k], { flat: true, edge: 0.35 })], ['iron', sweep(16, 6, k => [-0.115 + 0.052 * cos(k * TAU), 0.052 * sin(k * TAU)], () => [0.0085, 0.0085], { flat: true, edge: 0.55 })], ['hide', lathe([[0.010, -0.052], [0.0145, -0.050], [0.0135, -0.044], [0.0148, -0.038], [0.0135, -0.032], [0.0145, -0.026], [0.010, -0.024]], 9)],
      ...[[0.262, 0.294, 0.074], [0.2425, 0.262, 0.050], [0.224, 0.2425, 0.078]].map(([a, b, w]) => ['steel', box(0.0068, (b - a) / 2, w / 2 - 0.003, 0.0025).at(0, (a + b) / 2, w / 2 + 0.002), 0, 0]), ringOf('bone', 0.0118, 0.02, 0.005), ringOf('iron', 0.0118, Yh - 0.095, 0.006, 1), ringOf('iron', 0.0118, 0.045, 0.004, 2), ['iron', lathe([[0.010, Yh + 0.014], [0.014, Yh + 0.020, 0.7], [0.008, Yh + 0.036], [0.001, Yh + 0.048]], 7, { flat: true }), 2],
      ...marks([[1, 0.0071, 0.278, 0.036, 0.0095], [4, 0.0071, 0.233, 0.044, 0.0065]]), ...marks([[0, 0.0103, 0.10, 0, 0.0085], [2, 0.0101, 0.135, 0, 0.0085]], 2), ...[0, 1, 2].map(i => { const a = PI + (i - 1) * 1.15; return ['iron', sweep(8, 5, k => [-0.115 + cos(a) * 0.072 + 0.016 * cos(k * TAU), sin(a) * 0.072 + 0.016 * sin(k * TAU)], () => [0.005, 0.005], { flat: true, edge: 0.5 }), 3]; }),
      ...[[0.268, 0.29, 0.046], [0.23, 0.25, 0.038]].map(([a, b, w]) => ['steel', box(0.006, (b - a) / 2, w / 2 - 0.003, 0.0025).at(0, (a + b) / 2, -w / 2 - 0.002), 4]),
    ] };
  },
  // folded up: plates of steel shut round a small light, a strap to carry it by
  lump: () => {
    const plate = (a, b, s) => { const h = 0.024 * s; return box(0.0060, h, h * 0.80, 0.0035).map(v => { const r = (v.y * v.y + v.z * v.z) * 6.5; v.x -= r; }, () => {}).at(0.0385, 0, 0).turn(Z, b).turn(Y, a); }, P = []; for (const b of [-0.62, 0.62]) for (let i = 0; i < 5; i++) P.push(['steel', plate(i / 5 * TAU + (b > 0 ? 0.63 : 0), b, 0.92), 0, 0.6]); for (const b of [-1.45, 1.45]) P.push(['iron', plate(0.4, b, 0.95), 0, 0.6]);
    return { core: [0, 0, 0, 0.052], parts: [...P, ['glow', lathe([[0.001, -0.028], [0.020, -0.020], [0.029, 0], [0.020, 0.020], [0.001, 0.028]], 9), 0, 0], ['hide', sweep(18, 4, k => [0.0475 * cos(k * TAU), 0.0475 * sin(k * TAU)], () => [0.0075, 0.0024], { phase: 0.5 }).turn(Y, 0.55)], ['bone', lathe([[0.006, 0.046], [0.012, 0.050], [0.012, 0.058, 0.4], [0.005, 0.063]], 8)]] };
  },
};
export const FORM_NAMES = ['axe', 'pick', 'hammer', 'sword', 'shield', 'rod', 'lantern', 'broom', 'key', 'lump'];

const cache = {};
export function formGeometry(name) {
  if (cache[name]) return cache[name];
  const f = FORMS[name](), P = [], N = [], I = [], R = [], E = [], bounds = []; let reach = 0.05, lo = 0, hi = 0;
  for (const [slot, g, tier = 0, turn = 1] of f.parts) {
    const a = [9, 9, 9], b = [-9, -9, -9]; for (let i = 0; i < g.p.length; i++) { a[i % 3] = min(a[i % 3], g.p[i]); b[i % 3] = max(b[i % 3], g.p[i]); }
    const c = a.map((v, i) => (v + b[i]) / 2), far = abs(c[1]) + 0.9 * hypot(c[0], c[2]); bounds.push([slot, g, tier, turn, c, far]); if (tier < 4) { reach = max(reach, far); lo = min(lo, a[1]); hi = max(hi, b[1]); }
  }
  bounds.forEach(([slot, g, tier, turn, c, far], q) => { const n = g.e.length, flow = min(1, far / reach), way = turn * (q % 2 ? 1 : -1) * (0.6 + 0.4 * hash(q)); P.push(...g.p); N.push(...g.n); for (let i = 0; i < n; i++) { I.push(SLOT[slot], tier, flow, way); R.push(c[0], c[1], c[2]); E.push(g.e[i]); } });
  const out = new THREE.BufferGeometry(), set = (k, v, n) => out.setAttribute(k, new THREE.BufferAttribute(v, n)), n = P.length / 3, small = (l, k) => Int8Array.from(l, v => Math.round(v * k));
  set('position', new Float32Array(P), 3); out.setAttribute('normal', new THREE.BufferAttribute(small(N, 127), 3, true)); set('aInfo', new Float32Array(I), 4); set('aRoot', new Float32Array(R), 3); out.setAttribute('aEdge', new THREE.BufferAttribute(Uint8Array.from(E, v => v * 255), 1, true)); out.setIndex(Array.from({ length: n }, (_, i) => i));
  out.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, (lo + hi) / 2, 0), (hi - lo) / 2 + 0.5);
  return cache[name] = { geo: out, core: f.core, tip: f.down ? lo : hi, reach, tris: n / 3 };
}
