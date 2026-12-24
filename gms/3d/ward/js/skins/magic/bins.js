// Pedal bins -> two snapping pitcher plants.
import { tube, spline, lathe, leaf, ball, surf, shade, noise, rng } from './form.js';
export default {
  light: { at: [0, 0.62, 0.05], color: [1.0, 0.45, 0.12], power: [0.32, 0.4, 0.3, 0.1] },
  build(k) {
    const R = rng(8);
    for (const s of [-1, 1]) k.at([s * 0.2, 0, 0], [0, s * 0.12, 0], () => {
      const hot = s < 0, skin = hot ? '#b5492a' : '#4b3f8f', deep = hot ? '#ff9a3d' : '#a06bff';
      k.part('main').add(shade(lathe([[0, 0], [0.09, 0.0], [0.15, 0.05], [0.178, 0.16], [0.168, 0.3], [0.128, 0.46], [0.142, 0.56], [0.172, 0.6], [0.166, 0.625], [0.13, 0.6], [0.105, 0.5], [0.08, 0.42], [0, 0.4]], 22, { crease: 180 }), (x, y, z) => { const a = Math.atan2(z, x); return (0.62 + 0.5 * Math.abs(Math.sin(a * 5))) * (0.65 + 0.5 * Math.min(1, y * 2)) * (0.85 + 0.4 * noise(a * 6, y * 16)); }), skin, { wet: true });
      k.add(lathe([[0, 0.412], [0.076, 0.425], [0.1, 0.5]], 16, { crease: 180 }), deep, { glow: 0.85 });
      for (let i = 0; i < 12; i++) { const a = i * 0.5236; k.add(lathe([[0.012, 0], [0.008, 0.03], [0, 0.062]], 5, { crease: 180 }), '#efe8cf', { p: [Math.cos(a) * 0.152, 0.612, Math.sin(a) * 0.152], r: [-Math.sin(a) * 0.35, 0, Math.cos(a) * 0.35] }); }
      for (let i = 0; i < 6; i++) { const a = i * 1.047 + s; k.add(leaf(0.14 + R() * 0.05, 0.085, 0.25, 0.35), i % 2 ? '#4f8a3a' : '#6fb04c', { p: [Math.cos(a) * 0.1, 0.05, Math.sin(a) * 0.09], r: [-0.55, Math.PI / 2 - a, 0] }); }
      k.add(tube(spline([[0, 0.05, 0.13], [0.01, 0.025, 0.18], [-0.01, 0.035, 0.21]], 8), t => 0.026 * (1 - t * 0.3), { radial: 7 }), hot ? '#e0566f' : '#c06bd0', { wet: true });
      k.part(s < 0 ? 'lidL' : 'lidR', { pivot: [s * 0.2, 0.633, -0.16], loose: 3, flat: true, size: 0.03 });
      k.at([0, 0.64, 0], null, () => { k.add(shade(surf((u, w) => { const a = u * 2 * Math.PI, r = Math.sin(w * Math.PI / 2); return [Math.cos(a) * 0.185 * r, 0.055 * (1 - r * r) + 0.02 * Math.sin(a * 6) * r * r, -Math.sin(a) * 0.175 * r]; }, 24, 5, { flip: true }), (x, y, z) => 0.7 + 0.5 * Math.abs(Math.sin(Math.atan2(z, x) * 4))), skin, { wet: true }); for (let i = 0; i < 9; i++) { const a = i * 0.36 + 0.13; k.add(lathe([[0.011, 0], [0, 0.055]], 5), '#efe8cf', { p: [Math.cos(a) * 0.165, 0.008, Math.sin(a) * 0.155], r: [Math.PI, 0, 0] }); } k.add(ball(0.03, 0.02, 0.03, 8), deep, { glow: 0.6, p: [0.05, 0.05, 0.05] }); k.add(ball(0.02, 0.014, 0.02, 8), deep, { glow: 0.6, p: [-0.06, 0.048, 0.02] }); });
    });
    for (let i = 0; i < 9; i++) k.part('spit' + i, { pivot: [0, 0.45, 0], loose: 2, hidden: true, flat: true, size: 0.02 }).add(i % 3 ? ball(0.028, 0.02, 0.026, 8) : lathe([[0, 0], [0.012, 0.008], [0.006, 0.05], [0.012, 0.1], [0, 0.11]], 6), i % 3 ? '#ffa24a' : '#d9d2bd', { glow: i % 3 ? 0.55 : 0, p: [0, 0.45, 0] });
  },
  poses: step => [{}, { lidL: { r: [-0.55, 0, 0] }, lidR: { r: [-0.25, 0, 0.05] } }, { lidL: { r: [-1.7, 0, 0] }, lidR: { r: [-1.1, 0, 0.1] } }, {}][step],
};
