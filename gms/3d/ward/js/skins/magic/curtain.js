// Privacy curtain -> wall of hanging vines, in the same two strips.
import { tube, spline, leaf, ball, noise, rng, pillow, shade } from './form.js';
const TOP = 2.33;
export default {
  light: { at: [0, 1.7, 0.4], from: e => [(e.facts.variant % 2 ? -1 : 1) * -1.4, 1.7, 0.4], color: [0.75, 0.25, 0.85], power: [0.32, 0.28, 0.2, 0.08] },
  build(k, e) {
    const v = e.facts.variant, f = v % 2 ? -1 : 1, R = rng(v * 31 + 2), sway = (x, y) => Math.max(0, TOP - y) * 0.75;
    e.base.forEach((r, b) => {
      const L = r.d - 0.04, n = Math.round(L / 0.054);
      for (let i = 0; i < n; i++) {
        const g = Math.min(3, i / n * 4 | 0), z = r.z - L / 2 + (i + 0.5) * L / n, x = r.x + (R() - 0.5) * 0.11, len = 1.55 + R() * 0.45, w = R() * 6; k.part('v' + b + g, { pivot: [r.x, TOP, r.z - L / 2 + (g + 0.5) * L / 4] });
        const path = spline(Array.from({ length: 6 }, (_, j) => [x + Math.sin(j * 1.3 + w) * 0.022, TOP - len * j / 5, z + Math.cos(j * 1.1 + w) * 0.022]), 11);
        k.add(tube(path, t => 0.0085 * (1 - t * 0.65), { radial: 4 }), i % 3 ? '#4a6b2e' : '#5d5232', { sway });
        path.forEach((p, j) => { if (!j) return; for (const s of [-1, 1]) if (R() < 0.86) { const big = 0.07 + R() * 0.06; k.add(leaf(big, big * 0.72, 0.3, 0.45), ['#3a7030', '#5a8a38', '#2b5a3a', '#7f9f42'][R() * 4 | 0], { p: p.toArray(), r: [0.55 + R() * 0.5, s * (0.9 + R() * 1.1) + (R() < 0.5 ? Math.PI : 0), 0], sway }); } });
        if (R() < 0.75) { const p = path[3 + (R() * 7 | 0)]; k.at(p.toArray(), [0.9, R() * 6.3, 0], () => { for (let q = 0; q < 5; q++) k.add(leaf(0.05, 0.034, 0.3, -0.35), b ? '#ff9ae8' : '#d99bff', { glow: 0.42, r: [0, q * 1.257, 0], sway }); k.add(ball(0.011, 0.011, 0.011, 6), '#fff0a0', { glow: 1, p: [0, 0.012, 0], sway }); }); }
      }
      k.part('heap' + b, { pivot: [r.x, 0, r.z], hidden: true });
      k.add(shade(pillow(0.5, 0.2, L + 0.1, { nu: 10, nv: 12, crease: 0.05, seed: v + b, flat: 0.1 }), (x, y, z) => 0.6 + 0.5 * noise(x * 14, z * 14)), '#35632d', { p: [r.x, 0, r.z] });
      for (let i = 0; i < 90; i++) { const a = R() * 6.3, d = Math.sqrt(R()) * 1.02, x = Math.cos(a) * d * 0.3, z = Math.sin(a) * d * (L / 2 + 0.12), big = 0.07 + R() * 0.07; k.add(leaf(big, big * 0.7, 0.3, 0.3), ['#3a7030', '#5a8a38', '#2b5a3a', '#98904a'][R() * 4 | 0], { p: [r.x + x, 0.03 + 0.17 * Math.max(0, 1 - d * d), r.z + z], r: [-0.3 + R() * 0.5, R() * 6.3, 0] }); }
      for (let i = 0; i < 4; i++) { const a = R() * 6.3; k.add(tube(spline([[r.x + Math.cos(a) * 0.1, 0.12, r.z], [r.x + Math.cos(a) * 0.28, 0.07, r.z + Math.sin(a) * 0.3], [r.x + Math.cos(a + 0.6) * 0.4, 0.015, r.z + Math.sin(a + 0.6) * 0.42]], 8), 0.008, { radial: 4 }), '#5d5232'); }
    });
  },
  poses(step) {
    const o = {};
    for (const b of [0, 1]) {
      if (step === 1) { o['v' + b + 3] = { p: [0, -0.42, -0.05], r: [0.12, 0, 0.1] }; o['v' + b + 2] = { p: [0, -0.16, -0.02], r: [0.05, 0, 0.04] }; }
      if (step === 2) { o['v' + b + 3] = { s: 0 }; o['v' + b + 2] = { s: 0 }; o['v' + b + 1] = { p: [0, -0.36, 0], r: [0.1, 0, 0.16] }; o['heap' + b] = { s: 0.75 }; }
      if (step === 3) { for (let g = 0; g < 4; g++) o['v' + b + g] = { s: 0 }; o['heap' + b] = { s: 1 }; }
    }
    return o;
  },
};
