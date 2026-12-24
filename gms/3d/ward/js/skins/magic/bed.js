// Hospital bed -> stone altar-bed, overgrown.
import { lathe, rock, plate, roundPoly, tube, spline, pillow, blade, leaf, mushroom, rune, shade, noise, rng, ball } from './form.js';
const STONE = '#8b8c8e', TEAL = '#35e0c4';
export default {
  light: { at: [0, 0.75, -0.7], color: [0.10, 0.85, 0.70], power: [0.55, 0.5, 0.35, 0.12] },
  build(k, e) {
    const v = e.facts.variant, R = rng(v * 17), ao = g => shade(g, (x, y, z, nx, ny) => 0.75 + 0.25 * Math.max(0, ny) + 0.18 * noise(x * 9 + v, y * 9 + z * 7));
    for (const z of [-0.72, 0.72]) k.add(ao(rock(0.74, 0.36, 0.5, v + z, 0.04)), '#77787c', { grain: 1, moss: true, p: [0, 0.18, z] });
    // what lies sealed in the altar: a vein of crystal
    k.add(tube(spline([[0, 0.42, -0.8], [0.03, 0.40, 0], [0, 0.42, 0.8]], 8), 0.06, { radial: 6 }), '#1fae98', { wet: true, glow: 0.5, grain: 0.6 }); for (let i = 0; i < 17; i++) { const h = 0.07 + 0.07 * R(); k.add(lathe([[0.022, 0], [0.026, h * 0.6], [0, h]], 5, { crease: 8 }), i % 3 ? '#2fd8bd' : '#7a8cff', { wet: true, glow: 0.45, grain: 0, p: [(R() - 0.5) * 0.12, 0.41, -0.8 + i * 0.1], r: [(R() - 0.5) * 0.9, 0, (R() - 0.5) * 1.1] }); }
    k.part('slabA', { pivot: [0, 0.36, -1.0] }).add(ao(rock(1.0, 0.17, 1.02, v * 3, 0.035)), STONE, { p: [0, 0.445, -0.5] });
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) k.at([s * 0.5, 0.4, -0.85 + i * 0.22], [0, s * Math.PI / 2, 0], () => rune(k, 0, 0, 0.022, 0.09, v * 40 + i * 2 + s, TEAL));
    k.part('slabB', { pivot: [0, 0.36, 1.0] }).add(ao(rock(1.0, 0.17, 1.02, v * 3 + 1, 0.035)), STONE, { p: [0, 0.445, 0.51] });
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) k.at([s * 0.5, 0.4, 0.2 + i * 0.22], [0, s * Math.PI / 2, 0], () => rune(k, 0, 0, 0.022, 0.09, v * 60 + i * 2 + s, TEAL));
    const slab = (h, t) => plate(roundPoly([[-0.5, 0], [0.5, 0], [0.49, h * 0.72], [0.3, h * 0.93], [0.07, h], [-0.2, h * 0.95], [-0.48, h * 0.7]], 0.07, 3), t, 0.03, { s: 2 });
    k.part('head', { pivot: [0, 0.1, -1.02], loose: 0 }).add(ao(slab(1.16, 0.13)), STONE, { grain: 1, moss: true, p: [0, 0, -1.0] });
    k.add(tube(Array.from({ length: 25 }, (_, i) => [Math.sin(i * 0.262) * 0.2, 0.86 + Math.cos(i * 0.262) * 0.2, -0.925]), 0.011, { radial: 4 }), TEAL, { glow: 0.9 }); k.add(tube(Array.from({ length: 14 }, (_, i) => [0.05 + Math.sin(i * 0.26 + 3.0) * 0.13, 0.86 + Math.cos(i * 0.26 + 3.0) * 0.13, -0.925]), 0.014, { radial: 4 }), '#8ff5e2', { glow: 1 });
    for (const s of [-1, 1]) for (let i = 0; i < 2; i++) rune(k, s * 0.36, 0.64 + i * 0.16, -0.925, 0.1, v * 9 + i + s * 5, TEAL);
    k.part('foot', { pivot: [0, 0.1, 1.02], loose: 0 }).add(ao(slab(0.8, 0.12)), STONE, { grain: 1, moss: true, p: [0, 0, 1.01] }); rune(k, 0, 0.42, 1.082, 0.24, v * 5 + 2, TEAL);

    const rim = (h, z) => { const l = roundPoly([[-0.44, 0.1], [0.44, 0.1], [0.43, h * 0.70], [0.27, h * 0.87], [0.06, h * 0.93], [-0.18, h * 0.89], [-0.42, h * 0.66]], 0.05, 2); k.add(tube([...l, l[0]].map(p => [p[0], p[1], z]), 0.013, { radial: 5, cap: false }), '#a3a19b', { grain: 0.9 }); for (const q of [-1, 1]) k.add(tube(Array.from({ length: 16 }, (_, i) => { const a = i * 0.55, r = 0.012 + i * 0.0052; return [q * (0.27 + Math.cos(a) * r), 0.27 + Math.sin(a) * r, z]; }), 0.0085, { radial: 4 }), '#a3a19b', { grain: 0.9 }); };
    rim(0.8, 1.072); k.part('head'); rim(1.16, -0.932);

    // the moss bed itself, in one soft piece that can slide off
    k.part('moss', { pivot: [0, 0.52, 0], loose: 2 });
    const green = g => shade(g, (x, y, z, nx, ny) => (0.55 + 0.45 * Math.max(0, ny)) * (0.8 + 0.5 * noise(x * 16, z * 16 + v)));
    k.add(green(pillow(0.98, 0.24, 1.9, { nu: 12, nv: 20, pinch: 0.02, flat: 0.5, sq: 6, crease: 0.03, seed: v })), '#5a7a38', { grain: 1, moss: true, p: [0, 0.5, 0] });
    k.add(green(pillow(0.72, 0.15, 0.42, { nu: 12, nv: 10, crease: 0.02, seed: v + 4, dent: [0, 0.02, 0.16, 0.04] })), '#8a9a4c', { grain: 1, p: [0.02, 0.7, -0.68], r: [0.12, 0.08, 0] });
    for (let i = 0; i < 62; i++) { const s = R() < 0.5 ? -1 : 1, rim = R() < 0.62, x = rim ? s * (0.36 + R() * 0.12) : (R() - 0.5) * 0.7, z = (R() - 0.5) * 1.8, h = (rim ? 0.09 : 0.05) + R() * 0.09; k.add(blade(h, 0.014, 0.04), ['#6a8f36', '#8ba843', '#456f34'][i % 3], { p: [x, 0.7 - (rim ? 0.05 : 0), z], r: [0, R() * 6.3, s * -0.3 * rim], sway: 0 }); }
    for (let i = 0; i < 11; i++) { const s = i % 2 ? 1 : -1, z = -0.4 + i * 0.125 + R() * 0.05; mushroom(k, s * (0.3 + R() * 0.13), 0.69, z, 0.055 + R() * 0.075, i % 3 ? '#3fd9e0' : '#b77bff'); }
    for (let i = 0; i < 9; i++) { const a = R() * 6.3, x = (R() - 0.5) * 0.6, z = R() * 1.3 - 0.35; k.at([x, 0.735, z], [0, a, 0], () => { for (let q = 0; q < 5; q++) k.add(leaf(0.032, 0.02, 0.2, 0.1), '#f6d8ff', { glow: 0.35, r: [-0.5, q * 1.257, 0] }); k.add(ball(0.007, 0.006, 0.007, 6), '#ffd75e', { glow: 0.7, p: [0, 0.006, 0] }); }); }
    for (let i = 0; i < 8; i++) { const s = i % 2 ? 1 : -1, z = -0.75 + i * 0.21, L = 0.25 + R() * 0.22, path = spline([[s * 0.4, 0.66, z], [s * 0.5, 0.64, z + 0.02], [s * 0.545, 0.6 - L * 0.5, z + 0.04], [s * 0.53, 0.6 - L, z - 0.02]], 8); k.add(tube(path, 0.007, { radial: 4 }), '#3f6d2c'); path.forEach((p, j) => { if (j > 1) k.add(leaf(0.07, 0.045), j % 2 ? '#5b9a3a' : '#7dbb4a', { p: p.toArray(), r: [0.5, s * 1.57 + (j % 2 ? 0.7 : -0.7), 0], sway: 0.15 }); }); }
  },
  poses(step, { e, side }) {
    const s = e.spill || side;
    return [{}, { slabB: { r: [0.05, 0.02, s * -0.05], p: [0, 0.01, 0.015] }, slabA: { r: [-0.03, 0, 0] }, head: { r: [-0.05, 0, s * 0.06] }, moss: { p: [s * 0.04, 0.03, 0.02], r: [0, s * 0.03, 0] } },
      { slabA: { r: [0.17, 0, s * -0.05] }, slabB: { r: [-0.24, 0.03, s * -0.10] }, head: { r: [-0.06, 0, s * 0.12] }, foot: { r: [0.12, 0, s * -0.1] }, moss: { floor: e.spill ? { p: [s * 0.66, 0.33 - 0.52, 0.2], r: [0, s * 0.05, -s * 0.76] } : { p: [s * 0.08, 0.03, 0.01], r: [0, s * 0.035, -s * 0.03] } } },
      { slabA: { r: [0.22, 0, s * -0.12], p: [0, -0.02, -0.03] }, slabB: { r: [-0.34, 0.06, s * -0.16], p: [0, -0.03, 0.05] }, head: { r: [-0.08, 0, s * 0.3], p: [s * 0.03, 0, 0] }, foot: { r: [0.16, 0, s * -0.25] }, moss: { floor: e.spill ? { p: [s * 0.72, 0.35 - 0.52, 0.2], r: [0, s * 0.05, -s * 0.86] } : { p: [s * 0.08, 0.03, 0.01], r: [0, s * 0.035, -s * 0.03] } } }][step];
  },
};
