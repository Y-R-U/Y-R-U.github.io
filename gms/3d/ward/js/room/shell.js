import * as THREE from 'three';
import { OPENINGS } from '../layout.js';
import { Builder, FRAME, SIGN, sweep, tube } from './geom.js';
import { SIGN_UV } from './textures.js';
import { W, D, H, T, PANELS, RAFT, GRID, BULK_N, BULK_S, WIN, ENT, WC, WIN_SECTIONS, PANEL_TOP as PANEL_H, COL } from './spec.js';

const cutUV = (g, [u0, v0, u1, v1]) => { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u0 + u.getX(i) * (u1 - u0), v0 + u.getY(i) * (v1 - v0)); return g; };
const sign = (b, name, x, y, z, w, h, o = {}) => b.add('sign', cutUV(new THREE.PlaneGeometry(w, h), SIGN_UV[name]), { at: [x, y, z], ...o });
const STEEL = { color: COL.steel, rough: 0.34, metal: 0.9 };

function wallBase(b, side) {
  const half = side === 'n' || side === 's' ? W : D, ext = side === 'n' || side === 's' ? T : 0;
  const s = SIGN[side];
  const holes = Object.values(OPENINGS).filter(o => o.wall === side)
    .map(o => ({ a: s * o.at - o.w / 2, b: s * o.at + o.w / 2, y0: o.sill || 0, y1: o.top || o.h })).sort((p, q) => p.a - q.a);
  let x = -half;
  const face = (x0, y0, x1, y1) => { if (x1 - x0 > 1e-4 && y1 - y0 > 1e-4) b.quad('wall', x0, y0, x1, y1, 0); };
  for (const h of [...holes, null]) {
    face(x, 0, h ? h.a : half, H);
    if (h) { face(h.a, 0, h.b, h.y0); face(h.a, h.y1, h.b, H); x = h.b; }
  }
  const X = half + ext;
  b.quad('solid', -X, -0.12, X, H, -T, { color: COL.outer, rough: 0.8, flip: true });
  const top = new THREE.PlaneGeometry(2 * X, T).rotateX(-Math.PI / 2);
  b.add('solid', top, { at: [0, H, -T / 2], color: COL.cap, rough: 0.7 });
  for (const e of [-1, 1]) b.add('solid', new THREE.PlaneGeometry(T, H + 0.12).rotateY(e * Math.PI / 2), { at: [e * X, H / 2 - 0.06, -T / 2], color: COL.cap, rough: 0.7 });
  if (ext) for (const e of [-1, 1]) b.quad('solid', e > 0 ? half : -X, -0.12, e > 0 ? X : -half, H, 0, { color: COL.cap, rough: 0.7 });
  // jambs and head of each opening
  for (const h of holes) {
    const hh = h.y1 - h.y0, o = { color: COL.white, rough: 0.55 };
    b.add('solid', new THREE.PlaneGeometry(T, hh).rotateY(Math.PI / 2), { at: [h.a, h.y0 + hh / 2, -T / 2], ...o });
    b.add('solid', new THREE.PlaneGeometry(T, hh).rotateY(-Math.PI / 2), { at: [h.b, h.y0 + hh / 2, -T / 2], ...o });
    b.add('solid', new THREE.PlaneGeometry(h.b - h.a, T).rotateX(Math.PI / 2), { at: [(h.a + h.b) / 2, h.y1, -T / 2], ...o });
  }
  return { half, holes };
}

function runs(half, blocks) {
  const out = []; let x = -half;
  for (const [a, b] of blocks.sort((p, q) => p[0] - q[0])) { if (a > x) out.push([x, a]); x = Math.max(x, b); }
  if (x < half) out.push([x, half]);
  return out;
}

const COVE = (() => {
  const R = 0.045, p = [[0.004 + R, 0.0015]];
  for (let i = 0; i <= 6; i++) { const t = i / 6 * Math.PI / 2; p.push([0.006 + R - Math.sin(t) * R, 0.002 + R - Math.cos(t) * R]); }
  p.push([0.006, 0.112]); for (const q of p.slice(-8)) if (q[1] > 0.02) q[0] = Math.max(q[0], 0.0095); p.push([0.0085, 0.118], [0, 0.12]);
  return p;
})();
const arc = (cx, cy, r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const t = a0 + (a1 - a0) * i / n; return [cx + Math.cos(t) * r, cy + Math.sin(t) * r]; });
const BUMPER = [[0, 0.80], [0.012, 0.802], ...arc(0.016, 0.826, 0.02, -1.2, -0.1, 3), ...arc(0.016, 0.934, 0.02, 0.1, 1.2, 3), [0.012, 0.958], [0, 0.96]];
const RAIL = arc(0.078, 0.905, 0.021, 0, Math.PI * 2, 12).map(([z, y]) => [z, (y - 0.905) * 1.5 + 0.905]);

function protection(b, half, holes, { bumperGaps = [], rails = [], top: PANEL_TOP = PANEL_H } = {}) {
  const doors = holes.filter(h => h.y0 === 0).map(h => [h.a - 0.075, h.b + 0.075]);
  for (const [a, c] of runs(half, doors)) {
    b.quad('solid', a, 0.1, c, PANEL_TOP, 0.006, { color: '#bcd2cd', rough: 0.42 });
    b.add('solid', sweep([[0.006, PANEL_TOP - 0.004], [0.011, PANEL_TOP], [0.011, PANEL_TOP + 0.014], [0.007, PANEL_TOP + 0.018], [0, PANEL_TOP + 0.018]], a, c), { color: '#8fb3af', rough: 0.4 });
    b.add('solid', sweep(COVE, a, c), { color: '#6d908d', rough: 0.36 });
    // welded sheet joints
    for (let x = Math.ceil(a / 1.25) * 1.25; x < c - 0.2; x += 1.25) if (x > a + 0.2) b.quad('solid', x - 0.0022, 0.122, x + 0.0022, PANEL_TOP - 0.004, 0.0066, { color: '#a5bdb8', rough: 0.6 });
  }
  for (const [a, c] of runs(half, [...doors, ...bumperGaps])) if (c - a > 0.12) {
    const i = 0.012;
    b.add('solid', sweep(BUMPER, a + i, c - i), { color: '#86aaa6', rough: 0.46 });
    b.add('solid', sweep([[0.0364, 0.868], [0.038, 0.87], [0.038, 0.89], [0.0364, 0.892]], a + i, c - i, { caps: false }), { color: '#5f8b87', rough: 0.5 });
  }
  for (const [a, c] of rails) {
    b.add('wood', railGeo(a, c), { color: '#dcbd92' });
    for (const x of [a, c]) b.add('solid', new THREE.SphereGeometry(0.0208, 12, 8).scale(0.7, 1.5, 1), { at: [x, 0.905, 0.078], color: COL.steel, rough: 0.35, metal: 0.8 });
    const n = Math.max(2, Math.round((c - a) / 0.8) + 1);
    for (let k = 0; k < n; k++) {
      const x = a + 0.1 + (c - a - 0.2) * k / (n - 1);
      b.add('solid', tube([[x, 0.85, 0.034], [x, 0.852, 0.066], [x, 0.875, 0.078]], 0.0075, 8, 4), STEEL);
      b.box('solid', x, 0.85, 0.037, 0.05, 0.05, 0.008, { ...STEEL, r: 0.003 });
    }
  }
}

const railGeo = (a, c) => { const g = sweep(RAIL, a, c), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getY(i) / 0.6, u.getX(i) / 1.2); return g; };
const cornice = (b, a, c, y = H, o = {}) => b.add('solid', sweep([[0, y - 0.075], [0.008, y - 0.075], [0.012, y - 0.062], ...arc(0.066, y - 0.062, 0.052, Math.PI, Math.PI / 2, 5), [0.07, y - 0.004], [0.07, y]].map(p => p), a, c, { caps: false }), { color: '#f0f1ed', rough: 0.7, ...o });

function doorFrame(b, a, c, h) {
  const col = '#5d7f80', o = { color: col, rough: 0.42, r: 0.006 }, w = 0.062;
  b.box('solid', a - w / 2 + 0.012, h / 2 + 0.006, -0.052, w, h + 0.012, 0.15, o);
  b.box('solid', c + w / 2 - 0.012, h / 2 + 0.006, -0.052, w, h + 0.012, 0.15, o);
  b.box('solid', (a + c) / 2, h + w / 2 - 0.006, -0.052, c - a + 2 * w - 0.024, w, 0.15, o);
  // stops
  for (const x of [a + 0.018, c - 0.018]) b.box('solid', x, h / 2, -0.105, 0.02, h, 0.03, { color: col, rough: 0.5 });
  // stainless guards on the plaster edges beside the frame
  for (const [x, d] of [[a - 0.062, -1], [c + 0.062, 1]]) b.box('solid', x + d * 0.002, 0.61, 0.006, 0.034, 1.2, 0.014, { ...STEEL, rough: 0.4, r: 0.004 });
  b.box('solid', (a + c) / 2, 0.004, -0.075, c - a, 0.008, 0.11, { ...STEEL, color: '#a9b1b2', rough: 0.45 });
}

function closer(b, hinge, dir, top, z) {
  b.box('solid', hinge + dir * 0.23, top - 0.075, z + 0.026, 0.26, 0.055, 0.046, { color: '#b9c0c1', rough: 0.36, metal: 0.7, r: 0.008 });
  b.add('solid', tube([[hinge + dir * 0.14, top - 0.04, z + 0.03], [hinge + dir * 0.33, top - 0.03, z + 0.14]], 0.007, 6, 2), STEEL);
  b.add('solid', tube([[hinge + dir * 0.33, top - 0.028, z + 0.14], [hinge + dir * 0.44, top + 0.024, z + 0.06]], 0.006, 6, 2), STEEL);
  b.box('solid', hinge + dir * 0.44, top + 0.03, z + 0.05, 0.06, 0.02, 0.05, { ...STEEL });
}

function entrance(b) {
  const c = SIGN.s * ENT.at, a = c - ENT.w / 2, e = c + ENT.w / 2, h = ENT.h, z = -0.062, th = 0.044;
  doorFrame(b, a, e, h);
  const lw = ENT.w / 2 - 0.016, lh = h - 0.012, front = z + th / 2;
  for (const d of [-1, 1]) {
    const x = c + d * (0.003 + lw / 2), hinge = c + d * (ENT.w / 2 - 0.01), y = 0.008 + lh / 2;
    // leaf built around the vision panel so the frosted glass sits inside it
    const vx = c + d * 0.225, vw = 0.17, v0 = 0.98, v1 = 1.88, x0 = x - lw / 2, x1 = x + lw / 2;
    const part = (p, q, r, s) => b.box('wood', (p + q) / 2, (r + s) / 2, z, q - p, s - r, th, { color: '#ecca9f', grain: 'y', grainAt: [(p + q) / 2, (r + s) / 2, d > 0 ? 0.37 : 0], r: 0.0004 });
    part(x0, vx - vw / 2, 0.008, 0.008 + lh); part(vx + vw / 2, x1, 0.008, 0.008 + lh);
    part(vx - vw / 2, vx + vw / 2, 0.008, v0); part(vx - vw / 2, vx + vw / 2, v1, 0.008 + lh);
    sign(b, 'vision', vx, (v0 + v1) / 2, z - 0.004, vw, v1 - v0, { color: '#c8c8c8' });
    b.quad('glass', vx - vw / 2, v0, vx + vw / 2, v1, z + 0.012, { color: '#dfeeec' });
    const bead = { color: '#aeb8b8', rough: 0.35, metal: 0.8, r: 0.003 };
    for (const s of [-1, 1]) { b.box('solid', vx + s * vw / 2, (v0 + v1) / 2, front, 0.02, v1 - v0 + 0.02, 0.012, bead); b.box('solid', vx, s > 0 ? v1 : v0, front, vw + 0.02, 0.02, 0.012, bead); }
    // edge band where the leaves meet, kick plate, push plate, pull handle
    b.box('solid', c + d * 0.008, y, front + 0.001, 0.012, lh, 0.004, { color: '#8a7353', rough: 0.5, r: 0 });
    b.box('solid', x, 0.2, front + 0.0012, lw - 0.05, 0.33, 0.003, { ...STEEL, rough: 0.42, r: 0.001 });
    b.box('solid', c + d * 0.072, 1.12, front + 0.001, 0.085, 0.34, 0.003, { ...STEEL, rough: 0.3, r: 0.001 });
    b.add('solid', tube([[c + d * 0.072, 0.98, front], [c + d * 0.072, 0.985, front + 0.05], [c + d * 0.072, 1.02, front + 0.062], [c + d * 0.072, 1.22, front + 0.062], [c + d * 0.072, 1.255, front + 0.05], [c + d * 0.072, 1.26, front]], 0.0105, 10, 4), { ...STEEL, rough: 0.24 });
    for (const hy of [0.25, 1.08, 1.9]) b.cyl('solid', hinge - d * 0.004, hy, front + 0.004, 0.008, 0.1, 'y', { ...STEEL, seg: 8 });
    closer(b, hinge, -d, h - 0.02, front);
  }
  // exit sign on a slim lit box
  b.box('solid', c, h + 0.155, 0.022, 0.44, 0.155, 0.04, { color: '#dfe5e2', rough: 0.4, r: 0.008 });
  sign(b, 'exit', c, h + 0.155, 0.0432, 0.405, 0.135, { color: '#d9d9d9' });
  // door release and light switches at the lock side
  const sx = c - ENT.w / 2 - 0.2;
  const plate = (x, y, w, hh, fn) => { b.box('solid', x, y, 0.0105, w, hh, 0.011, { color: '#fafbf9', rough: 0.35, r: 0.004 }); fn(x, y); };
  plate(sx, 1.24, 0.088, 0.088, (x, y) => { for (const k of [-1, 1]) b.box('solid', x + k * 0.016, y, 0.0175, 0.026, 0.05, 0.007, { color: '#ffffff', rough: 0.3, r: 0.002 }); });
  plate(sx, 1.12, 0.088, 0.088, (x, y) => { b.cyl('solid', x, y, 0.018, 0.021, 0.01, 'z', { color: '#3c9a63', rough: 0.35, seg: 20 }); });
}

function ensuite(b) {
  const c = SIGN.s * WC.at, a = c - WC.w / 2, e = c + WC.w / 2, h = WC.h, z = -0.062, th = 0.044, front = z + th / 2;
  doorFrame(b, a, e, h);
  const lw = WC.w - 0.014, lh = h - 0.012;
  b.box('solid', c, 0.008 + lh / 2, z, lw, lh, th, { color: '#4a918e', rough: 0.44, r: 0.002 });
  b.box('solid', c, 0.2, front + 0.0012, lw - 0.05, 0.33, 0.003, { ...STEEL, rough: 0.42, r: 0.001 });
  const lx = c + 0.42, hx = e - WC.w + 0.012;
  b.box('solid', lx, 1.04, front + 0.004, 0.044, 0.2, 0.008, { ...STEEL, rough: 0.3, r: 0.003 });
  b.add('solid', tube([[lx, 1.07, front], [lx, 1.07, front + 0.05], [lx - 0.02, 1.07, front + 0.058], [lx - 0.13, 1.07, front + 0.058], [lx - 0.145, 1.07, front + 0.04]], 0.01, 10, 4), { ...STEEL, rough: 0.22 });
  b.cyl('solid', lx, 0.985, front + 0.0095, 0.0165, 0.006, 'z', { ...STEEL, seg: 18 });
  b.box('solid', lx, 0.985, front + 0.0128, 0.02, 0.009, 0.002, { color: '#3fae6c', rough: 0.4, r: 0 });
  for (const hy of [0.25, 1.05, 1.85]) b.cyl('solid', hx, hy, front + 0.004, 0.008, 0.1, 'y', { ...STEEL, seg: 8 });
  closer(b, a + 0.01, 1, h - 0.02, front);
  // horizontal pull rail, as fitted to accessible doors
  b.add('solid', tube([[c - 0.3, 0.86, front], [c - 0.3, 0.86, front + 0.045], [c - 0.27, 0.86, front + 0.055], [c + 0.21, 0.86, front + 0.055], [c + 0.24, 0.86, front + 0.045], [c + 0.24, 0.86, front]], 0.012, 10, 4), { color: '#f2f4f1', rough: 0.35 });
  b.box('solid', c, 1.52, front + 0.002, 0.208, 0.208, 0.004, { color: '#f2f5f5', rough: 0.4, r: 0.002 });
  sign(b, 'wc', c, 1.52, front + 0.0046, 0.196, 0.196, { color: '#9c9c9c' });
  // indicator lamp over the door
  b.box('solid', c, h + 0.15, 0.016, 0.13, 0.05, 0.03, { color: '#eef1ee', rough: 0.4, r: 0.01 });
  b.cyl('glow', c - 0.03, h + 0.15, 0.033, 0.01, 0.006, 'z', { color: '#57d08a', seg: 14 });
  b.cyl('solid', c + 0.03, h + 0.15, 0.033, 0.01, 0.006, 'z', { color: '#8a3b35', rough: 0.3, seg: 14 });
}

function slat(w, tilt, leak, glow, seed, warm) {
  // one blind slat, hanging closed: rows run from the tucked top edge to the free bottom edge
  const h = 0.0475, rows = [[0, 0, leak], [0.165, 0.0055, leak], [0.225, 0.007, 0.98], [0.55, 0.011, 0.78], [1, 0.0085, 0.34]];
  const pos = [], nor = [], col = [], uv = [], idx = [], ct = Math.cos(tilt), st = Math.sin(tilt);
  rows.forEach(([v, o, g], i) => {
    const y = -v * h, z = o + v * 0.012, yy = y * ct + z * st, zz = z * ct - y * st;
    const nx = rows[Math.min(i + 1, 4)], pv = rows[Math.max(i - 1, 0)];
    const dy = -(nx[0] - pv[0]) * h, dz = nx[1] - pv[1] + (nx[0] - pv[0]) * 0.012, l = Math.hypot(dy, dz);
    for (const s of [-1, 1]) {
      pos.push(s * w / 2, yy, zz); nor.push(0, dz / l, -dy / l);
      const k = g * glow * (1 + 0.03 * Math.sin(seed * 9 + s)); col.push(k * warm, k * 0.985, k * (2 - warm)); uv.push(0.6, 0);
    }
    if (i) { const p = i * 2; idx.push(p, p + 1, p - 2, p - 2, p + 1, p - 1); }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  return g;
}

function windowUnit(b) {
  const a = -WIN.w / 2, c = WIN.w / 2, y0 = WIN.sill, y1 = WIN.top, hh = y1 - y0, fr = { color: '#f3f4f1', rough: 0.36, r: 0.005 };
  // daylight behind everything
  const sky = new THREE.PlaneGeometry(WIN.w, hh, 1, 6), sc = new Float32Array(sky.attributes.position.count * 3);
  for (let i = 0; i < sky.attributes.position.count; i++) { const t = sky.attributes.uv.getY(i); sc.set([3.0 + t * 1.0, 3.5 + t * 0.9, 3.9 + t * 0.8], i * 3); }
  sky.setAttribute('color', new THREE.BufferAttribute(sc, 3));
  b.add('glow', sky, { at: [0, y0 + hh / 2, -0.165] });
  // outer frame, mullions, transoms
  for (const x of [a + 0.03, c - 0.03]) b.box('solid', x, y0 + hh / 2, -0.13, 0.06, hh, 0.06, fr);
  for (const y of [y0 + 0.03, y1 - 0.03]) b.box('solid', 0, y, -0.13, WIN.w, 0.06, 0.06, fr);
  const sw = WIN.w / WIN_SECTIONS;
  for (let i = 1; i < WIN_SECTIONS; i++) b.box('solid', a + i * sw, y0 + hh / 2, -0.105, 0.07, hh, 0.11, fr);
  // architrave and sill board
  const ar = { color: '#e4e9e5', rough: 0.45, r: 0.006 };
  for (const x of [a - 0.035, c + 0.035]) b.box('solid', x, y0 + hh / 2 + 0.02, 0.009, 0.07, hh + 0.11, 0.022, ar);
  b.box('solid', 0, y1 + 0.037, 0.009, WIN.w + 0.14, 0.074, 0.022, ar);
  b.box('solid', 0, y0 - 0.012, -0.045, WIN.w + 0.2, 0.034, 0.25, { color: '#f0f1ec', rough: 0.3, r: 0.01 });
  b.box('solid', 0, y0 - 0.05, 0.012, WIN.w + 0.12, 0.045, 0.02, ar);
  let sd = 1; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 9; i++) rnd();
  for (let i = 0; i < WIN_SECTIONS; i++) {
    const L = a + i * sw + (i ? 0.035 : 0.06), R = a + (i + 1) * sw - (i < WIN_SECTIONS - 1 ? 0.035 : 0.06);
    const cx = (L + R) / 2, w = R - L - 0.022, z = -0.05, top = y1 - 0.06;
    b.box('solid', cx, top - 0.001, z + 0.004, R - L - 0.008, 0.05, 0.058, { color: '#f1f2ee', rough: 0.4, r: 0.006 });
    const pitch = 0.0405, bottom = y0 + 0.04, n = Math.floor((top - 0.03 - bottom) / pitch);
    for (let k = 0; k < n; k++) {
      const y = top - 0.024 - k * pitch, t = 1 - k / n, odd = rnd();
      const leak = odd > 0.955 ? 3.6 : 1.25 + rnd() * 0.5, tilt = (rnd() - 0.5) * 0.05 + (odd > 0.955 ? 0.14 : 0);
      b.add('blind', slat(w, tilt, leak, (0.62 + 0.46 * t) * (0.95 + rnd() * 0.1) * [1, 0.95, 1.03, 0.98][i], k, 1.07 - 0.14 * t), { at: [cx, y, z + 0.0], rot: [0, 0, (rnd() - 0.5) * 0.0018] });
    }
    const yb = top - 0.024 - n * pitch - 0.012;
    b.box('solid', cx, yb, z + 0.012, w, 0.02, 0.03, { color: '#f3f4f0', rough: 0.4, r: 0.006 });
    for (const lx of [L + 0.2, R - 0.2]) for (const o of [-0.012, 0.012]) b.box('solid', lx + o, (top + yb) / 2, z + 0.026, 0.0022, top - yb, 0.0016, { color: '#c9cec9', rough: 0.8, r: 0 });
    b.add('solid', tube([[R - 0.075, top - 0.03, z + 0.036], [R - 0.076, 1.95, z + 0.036], [R - 0.074, 1.42, z + 0.034]], 0.0014, 5, 3), { color: '#dfe2dc', rough: 0.8 });
    b.cyl('solid', R - 0.074, 1.395, z + 0.034, 0.007, 0.045, 'y', { color: '#e9ebe6', rough: 0.4, r1: 0.004, seg: 10 });
    b.cyl('solid', L + 0.07, 2.2, z + 0.036, 0.0042, 0.92, 'y', { color: '#dfe6e4', rough: 0.2, seg: 6 });
  }
}


function buildCeiling(b) {
  const flat = (key, x0, z0, x1, z1, y, o = {}) => {
    const q = new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(Math.PI / 2), u = q.attributes.uv, p = q.attributes.position;
    for (let i = 0; i < 4; i++) u.setXY(i, (p.getX(i) + (x0 + x1) / 2 - GRID.x) / GRID.s, (p.getZ(i) + (z0 + z1) / 2 - GRID.z0) / GRID.s);
    b.add(key, q, { at: [(x0 + x1) / 2, y, (z0 + z1) / 2], ...o });
  };
  const C = COL.white, s = { color: C, rough: 0.8 };
  flat('tile', -GRID.x, GRID.z0, GRID.x, GRID.z1, H);
  flat('solid', -W, -D, -GRID.x, D, H, s); flat('solid', GRID.x, -D, W, D, H, s);
  flat('solid', -GRID.x, -D, GRID.x, GRID.z0, H, s); flat('solid', -GRID.x, GRID.z1, GRID.x, D, H, s);
  // lid so nothing leaks through when seen from above
  b.add('solid', new THREE.PlaneGeometry(2 * W + 2 * T, 2 * D + 2 * T).rotateX(-Math.PI / 2), { at: [0, H + 0.05, 0], color: COL.outer, rough: 0.9 });
  const metal = { color: '#eef0ed', rough: 0.4, r: 0.004 };
  const rim = (x, z, w, d, y = H, k = 0.03, t = 0.012) => {
    for (const e of [-1, 1]) { b.box('solid', x + e * (w / 2 - k / 2), y - t / 2, z, k, t, d, metal); b.box('solid', x, y - t / 2, z + e * (d / 2 - k / 2), w - 2 * k, t, k, metal); }
  };
  for (const p of PANELS) { rim(p.x, p.z, p.w - 0.01, p.d - 0.01); flat('glow', p.x - p.w / 2 + 0.03, p.z - p.d / 2 + 0.03, p.x + p.w / 2 - 0.03, p.z + p.d / 2 - 0.03, H - 0.005, { color: new THREE.Color(2.7, 2.72, 2.66) }); }
  // supply diffusers
  for (const [x, z] of [[-2.1, -2.45], [2.1, -2.45], [-2.1, 1.15], [2.1, 1.15]]) {
    b.add('sign', cutUV(new THREE.PlaneGeometry(0.56, 0.56).rotateX(Math.PI / 2), SIGN_UV.grille), { at: [x, H - 0.012, z], color: '#8d8d8d' }); rim(x, z, 0.59, 0.59, H, 0.02, 0.018);
  }
  // sprinklers, smoke detectors, speakers
  for (const [x, z] of [[-2.1, -0.65], [2.1, -0.65], [-2.1, 2.95], [2.1, 2.95]]) {
    b.cyl('solid', x, H - 0.004, z, 0.04, 0.008, 'y', { ...metal, seg: 20 }); b.cyl('solid', x, H - 0.026, z, 0.008, 0.04, 'y', { ...STEEL, seg: 8 });
    b.cyl('solid', x, H - 0.048, z, 0.019, 0.003, 'y', { ...STEEL, seg: 14 }); b.cyl('solid', x, H - 0.034, z, 0.004, 0.018, 'y', { color: '#b8322a', rough: 0.2, seg: 6 });
  }
  for (const [x, z] of [[-1.8, -3.35], [1.8, 2.05]]) {
    b.cyl('solid', x, H - 0.012, z, 0.055, 0.024, 'y', { ...metal, seg: 24 }); b.cyl('solid', x, H - 0.034, z, 0.03, 0.022, 'y', { ...metal, r1: 0.045, seg: 24 });
    b.cyl('glow', x + 0.034, H - 0.0255, z, 0.004, 0.004, 'y', { color: '#e0533f', seg: 8 });
  }
  // timber slat raft on wires
  const R = RAFT, len = R.z1 - R.z0, zc = (R.z0 + R.z1) / 2;
  b.box('solid', 0, R.y + 0.075, zc, 2 * R.x - 0.03, 0.016, len - 0.03, { color: '#5b4e40', rough: 0.95, r: 0 });
  const n = Math.round(2 * R.x / R.pitch);
  for (let i = 0; i < n; i++) {
    const x = -R.x + (i + 0.5) * R.pitch;
    if (Math.abs(Math.abs(x) - R.strip) < 0.055) {
      b.box('solid', x, R.y + 0.03, zc, 0.156, 0.06, len, { color: '#eef0ec', rough: 0.45, r: 0.003 });
      flat('glow', x - R.stripW / 2, R.z0 + 0.03, x + R.stripW / 2, R.z1 - 0.03, R.y - 0.006, { color: new THREE.Color(2.7, 2.64, 2.5) });
    } else b.box('wood', x, R.y + 0.026, zc, 0.076, 0.05, len, { color: ['#ecc79a', '#e4bd8e', '#f0cfa6'][i * 7 % 3], grain: 'z', r: 0.004 });
  }
  for (const x of [-1, 1]) b.box('wood', x * (R.x + 0.012), R.y + 0.03, zc, 0.022, 0.13, len + 0.05, { color: '#e6bf92', grain: 'z', r: 0.003 });
  for (const z of [R.z0 - 0.013, R.z1 + 0.013]) b.box('wood', 0, R.y + 0.03, z, 2 * R.x + 0.046, 0.13, 0.022, { color: '#e6bf92', grain: 'x', r: 0.003 });
  for (const x of [-0.95, 0.95]) for (const z of [R.z0 + 0.5, zc, R.z1 - 0.5]) { b.cyl('solid', x, (H + R.y + 0.08) / 2, z, 0.0022, H - R.y - 0.08, 'y', { ...STEEL, seg: 5 }); b.cyl('solid', x, H - 0.006, z, 0.022, 0.012, 'y', { ...metal, seg: 14 }); }
}

function bulkheads(b) {
  const s = { color: '#eef0ec', rough: 0.75 };
  for (const [z, d, y] of [[-D, BULK_N.d, BULK_N.y], [D, -BULK_S.d, BULK_S.y]]) {
    const face = new THREE.PlaneGeometry(2 * W, H - y); if (d < 0) face.rotateY(Math.PI);
    b.add('solid', face, { at: [0, (H + y) / 2, z + d], ...s });
    b.add('solid', new THREE.PlaneGeometry(2 * W, Math.abs(d)).rotateX(Math.PI / 2), { at: [0, y, z + d / 2], ...s });
    // shadow-gap bead along the lower edge
    b.box('solid', 0, y + 0.004, z + d, 2 * W, 0.012, 0.012, { color: '#dfe3de', rough: 0.5, r: 0.003 });
    // linear air slot on the face
    const f = z + d + Math.sign(d) * 0.002;
    for (const x of [-2.9, 0, 2.9]) {
      b.box('solid', x, (H + y) / 2, f, 1.5, 0.11, 0.01, { color: '#f4f5f2', rough: 0.45, r: 0.003 });
      for (let k = 0; k < 4; k++) b.box('solid', x, (H + y) / 2 - 0.036 + k * 0.024, f + Math.sign(d) * 0.0055, 1.44, 0.011, 0.002, { color: '#5e6a6a', rough: 0.8, r: 0 });
    }
  }
}

export function buildShell(M) {
  const walls = {}, B = {};
  for (const k of ['n', 's', 'e', 'w']) B[k] = new Builder('wall-' + k, FRAME[k]);
  const n = wallBase(B.n, 'n'); protection(B.n, n.half, n.holes, { bumperGaps: [[-9, 9]], top: 0.84 }); windowUnit(B.n);
  const s = wallBase(B.s, 's');
  protection(B.s, s.half, s.holes, { bumperGaps: [[0.95, 1.75]], rails: [[-4.2, -1.98]] });   // gap behind the wash basin
  entrance(B.s); ensuite(B.s);
  for (const k of ['e', 'w']) {
    const q = wallBase(B[k], k), S = SIGN[k];
    protection(B[k], q.half, q.holes, { rails: [[2.75, 4.35]].map(r => r.map(v => v * S).sort((p, q2) => p - q2)) });
    cornice(B[k], -D, D);
  }
  const c = new Builder('ceiling'); buildCeiling(c); bulkheads(c);
  for (const k of ['n', 's', 'e', 'w']) walls[k] = B[k].build(M);
  const ceiling = c.build(M);

  const f = new Builder('floor');
  f.add('floor', new THREE.PlaneGeometry(2 * W, 2 * D).rotateX(-Math.PI / 2), { at: [0, 0, 0] });
  // slab under the walls; visible as a neat edge in the cutaway
  const X = W + T, Z = D + T, edge = { color: COL.cap, rough: 0.7 };   // no underside: the mirror pass looks up through it
  f.add('solid', new THREE.PlaneGeometry(2 * X, 2 * Z).rotateX(-Math.PI / 2), { at: [0, -0.003, 0], ...edge });
  for (const e of [-1, 1]) {
    f.add('solid', new THREE.PlaneGeometry(2 * X, 0.16).rotateY(e > 0 ? 0 : Math.PI), { at: [0, -0.083, e * Z], ...edge });
    f.add('solid', new THREE.PlaneGeometry(2 * Z, 0.16).rotateY(e * Math.PI / 2), { at: [e * X, -0.083, 0], ...edge });
  }
  const floor = f.build(M);

  const colliders = [
    { x: 0, z: -D - T / 2, w: 2 * W + 2 * T, d: T }, { x: 0, z: D + T / 2, w: 2 * W + 2 * T, d: T },
    { x: -W - T / 2, z: 0, w: T, d: 2 * D }, { x: W + T / 2, z: 0, w: T, d: 2 * D },
  ];
  return { walls, ceiling, floor, colliders };
}
