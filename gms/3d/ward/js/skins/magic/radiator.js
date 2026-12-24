// Radiator -> an ember wyrm asleep under the window. The staff call it "the heating".
import { tube, lathe, ball, spline, root, eye, shade, noise, rng, surf, rock, cheapLeaf, mushroom } from './form.js';
const { sin, cos, PI, abs } = Math, HIDE = '#6d4038', EMBER = '#ff7a26', PLATE = '#a5603f';
export default {
  light: { at: [0, 0.45, 0.35], color: [1.0, 0.40, 0.12], power: [1.0, 0.85, 0.55, 0.3], halo: 0.9, glare: 0.12 },
  lights: [{ at: [-1.1, 0.45, 0.32], scale: 0.75, halo: 0.8, glare: 0.10 }, { at: [1.1, 0.45, 0.32], scale: 0.8, halo: 0.8, glare: 0.10 }],
  build(k) {
    const R = rng(91), N = 23, br = x => ({ mode: 2, val: 0.0045, ph: 0.2 + 0.05 * (x < 0) });
    // the glow is what shows between the plates
    k.part('main').add(surf((u, v) => { const x = -1.42 + u * 2.75, a = PI * v, h = 0.235 * Math.min(1, 0.55 + 1.6 * u) * (1 - 0.15 * u); return [x, 0.40 - cos(a) * h * 0.96, 0.012 + sin(a) * 0.088]; }, 40, 7), EMBER, { glow: (x, y) => 0.75 + 0.25 * sin(x * 9), grain: 0.8, ...br(0), mode: 0 });
    for (let i = 0; i < N; i++) {
      const t = i / (N - 1), x = -1.36 + t * 2.62, h = 0.265 * Math.min(1, 0.5 + 1.9 * t) * (1 - 0.18 * t), w = 0.066, lean = 0.05 * sin(i * 1.3);
      k.add(shade(surf((u, v) => { const a = PI * (0.04 + 0.95 * v), b = (u - 0.5) * 2, r = 1 + 0.10 * (1 - b * b); return [x + b * w * (0.75 + 0.25 * sin(a)) + lean * (cos(a) + 0.3) * 0.3, 0.41 - cos(a) * h * r, 0.008 + sin(a) * 0.112 * r]; }, 4, 9), (px, py) => 0.6 + 0.45 * Math.max(0, (py - 0.2) / 0.5) + 0.35 * noise(px * 60, py * 26)), i % 2 ? HIDE : '#7b4a3d', { wet: true, grain: 0.7, ...br(x) });
      k.add(shade(surf((u, v) => { const b = (u - 0.5) * 2; return [x + b * 0.028 * (1 - v), 0.40 + h * 1.04 + v * (0.055 + 0.028 * sin(t * PI)), 0.045 - 0.02 * v + 0.012 * (1 - b * b)]; }, 2, 2), (a, y) => 0.8 + 0.5 * noise(a * 9, y * 9)), PLATE, { wet: true, grain: 0.5, ...br(x) });
      if (i % 2 === 0) for (const y of [0.33, 0.47]) k.add(ball(0.022, 0.028, 0.012, 7), PLATE, { wet: true, grain: 0.5, p: [x, y * (0.85 + 0.2 * Math.min(1, t * 2)), 0.128], ...br(x) });
    }
    // feet tucked in
    for (const x of [-0.75, 0.05, 0.85]) { k.add(shade(tube(spline([[x - 0.1, 0.36, 0.115], [x + 0.04, 0.26, 0.15], [x - 0.02, 0.09, 0.14], [x + 0.05, 0.035, 0.15]], 9), t => 0.052 * (1 - 0.35 * t), { radial: 8 }), (a, y) => 0.7 + 0.5 * noise(a * 40, y * 40)), HIDE, { wet: true, grain: 0.7 }); for (let i = -1; i <= 1; i++) k.add(tube(spline([[x + 0.05, 0.035, 0.15 + i * 0.02], [x + 0.11, 0.032, 0.155 + i * 0.028], [x + 0.145, 0.006, 0.157 + i * 0.03]], 5), t => 0.016 * (1 - 0.8 * t), { radial: 5 }), '#d9c49a', { wet: true }); }
    // tail along the skirting
    k.add(shade(tube(spline([[-1.28, 0.32, 0.06], [-1.48, 0.24, 0.07], [-1.60, 0.13, 0.08], [-1.52, 0.05, 0.12], [-1.3, 0.035, 0.155], [-1.12, 0.03, 0.15]], 20), t => 0.10 * (1 - t) ** 0.8 + 0.008, { radial: 9 }), (x, y) => 0.65 + 0.5 * abs(sin(x * 46))), HIDE, { wet: true, grain: 0.7 }); k.add(lathe([[0, 0], [0.035, 0.03], [0, 0.1]], 5, { crease: 10 }), PLATE, { wet: true, p: [-1.13, 0.03, 0.15], r: [0, 0, -PI / 2], s: [1, 1, 0.5] });
    // head on its paws at the warm end
    k.at([1.46, 0.235, 0.105], [0, -0.35, -0.06], () => {
      const o = { wet: true, grain: 0.6, ...br(0.1) }; k.add(shade(tube(spline([[-0.22, 0.17, -0.05], [-0.12, 0.13, -0.02], [-0.02, 0.04, 0]], 7), t => 0.13 - 0.035 * t, { radial: 9 }), (a, y) => 0.7 + 0.4 * noise(a * 40, y * 40)), HIDE, o); k.add(shade(ball(0.125, 0.095, 0.088, 16), (x, y, z) => 0.8 + 0.4 * noise(x * 40, z * 40 + y * 30)), HIDE, o); k.add(shade(ball(0.10, 0.055, 0.062, 12), () => 1), '#8a5444', { ...o, p: [0.12, -0.035, 0.008] });
      for (const s of [-1, 1]) { k.add(ball(0.013, 0.01, 0.009, 7), EMBER, { glow: 0.95, p: [0.205, -0.018, 0.008 + s * 0.028] }); root(k, [[-0.06, 0.07, s * 0.045], [-0.15, 0.15, s * 0.065], [-0.24, 0.17, s * 0.06]], 0.022, 0.005, { n: 7, radial: 6, color: '#d9c49a', wet: true, grain: 0.4 }); k.add(ball(0.034, 0.02, 0.02, 9), '#8a5444', { ...o, p: [0.028, 0.045, s * 0.062] }); }
      k.add(tube(spline([[-0.004, 0.036, 0.083], [0.03, 0.026, 0.089], [0.066, 0.036, 0.080]], 6), 0.0045, { radial: 4 }), '#26120e', {}); k.add(tube(spline([[0.216, -0.05, 0.03], [0.14, -0.056, 0.072], [0.05, -0.04, 0.088], [-0.01, -0.02, 0.092]], 9), 0.0045, { radial: 4 }), '#ff8a3a', { glow: 0.7 }); for (let i = 0; i < 4; i++) k.add(lathe([[0.007, 0], [0, 0.022]], 4), '#efe2bf', { p: [0.19 - i * 0.038, -0.048, 0.045 + i * 0.011], r: [PI, 0, 0] });
      for (let i = 0; i < 5; i++) k.add(cheapLeaf(0.075, 0.05), PLATE, { wet: true, p: [-0.09, 0.03 - i * 0.03 + 0.05, 0.07], r: [0.2 - i * 0.2, -1.2, 0] });
    });
    for (const [x, h] of [[-1.55, 0.09], [-0.35, 0.06], [0.45, 0.08], [1.25, 0.07]]) mushroom(k, x, 0, 0.16, h, '#ffb765', 0.5); for (let i = 0; i < 9; i++) k.add(rock(0.09 + R() * 0.08, 0.05, 0.08, i + 90, 0.012, 5), '#54484a', { grain: 1, p: [-1.4 + i * 0.35 + R() * 0.1, 0.015, 0.09], r: [0, R() * 3, 0] });
  },
  poses: step => ({ body: { p: [0, [0, -0.01, -0.03, -0.06][step], step * 0.008], r: [step * 0.02, 0, [0, 0.008, 0.02, 0.036][step]] } }),
};
