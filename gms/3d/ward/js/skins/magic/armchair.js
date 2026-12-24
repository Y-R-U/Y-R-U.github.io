// Armchair -> a moss beast that sat down for a moment, some decades ago. Its lap is the seat, its paws are the arm rests, and it snores.
import { tube, lathe, ball, spline, root, shade, noise, rng, surf, blade, mushroom, pillow, cheapLeaf, xf } from './form.js';
const { sin, cos, PI, abs } = Math, FUR = [['#4f8a5a', '#7bb064', '#35664a'], ['#5f6a9c', '#8b86bd', '#454b78'], ['#5b8f82', '#8cbf9a', '#3b6a62'], ['#8a6a86', '#b592a4', '#604a68']];
export default {
  light: { at: [0, 0.75, 0.3], color: [0.3, 0.5, 0.35], power: [0.12, 0.1, 0.08, 0.05], halo: 0.01, glare: 0 },
  build(k, e) {
    const v = e.facts.variant, [C, L, D] = FUR[v - 1], R = rng(v * 19), ph = v * 0.23, br = a => ({ mode: 2, ph, val: a, grain: 0.75 }), fur = g => shade(g, (x, y, z, nx, ny) => 0.62 + 0.28 * ny + 0.45 * noise(x * 34 + z * 20, y * 22));
    const tufts = (n, at, h = 0.09) => { for (let i = 0; i < n; i++) { const [p, r] = at(R(), R()); k.add(blade(h * (0.7 + 0.7 * R()), 0.036, 0.05), [C, L, D][R() * 3 | 0], { grain: 0.3, p, r, sway: 0.03 }); } };
    k.part('main');
    k.add(fur(ball(0.33, 0.40, 0.235, 22)), C, { ...br(0.011), p: [0, 0.60, -0.20], r: [-0.16, 0, 0] }); k.add(fur(ball(0.21, 0.24, 0.12, 14)), L, { ...br(0.013), p: [0, 0.63, -0.065], r: [-0.2, 0, 0] });     // back and belly
    k.add(fur(pillow(0.58, 0.30, 0.58, { nu: 14, nv: 14, flat: 0.5, sq: 6, crease: 0.012, seed: v })), D, { p: [0, 0.08, 0.02], grain: 0.8 }); k.part('cushion', { pivot: [0, 0.42, 0.04], loose: 2, flat: true, size: 0.06 }).add(fur(pillow(0.46, 0.13, 0.50, { nu: 14, nv: 14, crease: 0.014, seed: v + 3, dent: [0, 0.03, 0.16, 0.03] })), L, { p: [0, 0.345, 0.05], grain: 0.9 }); tufts(26, (a, b) => { const q = a * 6.28; return [[cos(q) * 0.21, 0.40, 0.05 + sin(q) * 0.22], [sin(q) * 0.9, 0, -cos(q) * 0.9]]; }, 0.06); k.part('main');
    for (const s of [-1, 1]) {
      k.add(fur(tube(spline([[s * 0.24, 0.84, -0.22], [s * 0.325, 0.76, -0.12], [s * 0.315, 0.655, 0.06], [s * 0.285, 0.625, 0.25], [s * 0.27, 0.60, 0.32]], 12), t => 0.075 + 0.025 * sin(t * PI) - 0.012 * t, { radial: 9 })), C, br(0.004)); k.add(fur(ball(0.075, 0.062, 0.085, 12)), L, { p: [s * 0.27, 0.605, 0.325], ...br(0.003) });
      for (let i = -1; i <= 1; i++) k.add(lathe([[0.014, 0], [0.012, 0.02], [0, 0.055]], 6, { crease: 180 }), '#e6dcc0', { wet: true, p: [s * 0.27 + i * 0.034, 0.59, 0.395], r: [2.0, i * 0.15, 0] });
      k.add(fur(tube(spline([[s * 0.29, 0.58, 0.18], [s * 0.3, 0.35, 0.22], [s * 0.29, 0.1, 0.25]], 7), t => 0.055 + 0.022 * t, { radial: 8 })), D, { grain: 0.8 }); k.add(fur(ball(0.095, 0.06, 0.13, 12)), C, { p: [s * 0.255, 0.055, 0.28], grain: 0.8 }); for (let i = -1; i <= 1; i++) k.add(ball(0.027, 0.025, 0.03, 7), L, { p: [s * 0.255 + i * 0.05, 0.035, 0.385], grain: 0.4 });
      tufts(20, (a, b) => { const t = a; return [[s * (0.33 - 0.05 * t), 0.80 - 0.15 * t, -0.18 + 0.44 * t], [0.3, 0, -s * (0.5 + b)]]; });
    }
    tufts(70, (a, b) => { const q = a * 2 * PI, h = b * 0.75, r = cos(h * 1.25) ** 0.6; return [[cos(q) * 0.325 * r, 0.52 + h * 0.5, -0.2 + sin(q) * 0.225 * r - 0.03], [sin(q) * (1.3 - h), 0, -cos(q) * (1.3 - h)]]; }, 0.08);
    // asleep, chin on chest
    k.at([0, 0.965, -0.12], [0.16, 0.12 * (v % 2 ? 1 : -1), 0.05 * (v % 2 ? 1 : -1)], () => {
      k.add(fur(ball(0.185, 0.155, 0.155, 18)), C, br(0.004)); k.add(fur(ball(0.115, 0.078, 0.10, 14)), L, { p: [0, -0.05, 0.115], ...br(0.004) }); k.add(ball(0.04, 0.027, 0.03, 10), '#2b2326', { wet: true, p: [0, -0.012, 0.205], grain: 0.1, ...br(0.003) });
      for (const s of [-1, 1]) { k.add(fur(ball(0.047, 0.035, 0.03, 10)), C, { p: [s * 0.078, 0.02, 0.123], ...br(0.003) }); k.add(tube(spline([[s * 0.045, 0.006, 0.150], [s * 0.078, -0.012, 0.157], [s * 0.112, 0.008, 0.139]], 6), 0.0048, { radial: 4 }), '#241c1f', {}); for (let i = 0; i < 3; i++) k.add(tube([[s * (0.06 + i * 0.02), -0.006, 0.155 - i * 0.004], [s * (0.062 + i * 0.026), -0.022, 0.160 - i * 0.004]], 0.002, { radial: 3 }), '#241c1f', {});
        root(k, [[s * 0.08, 0.115, -0.03], [s * 0.15, 0.19, -0.05], [s * 0.155, 0.27, -0.02]], 0.021, 0.006, { n: 7, radial: 6, color: '#b9a27a', seed: v + s }); root(k, [[s * 0.14, 0.18, -0.045], [s * 0.21, 0.215, -0.03], [s * 0.235, 0.27, -0.01]], 0.012, 0.004, { n: 5, radial: 5, color: '#b9a27a' });
        k.add(fur(xf(ball(0.062, 0.016, 0.115, 10), [0, 0, 0.09])), C, { p: [s * 0.15, 0.055, -0.02], r: [0.55, s * 1.25, 0], sway: 0.05, grain: 0.7 }); k.add(tube(spline([[s * 0.012, -0.065, 0.213], [s * 0.05, -0.085, 0.195], [s * 0.09, -0.07, 0.155]], 6), 0.004, { radial: 4 }), '#3a2a2c', {}); k.add(lathe([[0.01, 0], [0, 0.034]], 5), '#efe6cc', { p: [s * 0.055, -0.083, 0.19] }); }
      tufts(26, (a, b) => { const q = a * 2 * PI, r = 0.13 * Math.sqrt(b); return [[cos(q) * r, 0.135 - r * 0.35, sin(q) * r - 0.02], [sin(q) * 0.7, 0, -cos(q) * 0.7]]; }, 0.085); mushroom(k, 0.06, 0.13, -0.05, 0.07, v % 2 ? '#ffb765' : '#54d6e6', 0.5); mushroom(k, 0.03, 0.14, -0.07, 0.045, v % 2 ? '#ffb765' : '#54d6e6', 0.5);
    });
    k.part('bubble', { pivot: [0.02, 0.945, 0.09] }).add(ball(0.034, 0.034, 0.034, 12), '#a8e8ff', { wet: true, grain: 0, glow: 0.18, p: [0.03 * (v % 2 ? 1 : -1), 0.965, 0.105], mode: 2, ph, val: 0.014 });
    k.part('main').add(fur(tube(spline([[-0.1, 0.12, -0.33], [-0.3, 0.07, -0.36], [-0.36, 0.06, -0.15], [-0.34, 0.06, 0.05]], 12), t => 0.05 * (1 - 0.45 * t), { radial: 8 })), D, { grain: 0.8 }); tufts(12, (a) => [[-0.34 + 0.05 * a, 0.07, 0.03 + 0.05 * a], [1.2, a * 1.2 - 0.6, 0]], 0.09); for (let i = 0; i < 4; i++) mushroom(k, -0.22 + R() * 0.44, 0.80 + 0.06 * R(), -0.385 + 0.02 * R(), 0.05, '#d9a45c', 0.2);
  },
  poses: step => step === 1 ? { cushion: { p: [0.02, 0.03, 0.05], r: [0.08, 0.12, 0.03] }, bubble: { s: 0.5 } } : step ? { bubble: { s: 0 } } : {},
};
