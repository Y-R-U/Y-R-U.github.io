// The building in the magical world. Walls, floor and roof keep their flat surfaces (the shader turns them into stone and sky); everything fixed
// to them in reality is taken away and something grown or carved stands in its place. Hidden and shown together with the walls it belongs to.
import * as THREE from 'three';
import { Form, MATS, tube, lathe, ball, spline, rng, rbox, plate, rock, root, sprig, cheapLeaf, eye, flame, rune, mushroom, shade, noise, surf, roundPoly } from './form.js';
import { onPaint, waveMaterial, allMagic, fresh, T } from '../../twin/look.js';
import { LANTERNS, FIXED, DRIPS } from './light.js';
import { WORLD_GLSL, LANTERN_GLSL } from './world.js';
import { ROOM, OPENINGS, BAYS } from '../../layout.js';
import { FRAME } from '../../room/geom.js';
import { bends, rect } from '../../props/geo.js';

const W = ROOM.w / 2, D = ROOM.d / 2, H = ROOM.h, WALL = ROOM.wall, PI = Math.PI, { sin, cos } = Math;
const BARK = '#5e4835', PALE = '#80674b', STONE = '#6c7078', IRON = '#30343a', TIMBER = ['#6f4c30', '#7d5736', '#644329', '#76513a'];
const arcPts = (x0, x1, y0, h, n = 9) => { const w = x1 - x0, l = []; for (let i = 0; i <= n; i++) { const a = PI - i / n * PI / 3; l.push([x1 + cos(a) * w, y0 + sin(a) * w / 0.866 / w * h]); } return l; };      // left half of a pointed arch over [x0, x1]
function pointed(k, x0, x1, y0, h, top, depth, z, color) {                   // stone filling between a pointed arch and a straight top
  const xc = (x0 + x1) / 2, L = arcPts(x0, x1, y0, h).filter(p => p[0] <= xc + 1e-6);
  for (const m of [1, -1]) { const f = p => m > 0 ? p : [2 * xc - p[0], p[1]], l = [...L, [xc, top], [x0 - 0.02, top], [x0 - 0.02, y0]].map(f); k.add(shade(plate(l, depth, 0.012), (x, y) => 0.7 + 0.4 * noise(x * 7, y * 7)), color, { grain: 1, moss: true, p: [0, 0, z] }); k.add(tube(L.map(p => [...f(p), z + depth / 2]), 0.024, { radial: 6 }), color, { grain: 0.9 }); }
}

function northWall(k) {
  const { sill, top, w } = OPENINGS.window, n = 4, s = w / n;
  k.add(surf((u, v) => [(u - 0.5) * w, sill + v * (top - sill), -0.05], 1, 1), '#ffffff', { mode: 6, grain: 0 });
  for (let i = 0; i < n; i++) pointed(k, -w / 2 + i * s + 0.06, -w / 2 + (i + 1) * s - 0.06, 2.08, 0.58, top + 0.02, 0.09, 0.0, STONE);
  for (let i = 0; i <= n; i++) { const x = -w / 2 + i * s, e = i % n === 0 ? 1.35 : 1; k.add(shade(lathe([[0.085 * e, 0], [0.085 * e, 0.05], [0.055 * e, 0.09], [0.05 * e, 0.16], [0.045 * e, 0.6], [0.05 * e, 1.04], [0.08 * e, 1.12], [0.085 * e, 1.18], [0, 1.18]], 10, { crease: 50 }), (a, y) => 0.75 + 0.3 * noise(y * 9, i)), STONE, { grain: 1, moss: true, p: [x, sill, 0.02], s: [1, 1, 0.8] }); }
  for (let i = 1; i < n; i++) k.add(rock(0.17, 0.74, 0.10, i + 50, 0.012, 2), STONE, { grain: 1, moss: true, p: [-w / 2 + i * s, 2.46, -0.005] });
  for (let i = 0; i < 7; i++) { const x = (i - 3) * 0.8; k.add(rock(0.82, 0.12 + 0.03 * noise(i, 2), 0.24, i + 3, 0.02, 2), STONE, { grain: 1, moss: true, p: [x, sill - 0.045, 0.045], r: [0, 0, 0.015 * noise(i, 9)] }); }
  for (let i = 0; i < 6; i++) k.add(rock(0.95, 0.17, 0.12, i + 13, 0.02, 2), STONE, { grain: 1, moss: true, p: [(i - 2.5) * 0.93, top + 0.09, 0.03], r: [0, 0, 0.02 * noise(i, 4)] });
  const R = rng(5);
  // roots that found the window first
  const vines = [[[-3.7, 3.84, 0.1], [-3.1, 3.2, 0.12], [-2.7, 2.5, 0.12], [-2.62, 1.6, 0.1], [-2.8, 0.9, 0.14], [-2.9, 0.2, 0.08]], [[-2.3, 3.84, 0.12], [-1.95, 3.1, 0.12], [-2.2, 2.55, 0.1], [-1.6, 2.1, 0.09], [-1.36, 1.5, 0.09], [-1.5, 1.05, 0.12]], [[3.5, 3.84, 0.1], [2.9, 3.3, 0.13], [2.55, 2.75, 0.1], [2.72, 1.9, 0.1], [2.6, 1.1, 0.13], [3.0, 0.5, 0.1], [3.1, 0, 0.09]], [[1.2, 3.84, 0.14], [1.5, 3.2, 0.1], [2.1, 2.72, 0.11], [1.9, 2.3, 0.09], [1.36, 2.0, 0.09], [1.3, 1.2, 0.1], [1.0, 0.98, 0.14]], [[-0.8, 3.84, 0.12], [-0.9, 3.2, 0.14], [-0.35, 2.85, 0.11], [0.05, 2.5, 0.09], [0.02, 1.7, 0.09]]];
  vines.forEach((v, i) => { const p = root(k, v, [0.085, 0.06, 0.095, 0.065, 0.05][i], 0.016, { n: 20, seed: i + 2, moss: i % 2 === 0, color: i % 2 ? PALE : BARK }); p.forEach((q, j) => { if (j > 3 && R() < 0.62) sprig(k, q.toArray(), R, 3, 0.10); if (j % 6 === 4) root(k, [q.toArray(), [q.x + (R() - 0.5) * 0.5, q.y - 0.2, 0.09], [q.x + (R() - 0.5) * 0.8, q.y - 0.55, 0.07]], 0.02, 0.004, { n: 6, radial: 5, seed: j }); }); });
  for (const [x, h, c] of [[-2.35, 0.13, '#54d6e6'], [-2.22, 0.08, '#54d6e6'], [2.3, 0.12, '#b98bff'], [2.42, 0.07, '#b98bff'], [0.75, 0.07, '#ffb765']]) mushroom(k, x, sill + 0.01, 0.10, h, c, 0.5);
}

function planks(k, x0, x1, y0, y1, n, z, seed, colors = TIMBER) { const w = (x1 - x0) / n; for (let i = 0; i < n; i++) k.add(shade(rbox(w - 0.008, y1 - y0, 0.05, 0.008, 1, [1, 6, 1]), (x, y) => 0.62 + 0.3 * noise(x * 40 + i * 9, y * 1.5) + 0.25 * noise(i * 7 + seed, 1)), colors[(i + seed) % colors.length], { grain: 0.8, p: [x0 + (i + 0.5) * w, (y0 + y1) / 2, z + 0.006 * noise(i * 3, seed)] }); }
function band(k, x0, x1, y, z, h = 0.055) { k.add(rbox(x1 - x0, h, 0.014, 0.005), IRON, { grain: 0.9, p: [(x0 + x1) / 2, y, z] }); const n = Math.max(2, Math.round((x1 - x0) / 0.17)); for (let i = 0; i < n; i++) k.add(ball(0.013, 0.013, 0.01, 6), '#5a6068', { p: [x0 + (x1 - x0) * (i + 0.5) / n, y, z + 0.008] }); }
const scroll = (k, p, r, color, o) => k.add(tube(spline(p, Math.max(8, p.length * 4)), t => r * (1 - 0.6 * t), { radial: 5, cap: false }), color, o);
function voussoirs(k, x0, x1, h, rise, z) {                                   // rough stones round a doorway
  const xc = (x0 + x1) / 2; for (const s of [-1, 1]) { let y = 0; for (let i = 0; y < h - rise - 0.05; i++) { const t = Math.min(0.42, h - rise - y); k.add(rock(0.24 + 0.05 * noise(i, s), t - 0.012, 0.22, i + s * 7 + x0, 0.018, 2), STONE, { grain: 1, moss: true, p: [s > 0 ? x1 + 0.10 : x0 - 0.10, y + t / 2, z] }); y += t; } }
  const n = 9, rx = (x1 - x0) / 2 + 0.10; for (let i = 0; i < n; i++) { const a = PI * (i + 0.5) / n, key = i === (n >> 1); k.add(rock(PI * (rx + rise) / 2 / n * 1.04, key ? 0.32 : 0.23, key ? 0.28 : 0.22, i + 40 + x0, 0.018, 2), STONE, { grain: 1, moss: true, p: [xc + cos(a) * rx, h - rise + sin(a) * (rise + 0.10), z], r: [0, 0, Math.atan2(sin(a) / rx, cos(a) / (rise + 0.10)) - PI / 2] }); }
}
function corners(k, x0, x1, h, rise, z) { const xc = (x0 + x1) / 2, r = (x1 - x0) / 2; for (const s of [-1, 1]) { const l = [[xc + s * r, h + 0.04]]; for (let i = 0; i <= 8; i++) { const a = i / 8 * PI / 2; l.push([xc + s * cos(a) * r, h - rise + sin(a) * rise]); } l.push([xc, h + 0.04]); k.add(plate(l, 0.1, 0.01), STONE, { grain: 1, p: [0, 0, z] }); } }

function southWall(k) {
  const e = OPENINGS.entrance, c = -e.at, a = c - e.w / 2, b = c + e.w / 2, h = e.h, R = rng(9), Z = -0.02, GOLD = '#ff9f3a';
  k.add(rbox(e.w, h, 0.03, 0.002), '#14100c', { p: [c, h / 2, -0.06] });
  for (const s of [-1, 1]) {
    const x0 = s < 0 ? a : c + 0.004, x1 = s < 0 ? c - 0.004 : b; planks(k, x0, x1, 0.01, h, 5, Z, s + 3);
    for (const y of [0.24, 1.02, 1.72]) { band(k, x0 + 0.015, x1 - 0.015, y, Z + 0.031); const q = c + s * 0.3; for (const d of [-1, 1]) scroll(k, [[q + s * 0.12, y, Z + 0.034], [q, y + d * 0.03, Z + 0.036], [q - s * 0.1, y + d * 0.1, Z + 0.036], [q - s * 0.03, y + d * 0.14, Z + 0.036], [q + s * 0.02, y + d * 0.1, Z + 0.036]], 0.011, IRON, { grain: 0.8 }); }
    // one tree carved across both leaves, its sap still awake
    const g = { glow: 0.62, mode: 4, val: (x, y) => y * 0.6, grain: 0 }; scroll(k, [[c + s * 0.03, 0.4, Z + 0.03], [c + s * 0.05, 0.9, Z + 0.032], [c + s * 0.10, 1.25, Z + 0.032], [c + s * 0.32, 1.5, Z + 0.032], [c + s * 0.6, 1.56, Z + 0.032], [c + s * 0.7, 1.45, Z + 0.032], [c + s * 0.62, 1.38, Z + 0.032]], 0.0085, GOLD, g);
    scroll(k, [[c + s * 0.07, 1.1, Z + 0.032], [c + s * 0.16, 1.5, Z + 0.032], [c + s * 0.33, 1.8, Z + 0.032], [c + s * 0.5, 1.83, Z + 0.032], [c + s * 0.52, 1.74, Z + 0.032]], 0.0075, GOLD, g); scroll(k, [[c + s * 0.05, 0.85, Z + 0.032], [c + s * 0.25, 1.2, Z + 0.032], [c + s * 0.5, 1.22, Z + 0.032], [c + s * 0.6, 1.12, Z + 0.032], [c + s * 0.52, 1.08, Z + 0.032]], 0.007, GOLD, g);
    scroll(k, [[c + s * 0.03, 0.42, Z + 0.032], [c + s * 0.2, 0.34, Z + 0.032], [c + s * 0.45, 0.42, Z + 0.032], [c + s * 0.66, 0.36, Z + 0.032]], 0.007, GOLD, g);
    for (const [x, y] of [[0.62, 1.38], [0.52, 1.74], [0.52, 1.08], [0.4, 1.64], [0.3, 1.36]]) k.add(ball(0.022, 0.03, 0.012, 8), '#ffd27a', { glow: 0.9, p: [c + s * x, y - 0.02, Z + 0.036] });
  }
  // the knocker: bronze, asleep, ring in its nose; the one on the other leaf is only pretending
  for (const s of [-1, 1]) k.at([c + s * 0.21, 1.27, Z + 0.05], [0, 0, 0], () => {
    const B = '#a9793c', br = { grain: 0.35, wet: true, mode: 2, ph: s * 0.2 + 0.3, val: 0.0022 };
    for (let i = 0; i < 14; i++) { const q = i * 0.449; k.add(cheapLeaf(0.075, 0.055), i % 2 ? '#7d8f52' : '#94743c', { wet: true, grain: 0.3, p: [sin(q) * 0.055, cos(q) * 0.065, -0.012], r: [-PI / 2 + 0.35, 0, 0].map((v, j) => j === 0 ? v : 0) && [-1.25 * cos(q), 1.25 * sin(q) * 0 , -q] }); }
    k.add(ball(0.085, 0.1, 0.05, 14), B, br); k.add(ball(0.022, 0.03, 0.026, 10), B, { ...br, p: [0, -0.012, 0.048] }); for (const t of [-1, 1]) { k.add(ball(0.027, 0.02, 0.02, 10), '#b98a4a', { ...br, p: [t * 0.038, -0.024, 0.036] }); k.add(tube(spline([[t * 0.016, 0.04, 0.05], [t * 0.036, 0.055, 0.047], [t * 0.06, 0.04, 0.036]], 6), 0.007, { radial: 5 }), '#8a5f2c', br); }
    for (const t of [-1, 1]) k.at([t * 0.034, 0.018, 0.036], null, () => { if (s < 0 || t < 0) { k.add(ball(0.019, 0.015, 0.014, 10), '#b98a4a', br); k.add(tube(spline([[-0.016, -0.001, 0.010], [0, -0.007, 0.014], [0.016, -0.001, 0.010]], 5), 0.0022, { radial: 4 }), '#3c2a16', {}); } else eye(k, 0.017, '#ffb53c', { open: 0.42, ph: 0.6, seg: 12 }); });
    k.add(tube(spline([[-0.035, -0.058, 0.040], [0, -0.066, 0.046], [0.035, -0.055, 0.040]], 6), 0.005, { radial: 5 }), '#6b4720', br);
    k.add(tube(Array.from({ length: 19 }, (_, i) => [sin(i * 0.3491) * 0.056, -0.092 - cos(i * 0.3491) * 0.056 + 0.02, 0.066 + 0.006 * cos(i * 0.3491)]), 0.0085, { radial: 7, cap: false }), '#d0a35a', { wet: true, grain: 0.2, sway: 0.03 });
  });
  corners(k, a, b, h, 0.42, 0.02); voussoirs(k, a, b, h, 0.42, 0.02);
  // over the door hangs a fellow in a hurry, in green stone
  k.at([c, h + 0.15, 0.185], [0.06, 0, 0], () => {
    k.add(rock(0.46, 0.17, 0.05, 71, 0.012, 3), '#27473a', { grain: 1 }); const L = (p, r = 0.008) => k.add(tube(spline(p, 6), r, { radial: 5 }), '#6dffa0', { glow: 0.95, grain: 0 }); const z = 0.034;
    k.add(ball(0.014, 0.014, 0.008, 8), '#6dffa0', { glow: 0.95, p: [-0.075, 0.052, z] }); L([[-0.083, 0.034, z], [-0.1, 0, z]]); L([[-0.1, 0, z], [-0.075, -0.02, z], [-0.085, -0.052, z]]); L([[-0.1, 0, z], [-0.13, -0.022, z], [-0.158, -0.016, z]]); L([[-0.086, 0.03, z], [-0.058, 0.014, z], [-0.04, 0.028, z]], 0.006); L([[-0.088, 0.03, z], [-0.12, 0.022, z], [-0.128, 0, z]], 0.006);
    L([[0.02, 0, z], [0.13, 0, z]]); L([[0.095, 0.035, z], [0.135, 0, z], [0.095, -0.035, z]]);
  });
  for (const s of [-1, 1]) root(k, [[c + s * 0.21, h + 0.40, 0.03], [c + s * 0.2, h + 0.34, 0.14], [c + s * 0.185, h + 0.21, 0.19]], 0.014, 0.008, { n: 5, radial: 5 });
  const sx = c - e.w / 2 - 0.29; for (const [y, col] of [[1.24, '#ffcf6b'], [1.1, '#5dff9a']]) { k.add(ball(0.045, 0.04, 0.03, 9), STONE, { grain: 1, p: [sx, y, 0.01] }); mushroom(k, sx, y - 0.008, 0.035, 0.05, col, 0.7); }

  // the little door
  const w = OPENINGS.ensuite, c2 = -w.at, a2 = c2 - w.w / 2, b2 = c2 + w.w / 2; k.add(rbox(w.w, w.h, 0.03, 0.002), '#0c1210', { p: [c2, w.h / 2, -0.06] });
  planks(k, a2, b2, 0.01, w.h, 6, Z, 2, ['#3f6a60', '#4b7a6b', '#386058']); band(k, a2 + 0.02, b2 - 0.02, 0.34, Z + 0.031, 0.07); band(k, a2 + 0.02, b2 - 0.02, 1.25, Z + 0.031, 0.07); corners(k, a2, b2, w.h, 0.46, 0.02); voussoirs(k, a2, b2, w.h, 0.46, 0.02);
  const moon = []; for (let i = 0; i <= 14; i++) { const q = -PI * 0.62 + i / 14 * PI * 1.24; moon.push([-cos(q) * 0.1, sin(q) * 0.1]); } for (let i = 14; i >= 0; i--) { const q = -PI * 0.5 + i / 14 * PI; moon.push([-cos(q) * 0.062 + 0.032, sin(q) * 0.0955]); }
  k.add(plate(moon, 0.012, 0.003), '#ffe9a0', { glow: 1, grain: 0, p: [c2, 1.56, Z + 0.032], r: [0, 0, 0.35] }); for (const [x, y, s] of [[0.15, 1.66, 0.016], [0.2, 1.5, 0.011], [-0.19, 1.7, 0.012]]) k.add(ball(s, s, 0.006, 6), '#ffe9a0', { glow: 1, p: [c2 + x, y, Z + 0.036] });
  root(k, [[c2 - 0.3, 0.84, 0.0], [c2 - 0.28, 0.87, 0.06], [c2, 0.85, 0.075], [c2 + 0.22, 0.87, 0.06], [c2 + 0.24, 0.84, 0.0]], 0.022, 0.018, { n: 12, color: PALE, wet: true }); root(k, [[c2 + 0.42, 1.12, 0.0], [c2 + 0.42, 1.1, 0.06], [c2 + 0.36, 1.08, 0.075], [c2 + 0.27, 1.1, 0.06]], 0.016, 0.012, { n: 8, color: PALE, wet: true });
  k.at([c2, w.h + 0.2, 0.17], [0.2, 0, 0], () => { for (let i = 0; i < 5; i++) k.add(ball(0.02, 0.018, 0.02, 8), i < 4 ? '#6f8f3c' : '#b7ff7a', { glow: i < 4 ? 0.12 : 0.95, wet: true, p: [(i - 2) * 0.03, 0.012 * sin(i * 1.4) + 0.02, 0.01], mode: 2, val: 0.0015, ph: i * 0.2 }); for (const s of [-1, 1]) k.add(tube([[0.066, 0.03, 0.01 + s * 0.006], [0.085, 0.055, 0.01 + s * 0.014]], 0.002, { radial: 3 }), '#4d5f2a', {}); });
}

const tuft = (k, x, y, z, R, n = 4, h = 0.14) => { for (let i = 0; i < n; i++) k.add(cheapLeaf(h * (0.7 + 0.6 * R()), 0.035), ['#4d8a3a', '#79a848', '#35683c'][i % 3], { grain: 0.15, sway: 0.15, p: [x + (R() - 0.5) * 0.08, y, z + (R() - 0.5) * 0.05], r: [-1.1 + 0.5 * R(), R() * 6.3, 0] }); };
// what grows along the foot of every wall and at hand height, where skirting and rails were; skip = doorways, busy = furniture in front (kept thin)
function lowGrowth(k, half, skip, seed) {
  const R = rng(seed), free = (x, m = 0.12) => !skip.some(([a, b]) => x > a - m && x < b + m), cuts = [-half, ...skip.flat(), half];
  for (let i = 0; i < cuts.length; i += 2) {
    const a = cuts[i] + (i ? 0.24 : 0), b = cuts[i + 1] - (i + 2 < cuts.length ? 0.24 : 0); if (b - a < 0.3) continue; const n = Math.max(2, Math.round((b - a) / 0.5));
    for (const [y, r, s] of [[0.05, 0.062, 1], [0.86, 0.036, 2], [0.92, 0.028, 3]]) root(k, Array.from({ length: n + 1 }, (_, j) => [a + (b - a) * j / n, y + (s > 1 ? 0.045 * sin(j * 1.7 + s * 2.1 + seed) : 0.02 * sin(j * 2.3)), 0.028 + 0.018 * sin(j * 1.9 + s * 3)]), r, r * 0.72, { n: n * 3, radial: 6, seed: seed + s, moss: s < 3, color: s === 3 ? PALE : BARK });
    for (let x = a + 0.1; x < b; x += 0.3 + R() * 0.25) { if (R() < 0.5) tuft(k, x, 0.06, 0.07, R); else k.add(rock(0.12 + R() * 0.13, 0.08 + R() * 0.07, 0.1, x * 9, 0.02, 2), STONE, { grain: 1, moss: true, p: [x, 0.035, 0.055], r: [0, R() * 3, 0] }); if (R() < 0.24) mushroom(k, x + 0.1, 0.07, 0.1, 0.05 + R() * 0.07, R() < 0.5 ? '#54d6e6' : '#ffb765', 0.55); }
  }
  // roots down the wall, with ivy
  for (let i = 0; i < Math.round(half * 1.1); i++) { const x = -half + 0.5 + R() * (2 * half - 1); if (!free(x, 0.4)) continue; const low = 2.3 + R() * 0.5, p = root(k, [[x, H - 0.03, 0.03], [x + (R() - 0.5) * 0.3, 3.7, 0.045], [x + (R() - 0.5) * 0.7, 3.1, 0.035], [x + (R() - 0.5) * 0.9, low, 0.02]], 0.035 + R() * 0.03, 0.006, { n: 9, radial: 5, seed: i + seed, moss: R() < 0.5, color: R() < 0.5 ? PALE : BARK }); p.forEach((q, j) => { if (j > 1) sprig(k, [q.x, q.y, 0.05], R, 3, 0.11, { sway: 0.1 }); }); }
}
function trunk(k, x, z, seed) {                                               // an old tree holding up the corner
  const R = rng(seed), sx = -Math.sign(x), sz = -Math.sign(z); k.at([x, 0, z], null, () => {
    root(k, [[0, -0.05, 0], [sx * 0.03, 0.8, sz * 0.02], [-sx * 0.02, 1.9, sz * 0.05], [sx * 0.05, 3.0, sz * 0.02], [sx * 0.12, 4.25, sz * 0.12]], 0.21, 0.13, { n: 13, radial: 8, seed, moss: true });
    for (let i = 0; i < 3; i++) root(k, Array.from({ length: 8 }, (_, j) => { const t = j / 7, a = i * 2.1 + t * 4.4 + seed; return [cos(a) * (0.2 - 0.06 * t) + sx * 0.05 * t, t * 4.1, sin(a) * (0.2 - 0.06 * t) + sz * 0.05 * t]; }), 0.055, 0.03, { n: 17, radial: 6, seed: seed + i, color: PALE });
    for (let i = 0; i < 4; i++) { const a = Math.atan2(sz, sx) + (i - 1.5) * 0.5, c = cos(a), s = sin(a); root(k, [[c * 0.12, 0.42, s * 0.12], [c * 0.27, 0.14, s * 0.27], [c * (0.42 + 0.14 * R()), 0.04, s * (0.42 + 0.14 * R())], [c * 0.72, -0.01, s * 0.72]], 0.075, 0.012, { n: 8, radial: 6, seed: seed + i * 3, moss: true }); }
    for (let i = 0; i < 6; i++) { const a = Math.atan2(sz, sx) + (R() - 0.5) * 1.6, y = 0.7 + i * 0.35 + R() * 0.2, r = 0.05 + R() * 0.05; k.add(shade(lathe([[0, -0.012], [r, 0], [r * 0.96, 0.014], [r * 0.4, 0.028], [0, 0.03]], 10, { arc: PI, start: -PI / 2 + 0.0 }), (px, py, pz) => 0.6 + 6 * Math.hypot(px, pz)), i % 2 ? '#d9a45c' : '#54d6e6', { glow: 0.3, grain: 0.3, p: [cos(a) * 0.19, y, sin(a) * 0.19], r: [0, -a, 0] }); }
  });
}
// ---------------- roof ----------------
function lantern(k, [x, y, z], i) {
  const top = H - 0.02, f = { mode: 7, val: 0.022, ph: i * 0.13 }, C = ['#ffb04a', '#ff9a3c', '#ffc36a'][i % 3];
  k.add(tube([[x + 0.03, top, z], [x - 0.02, (top + y) / 2, z + 0.02], [x, y + 0.24, z]], 0.006, { radial: 4 }), BARK, { grain: 0.8, ...f });
  // a seed pod like a paper lantern, ribs dark against the light
  k.add(shade(lathe([[0, -0.15], [0.06, -0.135], [0.125, -0.06], [0.14, 0.02], [0.115, 0.1], [0.05, 0.16], [0, 0.165]], 12, { crease: 180 }), (a, b) => 1.12 - 0.55 * Math.abs(b + 0.01) / 0.16), C, { ...f, glow: 1, p: [x, y, z], grain: 0 });
  for (let j = 0; j < 7; j++) { const a = j * 0.8976, c = cos(a), s = sin(a); k.add(tube([[c * 0.012, 0.175, s * 0.012], [c * 0.118, 0.1, s * 0.118], [c * 0.146, 0.02, s * 0.146], [c * 0.13, -0.06, s * 0.13], [c * 0.064, -0.138, s * 0.064], [c * 0.01, -0.165, s * 0.01]], 0.0055, { radial: 4, cap: false }), '#5a3517', { ...f, p: [x, y, z] }); }
  for (let j = 0; j < 5; j++) k.add(cheapLeaf(0.17, 0.09), j % 2 ? '#5a8a3c' : '#3f6d35', { ...f, p: [x, y + 0.18, z], r: [0.35, j * 1.257 + i, 0] }); k.add(tube(spline([[0, -0.16, 0], [0.01, -0.22, 0.01], [-0.008, -0.29, 0]], 6), t => 0.007 * (1 - t * 0.7), { radial: 4 }), '#ffcf7a', { ...f, glow: 0.6, p: [x, y, z] });
}
function nest(k, x, z, i) {
  const R = rng(i + 3); k.at([x, H - 0.2, z], null, () => {
    for (let r = 0; r < 18; r++) { const a = R() * 6.28, q = 0.12 + R() * 0.15, y = -0.12 + R() * 0.24, rr = q * Math.sqrt(Math.max(0.1, 1 - (y / 0.2) ** 2)) + 0.05; k.add(tube([0, 1, 2, 3].map(j => [cos(a + j * 0.5) * rr, y + 0.03 * noise(j, r), sin(a + j * 0.5) * rr]), 0.008, { radial: 3, cap: false }), r % 2 ? PALE : BARK, { grain: 0.8 }); }
    k.add(ball(0.2, 0.15, 0.2, 12), '#1c1714', { grain: 0.9, p: [0, 0.02, 0] }); const f = Math.atan2(-x, 0.4 - z); k.at([sin(f) * 0.09, -0.09, cos(f) * 0.09], [0.7, f, 0], () => { for (const s of [-1, 1]) k.at([s * 0.052, 0, 0.05], null, () => eye(k, 0.042, i % 2 ? '#ffc23c' : '#7ee05a', { open: 0.75, ph: i * 0.27 })); });
    for (let j = 0; j < 7; j++) sprig(k, [cos(j * 0.9) * 0.24, 0.02, sin(j * 0.9) * 0.24], R, 2, 0.13);
  });
}
function bat(k, x, z, i) { k.at([x, H - 0.03, z], [0, i * 2 + 0.6, 0], () => {
  const B = '#453a50', br = { mode: 2, ph: i * 0.4, val: 0.003, grain: 0.5 }; for (const s of [-1, 1]) { k.add(tube([[s * 0.018, 0.02, 0], [s * 0.018, -0.05, 0]], 0.005, { radial: 4 }), '#2b2433', {}); k.add(shade(surf((u, v) => { const a = u * 1.9 - 0.2, r = 0.062 + 0.012 * sin(v * PI); return [s * sin(a) * r * (1 - 0.5 * v * v), -0.05 - v * 0.24, cos(a) * r * (1 - 0.5 * v * v)]; }, 8, 6), (a, b, c) => 0.7 + 0.5 * Math.abs(sin(Math.atan2(a, c) * 5))), '#5d4a66', br); }
  k.add(ball(0.042, 0.085, 0.036, 10), B, { ...br, p: [0, -0.14, 0] }); k.add(ball(0.042, 0.038, 0.04, 12), '#5a4c64', { ...br, p: [0, -0.27, 0.012] }); for (const s of [-1, 1]) { k.add(cheapLeaf(0.075, 0.05), '#6d5876', { p: [s * 0.026, -0.29, 0], r: [1.35, s * 0.4, 0], sway: 0.05 }); k.at([s * 0.017, -0.272, 0.046], null, () => eye(k, 0.0105, '#ff4a35', { open: 0.5, ph: i * 0.3 + 0.1, seg: 8 })); }
}); }
function roof(k) {
  const R = rng(17), X = 1.3, y0 = 3.82;
  // two great roots run the length of the ward; others arch across, and the stars show between
  for (const s of [-1, 1]) { const p = root(k, [[s * 1.5, 3.95, -4.6], [s * 1.34, y0, -3.2], [s * 1.2, y0 - 0.05, -1.6], [s * 1.38, y0 + 0.03, 0], [s * 1.22, y0 - 0.04, 1.6], [s * 1.36, y0 + 0.02, 3.1], [s * 1.6, 3.95, 4.6]], 0.12, 0.1, { n: 22, radial: 7, seed: s + 4, moss: true }); root(k, p.filter((_, i) => i % 2 === 0).map((q, i) => [q.x + cos(i * 1.1) * 0.12, q.y + sin(i * 1.1) * 0.12, q.z]), 0.035, 0.028, { n: 44, radial: 5, seed: s + 8, color: PALE }); p.forEach((q, i) => { if (i % 2) sprig(k, [q.x, q.y - 0.08, q.z], R, 4, 0.15); }); }
  for (let i = 0; i < 8; i++) { const z = -3.6 + i * 1.03, b = 0.25 * sin(i * 2.1), o = i % 2 ? 1 : -1; const p = root(k, [[-4.4, 3.55 + 0.2 * R(), z + b], [-2.9, 4.02, z + b * 0.4 + 0.12 * o], [-X, y0 + 0.05, z], [0, 3.98 + 0.08 * o, z - b + 0.2 * o], [X, y0 + 0.05, z + 0.1 * o], [2.9, 4.02, z - b * 0.5], [4.4, 3.5 + 0.25 * R(), z - b]], 0.07 + 0.02 * R(), 0.055, { n: 26, radial: 6, seed: i + 20, moss: i % 2 === 0, color: i % 3 ? BARK : PALE }); p.forEach((q, j) => { if (j > 1 && j < 25) { if (R() < 0.8) sprig(k, [q.x, q.y - 0.03, q.z], R, 2, 0.17); if (R() < 0.16) { const L = 0.25 + R() * 0.5; const v = root(k, [[q.x, q.y, q.z], [q.x + 0.03, q.y - L * 0.5, q.z + 0.03], [q.x - 0.02, q.y - L, q.z]], 0.008, 0.003, { n: 4, radial: 3, color: '#45602f', sway: (a, b) => Math.max(0, q.y - b) * 0.8 }); v.forEach(e => sprig(k, e.toArray(), R, 2, 0.08, { sway: Math.max(0.1, (q.y - e.y) * 0.8) })); } } }); }
  // strings of light where the strips were
  for (const s of [-1, 1]) for (let j = 0; j < 7; j++) { const z0 = -3.4 + j * 0.95, pts = Array.from({ length: 7 }, (_, i) => { const t = i / 6; return [s * (0.66 + 0.05 * sin(j * 2 + t * 3)), 3.86 - 0.26 * (1 - (2 * t - 1) ** 2), z0 + t * 0.95]; }); k.add(tube(pts, 0.004, { radial: 3, cap: false }), '#3d5228', { grain: 0.4 }); pts.forEach((p, i) => { if (i < 6) k.add(lathe([[0, -0.052], [0.016, -0.034], [0.012, -0.012], [0, 0]], 6, { crease: 180 }), i % 3 ? '#ffe08a' : '#9af0d2', { glow: 0.95, grain: 0, p, mode: 7, val: 0.004, ph: i * 0.17 + j * 0.31 }); }); }
  LANTERNS.forEach((p, i) => lantern(k, p, i)); [[-2.1, -2.45], [2.1, -2.45], [-2.1, 1.15], [2.1, 1.15]].forEach(([x, z], i) => nest(k, x, z, i)); bat(k, -1.8, -3.35, 0); bat(k, 1.8, 2.05, 1);
  for (const [x, y, z, fall] of DRIPS) if (fall > 1) { k.add(tube([[x, H, z], [x, y + 0.14, z]], 0.01, { radial: 4 }), PALE, { grain: 0.8 }); for (let i = 0; i < 4; i++) { const a = i * 1.6; k.add(lathe([[0, -0.2 + i * 0.03], [0.022, -0.06], [0.016, 0], [0, 0.02]], 5, { crease: 8 }), '#7fd6ff', { wet: true, glow: 0.4, grain: 0, p: [x + cos(a) * 0.022 * (i > 0), y + 0.2, z + sin(a) * 0.022 * (i > 0)], r: [cos(a) * 0.3 * (i > 0), 0, sin(a) * 0.3 * (i > 0)] }); } }
  // fringe along the two stone ledges
  for (const [z, y] of [[-D + 0.42, 3.84], [D - 0.5, 3.78]]) for (let x = -4.2; x < 4.2; x += 0.32 + R() * 0.22) { const L = 0.15 + R() * R() * 0.6, zz = z + Math.sign(-z) * 0.02; root(k, [[x, y + 0.12, zz], [x + 0.02, y - L * 0.4, zz], [x - 0.02, y - L, zz - Math.sign(-z) * 0.03]], 0.014, 0.003, { n: 4, radial: 4, seed: x * 9 }); sprig(k, [x, y - L * 0.35, zz], R, 3, 0.11); }
}
// ---------------- curtain rails -> branches grown along the same line, hung on spider silk ----------------
function rails(k) {
  for (const b of BAYS) { const west = b.wall === 'w', f = b.id % 2 ? -1 : 1, R = rng(b.id * 7); k.at([west ? -W : W, 0, b.z], [0, west ? PI / 2 : -PI / 2, 0], () => {
    const A = -1.4, B = 1.85, O = 2.45, Y = 2.35, p = bends([[f * A, Y, 0.0], [f * A, Y, O], [f * B, Y, O], [f * B, Y, 0.0]], 0.38, 6), pts = []; for (let i = 0; i < p.length - 1; i++) { const n = Math.max(1, Math.round(p[i].distanceTo(p[i + 1]) / 0.3)); for (let j = 0; j < n; j++) pts.push(p[i].clone().lerp(p[i + 1], j / n)); } pts.push(p.at(-1));
    pts.forEach((q, i) => { q.y += 0.02 * noise(i * 0.8, b.id); }); k.add(shade(tube(pts, t => 0.019 * (1 + 0.35 * noise(t * 26, b.id)), { radial: 6 }), (x, y, z) => 0.7 + 0.5 * noise(x * 20, z * 20)), PALE, { grain: 0.9 });
    k.add(tube(pts.map((q, i) => [q.x + 0.022 * cos(i * 1.3), q.y + 0.022 * sin(i * 1.3), q.z + 0.022 * cos(i * 1.3 + 1.6)]), 0.008, { radial: 4 }), '#4a6b2e', { grain: 0.4 }); pts.forEach((q, i) => { if (R() < 0.6) sprig(k, q.toArray(), R, 2, 0.09); if (R() < 0.12) k.add(ball(0.011, 0.014, 0.011, 6), '#ffd98a', { glow: 0.9, p: [q.x, q.y - 0.03, q.z] }); });
    for (const [s, o] of [[A, 0.95], [A, 2.0], [-0.55, O], [1.0, O], [B, 2.0], [B, 0.95]]) { k.add(tube([[f * s, Y, o], [f * s + 0.015, 3.2, o + 0.01], [f * s, H, o]], 0.0028, { radial: 3, cap: false }), '#b9c9d6', { glow: 0.12, grain: 0 }); for (let i = 0; i < 4; i++) k.add(ball(0.007, 0.009, 0.007, 5), '#bfe9ff', { glow: 0.6, grain: 0, p: [f * s + 0.006, Y + 0.25 + i * 0.4 + R() * 0.2, o] }); }
  }); }
}

export function skyDome() {                                                   // round the cut-away room in third person
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false, uniforms: T,
    vertexShader: 'varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.0); gl_Position = vec4(p.xy, p.w * 0.99999, p.w); }',
    fragmentShader: `${LANTERN_GLSL} varying vec3 vD; uniform float twTime; uniform vec4 twWave, twMix; float twH(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); } float twN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(twH(i), twH(i + vec2(1, 0)), f.x), mix(twH(i + vec2(0, 1)), twH(i + vec2(1, 1)), f.x), f.y); }
      ${WORLD_GLSL.slice(WORLD_GLSL.indexOf('vec3 twStars'), WORLD_GLSL.indexOf('// the wood outside'))}
      void main() { vec3 d = normalize(vD); vec2 q = d.xz / (0.35 + abs(d.y)) * 2.6; vec3 c = d.y > 0.0 ? twSky(q) : mix(vec3(0.012, 0.020, 0.042), vec3(0.055, 0.105, 0.120), smoothstep(0.15, 0.75, twN(q * 1.1 + twTime * 0.03) * 0.6 + twN(q * 2.7 - twTime * 0.02) * 0.4) * (1.0 - 0.6 * smoothstep(0.3, 1.0, -d.y)));
        gl_FragColor = vec4(c, mix(twMix.y, twMix.x, twMix.z > 0.0 ? smoothstep(3.0, 12.0, twWave.w) : 1.0)); 
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const o = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 2), m); o.frustumCulled = false; o.renderOrder = -5; o.name = 'dome'; return o;
}

// ---------------- taking reality's fittings away ----------------
const near = (a, b) => Math.abs(a - b) < 0.0015;
function belongsToReality(x, y, z) {                                          // the middle of one triangle of painted or metal building parts
  if (Math.abs(x) > W + 0.001 || Math.abs(z) > D + WALL - 0.01 || y > H - 0.0015 || y < 0) return false;
  return !(near(z, -D + 0.42) && y > 3.84 || near(y, 3.84) && z < -D + 0.42 || near(z, D - 0.5) && y > 3.78 || near(y, 3.78) && z > D - 0.5);
}
function strip(mesh, all) {
  const g = mesh.geometry, ix = g.index.array, P = g.attributes.position.array, n = ix.length, gone = new Float32Array(P.length / 3), keep = [], lose = [];
  for (let i = 0; i < n; i += 3) { const c = k => (P[ix[i] * 3 + k] + P[ix[i + 1] * 3 + k] + P[ix[i + 2] * 3 + k]) / 3, out = all || belongsToReality(c(0), c(1), c(2)); (out ? lose : keep).push(ix[i], ix[i + 1], ix[i + 2]); if (out) gone[ix[i]] = gone[ix[i + 1]] = gone[ix[i + 2]] = 1; }
  ix.set(keep); ix.set(lose, keep.length); g.index.needsUpdate = true; g.setAttribute('twGone', new THREE.BufferAttribute(gone, 1));
  if (keep.length) g.drawRange = { start: 0, get count() { return allMagic() ? keep.length : Infinity; } };
  else Object.defineProperty(mesh, 'visible', { get: () => !allMagic(), set() {} });
}
const grow = (fn, frame) => { const body = new THREE.Group(), k = new Form({ body }); if (frame) k.m.copy(frame); fn(k); k.finish(); return body.children.slice(); };

onPaint(async (scene, turn) => {
  const room = scene.getObjectByName('room'); if (!room) return;
  const wall = s => room.getObjectByName('wall-' + s), host = s => wall(s).getObjectByName('only:magic');
  for (const g of [wall('n'), wall('s'), wall('e'), wall('w'), room.getObjectByName('ceiling')]) for (const m of g.children) if (m.isMesh && /^room-(?!wall|tile)/.test(m.material.name)) { await turn(); strip(m, m.material.name !== 'room-solid'); }
  if (!host('n')) return;
  const skip = [[-OPENINGS.entrance.at - 0.85, -OPENINGS.entrance.at + 0.85], [2.5, 3.5]], add = (s, list) => host(s).add(...list);
  // one mesh per material for each wall, however many pieces it was made in
  const parts = async (s, ...fns) => { const body = new THREE.Group(), k = new Form({ body }); for (const [fn, frame] of fns) { await turn(); k.m.identity(); if (frame) k.m.copy(frame); fn(k); } await turn(); k.finish(); add(s, body.children.slice()); };
  await parts('n', [northWall, FRAME.n], [k => lowGrowth(k, W, [], 31), FRAME.n], [k => trunk(k, -W + 0.02, -D + 0.02, 3)], [k => trunk(k, W - 0.02, -D + 0.02, 7)]);
  await parts('s', [southWall, FRAME.s], [k => lowGrowth(k, W, skip, 32), FRAME.s], [k => trunk(k, -W + 0.02, D - 0.02, 5)], [k => trunk(k, W - 0.02, D - 0.02, 9)]);
  await parts('w', [k => lowGrowth(k, D, [], 33), FRAME.w]); await parts('e', [k => lowGrowth(k, D, [], 34), FRAME.e]); await turn();
  // roof and rails have no furniture, so no group of their own in the twin: they follow the window wall's, and cut themselves off at the ring
  // (noOcclude: the canopy must not darken the room when shadows are drawn again)
  const follow = (parent, list) => { const g = new THREE.Group(), lead = host('n'); g.name = 'only:magic'; for (const m of list) { m.material = waveMaterial(m.material, 2); m.material.userData.noOcclude = true; } g.add(...list); Object.defineProperty(g, 'visible', { get: () => lead.visible, set() {} }); parent.add(g); };
  follow(room.getObjectByName('ceiling'), grow(roof)); await turn();
  const tracks = scene.getObjectByName('tracks'); if (!tracks) return;
  const same = new Map(); for (const m of [...tracks.children]) if (m.isMesh) { if (!same.has(m.material)) { const a = m.material, c = fresh(a); c.name = 'gone-' + a.name; same.set(a, c); } m.material = same.get(m.material); strip(m, true); }
  follow(tracks, grow(rails));
});
