// Pot plant -> a bell tree in a cauldron on three feet. The bells only ring for people who are leaving.
import { tube, lathe, ball, spline, root, sprig, shade, noise, rng, cheapLeaf, surf, mushroom, tube as T } from './form.js';
const { sin, cos, PI, abs } = Math, IRON = '#3c4048', BELL = ['#ff9ad8', '#8fd8ff', '#ffd27a'];
export default {
  light: { at: [0.02, 1.12, 0.02], color: [0.95, 0.5, 0.85], power: [0.6, 0.52, 0.34, 0.12], halo: 0.6, glare: 0.22 },
  build(k) {
    const R = rng(101); k.part('main').add(shade(lathe([[0, 0.05], [0.09, 0.055], [0.15, 0.11], [0.168, 0.18], [0.155, 0.25], [0.13, 0.285], [0.138, 0.3], [0.16, 0.315], [0.155, 0.33], [0.125, 0.318], [0.12, 0.28], [0, 0.275]], 22, { crease: 60 }), (x, y) => 0.75 + 0.4 * noise(x * 26, y * 26)), IRON, { wet: true, grain: 0.8 });
    for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; k.add(tube(spline([[cos(a) * 0.1, 0.1, sin(a) * 0.1], [cos(a) * 0.15, 0.06, sin(a) * 0.15], [cos(a) * 0.155, 0.012, sin(a) * 0.155]], 6), t => 0.024 - 0.006 * sin(t * PI), { radial: 7 }), IRON, { wet: true, grain: 0.7 }); } for (const s of [-1, 1]) k.add(tube(Array.from({ length: 12 }, (_, i) => [s * (0.165 + 0.006), 0.225 + cos(i * 0.571) * 0.034, sin(i * 0.571) * 0.034]), 0.0065, { radial: 5, cap: false }), '#7b6a3a', { wet: true });
    for (let i = 0; i < 5; i++) { const a = i * 1.257; k.add(tube(Array.from({ length: 9 }, (_, j) => { const q = j * 0.7, r = 0.012 + 0.0016 * j; return [cos(q) * r, sin(q) * r, 0]; }), 0.0035, { radial: 4 }), '#59e0c0', { glow: 0.6, grain: 0, p: [sin(a) * 0.168, 0.19, cos(a) * 0.168], r: [0, a, 0] }); }
    k.add(shade(lathe([[0.145, 0.29], [0.07, 0.31], [0, 0.318]], 14, { crease: 180 }), (x, y, z) => 0.7 + 0.5 * noise(x * 90, z * 90)), '#3d6b2f', { grain: 1, moss: true });
    const main = root(k, [[0, 0.28, 0], [0.05, 0.55, 0.02], [-0.04, 0.85, -0.02], [0.03, 1.15, 0.01], [-0.02, 1.36, 0.0]], 0.036, 0.012, { n: 16, radial: 8, color: '#7c6a78' }); root(k, main.map((p, i) => [p.x + cos(i * 0.9) * 0.032, p.y, p.z + sin(i * 0.9) * 0.032]), 0.013, 0.006, { n: 26, radial: 5, color: '#94808c' });
    for (let b = 0; b < 9; b++) {
      const y = 0.68 + b * 0.085, a = b * 2.4 + 0.4, l = 0.26 - 0.012 * b, q = main[Math.min(15, Math.round((y - 0.28) / 1.08 * 16))], c = cos(a), s = sin(a), up = 0.10, tip = [q.x + c * l * 0.92, y + up * 0.45, q.z + s * l * 0.92];
      const path = root(k, [[q.x, y, q.z], [q.x + c * l * 0.45, y + up, q.z + s * l * 0.45], [q.x + c * l * 0.8, y + up * 1.05, q.z + s * l * 0.8], tip], 0.011, 0.004, { n: 8, radial: 5, color: '#7c6a78' });
      path.forEach((p, j) => { if (j > 1) sprig(k, p.toArray(), R, 2, 0.095, { sway: 0.2, colors: ['#5a8f86', '#7fb59a', '#476f7c', '#a08fc0'] }); });
      const C = BELL[b % 3], z = 0.85 + 0.3 * R(); k.at([tip[0], tip[1] - 0.012, tip[2]], null, () => { k.add(lathe([[0, 0], [0.012 * z, -0.006], [0.022 * z, -0.03], [0.026 * z, -0.055], [0.04 * z, -0.078], [0.036 * z, -0.078], [0, -0.03]], 10, { crease: 80 }), C, { glow: 0.55, grain: 0.1, sway: 0.35 }); k.add(ball(0.0085, 0.012, 0.0085, 6), '#fff3c4', { glow: 1, p: [0, -0.078, 0], sway: 0.45 }); });
    }
    sprig(k, [main[16].x, 1.36, main[16].z], R, 9, 0.12, { colors: ['#5a8f86', '#7fb59a', '#a08fc0'] }); mushroom(k, 0.1, 0.3, 0.06, 0.06, '#54d6e6', 0.5);
    k.part('soil', { pivot: [0, 0, 0], loose: 2, hidden: true, flat: true, size: 0.001 }).add(shade(lathe([[0, 0.05], [0.08, 0.04], [0.17, 0.012], [0.22, 0.001]], 18, { crease: 180 }), (x, y, z) => 0.6 + 0.6 * noise(x * 60, z * 60)), '#46602f', { grain: 1, moss: true }); for (let i = 0; i < 6; i++) k.add(ball(0.012, 0.014, 0.012, 6), BELL[i % 3], { glow: 0.7, p: [cos(i * 1.1) * (0.12 + 0.1 * R()), 0.03, sin(i * 1.1) * 0.16] });
  },
  poses: () => ({}),
};
