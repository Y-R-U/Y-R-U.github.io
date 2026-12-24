// What people have put along the walk, as it stands over there: older hands, the same feet, the same height, the same steps of damage. Built facing +z like the real ones.
import { form, tube, lathe, spline, noise, shade, ball, rbox, plate, rune, flame, spiral, sin, cos, PI, TAU, CRACK, MOSSY, WOOD, WOODD, IRON, BONE, INK, COLD } from './kit.js';
import { PATHS, LOOKOUT, DEN, CLEARING, OLDTREE } from '../../../places/bush/plan.js';
const root0 = { pivot: [0, 0, 0] }, IR = { grain: 0.5, wet: true };
const post = (k, x, z, h, t, seed = 0) => { k.add(shade(tube([[x, -0.18, z], [x + 0.012 * sin(seed), h * 0.5, z], [x, h, z]], u => t * (0.60 - 0.05 * u), { radial: 7 }), (a, y) => 0.8 + 0.3 * noise(y * 5 + seed, a * 20)), WOOD, { grain: CRACK }); };
const board = (k, w, h, d, p, r, seed = 0, c = WOOD) => k.add(shade(rbox(w, h, d, 0.008, 1, [3, 1, 1]), (x, y, z) => 0.75 + 0.35 * noise(x * 3 + seed, y * 9 + z * 9)), c, { grain: 0.85, p, r });
const nail = (k, x, y, z) => k.add(ball(0.016, 0.016, 0.010, 6), IRON, { ...IR, p: [x, y, z] });

// a waystone: somebody wanted the way to be found in the dark
const bollard = form('bollard', { draw(k, v) {
  k.add(shade(lathe([[0.105, -0.2], [0.100, 0.10], [0.090, 0.45], [0.086, 0.66], [0.070, 0.75], [0.030, 0.79], [0, 0.795]], 7, { crease: 30 }), (x, y, z) => 0.75 + 0.45 * noise(x * 14 + v, y * 6 + z * 14)), '#5b5d5a', { grain: MOSSY });
  for (const a of [0, PI]) k.at([0, 0, 0], [0, a, 0], () => rune(k, 0, 0.44, 0.087, 0.17, v, COLD, { glow: 0.55 })); },
  light: { at: [0, 0.45, 0], color: [0.16, 0.62, 0.48], power: [0.30, 0.24, 0.12, 0], halo: 0.015, glare: 0 } });

const trailsign = form('trailsign', { draw(k, v) {
  k.part('post', root0); post(k, 0, 0, 1.55, 0.115, v); k.add(tube(Array.from({ length: 9 }, (_, i) => [cos(i * 0.785) * 0.066, 1.21 + 0.006 * sin(i * 2), sin(i * 0.785) * 0.066]), 0.012, { radial: 4, cap: false }), '#5a4c38', { grain: 0.8 });
  const arm = (n, y, s, l, seed) => { k.part(n, { pivot: [0, y, 0.05], loose: l, lie: 'x', size: 0.02 }); k.add(shade(plate([[-0.09, -0.085], [0.42, -0.095], [0.57, 0.0], [0.42, 0.10], [0.20, 0.085], [-0.08, 0.095]].map(([a, b]) => [a * s, b]), 0.036, 0.007), (x, b) => 0.75 + 0.35 * noise(x * 5 + seed, b * 40)), '#5a4e40', { grain: 0.9, p: [0, y, 0.075] }); nail(k, 0, y, 0.10); for (let i = 0; i < 3; i++) rune(k, s * (0.12 + 0.11 * i), y - 0.05, 0.097, 0.095, seed * 3 + i, '#b9b49c', { glow: 0.05, grain: 0.4 }); };
  arm('a', 1.34, 1, 3, v); if (v === 2 || v === 3) arm('b', 1.08, -1, 2, v + 4); },
  poses: s => s === 1 ? { a: { r: [0, 0, 0.15] }, b: { r: [0, 0, 0.5] } } : s === 2 ? { a: { r: [0, 0, 0.6] } } : {} });

// a lectern with a slate: names, most of them struck out
const infoboard = form('infoboard', { draw(k, v) {
  post(k, -0.3, 0, 0.92, 0.11, 1); post(k, 0.3, 0, 0.92, 0.11, 2); board(k, 0.60, 0.07, 0.05, [0, 0.62, 0], null, 3, WOODD);
  k.part('panel', { loose: 3, flat: true, size: 0.03, pivot: [0, 0.98, 0.02] }); k.at([0, 0.98, 0.02], [0.6, 0, 0], () => { board(k, 0.88, 0.035, 0.62, [0, -0.012, 0], null, 5, WOODD); k.add(shade(rbox(0.74, 0.03, 0.50, 0.006), (x, y, z) => 0.8 + 0.3 * noise(x * 7, z * 7)), '#3d4244', { grain: 0.6, p: [0, 0.018, 0] });
    for (let r = 0; r < 5; r++) for (let i = 0; i < 6; i++) if ((r * 5 + i * 3 + v) % 7) k.at([-0.31 + i * 0.105, 0.036, -0.15 + r * 0.088], [-PI / 2, 0, 0], () => rune(k, 0, 0, 0, 0.055, r * 9 + i + v, '#a9ada6', { glow: 0.04, grain: 0.2 })); for (const r of [0, 1, 3]) k.add(tube([[-0.33, 0.037, -0.17 + r * 0.088], [0.25, 0.037, -0.178 + r * 0.088]], 0.0035, { radial: 3 }), '#a9ada6', { grain: 0 }); }); },
  poses: s => s === 1 ? { panel: { r: [0, 0.12, 0.1] } } : {} });

// the map: every path of this walk, burnt into a hide under a small roof
const mapboard = form('mapboard', { draw(k) {
  for (const x of [-0.85, 0.85]) post(k, x, 0, 2.05, 0.16, x * 9); for (const s of [-1, 1]) for (let i = 0; i < 9; i++) for (let r = 0; r < 3; r++) k.add(shade(rbox(0.262, 0.026, 0.25, 0.006), () => 0.7 + 0.5 * Math.abs(sin(i * 3.7 + r * 2.1 + s))), WOODD, { grain: MOSSY, p: [(i - 4) * 0.25 + 0.02 * sin(r * 3), 2.21 - 0.095 * r, s * (0.05 + 0.20 * r)], r: [s * 0.44, 0.02 * sin(i * 5 + r), 0] });
  k.part('panel', { loose: 3, lie: 'x', size: 0.03, pivot: [0, 1.28, 0.02] }); for (let i = 0; i < 5; i++) board(k, 1.62, 0.23, 0.045, [0, 0.82 + 0.235 * i, 0.02], [0, 0, 0.006 * sin(i * 4)], i, WOODD);
  k.add(shade(plate([[-0.70, -0.42], [-0.3, -0.47], [0.2, -0.43], [0.66, -0.48], [0.74, -0.1], [0.69, 0.40], [0.3, 0.44], [-0.2, 0.40], [-0.68, 0.46], [-0.74, 0.1]], 0.010, 0.003), (x, y) => 0.75 + 0.4 * noise(x * 4, y * 4)), '#7d6c52', { grain: 0.5, p: [0, 1.28, 0.055] }); for (const [x, y] of [[-0.66, 0.40], [0.66, 0.36], [-0.66, -0.38], [0.63, -0.43]]) nail(k, x, 1.28 + y, 0.068);
  const sc = 1.28 / 72, m = (x, z, d = 0.067) => [x * sc - 0.02, 1.28 - z * sc * 1.15, d]; PATHS.forEach((p, i) => k.add(tube(p.line.filter((_, j) => j % 4 === 0 || j === p.line.length - 1).map(([x, z]) => m(x, z)), i ? 0.004 : 0.0065, { radial: 4 }), '#1d150e', { grain: 0 })); k.add(tube(Array.from({ length: 13 }, (_, i) => m(CLEARING.x + cos(i * 0.5236) * 6, CLEARING.z + sin(i * 0.5236) * 6)), 0.006, { radial: 3, cap: false }), '#5a1a10', { grain: 0 });
  k.at(m(DEN.x, DEN.z), null, () => k.add(ball(0.035, 0.03, 0.005, 8), '#1d150e', { grain: 0 })); k.at(m(OLDTREE.x, OLDTREE.z), null, () => { k.add(tube([[0, -0.03, 0], [0, 0.05, 0]], 0.006, { radial: 3 }), '#1d150e'); k.add(tube([[-0.03, 0.05, 0], [0, 0.02, 0], [0.03, 0.05, 0]], 0.005, { radial: 3 }), '#1d150e'); }); k.at(m(LOOKOUT.x, LOOKOUT.z), null, () => rune(k, 0, -0.03, 0, 0.07, 4, '#1d150e', { glow: 0 })); },
  poses: s => s === 1 ? { panel: { r: [0, 0, 0.05] } } : s === 2 ? { panel: { r: [0.05, 0, 0.16], p: [0, -0.08, 0.02] } } : {} });

// a barrel for what is left over; something has been at it
const parkbin = form('parkbin', { draw(k) {
  k.part('tub', root0); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, r = 0.215; k.add(shade(tube([[cos(a) * r * 0.92, 0, sin(a) * r * 0.92], [cos(a) * r * 1.07, 0.50, sin(a) * r * 1.07], [cos(a) * r * 0.96, 1.00, sin(a) * r * 0.96]], 0.055, { radial: 5 }), (x, y) => 0.75 + 0.4 * noise(y * 4 + i * 3, x * 9)), i % 3 ? WOOD : WOODD, { grain: CRACK, s: [1, 1, 1] }); }
  for (const [y, r] of [[0.16, 0.256], [0.51, 0.288], [0.84, 0.268]]) k.add(lathe([[r, y - 0.024], [r + 0.008, y], [r, y + 0.024]], 18, { crease: 180 }), IRON, IR); k.add(ball(0.20, 0.03, 0.20, 10), INK, { grain: 0.4, p: [0, 0.90, 0] });
  k.part('lid', { loose: 2, flat: true, size: 0.05, pivot: [0, 1.03, 0] }); for (let i = -2; i <= 2; i++) board(k, 2 * Math.sqrt(0.275 ** 2 - (i * 0.100) ** 2), 0.035, 0.10, [0, 1.03, i * 0.100], null, i); board(k, 0.07, 0.03, 0.48, [0.08, 1.062, 0], null, 7, WOODD); k.add(tube(Array.from({ length: 9 }, (_, i) => [0.08 + cos(i * 0.785) * 0.04, 1.10 + sin(i * 0.785) * 0.04, 0]), 0.009, { radial: 5, cap: false }), IRON, IR);
  for (let i = 0; i < 6; i++) { k.part('rub' + i, { hidden: true, loose: 2 + i % 2, flat: true, size: 0.03 }); if (i % 2) k.add(tube([[-0.09, 0.03, 0], [0, 0.036, 0], [0.09, 0.03, 0]], t => 0.012 + 0.012 * Math.abs(2 * t - 1) ** 3, { radial: 5 }), BONE, { grain: 0.5 }); else k.add(ball(0.07, 0.03, 0.055, 7), '#3b342c', { grain: 0.9, p: [0, 0.03, 0] }); } },
  poses: s => s === 1 ? { lid: { r: [0.05, 0.4, 0.12], p: [0.04, 0.01, 0] } } : {} });

// the gate: heavier than a walk needs. Something was to be kept in, or out
const trackgate = form('trackgate', { draw(k) {
  k.part('posts', root0); for (const s of [-1, 1]) { k.add(shade(rbox(0.19, 1.62, 0.19, 0.03, 1, [1, 6, 1]), (x, y) => 0.75 + 0.35 * noise(y * 5 + s, x * 20)), WOOD, { grain: CRACK, p: [s * 0.9, 0.61, 0] }); k.add(lathe([[0.15, 1.40], [0.14, 1.44], [0.03, 1.60], [0, 1.62]], 4, { crease: 20 }), IRON, { ...IR, p: [s * 0.9, 0, 0], r: [0, PI / 4, 0] }); for (const y of [0.35, 1.12]) k.add(rbox(0.205, 0.05, 0.205, 0.008), IRON, { ...IR, p: [s * 0.9, y, 0] }); }
  // one iron lantern, low on oil
  k.at([-0.9, 1.05, 0.22], null, () => { k.add(tube([[0, 0.20, -0.12], [0, 0.23, -0.03], [0, 0.17, 0]], 0.010, { radial: 4 }), IRON, IR); k.add(lathe([[0.062, 0.10], [0.035, 0.15], [0, 0.18]], 6, { crease: 30 }), IRON, IR); k.add(lathe([[0, -0.085], [0.058, -0.08], [0.058, -0.065]], 6, { crease: 30 }), IRON, IR); for (let i = 0; i < 6; i++) { const a = i * PI / 3; k.add(tube([[cos(a) * 0.055, -0.07, sin(a) * 0.055], [cos(a) * 0.055, 0.105, sin(a) * 0.055]], 0.005, { radial: 3 }), IRON, IR); } flame(k, 0, -0.055, 0, 0.085, 0.3); });
  k.part('leaf', { pivot: [0.86, 0, 0.1] }); const bar = (y, i) => board(k, 0.045, 0.10, 1.48, [0.86, y, 0.86], null, i); [0.32, 0.58, 0.84, 1.10].forEach(bar); for (const z of [0.18, 1.55]) board(k, 0.07, 1.08, 0.11, [0.86, 0.72, z], null, z, WOODD); board(k, 0.04, 0.09, 1.55, [0.86, 0.71, 0.86], [-0.5, 0, 0], 6, WOODD);
  for (let i = 0; i < 6; i++) k.add(lathe([[0.016, 0], [0.012, 0.03], [0, 0.17]], 4, { crease: 20 }), IRON, { ...IR, p: [0.86, 1.14, 0.30 + i * 0.225] }); k.add(tube(Array.from({ length: 13 }, (_, i) => [0.895, 0.95 + cos(i * 0.5236) * 0.055, 1.50 + sin(i * 0.5236) * 0.055]), 0.010, { radial: 5, cap: false }), IRON, IR); },
  light: { at: [-0.9, 1.0, 0.4], color: [1.0, 0.48, 0.17], power: [0.75, 0.7, 0.45, 0.1], halo: 0.02, glare: 0.05 },
  poses: s => [{}, { leaf: { r: [0.05, 0.05, 0] } }, { leaf: { r: [0.16, 0.06, 0.1], p: [0, -0.02, 0] } }, { leaf: { r: [0.02, 0.05, 1.45], p: [0.05, 0.12, 0.05] } }][s] });

export const THINGS = { bollard, trailsign, infoboard, mapboard, parkbin, trackgate };
void spline; void spiral;
