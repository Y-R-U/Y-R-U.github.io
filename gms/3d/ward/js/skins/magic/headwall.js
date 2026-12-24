// Services panel behind the bed -> an old hearth-shelf of split logs: candles, three potions, startled knots and a glow-flower to read by.
import { rock, rbox, tube, lathe, ball, spline, root, sprig, candle, rune, shade, noise, rng, cheapLeaf, mushroom, plate, roundPoly } from './form.js';
const { sin, cos, PI } = Math, LOG = ['#7a5636', '#8a6340', '#6d4b30'], POTION = [['#5dff8a', 0.27], ['#59c8ff', 0.4], ['#d583ff', 0.53]];
function bottle(k, color, i) {
  k.add(lathe([[0, 0], [0.036, 0.002], [0.044, 0.02], [0.045, 0.05], [0.032, 0.078], [0.015, 0.092], [0.013, 0.118], [0.018, 0.122], [0.018, 0.13], [0, 0.13]], 9, { crease: 120 }), color, { wet: true, grain: 0, glow: (x, y) => Math.max(0.08, 0.85 - 6 * Math.max(0, y - k.py - 0.055)) });
  k.add(lathe([[0, 0.124], [0.012, 0.124], [0.014, 0.148], [0, 0.152]], 8), '#a5794c', { grain: 0.7 }); k.add(tube(Array.from({ length: 10 }, (_, j) => [cos(j * 0.698) * 0.017, 0.1, sin(j * 0.698) * 0.017]), 0.003, { radial: 3, cap: false }), '#d9c48e', {});
}
// a wall socket has always looked surprised
const socket = (k, x, y, z, i) => k.at([x, y, z], [0, 0, 0.06 * sin(i * 3)], () => { k.add(shade(lathe([[0, 0], [0.056, 0], [0.058, 0.012], [0.05, 0.022], [0, 0.024]], 10, { crease: 60 }), (a, b, c) => 0.75 + 0.35 * sin(Math.hypot(a, c) * 420)), LOG[i % 3], { grain: 0.7, r: [PI / 2, 0, 0] }); for (const s of [-1, 1]) k.add(ball(0.0075, 0.012, 0.005, 8), '#120c08', { grain: 0, p: [s * 0.018, 0.012, 0.024] }); k.add(ball(0.007, 0.009 + 0.004 * (i % 2), 0.005, 8), '#120c08', { grain: 0, p: [0, -0.018, 0.024] }); for (const s of [-1, 1]) k.add(tube([[s * 0.01, 0.033 + 0.003 * i % 2, 0.024], [s * 0.027, 0.030, 0.024]], 0.0025, { radial: 3 }), '#3c2817', {}); });
export default {
  light: { at: [0, 1.62, 0.16], from: e => [(e.facts.variant % 2 ? -1 : 1) * -0.55, 1.68, 0.2], color: [1.0, 0.56, 0.2], power: [0.55, 0.48, 0.32, 0.15], halo: 0.42, glare: 0.4 },
  lights: [{ at: e => [(e.facts.variant % 2 ? -1 : 1) * 0.55, 1.98, 0.42], color: [0.95, 0.85, 0.45], scale: 0.6, halo: 0.34, glare: 0.4 }, { at: [0, 0.8, 0.12], color: [0.05, 0.5, 0.42], scale: 0.4, halo: 0.01, glare: 0 }],
  build(k, e) {
    const v = e.facts.variant, f = v % 2 ? -1 : 1, R = rng(v * 23), S = s => f * s, c = S(0.2);
    k.part('main');
    for (let i = 0; i < 9; i++) { const x = c + (i - 4) * 0.222, h = 0.9 + 0.10 * noise(i * 3, v); k.add(shade(rock(0.216, h, 0.09, i + v * 9, 0.018, 1.6), (a, b) => 0.7 + 0.35 * noise(a * 30 + i * 5, b * 2)), LOG[i % 3], { grain: 1, moss: i % 3 === 0, p: [x, 0.42 + h / 2, 0.03 + 0.012 * noise(i, 7)] }); }
    for (const y of [0.55, 1.14]) k.add(tube(spline(Array.from({ length: 9 }, (_, i) => [c - 0.98 + i * 0.245, y + 0.018 * sin(i * 2 + y * 9), 0.085 + 0.012 * sin(i * 3.1)]), 24), 0.016, { radial: 5 }), '#4a6b2e', { grain: 0.7 });
    // a carved spiral that breathes light
    k.add(tube(Array.from({ length: 46 }, (_, i) => { const a = i * 0.3, r = 0.022 + i * 0.0043; return [S(0) + cos(a) * r, 0.84 + sin(a) * r, 0.083]; }), t => 0.0095 * (1.1 - 0.5 * t), { radial: 4 }), '#35e0c4', { glow: 0.8, grain: 0, mode: 4, val: (x, y) => Math.hypot(x - S(0), y - 0.84) * 3 });
    for (const s of [-1, 1]) for (let i = 0; i < 2; i++) rune(k, S(0) + s * (0.42 + i * 0.26), 0.76, 0.09, 0.15, v * 31 + i * 3 + s, '#35e0c4', { glow: 0.65 });
    k.part('shelf', { pivot: [S(-0.77), 1.42, 0] });
    for (let i = 0; i < 4; i++) k.add(rock(0.51, 0.085, 0.2, i + v * 5, 0.018, 2.2), LOG[(i + 1) % 3], { grain: 1, moss: true, p: [c + (i - 1.5) * 0.485, 1.365 + 0.006 * noise(i, 1), 0.105] });
    for (const s of [-0.7, 0.06, 0.75]) root(k, [[c + s, 1.05, 0.05], [c + s + 0.02, 1.2, 0.1], [c + s, 1.33, 0.16]], 0.035, 0.024, { n: 6, seed: s * 9 });
    [-0.62, -0.42, 0.72, 0.95].forEach((s, i) => socket(k, S(s), 1.475 + 0.014 * sin(i * 2), 0.085, i));
    k.add(rock(1.9, 0.16, 0.05, v + 70, 0.012, 1.5), '#5b4028', { grain: 1, p: [c, 1.47, 0.03] });
    candle(k, S(-0.55), 1.405, 0.13, 0.13, 0.021, 0.1 * v); candle(k, S(-0.49), 1.405, 0.155, 0.075, 0.018, 0.1 * v + 0.4); candle(k, S(-0.61), 1.405, 0.15, 0.055, 0.016, 0.1 * v + 0.7); k.add(shade(lathe([[0, 0], [0.1, 0], [0.085, 0.01], [0.05, 0.014], [0, 0.015]], 12), () => 1), '#e9dfc4', { grain: 0.1, glow: 0.08, p: [S(-0.55), 1.403, 0.14] });
    for (let i = 0; i < 7; i++) sprig(k, [c + (R() - 0.5) * 1.85, 1.33, 0.19], R, 3, 0.10, { sway: 0.25 }); mushroom(k, S(1.05), 1.4, 0.13, 0.075, '#ff9a5a', 0.45); mushroom(k, S(1.1), 1.4, 0.10, 0.05, '#ff9a5a', 0.45);
    POTION.forEach(([color, s], i) => { k.part('pot' + i, { pivot: [S(s), 1.47, 0.14], loose: i === 1 ? 2 : 3, size: 0.045 }).at([S(s), 1.408, 0.14], null, () => { k.py = 1.408; bottle(k, color, i); }); });
    // sap line from the first bottle, looping down to the bell flower
    k.part('hose', { pivot: [S(0.27), 1.36, 0.15] }); k.add(tube(spline([[S(0.27), 1.36, 0.19], [S(0.24), 1.2, 0.17], [S(0.12), 1.05, 0.13], [S(0.0), 1.12, 0.14], [S(-0.04), 1.24, 0.14]], 22), 0.0065, { radial: 5 }), '#5dff8a', { glow: 0.75, grain: 0, mode: 4, val: (x, y) => y * 1.5 });
    k.at([S(-0.04), 1.24, 0.15], [0.35, 0, 0.1], () => { for (let i = 0; i < 6; i++) k.add(cheapLeaf(0.075, 0.05), i % 2 ? '#e2553f' : '#ff7a55', { glow: 0.15, sway: 0.2, r: [0.95, i * 1.047, 0] }); k.add(ball(0.012, 0.02, 0.012, 8), '#fff0c0', { glow: 0.8, sway: 0.2, p: [0, -0.03, 0] }); k.add(ball(0.016, 0.014, 0.016, 8), '#4f8a3a', {}); });
    k.part('lamp', { pivot: [S(0.98), 1.56, 0.035] }); root(k, [[S(0.98), 1.5, 0.03], [S(1.0), 1.72, 0.08], [S(0.9), 1.98, 0.2], [S(0.7), 2.06, 0.34], [S(0.57), 2.03, 0.42]], 0.02, 0.008, { n: 14, radial: 6, color: '#54702f' });
    k.at([S(0.56), 2.0, 0.425], [0.25, 0, -0.2 * f], () => { for (let i = 0; i < 7; i++) k.add(cheapLeaf(0.115, 0.075), i % 2 ? '#e9c55a' : '#f6e08c', { glow: 0.22, sway: 0.1, r: [0.78, i * 0.8976, 0] }); k.add(ball(0.032, 0.036, 0.032, 10), '#fff2b0', { glow: 1, p: [0, -0.035, 0] }); for (let i = 0; i < 4; i++) k.add(cheapLeaf(0.06, 0.035), '#5c8a3a', { p: [0, 0.012, 0], r: [0.3, i * 1.57 + 0.4, 0] }); });
    k.part('sign', { pivot: [0.13, 2.13, 0.01] }); k.add(shade(plate(roundPoly([[-0.13, 0.12], [0.13, 0.12], [0.125, -0.03], [0, -0.15], [-0.125, -0.03]], 0.035, 3), 0.04, 0.012), (x, y) => 0.8 + 0.3 * noise(x * 20, y * 20)), '#737984', { grain: 1, moss: true, p: [0, 1.985, 0.025] });
    for (let i = 0; i < v; i++) { const x = (i - (v - 1) / 2) * 0.042; k.add(tube([[x - 0.004, 1.925, 0.047], [x + 0.004, 2.045, 0.047]], 0.0075, { radial: 4 }), '#ffc25e', { glow: 0.9, grain: 0 }); } sprig(k, [-0.1, 2.09, 0.035], R, 4, 0.08); sprig(k, [0.1, 2.09, 0.035], R, 4, 0.08);
    // a leaf of parchment, pinned with a thorn
    k.add(shade(rbox(0.2, 0.15, 0.004, 0.001, 1, [4, 2, 1]), (x, y) => 0.85 + 0.2 * noise(x * 30, y * 30)), '#cdb88a', { grain: 0.4, sway: 0.02, p: [f * 0.31, 1.98, 0.018], r: [0, 0, 0.05 * f] }); for (let i = 0; i < 3; i++) k.add(tube(spline(Array.from({ length: 5 }, (_, j) => [f * 0.31 - 0.07 + j * 0.033, 2.01 - i * 0.032 + 0.005 * sin(j * 3 + i * 2), 0.0225]), 8), 0.0022, { radial: 3 }), '#5a3a22', {}); k.add(ball(0.008, 0.008, 0.008, 6), '#c9483a', { p: [f * 0.31, 2.045, 0.024] });
  },
  poses: (step, { e }) => ({ lamp: { r: [step * 0.12, step * (e.facts.variant % 2 ? 0.3 : -0.3), step * (e.facts.variant % 2 ? 0.25 : -0.25)] }, sign: { r: [0, 0, [0, 0.06, 0.4, 0.95][step]] }, shelf: { r: [0, 0, [0, -0.008, -0.02, -0.045][step]], p: [0, 0, step * 0.006] }, pot0: { r: [0, 0, step * 0.12] }, pot1: { r: [0, 0, step ? -0.2 : 0] }, pot2: { r: [step * 0.08, 0, step * 0.1] }, hose: { r: [0, 0, step * 0.1] } }),
};
