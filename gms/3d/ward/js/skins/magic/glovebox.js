// Glove dispenser -> three hollows in a birch log, each with a hand that would like to help.
import { tube, lathe, ball, spline, shade, noise, rng, surf, sprig, cheapLeaf, mushroom } from './form.js';
const { sin, cos, PI, abs } = Math, SKIN = ['#7fb46a', '#6fa3c9', '#b08ac9'];
export default {
  wall: true, light: { at: [0, 1.46, 0.2], color: [0.4, 0.7, 0.5], power: [0.16, 0.14, 0.1, 0.05], halo: 0.01, glare: 0 },
  build(k) {
    const R = rng(77);
    k.part('main').add(shade(surf((u, w) => { const a = PI * (1 - u), y = 1.18 + w * 0.5, r = 0.135 * (1 + 0.03 * noise(a * 5, y * 6)) + (w < 0.05 || w > 0.95 ? 0.01 : 0); return [cos(a) * r, y, 0.0 + sin(a) * r * 0.72]; }, 16, 10), (x, y, z) => (noise(x * 22, y * 90) > 0.35 ? 0.35 : 0.95) - 0.2 * abs(noise(x * 9, y * 7))), '#cfc6b2', { grain: 0.8 });
    k.add(shade(surf((u, w) => { const a = PI * (1 - u); return [cos(a) * 0.137 * w, 1.682, sin(a) * 0.099 * w]; }, 14, 5, { flip: true }), (x, y, z) => 0.75 + 0.35 * sin(Math.hypot(x, z * 1.4) * 260)), '#c79f66', { grain: 0.4 });
    [1.6, 1.46, 1.32].forEach((y, i) => {
      const x = [-0.02, 0.025, -0.015][i], z = 0.088, C = SKIN[i]; k.add(ball(0.042, 0.038, 0.012, 14), '#120c08', { grain: 0, p: [x, y, z + 0.002] }); k.add(shade(tube(Array.from({ length: 17 }, (_, j) => [x + cos(j * PI / 8) * 0.044, y + sin(j * PI / 8) * 0.04, z + 0.006]), 0.0105, { radial: 6, cap: false }), () => 0.9), '#8a6a48', { grain: 1 });
      const s = (a, b, c) => 0.12 + 5 * Math.max(0, c - z - 0.02); k.at([x, y, z], [[-0.35, 0.1, -0.1][i], [0.25, -0.3, 0.1][i], [0.2, -0.35, 1.2][i]], () => {      // a wave, a beckon, a thumbs up
        k.add(tube(spline([[0, -0.012, -0.01], [0, -0.004, 0.03], [0, 0.0, 0.05]], 5), 0.013, { radial: 8 }), C, { grain: 0.35, sway: s }); k.add(ball(0.024, 0.026, 0.013, 10), C, { grain: 0.35, p: [0, 0.018, 0.058], sway: s });
        const curl = [0, 0.5, 1][i]; for (let f = 0; f < 4; f++) { const q = (f - 1.5) * 0.013, l = 0.036 - 0.004 * abs(f - 1.4), a = (f - 1.5) * 0.18; k.add(tube(spline([[q, 0.036, 0.058], [q + sin(a) * l * 0.6, 0.036 + l * 0.65 * (1 - curl * 0.5), 0.060 + curl * 0.018], [q + sin(a) * l, 0.036 + l * (1.05 - curl * 1.25), 0.062 + curl * 0.026]], 6), t => 0.0062 * (1 - 0.2 * t), { radial: 6 }), C, { grain: 0.35, sway: s }); }
        k.add(tube(spline([[-0.018, 0.008, 0.058], [-0.036, 0.022, 0.062], [-0.042, 0.044, 0.062]], 5), 0.0068, { radial: 6 }), C, { grain: 0.35, sway: s }); });
    });
    // a roll of spider cloth below
    for (const s of [-1, 1]) k.add(tube(spline([[s * 0.13, 1.17, 0.01], [s * 0.135, 1.1, 0.04], [s * 0.12, 1.1, 0.055]], 6), 0.009, { radial: 5 }), '#5e4835', { grain: 0.8 }); k.add(lathe([[0, -0.115], [0.036, -0.11], [0.04, 0], [0.036, 0.11], [0, 0.115]], 12), '#b9c6d2', { grain: 0.3, r: [0, 0, PI / 2], p: [0, 1.1, 0.055] });
    k.add(shade(surf((u, v) => [(u - 0.5) * (0.21 - 0.05 * v) + 0.006 * sin(v * 6), 1.075 - v * (0.27 + 0.045 * sin(u * 9)), 0.085 + 0.012 * sin(u * 24) * (0.3 + v)], 18, 5), (x, y, z) => 0.7 + (z - 0.07) * 14), '#a9bccb', { glow: 0.08, grain: 0.2, sway: (x, y) => Math.max(0, 1.08 - y) * 1.1 }); for (let i = 0; i < 6; i++) k.add(ball(0.005, 0.007, 0.005, 5), '#d5f2ff', { glow: 0.7, grain: 0, p: [(R() - 0.5) * 0.15, 0.95 + R() * 0.08, 0.1], sway: 0.1 });
    for (let i = 0; i < 4; i++) sprig(k, [(i - 1.5) * 0.08, 1.69, 0.03], R, 4, 0.08); mushroom(k, 0.115, 1.38, 0.06, 0.05, '#ffb765', 0.45);
  },
};
