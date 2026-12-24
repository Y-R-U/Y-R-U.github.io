// Television -> a far-seeing pool in a ring of two serpents. Someone is on the other side, looking for the remote.
import { rbox, tube, lathe, ball, spline, sprig, eye, shade, noise, rng, surf, root, rune } from './form.js';
const { sin, cos, PI, abs, sign } = Math, A = '#4f8f6c', B = '#b9863e';
export default {
  wall: true, pivot: [-0.45, 3.6, 0.04],
  light: { at: [0, 3.3, 0.45], color: [0.25, 0.75, 0.85], power: [0.9, 0.75, 0.4, 0.15], halo: 0.9, glare: 0.13 },
  build(k) {
    const R = rng(71), w = 0.52, h = 0.285, sq = (a, o = 0) => { const c = cos(a), s = sin(a); return [sign(c) * abs(c) ** 0.42 * (w + 0.022 + o), sign(s) * abs(s) ** 0.42 * (h + 0.022 + o)]; };
    k.part('main'); for (const s of [-1, 1]) root(k, [[s * 0.2, 3.5, 0], [s * 0.22, 3.42, 0.05], [s * 0.2, 3.36, 0.055]], 0.03, 0.03, { n: 5 });
    k.at([0, 3.36, 0.1], [0.13, 0, 0], () => {
      k.add(rbox(2 * w + 0.03, 2 * h + 0.03, 0.03, 0.01), '#2b2622', { grain: 0.9, p: [0, 0, -0.018] }); k.add(surf((u, v) => [(u * 2 - 1) * w, (v * 2 - 1) * h, 0.004], 1, 1), '#ffffff', { mode: 5, grain: 0, u: (x, y) => [x / h, y / h] });
      // scales: a ring for each serpent, winding round the other
      const N = 150; for (const [q, C, C2] of [[0, A, '#c9d58a'], [PI, B, '#f0d79a']]) { const P = Array.from({ length: N + 1 }, (_, i) => { const t = i / N, a = PI / 2 + (q ? -1 : 1) * (0.10 + t * (2 * PI - 0.30)), [x, y] = sq(a, 0.022 * sin(a * 11 + q)); return [x, y, 0.012 + 0.022 * cos(a * 11 + q)]; }); k.add(shade(tube(P, t => 0.026 * Math.min(1, (1 - t) * 6 + 0.12) * (0.85 + 0.2 * Math.min(1, t * 20)), { radial: 7 }), (x, y, z) => 0.68 + 0.42 * abs(sin(Math.atan2(y / h, x / w) * 58)) * (0.7 + 0.5 * (z > 0.02))), C, { wet: true, grain: 0.35 });
        const [hx, hy, hz] = P[0], s = q ? 1 : -1; k.at([hx + (q ? 0.012 : -0.012), hy + 0.022, hz + 0.022], [0.25, 0, 0], () => { k.add(shade(ball(0.047, 0.028, 0.034, 12), () => 1), C, { wet: true, grain: 0.35 }); k.add(ball(0.032, 0.018, 0.028, 10), C2, { wet: true, p: [-s * 0.026, -0.006, 0.008] }); k.at([-s * 0.006, 0.014, 0.023], null, () => eye(k, 0.0135, q ? '#7dffb0' : '#ffb42e', { open: 0.5, ph: q ? 0.2 : 0.65, seg: 10 })); k.add(tube(spline([[-s * 0.054, -0.01, 0.016], [-s * 0.08, -0.016, 0.024], [-s * 0.1, -0.01, 0.028]], 5), 0.0025, { radial: 3 }), '#ff6a7a', { glow: 0.3, sway: 0.15 }); for (const m of [-1, 1]) k.add(lathe([[0.008, 0], [0, 0.03]], 5), '#e9dcae', { p: [s * 0.018, 0.018, m * 0.014], r: [m * 0.4, 0, -s * 0.8] }); }); }
      for (let i = 0; i < 4; i++) sprig(k, [(i % 2 ? 1 : -1) * w, (i > 1 ? 1 : -1) * h, 0.03], R, 4, 0.10);
    });
    k.part('crack', { hidden: true, pivot: [0.1, 3.36, 0.12] }).at([0, 3.36, 0.1], [0.13, 0, 0], () => { for (let i = 0; i < 11; i++) { let a = i * 0.571 + R() * 0.4, x = 0.12, y = 0.04; const p = [[x, y, 0.009]]; for (let j = 0; j < 4; j++) { x += cos(a) * 0.15; y += sin(a) * 0.15; a += (R() - 0.5) * 0.8; const q = [Math.max(-w, Math.min(w, x)), Math.max(-h, Math.min(h, y)), 0.009]; p.push(q); if (q[0] !== x || q[1] !== y) break; } k.add(tube(p, 0.0032, { radial: 3, cap: false }), '#d6fff6', { glow: 0.7, grain: 0 }); } });
  },
  poses: step => step > 1 ? { crack: { s: 1 } } : {},
};
