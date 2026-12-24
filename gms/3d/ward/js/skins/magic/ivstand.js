// IV stand -> staff-tree that drips blue sap.
import { tube, spline, leaf, lathe, rng, noise, shade, ball } from './form.js';
const BARK = '#6b4f3a', SAP = '#3aa8ff';
const drop = (r, h) => lathe([[0, 0], [r * 0.7, h * 0.06], [r, h * 0.3], [r * 0.72, h * 0.62], [r * 0.2, h * 0.92], [0, h]], 14, { crease: 180 });
export default {
  light: { at: [0, 1.72, 0.1], color: [0.12, 0.42, 1.0], power: [0.6, 0.55, 0.3, 0.12] }, drips: { at: [0, 1.62, 0.09], fall: 1.5 },
  build(k, e) {
    const v = e.facts.variant, R = rng(v * 13 + 5), bark = g => shade(g, (x, y, z) => 0.7 + 0.5 * noise(x * 60 + z * 50, y * 9));
    for (let i = 0; i < 5; i++) { const a = i * 1.257 + 0.3, x = Math.sin(a), z = Math.cos(a); k.add(bark(tube(spline([[x * 0.015, 0.34, z * 0.015], [x * 0.06, 0.12, z * 0.06], [x * 0.15, 0.045, z * 0.15], [x * 0.23, 0.012, z * 0.23]], 9), t => 0.03 * (1 - t * 0.72), { radial: 6 })), BARK); }
    for (let s = 0; s < 3; s++) k.add(bark(tube(spline(Array.from({ length: 13 }, (_, i) => { const t = i / 12, a = t * 9 + s * 2.094, r = 0.02 * (1 - t * 0.5); return [Math.cos(a) * r, 0.1 + t * 1.75, Math.sin(a) * r]; }), 30), t => 0.019 * (1 - t * 0.45), { radial: 6 })), s ? BARK : '#8a6a4b');
    k.add(bark(tube(spline([[0, 1.8, 0], [-0.03, 1.95, -0.06], [0, 2.05, 0.02], [0, 2.01, 0.12], [0, 1.93, 0.1], [0, 1.94, 0.05]], 20), t => 0.017 * (1 - t * 0.6), { radial: 6 })), BARK);
    for (const [a, h, l] of [[1.2, 1.62, 0.2], [3.6, 1.45, 0.16], [5.2, 1.75, 0.17]]) { const x = Math.cos(a), z = Math.sin(a), path = spline([[0, h, 0], [x * l * 0.6, h + 0.08, z * l * 0.6], [x * l, h + 0.17, z * l]], 7); k.add(bark(tube(path, t => 0.009 * (1 - t * 0.7), { radial: 5 })), BARK); path.forEach((p, j) => { if (j > 1) for (const s of [-1, 1]) k.add(leaf(0.085, 0.045), j % 2 ? '#2f8577' : '#4fae93', { glow: 0.03, p: p.toArray(), r: [0.1, a + s * 1.1, 0], sway: 0.25 }); }); }
    for (let i = 0; i < 9; i++) k.add(leaf(0.1, 0.05), i % 2 ? '#2f8577' : '#4fae93', { p: [0, 1.99 + R() * 0.05, R() * 0.05 - 0.02], r: [-0.2 + R() * 0.6, R() * 6.3, 0], sway: 0.25 });
    k.add(tube(spline(Array.from({ length: 18 }, (_, i) => { const t = i / 17, a = t * 13; return [Math.cos(a) * 0.037, 1.55 - t * 1.2, Math.sin(a) * 0.037]; }), 48), 0.0045, { radial: 4 }), SAP, { glow: 0.95 });
    for (let i = 0; i < 6; i++) k.add(lathe([[0.017, 0], [0.02, 0.05], [0, 0.085 + R() * 0.05]], 5, { crease: 10 }), '#3f9fe0', { wet: true, glow: 0.35, p: [Math.cos(i * 1.05) * 0.03, 1.07 + (i % 3) * 0.03, Math.sin(i * 1.05) * 0.03], r: [Math.sin(i * 1.05) * 1.1, 0, -Math.cos(i * 1.05) * 1.1] });
    k.part('bulb', { pivot: [0, 1.95, 0.09], loose: 3, flat: true, size: 0.05 }).add(drop(0.058, 0.23), SAP, { wet: true, glow: (x, y) => 0.85 - 0.5 * (y - 1.7) / 0.23, p: [0, 1.7, 0.09] }); k.add(tube([[0, 1.92, 0.09], [0, 1.95, 0.085]], 0.007, { radial: 5 }), BARK); for (let i = 0; i < 4; i++) k.add(leaf(0.07, 0.036, 0.3, 0.6), '#4fae9c', { p: [0, 1.925, 0.09], r: [0.5, i * 1.57, 0] });
    k.part('small', { pivot: [0.2, 1.8, 0] }).add(drop(0.028, 0.11), '#8fd4ff', { wet: true, glow: 0.7, p: [Math.cos(1.2) * 0.19, 1.67, Math.sin(1.2) * 0.19] });
    k.part('pool', { pivot: [0, 0, 0], loose: 2, hidden: true, flat: true, size: 0.001 }).add(lathe([[0, 0.008], [0.1, 0.008], [0.2, 0.008], [0.3, 0.002]], 26, { crease: 180 }), SAP, { wet: true, glow: (x, y, z) => 0.1 + 0.35 * Math.max(0, 1 - Math.hypot(x, z / 0.7) / 0.3), s: [1, 1, 0.7] }); for (let i = 0; i < 6; i++) k.add(ball(0.025 + R() * 0.02, 0.008, 0.025, 8), SAP, { wet: true, glow: 0.25, p: [Math.cos(i) * (0.33 + R() * 0.1), 0.002, Math.sin(i) * 0.26] });
  },
  poses: (step, { side }) => step === 1 ? { bulb: { r: [0.3, 0, side * 0.35] }, small: { r: [0, 0, 0.3] } } : step === 2 ? { bulb: { r: [0.1, 0, 0.2], s: 0.8 } } : {},
};
