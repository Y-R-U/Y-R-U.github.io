// Wheelchair -> bone chariot.
import { tube, spline, lathe, bone, skull, pillow, ball, shade, noise, rng } from './form.js';
const B = '#d9d2bd', D = '#b9ae93', EYE = '#ff5a3c';
export default {
  light: { at: [0, 0.85, -0.15], color: [1.0, 0.28, 0.10], power: [0.4, 0.4, 0.3, 0.15] },
  build(k) {
    const R = rng(4), old = g => shade(g, (x, y, z) => 0.78 + 0.35 * noise(x * 20 + z * 18, y * 22));
    for (const s of [-1, 1]) {
      const X = s * 0.268; k.part(s < 0 ? 'wheelL' : 'wheelR', { pivot: [X, 0.303, -0.14], loose: s > 0 ? 3 : 0, flat: false, size: 0.035 });
      k.at([X, 0.303, -0.14], [0, 0, Math.PI / 2], () => {
        for (let i = 0; i < 10; i++) { const a = i * 0.628, b = a + 0.314; k.add(old(tube(Array.from({ length: 4 }, (_, j) => { const q = a + 0.6 * j / 3; return [Math.cos(q) * 0.277, 0, Math.sin(q) * 0.277]; }), t => 0.019 + 0.008 * Math.abs(t * 2 - 1) ** 3, { radial: 5 })), i % 2 ? B : D); k.add(old(bone(0.235, 0.0085)), B, { p: [Math.cos(b) * 0.03, 0, Math.sin(b) * 0.03], r: [0, -b, -Math.PI / 2] }); }
        k.add(old(lathe([[0, -0.03], [0.045, -0.024], [0.05, 0], [0.045, 0.024], [0, 0.03]], 10, { crease: 180 })), D); k.add(ball(0.018, 0.034, 0.018, 8), EYE, { glow: 0.8 });
      });
    }
    k.part('main'); const x = 0.205;
    for (const s of [-1, 1]) {
      k.add(old(bone(0.56, 0.017)), B, { p: [s * x, 0.47, -0.3], r: [Math.PI / 2, 0, 0] }); k.add(old(bone(0.5, 0.015)), B, { p: [s * x, 0.7, -0.27], r: [Math.PI / 2 + 0.03, 0, 0] }); k.add(old(bone(0.27, 0.012)), D, { p: [s * x, 0.46, 0.18], r: [0.1, 0, 0] });
      k.add(old(tube(spline([[s * x, 0.4, -0.3], [s * x * 1.02, 0.7, -0.3], [s * x, 0.92, -0.33], [s * x, 0.95, -0.44]], 12), t => 0.02 - 0.008 * t, { radial: 5 })), B);
      k.add(old(tube(spline([[s * x, 0.46, 0.22], [s * x, 0.36, 0.34], [s * x, 0.16, 0.43], [s * 0.15, 0.1, 0.5]], 12), t => 0.017 - 0.008 * t, { radial: 5 })), B);
      for (let c = -1; c <= 1; c++) k.add(old(lathe([[0, 0], [0.012, 0.01], [0.007, 0.05], [0, 0.085]], 6, { crease: 180 })), '#efe8d4', { p: [s * 0.13 + c * 0.03, 0.1, 0.48], r: [1.45, c * 0.25, 0] });
      k.add(old(lathe([[0, -0.02], [0.06, -0.022], [0.07, 0], [0.06, 0.022], [0, 0.02]], 12)), D, { p: [s * x, 0.072, 0.26], r: [0, 0, Math.PI / 2] }); k.add(old(bone(0.3, 0.012)), B, { p: [s * x, 0.1, 0.26], r: [-0.05, 0, 0] });
    }
    k.add(old(bone(0.5, 0.02)), D, { p: [-0.25, 0.303, -0.14], r: [0, 0, -Math.PI / 2] });
    for (let i = 0; i < 8; i++) k.add(old(lathe([[0, 0], [0.026, 0.006], [0.02, 0.028], [0.026, 0.044], [0, 0.05]], 8)), B, { p: [0, 0.5 + i * 0.052, -0.325 - 0.012 * Math.sin(i * 0.5)] });   // spine
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { const y = 0.56 + i * 0.078, w = 0.19 - Math.abs(i - 2.4) * 0.012; k.add(old(tube(spline([[0, y, -0.325], [s * w * 0.6, y + 0.03, -0.33], [s * w, y + 0.005, -0.27], [s * w * 0.93, y - 0.03, -0.19]], 9), t => 0.0125 * (1 - t * 0.55), { radial: 5 })), i % 2 ? B : D); }
    k.add(shade(pillow(0.42, 0.09, 0.46, { nu: 12, nv: 12, crease: 0.02, seed: 3 }), (a, b, c, nx, ny) => 0.6 + 0.4 * ny + 0.3 * noise(a * 50, c * 14)), '#6d3550', { p: [0, 0.475, -0.03] }); for (let i = 0; i < 26; i++) { const a = i * 0.2417; k.add(lathe([[0.012, 0], [0, 0.05 + R() * 0.03]], 3), '#54263f', { p: [Math.cos(a) * 0.19, 0.505, -0.03 + Math.sin(a) * 0.2], r: [Math.sin(a) * 2.1, 0, -Math.cos(a) * 2.1] }); }
    k.part('skull', { pivot: [0, 0.92, -0.32], loose: 3, flat: true, size: 0.07 }).at([0, 0.92, -0.33], null, () => { skull(k, 0.19, EYE); for (const s of [-1, 1]) k.add(old(tube(spline([[s * 0.06, 0.15, -0.02], [s * 0.15, 0.2, -0.03], [s * 0.2, 0.14, 0.05], [s * 0.17, 0.07, 0.11]], 12), t => 0.022 * (1 - t * 0.85), { radial: 7 })), '#8d7c5e'); });
  },
  poses: step => step ? { wheelL: { r: [step * 0.7, 0, [0, 0.05, 0.16, 0.34][step]] }, wheelR: { r: [step * -0.5, 0, [0, 0, -0.13, 0][step]] }, skull: { r: [0.15 * step, 0.25 * step, 0.2] } } : {},
};
