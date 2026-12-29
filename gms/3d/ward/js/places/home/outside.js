// What stands before the house while an ambulance is there: a path, the kerb, the road and the van. One mesh, coloured by hand like everything beyond the fence; only seen through the open front door.
import * as THREE from 'three';
import { rbox, box, quad, lathe, xf, merge, rng } from '../../props/geo.js';
import { mat } from '../kit.js';
import { SUN } from './plan.js';
const { PI } = Math, GREEN = '#2f6b4a', CREAM = '#f1ece0', GLASS = '#26343a';
// strokes on a grid three wide and four high
const LETTERS = { A: [[0, 0, 0, 3], [2, 0, 2, 3], [0, 3, 2, 3], [0, 1.6, 2, 1.6]], M: [[0, 0, 0, 3], [2, 0, 2, 3], [0, 3, 1, 1.7], [1, 1.7, 2, 3]], B: [[0, 0, 0, 3], [0, 3, 1.7, 3], [0, 1.6, 1.8, 1.6], [0, 0, 1.8, 0], [1.75, 1.6, 1.75, 3], [2, 0, 2, 1.6]], U: [[0, 0, 0, 3], [2, 0, 2, 3], [0, 0, 2, 0]], L: [[0, 0, 0, 3], [0, 0, 2, 0]], N: [[0, 0, 0, 3], [2, 0, 2, 3], [0, 3, 2, 0]], C: [[0, 0, 0, 3], [0, 3, 2, 3], [0, 0, 2, 0]], E: [[0, 0, 0, 3], [0, 3, 2, 3], [0, 1.6, 1.6, 1.6], [0, 0, 2, 0]] };
export async function buildOutside(turn) {
  const list = [], sun = new THREE.Vector3(...SUN.dir).normalize(), v = new THREE.Vector3(), c = new THREE.Color(), R = rng(17);
  const add = (g, color, { p, r, glow = 0, m = null, dim = 1 } = {}) => { xf(g, p || null, r); if (m) g.applyMatrix4(m); const n = g.attributes.normal, a = new Float32Array(n.count * 3); c.set(color); for (let i = 0; i < n.count; i++) { v.fromBufferAttribute(n, i); const l = glow || (0.42 + 0.9 * Math.max(0, v.dot(sun)) + 0.18 * v.y) * dim; a.set([c.r * l * 1.12, c.g * l, c.b * l * 0.85], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k); list.push(g); };
  const flat = (x0, z0, x1, z1, y, color, dim = 0.8) => add(quad(x1 - x0, z1 - z0), color, { p: [(x0 + x1) / 2, y, (z0 + z1) / 2], r: [-PI / 2, 0, 0], dim });
  // front garden, path, pavement, road
  flat(-7.4, -15.2, 7.4, -11.62, -0.045, '#5d7138'); flat(-0.95, -15.2, 0.35, -11.62, -0.03, '#a59a86'); for (let i = 0; i < 5; i++) flat(-0.95, -12.42 - i * 0.7, 0.35, -12.4 - i * 0.7, -0.026, '#6d6455'); add(box(1.35, 0.1, 0.5), '#b9ab95', { p: [-0.3, -0.05, -11.9] });
  await turn(); flat(-12, -16.7, 12, -15.2, -0.05, '#a39c8f'); add(box(24, 0.12, 0.14), '#b8b1a3', { p: [0, -0.09, -16.76] }); flat(-14, -24, 14, -16.83, -0.13, '#55565a'); flat(-14, -26, 14, -24, -0.05, '#a39c8f');
  await turn(); for (let i = 0; i < 26; i++, i % 6 || await turn()) for (const s of [-1, 1]) { const x = s > 0 ? 0.75 + i * 0.26 : -1.35 - i * 0.24; add(box(0.34, 0.62 + 0.12 * R(), 0.46), R() < 0.5 ? '#41602c' : '#4d6e33', { p: [x, 0.28, -14.95 + 0.06 * R()], r: [0, R() * 0.4, 0] }); }
  await turn(); add(box(8, 3, 0.3), '#a88a6c', { p: [-2.5, 1.45, -29] }); add(box(9, 0.2, 3), '#75473a', { p: [-2.5, 3.3, -28.6], r: [0.55, 0, 0] }); for (const x of [-5, -1.2]) add(box(1.4, 1.1, 0.05), GLASS, { p: [x, 1.6, -28.8] });
  // the van, seen from behind and from the side; its own green, its own leaf, nobody's badge
  const M = new THREE.Matrix4().makeRotationY(-0.42).setPosition(-1.35, -0.13, -20.6), van = (g, col, p, r, o) => add(g, col, { p, r, m: M, ...o }), W = 1.02;      // nose to -x
  await turn(); van(rbox(3.7, 1.95, 2 * W, 0.09), CREAM, [0.95, 1.48, 0]); van(rbox(1.5, 1.0, 2 * W - 0.06, 0.1), CREAM, [-1.55, 1.02, 0]); van(rbox(0.75, 0.62, 2 * W - 0.1, 0.1), CREAM, [-2.42, 0.86, 0]); van(rbox(1.35, 0.86, 2 * W - 0.14, 0.12), GLASS, [-1.42, 1.72, 0]); van(rbox(1.2, 0.09, 2 * W - 0.1, 0.03), CREAM, [-1.3, 2.17, 0]);
  await turn(); van(box(5.4, 0.22, 2 * W - 0.2), '#2b2d30', [0.05, 0.42, 0]); for (const x of [-1.95, 1.75]) for (const s of [-1, 1]) { van(lathe([[0, 0], [0.37, 0], [0.37, 0.22], [0, 0.22]], 10), '#17181a', [x, 0.37, s * (W - 0.1) - 0.11], [PI / 2, 0, 0]); van(lathe([[0, 0], [0.19, 0], [0.19, 0.23], [0, 0.23]], 8), '#9fa3a4', [x, 0.37, s * (W - 0.1) - 0.115 * 1], [PI / 2, 0, 0]); }
  await turn(); for (const s of [-1, 1]) { const z = s * (W + 0.006); van(box(5.0, 0.2, 0.012), GREEN, [0.28, 1.02, z]); for (let i = 0; i < 16; i++) van(box(0.17, 0.1, 0.014), i % 2 ? '#e8d25a' : GREEN, [-0.75 + i * 0.22, i % 2 ? 1.2 : 1.27, z]); van(box(0.85, 0.5, 0.012), GLASS, [1.0, 1.95, z]);
    let x = 0.1; for (const l of s > 0 ? 'AMBULANCE' : '') { for (const [x0, y0, x1, y1] of LETTERS[l]) { const k = 0.085, dx = (x1 - x0) * k, dy = (y1 - y0) * k, n = Math.hypot(dx, dy); van(box(n + 0.03, 0.034, 0.012), GREEN, [x + (x0 + x1) / 2 * k, 1.47 + (y0 + y1) / 2 * k, z], [0, 0, Math.atan2(dy, dx)]); } x += 0.285; } }
  // the back: two doors, one of them open, a light inside, and a step
  await turn(); van(box(0.02, 1.62, 0.92), '#f7efd8', [2.812, 1.5, -0.48], null, { glow: 1.05 }); van(box(0.03, 1.62, 0.92), CREAM, [2.815, 1.5, 0.48]); van(box(0.035, 0.42, 0.62), GLASS, [2.82, 1.95, 0.48]); van(box(0.88, 1.62, 0.04), CREAM, [3.22, 1.5, -1.0], [0, 0.25, 0]); van(box(0.45, 0.06, 1.2), '#8f9496', [2.98, 0.42, 0]); van(box(0.012, 0.5, 0.7), '#d8c7a4', [2.826, 1.05, -0.48], null, { glow: 0.8 }); van(box(0.016, 0.14, 0.72), '#6f9a86', [2.83, 1.3, -0.48], null, { glow: 0.8 });
  await turn(); for (const z of [-0.88, 0.88]) van(box(0.03, 0.22, 0.12), '#b03a2c', [2.82, 0.75, z], null, { glow: 0.9 }); van(rbox(0.28, 0.13, 1.3, 0.04), '#d79a3c', [-0.75, 2.52, 0]); van(rbox(0.2, 0.1, 0.9, 0.03), '#d79a3c', [2.6, 2.5, 0]);
  await turn(); const m = new THREE.Mesh(merge(list), mat('far')); m.name = 'outside'; m.userData.dynamic = true; m.userData.noMerge = true; return m;
}
