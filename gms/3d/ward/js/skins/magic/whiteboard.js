// Whiteboard -> a slate where the chalk draws by itself: how to fight a mouse, in four easy pictures.
import { rock, tube, lathe, ball, spline, root, sprig, eye, shade, rng, cheapLeaf, surf } from './form.js';
import { snail } from './cabinet.js';
const { sin, cos, PI } = Math;
export default {
  wall: true, light: { at: [0, 1.5, 0.2], color: [0.55, 0.7, 0.75], power: [0.25, 0.22, 0.15, 0.08], halo: 0.01, glare: 0 },
  build(k) {
    const R = rng(51), Y = 1.52, Z = 0.040, W = 'WHITE'; k.part('main').add(rock(1.17, 0.70, 0.05, 33, 0.012, 5), '#2f3640', { grain: 0.7, p: [0, Y, 0.016] });
    for (const s of [-1, 1]) { root(k, [[-0.6, Y + s * 0.345, 0.03], [-0.3, Y + s * 0.362, 0.045], [0, Y + s * 0.345, 0.04], [0.3, Y + s * 0.365, 0.045], [0.6, Y + s * 0.345, 0.03]], 0.024, 0.02, { n: 16, radial: 6, seed: s + 3, moss: s > 0 }); root(k, [[s * 0.585, Y - 0.36, 0.03], [s * 0.6, Y - 0.1, 0.045], [s * 0.585, Y + 0.12, 0.04], [s * 0.59, Y + 0.36, 0.03]], 0.022, 0.018, { n: 10, radial: 6, seed: s + 9 }); for (const q of [-1, 1]) sprig(k, [s * 0.58, Y + q * 0.34, 0.045], R, 5, 0.09); }
    const chalk = (c, w = 0.0048) => (pts, n = 0) => k.add(tube(pts.length > 2 ? spline(pts.map(p => [p[0], Y + p[1], Z + 0.004]), n || pts.length * 3) : pts.map(p => [p[0], Y + p[1], Z + 0.004]), w, { radial: 4 }), c, { glow: 0.42, grain: 0.8, sway: 0.028 });
    const w = chalk('#e9efe6'), r = chalk('#ff8a78'), b = chalk('#8fd0ff'), y = chalk('#ffd97a'), dot = (x, q, s, c, g = 0.42) => k.add(ball(s, s, 0.003, 8), c, { glow: g, grain: 0.3, sway: 0.028, p: [x, Y + q, Z + 0.004] }), circle = (f, x, q, s, sy = s) => f(Array.from({ length: 13 }, (_, i) => [x + cos(i * PI / 6) * s, q + sin(i * PI / 6) * sy]), 24);
    // hero with sword, and rather a lot of mouse
    circle(w, -0.42, 0.17, 0.034); w([[-0.42, 0.135], [-0.425, 0.03]]); w([[-0.425, 0.03], [-0.46, -0.05]]); w([[-0.425, 0.03], [-0.385, -0.05]]); w([[-0.42, 0.1], [-0.36, 0.085]]); w([[-0.42, 0.1], [-0.465, 0.06]]); y([[-0.365, 0.07], [-0.325, 0.2]]); y([[-0.385, 0.092], [-0.34, 0.08]]); dot(-0.432, 0.175, 0.0045, '#e9efe6'); dot(-0.41, 0.175, 0.0045, '#e9efe6');
    circle(w, -0.1, 0.05, 0.11, 0.085); circle(w, -0.17, 0.145, 0.04); circle(w, -0.07, 0.155, 0.04); dot(-0.155, 0.07, 0.011, '#ff4a35', 1); dot(-0.105, 0.075, 0.011, '#ff4a35', 1); w([[-0.21, 0.03], [-0.165, 0.0], [-0.13, 0.012], [-0.10, -0.002]]); w([[0.01, 0.03], [0.07, 0.0], [0.05, -0.07], [0.11, -0.05]]); for (const s of [0.02, 0, -0.02]) w([[-0.205, 0.035 + s * 0.4], [-0.27, 0.035 + s * 1.6]]); w([[-0.2, -0.04], [-0.03, -0.04]]);
    // so: hop, dodge, bonk. then cheese
    b([[-0.5, -0.12], [-0.40, -0.06], [-0.31, -0.12], [-0.33, -0.10]]); b([[-0.31, -0.12], [-0.315, -0.088]]); r([[-0.245, 0.235], [-0.225, 0.275]]); r([[-0.2, 0.245], [-0.2, 0.29]]); r([[-0.155, 0.235], [-0.17, 0.275]]);
    y([[0.22, 0.02], [0.40, 0.05], [0.38, 0.15], [0.22, 0.10], [0.22, 0.02]], 5); y([[0.22, 0.10], [0.38, 0.15]]); for (const [x, q, s] of [[0.27, 0.055, 0.012], [0.33, 0.085, 0.015], [0.36, 0.06, 0.008]]) circle(y, x, q, s); w([[0.14, 0.07], [0.18, 0.07]]); w([[0.14, 0.05], [0.18, 0.05]]);
    for (let i = 0; i < 9; i++) w([[0.2 + i * 0.026 + (i > 4) * 0.03, -0.10], [0.205 + i * 0.026 + (i > 4) * 0.03, -0.17]]); w([[0.185, -0.155], [0.32, -0.115]]); circle(b, 0.46, 0.24, 0.04); for (let i = 0; i < 8; i++) b([[0.46 + cos(i * PI / 4) * 0.052, 0.24 + sin(i * PI / 4) * 0.052], [0.46 + cos(i * PI / 4) * 0.072, 0.24 + sin(i * PI / 4) * 0.072]]);
    // ledge with stubs, and the snail that wipes it clean
    k.add(rock(0.62, 0.03, 0.09, 34, 0.008, 5), '#6a4c33', { grain: 1, moss: true, p: [0, Y - 0.375, 0.05] }); [['#e9efe6', -0.22], ['#ff8a78', -0.13], ['#8fd0ff', -0.05]].forEach(([c, x], i) => k.add(lathe([[0, 0], [0.008, 0], [0.009, 0.05], [0, 0.055]], 7), c, { glow: 0.15, r: [0, 0.3 * i, PI / 2 + 0.05], p: [x, Y - 0.351, 0.06] }));
    k.part('item0', { pivot: [0.18, Y - 0.34, 0.06], loose: 2, flat: true, size: 0.025 }).at([0.18, Y - 0.358, 0.06], [0, PI, 0], () => snail(k, 0.85, '#9fd8ff'));
    k.part('crack', { hidden: true, pivot: [0.1, Y, Z] }); for (let i = 0; i < 7; i++) { let a = i * 0.9 + 0.3, x = 0.1, q = 0.02; const p = [[x, Y + q, Z + 0.006]]; for (let j = 0; j < 3; j++) { x = Math.max(-0.55, Math.min(0.55, x + cos(a) * 0.17)); q = Math.max(-0.32, Math.min(0.32, q + sin(a) * 0.13)); a += R() - 0.5; p.push([x, Y + q, Z + 0.006]); } k.add(tube(p, 0.006, { radial: 3 }), '#07090c', { grain: 0.3 }); }
  },
  poses: step => step > 1 ? { crack: { s: 1 } } : {},
};
