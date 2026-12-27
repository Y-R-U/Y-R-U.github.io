// The few man-made things that stand there in an older shape: lamps, bins, notices, the swings. Same feet, same height, same steps of damage. Every other kind has no form here:
// then the real thing is shown, in all its steps, dark and aged by world.js.
import { form, tube, lathe, noise, shade, ball, rbox, plate, rune, flame, sin, cos, PI, TAU, X90, CRACK, WOOD, WOODD, IRON, RUST, BONE, INK } from './kit.js';
const root0 = { pivot: [0, 0, 0] }, IR = { grain: 0.5, wet: true };
const board = (k, w, h, d, p, r, seed = 0, c = WOOD) => k.add(shade(rbox(w, h, d, 0.008, 1, [3, 1, 1]), (x, y, z) => 0.75 + 0.35 * noise(x * 3 + seed, y * 9 + z * 9)), c, { grain: 0.85, p, r });
const post = (k, x, z, h, t, seed = 0) => k.add(shade(tube([[x, -0.18, z], [x + 0.012 * sin(seed), h * 0.5, z], [x, h, z]], u => t * (0.60 - 0.05 * u), { radial: 7 }), (a, y) => 0.8 + 0.3 * noise(y * 5 + seed, a * 20)), WOOD, { grain: CRACK });
const nail = (k, x, y, z) => k.add(ball(0.016, 0.016, 0.010, 6), IRON, { ...IR, p: [x, y, z] });

// ---- lamp ---- only some still burn: numbers of js/places/park/layout.js, chosen so that one light can be seen from the last
const LIT = new Set([1, 4, 6, 8, 10, 11, 13, 14]), lit = e => LIT.has(+e.id.replace(/\D/g, ''));
const parklamp = form('parklamp', { variants: (v, e) => lit(e) ? 1 : 0, draw(k, on) {
  k.part('post', root0); k.add(shade(lathe([[0.15, -0.1], [0.15, 0.10], [0.11, 0.16], [0.10, 0.42], [0.075, 0.50], [0.058, 0.60], [0.050, 1.6], [0.046, 2.70], [0.072, 2.74], [0.072, 2.80], [0.04, 2.86], [0.10, 2.98], [0, 2.985]], 10), (x, y) => 0.75 + 0.35 * noise(y * 4, x * 30)), IRON, IR);
  for (const s of [-1, 1]) k.add(tube([[0, 2.42, 0], [s * 0.20, 2.60, 0], [s * 0.34, 2.55, 0]], 0.013, { radial: 5 }), IRON, IR);
  k.part('lantern', { loose: 3, size: 0.16, pivot: [0, 3.15, 0] }); k.add(lathe([[0, 2.985], [0.10, 2.99], [0.10, 3.01], [0, 3.012]], 6), IRON, IR); for (let i = 0; i < 6; i++) { const a = i * PI / 3; k.add(tube([[sin(a) * 0.095, 2.99, cos(a) * 0.095], [sin(a) * 0.172, 3.35, cos(a) * 0.172]], 0.010, { radial: 4 }), IRON, IR); if (!on && i % 3 === 1) continue; k.add(plate([[-0.040, 3.01], [0.040, 3.01], [0.078, 3.33], [-0.078, 3.33]], 0.002, 0.0005), on ? '#c9833a' : '#1c2224', { grain: 0.2, wet: true, glow: on ? 0.75 : 0, p: [sin(a + PI / 6) * 0.115, 0, cos(a + PI / 6) * 0.115], r: [0, a + PI / 6, 0] }); }
  k.add(lathe([[0.215, 3.335], [0.20, 3.37], [0.09, 3.47], [0.05, 3.55], [0.02, 3.57], [0, 3.66]], 6), IRON, IR); if (on) { k.add(lathe([[0.034, 3.0], [0.034, 3.09], [0, 3.092]], 8), '#b9a47c', { glow: 0.3 }); flame(k, 0, 3.09, 0, 0.17, 0.3); flame(k, 0.03, 3.09, 0.02, 0.11, 0.7); }
  for (let i = 0; i < 5; i++) { k.part('gl' + i, { hidden: true, loose: 2 + i % 2, flat: true, size: 0.004 }); k.add(plate([[0, 0], [0.1, 0.02], [0.05, 0.11]], 0.004, 0.001), '#2a3234', { grain: 0.1, wet: true, p: [0, 0.004, 0], r: X90 }); } },
  light: { from: e => [0, lit(e) ? 3.05 : -70, 0], at: [0, 3.05, 0], color: [1.0, 0.50, 0.19], power: [3.0, 2.4, 1.2, 0], halo: 0.34, glare: 0.22 },
  poses: s => s === 1 ? { lantern: { r: [0.04, 0.3, 0.16] } } : s === 2 ? { lantern: { r: [0.1, 0.2, 0.5] } } : {} });

// ---- bin ---- an iron-bound barrel. Something has been at it, probably with a beak
const litterbin = form('litterbin', { draw(k) {
  k.part('tub', root0); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, r = 0.205; k.add(shade(tube([[cos(a) * r * 0.92, 0, sin(a) * r * 0.92], [cos(a) * r * 1.07, 0.45, sin(a) * r * 1.07], [cos(a) * r * 0.96, 0.90, sin(a) * r * 0.96]], 0.053, { radial: 5 }), (x, y) => 0.75 + 0.4 * noise(y * 4 + i * 3, x * 9)), i % 3 ? WOOD : WOODD, { grain: CRACK }); }
  for (const [y, r] of [[0.14, 0.246], [0.47, 0.276], [0.77, 0.258]]) k.add(lathe([[r, y - 0.024], [r + 0.008, y], [r, y + 0.024]], 18, { crease: 180 }), IRON, IR); k.add(ball(0.19, 0.03, 0.19, 10), INK, { grain: 0.4, p: [0, 0.82, 0] });
  for (let i = 0; i < 3; i++) k.add(tube([[-0.05 + i * 0.045, 0.70, 0.268], [-0.06 + i * 0.05, 0.60, 0.276], [-0.09 + i * 0.05, 0.50, 0.272]], t => 0.008 * sin(PI * Math.min(1, 0.15 + t)), { radial: 3 }), INK, { grain: 0 });
  k.part('lid', { loose: 2, flat: true, size: 0.05, pivot: [0, 0.94, 0] }); for (let i = -2; i <= 2; i++) board(k, 2 * Math.sqrt(0.275 ** 2 - (i * 0.100) ** 2), 0.035, 0.10, [0, 0.94, i * 0.100], null, i); board(k, 0.07, 0.03, 0.48, [0.08, 0.972, 0], null, 7, WOODD); k.add(tube(Array.from({ length: 9 }, (_, i) => [0.08 + cos(i * 0.785) * 0.04, 1.01 + sin(i * 0.785) * 0.04, 0]), 0.009, { radial: 5, cap: false }), IRON, IR);
  for (let i = 0; i < 6; i++) { k.part('rub' + i, { hidden: true, loose: 2 + i % 2, flat: true, size: 0.03 }); if (i % 2) k.add(tube([[-0.09, 0.03, 0], [0, 0.036, 0], [0.09, 0.03, 0]], t => 0.012 + 0.012 * Math.abs(2 * t - 1) ** 3, { radial: 5 }), BONE, { grain: 0.5 }); else k.add(ball(0.07, 0.03, 0.055, 7), '#3b342c', { grain: 0.9, p: [0, 0.03, 0] }); } },
  poses: s => s === 1 ? { lid: { r: [0.05, 0.4, 0.12], p: [0.04, 0.01, 0] } } : {} });

// ---- notice ---- 1 the long one at the gate, the rest one post and one board. Cut, not painted, and in no alphabet
const parksign = form('parksign', { draw(k, v) {
  const big = v === 1, w = big ? 1.36 : 0.60, y = big ? 1.12 : 1.10, h = big ? 0.70 : 0.42; k.part('post', root0); for (const x of big ? [-0.62, 0.62] : [0]) post(k, x, -0.03, big ? 1.62 : 1.42, 0.11, v + x * 5); if (big) for (const s of [-1, 1]) k.add(shade(rbox(1.62, 0.03, 0.24, 0.006), x => 0.75 + 0.3 * noise(x * 4, 1)), WOODD, { grain: CRACK, p: [0, 1.66, s * 0.09 - 0.03], r: [s * 0.5, 0, 0] });
  k.part('board', { loose: 3, lie: 'x', size: 0.03, pivot: [0, y, 0.05] }); const n = big ? 4 : 2; for (let i = 0; i < n; i++) board(k, w * (1 - 0.04 * ((i + v) % 2)), h / n - 0.008, 0.034, [0.012 * sin(i * 3 + v), y + (i - (n - 1) / 2) * h / n, 0.052], [0, 0, 0.010 * sin(i * 4 + v)], i + v * 3);
  for (const x of big ? [-0.62, 0.62] : [0]) for (const s of [-1, 1]) nail(k, x, y + s * h * 0.36, 0.074); const m = big ? 7 : 3; for (let i = 0; i < m; i++) rune(k, (i - (m - 1) / 2) * (big ? 0.155 : 0.17), y - (big ? 0.02 : 0.10), 0.070, big ? 0.21 : 0.18, v * 9 + i, '#0f0c09', { glow: 0, grain: 0 }); if (big) for (let i = 0; i < 9; i++) rune(k, (i - 4) * 0.115, y - 0.24, 0.070, 0.10, 70 + i, '#0f0c09', { glow: 0, grain: 0 }); },
  poses: s => s === 1 ? { board: { r: [0, 0, 0.09] } } : s === 2 ? { board: { r: [0.05, 0, 0.34], p: [0, -0.05, 0.02] } } : {} });

// ---- swings ---- the same frame, eaten by rust. One seat goes to and fro by itself. Looked at, it hardly moves (mode 5, dress.js)
const swings = form('swings', { draw(k) { const Y = 2.35, bar = (a, b, r) => k.add(shade(tube([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], b], r, { radial: 7 }), (x, y, z) => 0.7 + 0.6 * noise(y * 6 + x * 3, z * 9)), RUST, { grain: 0.9 });
  k.part('frame', root0); for (const s of [-1, 1]) { for (const q of [-1, 1]) bar([s * 1.75, -0.1, q * 0.82], [s * 1.70, Y, 0], 0.036); bar([s * 1.74, 0.95, -0.52], [s * 1.74, 0.95, 0.52], 0.022); } bar([-1.82, Y, 0], [1.82, Y, 0], 0.042);
  [-0.75, 0.75].forEach((x, i) => { k.part(i ? 'seatB' : 'seatA', i ? { loose: 3, flat: true, size: 0.05, pivot: [x, 0.5, 0] } : { pivot: [x, Y, 0] }); const o = i ? {} : { mode: 5, ph: 0.1 }, g = 1.0;
    for (const s of [-1, 1]) { const N = 26; for (let j = 0; j < N; j++) { const y = 0.49 + (Y - 0.49) * (j + 0.5) / N, L = (Y - 0.49) / N * 0.66; k.add(plate([[-0.010, -L], [0.010, -L], [0.010, L], [-0.010, L]], 0.006, 0.001), IRON, { ...(i ? IR : { ...o, val: (a, b) => (Y - y - b) * g }), p: [x + s * 0.22, y, 0], r: [0, j % 2 ? PI / 2 : 0, 0] }); } }
    k.add(shade(rbox(0.52, 0.045, 0.20, 0.012, 1, [4, 1, 2]), (a, b, c) => 0.75 + 0.4 * noise(a * 6, c * 20)), WOOD, { ...(i ? { grain: 0.9 } : { ...o, val: () => (Y - 0.455) * g }), p: [x, 0.455, 0] }); }); },
  poses: s => ({ seatA: s ? { r: [[0, 0.12, 0.05, -0.16][s], [0, 0.3, 1.2, 2.2][s], [0, 0.03, 0.10, 0.18][s]] } : {}, seatB: s === 1 ? { r: [0, 0.2, 0.03] } : s === 2 ? { r: [0, 0.4, 0.30], p: [0.12, 0.1, 0] } : {} }) });

// ---- the rope ---- somebody has hung it with small bones, so that it can be heard
const swansign = form('swansign', { draw(k) {
  k.part('post', root0); [-2.1, 0, 2.1].forEach((x, i) => post(k, x, 0.03 * sin(i * 3), 1.02 + 0.10 * sin(i * 2), 0.085, i * 7)); for (const s of [-1, 1]) { const at = t => [s * 2.1 * t, 0.84 - 0.62 * t * (1 - t) * 1.6, 0.035]; k.add(shade(tube(Array.from({ length: 9 }, (_, j) => at(j / 8)), 0.013, { radial: 5 }), (x, y) => 0.8 + 0.4 * noise(x * 30, y * 9)), '#5c5140', { grain: 0.9 }); for (let i = 1; i < 6; i++) { const [x, y, z] = at(i / 6), l = 0.07 + 0.05 * Math.abs(sin(i * 3 + s)); k.add(tube([[x, y, z], [x, y - 0.05, z + 0.01], [x + 0.008, y - 0.05 - l, z + 0.01]], t => t < 0.4 ? 0.003 : 0.009 + 0.006 * Math.abs(2 * t - 1.4), { radial: 5 }), BONE, { grain: 0.5 }); } }
  k.part('board', { loose: 3, lie: 'x', size: 0.03, pivot: [0, 1.0, 0.05] }); for (let i = 0; i < 2; i++) board(k, 0.66 - 0.05 * i, 0.165, 0.034, [0.012 * i, 1.02 + i * 0.175, 0.066], [0, 0, 0.02 * (i ? 1 : -1)], i + 31); for (const s of [-1, 1]) nail(k, 0, 1.10 + s * 0.12, 0.088); for (let i = 0; i < 4; i++) rune(k, (i - 1.5) * 0.135, 1.02, 0.085, 0.17, 50 + i, '#0f0c09', { glow: 0, grain: 0 }); },
  poses: s => s === 1 ? { board: { r: [0, 0, 0.09] } } : s === 2 ? { board: { r: [0.05, 0, 0.34], p: [0, -0.05, 0.02] } } : {} });

export const THINGS = { swansign, parklamp, litterbin, parksign, swings };
