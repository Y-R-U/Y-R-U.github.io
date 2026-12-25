// Everything that glows in the magical home, added up in one coarse 3D grid. Walls stop light; doors and windows let it out onto the patio.
import * as THREE from 'three';
import { WALLS, OPENINGS } from '../../../places/home/plan.js';
import { BOX } from './world.js';

const [W, H, D] = BOX.size, [X0, Y0, Z0] = BOX.min, X = 60, Y = 15, Z = 92, N = X * Y * Z, half = THREE.DataUtils.toHalfFloat;
const make = () => Object.assign(new THREE.Data3DTexture(new Uint16Array(N * 4), X, Y, Z), { format: THREE.RGBAFormat, type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, unpackAlignment: 1, needsUpdate: true });
export const volC = make(), volD = make();
const rgb = new Float32Array(N * 3), dir = new Float32Array(N * 3), known = new Map();
const walls = WALLS.map(w => ({ k: w.axis === 'z' ? 2 : 0, at: (w.line[0] + w.line[1]) / 2, a: w.a, b: w.b, holes: OPENINGS.filter(o => o.wall === w.id && !o.shut).map(o => [o.at - o.w / 2, o.at + o.w / 2, o.y0, o.y1]) }));
function blocked(p, x, y, z) {
  if (p[1] > 3.02 !== y > 3.02 && z < -1 && z > -11.5) return true;                       // the ceiling
  for (const w of walls) { const s = w.k ? p[2] : p[0], t = w.k ? z : x; if (s < w.at === t < w.at) continue; const f = (w.at - s) / (t - s), u = w.k ? p[0] + (x - p[0]) * f : p[2] + (z - p[2]) * f, h = p[1] + (y - p[1]) * f; if (u < w.a || u > w.b || h > 3) continue; if (!w.holes.some(q => u > q[0] && u < q[1] && h > q[2] && h < q[3])) return true; }
  return false;
}
function splat(l) {                                                                       // [x, y, z, r, g, b] -> list of cells and shares, kept so that it can be taken away again
  const [px, py, pz, r, g, b] = l, lum = 0.3 * r + 0.55 * g + 0.15 * b, R = Math.min(5.0, 1.6 + 2.6 * Math.sqrt(lum)), out = []; if (lum < 1e-4) return out;
  const lo = (p, o, w, n) => Math.max(0, Math.floor((p - R - o) / w * n)), hi = (p, o, w, n) => Math.min(n - 1, Math.ceil((p + R - o) / w * n));
  for (let k = lo(pz, Z0, D, Z); k <= hi(pz, Z0, D, Z); k++) for (let j = lo(py, Y0, H, Y); j <= hi(py, Y0, H, Y); j++) for (let i = lo(px, X0, W, X); i <= hi(px, X0, W, X); i++) {
    const x = X0 + (i + 0.5) / X * W, y = Y0 + (j + 0.5) / Y * H, z = Z0 + (k + 0.5) / Z * D, q = (px - x) ** 2 + (py - y) ** 2 + (pz - z) ** 2, e = 1 - q / (R * R); if (e <= 0) continue;
    const f = e * e / (0.16 + q); if (f * lum < 0.004 || blocked(l, x, y, z)) continue; out.push((k * Y * X + j * X + i) * 3, f, f * lum / Math.sqrt(q + 0.02), px - x, py - y, pz - z);
  }
  return out;
}
const put = (l, c, s) => { for (let n = 0; n < c.length; n += 6) { const o = c[n], f = c[n + 1] * s, m = c[n + 2] * s; rgb[o] += l[3] * f; rgb[o + 1] += l[4] * f; rgb[o + 2] += l[5] * f; dir[o] += c[n + 3] * m; dir[o + 1] += c[n + 4] * m; dir[o + 2] += c[n + 5] * m; } };
// lamps: Map key -> [x, y, z, r, g, b]; only those that changed are worked out again
export function setHomeLamps(lamps) {
  let any = false; for (const key of new Set([...known.keys(), ...lamps.keys()])) { const a = known.get(key), b = lamps.get(key); if (a && b && a.l.every((v, i) => Math.abs(v - b[i]) < 2e-3)) continue; any = true; if (a) put(a.l, a.c, -1); if (b) { const c = splat(b); put(b, c, 1); known.set(key, { l: [...b], c }); } else known.delete(key); }
  if (!any) return false; const C = volC.image.data, V = volD.image.data, one = half(1);
  for (let i = 0, o = 0; i < N * 3; i += 3, o += 4) {
    const r = Math.max(0, rgb[i]), g = Math.max(0, rgb[i + 1]), b = Math.max(0, rgb[i + 2]), l = 0.3 * r + 0.55 * g + 0.15 * b + 1e-3; if (r + g + b < 1e-4 && !C[o + 3]) { C[o + 3] = V[o + 3] = one; continue; }
    C[o] = half(r); C[o + 1] = half(g); C[o + 2] = half(b); C[o + 3] = one; V[o] = half(dir[i] / l); V[o + 1] = half(dir[i + 1] / l); V[o + 2] = half(dir[i + 2] / l); V[o + 3] = one;
  }
  volC.needsUpdate = volD.needsUpdate = true; return true;
}
const mul = (c, k) => c.map(v => v * k), AMBER = [1.0, 0.50, 0.17], GOLD = [1.0, 0.58, 0.23], MOON = [0.42, 0.62, 0.86], SEA = [0.26, 0.46, 0.54];
export const CHANDELIERS = [[-3.9, 2.62, -3.7, 1.0], [3.4, 2.62, -3.9, 0.9], [-0.3, 2.66, -8.8, 0.75]], NIGHTLIGHT = [-4.6, 2.62, -8.7];
export const EAVES = [-6.0, -0.05, 2.35].map((x, i) => [x, 2.42 - 0.08 * (i % 2), -0.62]);
export const STRINGS = [[[-1.3, 2.56, -0.42], [-3.05, 2.35, 4.75]], [[-1.3, 2.56, -0.42], [7.18, 2.55, 3.1]], [[2.6, 2.56, -0.42], [7.18, 2.45, 6.6]]];
// what always shines, whatever is broken (halo = size of the shine in the air)
export const FIXED_HOME = [
  ...CHANDELIERS.map(([x, y, z, k]) => ({ at: [x, y - 0.22, z], color: mul(GOLD, 2.7 * k), halo: 0.8, glare: 0.12 })), { at: NIGHTLIGHT, color: mul([0.52, 0.68, 0.98], 1.3), halo: 0.7, glare: 0.12 },
  ...EAVES.map(([x, y, z], i) => ({ at: [x, y - 0.12, z], color: mul(AMBER, 1.5), halo: 0.6, glare: 0.25, phase: i * 0.21 })),
  { at: [-6.7, 1.5, -3.8], color: mul(MOON, 0.8) }, { at: [-6.7, 1.5, -8.6], color: mul(MOON, 1.1) }, { at: [4.3, 1.5, -1.9], color: mul(MOON, 0.35) }, { at: [-0.3, 1.5, -11.0], color: mul(MOON, 0.7) }, { at: [0.4, 0.5, -3.7], color: mul(AMBER, 0.55) }, { at: [-1.4, 1.2, -5.2], color: mul(AMBER, 0.7) }, { at: [6.2, 1.9, -5.5], color: mul(AMBER, 0.8) }, { at: [0.6, 1.7, -10.4], color: mul(AMBER, 0.5) }, { at: [-6.4, 1.2, -5.4], color: mul(AMBER, 0.6) },
  // the yard: warm by the house, cool pools further out
  { at: [2.9, 2.0, 1.4], color: mul(AMBER, 0.6) },
  { at: [-5.7, 0.5, 8.3], color: mul(AMBER, 0.55) }, { at: [5.7, 0.55, 8.0], color: mul(AMBER, 1.0) },
  { at: [-6.6, 1.0, 1.4], color: mul(SEA, 0.42) }, { at: [-6.6, 0.9, 7.9], color: mul(SEA, 0.35) }, { at: [0.9, 0.9, 10.7], color: mul(SEA, 0.42) }, { at: [6.8, 0.9, 5.4], color: mul(SEA, 0.35) },
];
