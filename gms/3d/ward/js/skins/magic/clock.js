// Wall clock -> a moonflower that tells the time when it feels like it: twelve petals, two twigs, one unimpressed face.
import { tube, lathe, ball, spline, sprig, shade, noise, rng, cheapLeaf, surf } from './form.js';
const { sin, cos, PI } = Math;
export default {
  wall: true, light: { at: [0, 2.6, 0.2], color: [0.95, 0.85, 0.55], power: [0.4, 0.35, 0.22, 0.1], halo: 0.44, glare: 0.22 },
  build(k) {
    const Y = 2.6, R = rng(81), br = { mode: 2, ph: 0.45, val: 0.0015 }; k.part('main').at([0, Y, 0.012], null, () => {
      for (let i = 0; i < 12; i++) k.at(null, [0, 0, -i * PI / 6], () => { k.add(shade(surf((u, v) => { const q = (u - 0.5) * 2, w = 0.043 * sin(PI * Math.min(1, v * 0.86 + 0.12)) ** 0.8; return [q * w, 0.095 + v * 0.088, 0.012 + 0.022 * v - 0.012 * q * q]; }, 4, 4), (x, y) => 0.65 + 0.4 * (y - 0.095) / 0.088), i % 3 ? '#8fa8e6' : '#ffd27a', { glow: i % 3 ? 0.2 : 0.4, grain: 0.2, sway: 0.02 }); });
      for (let i = 0; i < 12; i++) k.at(null, [0, 0, -i * PI / 6 - PI / 12], () => k.add(cheapLeaf(0.10, 0.05), '#4f7f4a', { p: [0, 0.08, 0.0], r: [-PI / 2 + 0.12, 0, 0], grain: 0.3 }));
      k.add(shade(ball(0.112, 0.112, 0.034, 24), (x, y, z) => 0.86 + 0.2 * noise(x * 40, y * 40) - 0.35 * Math.max(0, noise(x * 22 + 5, y * 22) - 0.3)), '#f0e2b4', { glow: 0.35, grain: 0.5, ...br });
      for (const s of [-1, 1]) { k.add(tube(spline([[s * 0.022, 0.026, 0.034], [s * 0.042, 0.018 + (s > 0 ? 0 : 0.002), 0.032], [s * 0.062, 0.028, 0.028]], 6), 0.0042, { radial: 4 }), '#5a4228', br); k.add(tube(spline([[s * 0.02, 0.048 + (s > 0) * 0.008, 0.033], [s * 0.044, 0.056 + (s > 0) * 0.014, 0.030], [s * 0.066, 0.048 + (s > 0) * 0.008, 0.026]], 6), 0.0035, { radial: 4 }), '#8a6a3c', br); k.add(ball(0.018, 0.012, 0.008, 8), '#f2b9a0', { glow: 0.2, p: [s * 0.06, -0.014, 0.026], ...br }); }
      k.add(ball(0.012, 0.018, 0.014, 8), '#f6e8bc', { glow: 0.3, p: [0, 0.0, 0.036], ...br }); k.add(tube(spline([[-0.028, -0.044, 0.031], [0.0, -0.048, 0.034], [0.03, -0.040, 0.031]], 6), 0.0038, { radial: 4 }), '#5a4228', br);
      const hand = (a, l, w, z, c) => k.at([0, 0, z], [0, 0, -a], () => { k.add(tube(spline([[0, -0.02, 0], [0.003, l * 0.5, 0.002], [0, l, 0]], 6), t => w * (1 - 0.5 * t), { radial: 5 }), c, { grain: 0.8 }); k.add(cheapLeaf(0.034, 0.024), '#5f9a45', { p: [0, l - 0.01, 0], r: [-PI / 2, 0, 0] }); }); hand((10 + 9 / 60) * PI / 6, 0.078, 0.0062, 0.046, '#4a3422'); hand(9 * PI / 30, 0.13, 0.005, 0.052, '#4a3422'); k.add(ball(0.011, 0.011, 0.008, 8), '#c9483a', { wet: true, p: [0, 0, 0.053] });
    });
  },
};
