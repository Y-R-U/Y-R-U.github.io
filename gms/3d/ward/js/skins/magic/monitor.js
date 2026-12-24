// Bedside monitor -> a spirit eye in a cage. It watches whoever is in the room and is hopeless at hiding it.
import { tube, ball, lathe, spline, root, eye, bone, cheapLeaf, rng, sprig } from './form.js';
const { sin, cos, PI } = Math, IRIS = ['#ffb02e', '#4fd8ff', '#8dff5a', '#ff7ad0'];
export default {
  wall: true, pivot: [0, 1.46, 0.02], tint: IRIS,
  light: { at: [0, 1.5, 0.42], from: e => [(e.facts.variant % 2 ? 1 : -1) * 0.12, 1.47, 0.46], color: [0.5, 0.62, 0.42], power: [0.38, 0.34, 0.22, 0.08], halo: 0.36, glare: 0.2 },
  build(k, e) {
    const v = e.facts.variant, f = v % 2 ? -1 : 1, hx = -f * 0.12, y = 1.47, z = 0.235, B = '#c9bfa4', I = '#3a3d42', R = rng(v);
    k.part('main').add(lathe([[0, 0], [0.055, 0], [0.06, 0.014], [0.03, 0.03], [0, 0.032]], 12), I, { grain: 0.9, p: [0, 1.56, 0], r: [PI / 2, 0, 0] }); root(k, [[0, 1.4, 0.01], [0, 1.6, 0.05], [f * 0.03, 1.72, 0.12], [hx, 1.715, z]], 0.022, 0.014, { n: 10, color: '#6b4f3a' });
    for (let i = 0; i < 9; i++) { const a = i * PI * 2 / 9, c = cos(a), s = sin(a); k.add(tube(spline([[hx + c * 0.012, y + 0.2, z + s * 0.012], [hx + c * 0.085, y + 0.155, z + s * 0.085], [hx + c * 0.138, y + 0.02, z + s * 0.138], [hx + c * 0.1, y - 0.12, z + s * 0.1], [hx + c * 0.03, y - 0.165, z + s * 0.03]], 12), 0.0062, { radial: 5, cap: false }), i % 3 ? I : B, { grain: 0.6 }); }
    for (const [h, r] of [[0.105, 0.115], [-0.075, 0.123]]) k.add(tube(Array.from({ length: 21 }, (_, i) => [hx + cos(i * PI / 10) * r, y + h, z + sin(i * PI / 10) * r]), 0.0055, { radial: 5, cap: false }), I, { grain: 0.6 });
    k.add(tube(Array.from({ length: 13 }, (_, i) => [hx + sin(i * PI / 6) * 0.02, y + 0.218 + cos(i * PI / 6) * 0.02, z]), 0.005, { radial: 5, cap: false }), I, {}); k.add(lathe([[0, -0.19], [0.035, -0.175], [0.05, -0.155], [0, -0.15]], 10), I, { grain: 0.8, p: [hx, y, z] });
    // what hangs out of the cage at the back: nerves, or roots, it is best not to ask
    for (let i = 0; i < 4; i++) { const a = i * 1.7; k.add(tube(spline([[hx + cos(a) * 0.03, y - 0.13, z + sin(a) * 0.03], [hx + cos(a) * 0.05, y - 0.22, z + sin(a) * 0.04 - 0.02], [hx + cos(a + 0.8) * 0.045, y - 0.29 - 0.02 * i, z + sin(a) * 0.05 - 0.03]], 8), t => 0.007 * (1 - 0.7 * t), { radial: 5 }), IRIS[v - 1], { glow: 0.55, grain: 0, mode: 4, val: (p, q) => -q * 2 }); }
    sprig(k, [hx, y + 0.19, z], R, 5, 0.075);
    const put = (n, o, fn) => k.part(n, { pivot: [hx, y, z], ...o }).at([hx, y, z], null, fn);
    put('eye', {}, () => eye(k, 0.098, IRIS[v - 1], { open: 0.8, ph: v * 0.23, seg: 20 }));
    put('drowsy', { hidden: true }, () => eye(k, 0.098, IRIS[v - 1], { open: 0.30, ph: v * 0.23, seg: 16 }));
    put('dizzy', { hidden: true }, () => { k.add(ball(0.098, 0.098, 0.098, 16), '#b9bfa6', { grain: 0.1 }); for (const s of [0, PI]) k.at(null, [0, s, 0], () => k.add(tube(Array.from({ length: 30 }, (_, i) => { const a = i * 0.55, r = 0.004 + i * 0.0021; return [cos(a) * r, sin(a) * r, Math.sqrt(Math.max(0, 0.0998 ** 2 - r * r))]; }), 0.0045, { radial: 4 }), IRIS[v - 1], { glow: 0.35, grain: 0 })); });
  },
  poses: step => step === 2 ? { eye: { s: 0 }, drowsy: { s: 1 } } : step === 3 ? { eye: { s: 0 }, dizzy: { s: 1 } } : {},
};
