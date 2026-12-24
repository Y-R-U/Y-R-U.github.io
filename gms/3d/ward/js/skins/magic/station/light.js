// Everything that glows in the magical station, added up in one coarse 3D grid. Walls stop light; doors, bars and the hatch let it through.
import * as THREE from 'three';
import { WALLS, OPENINGS } from '../../../places/station/plan.js';
import { BOX } from './world.js';

const [W, H, D] = BOX.size, [X0, Y0, Z0] = BOX.min, X = 54, Y = 15, Z = 84, N = X * Y * Z, half = THREE.DataUtils.toHalfFloat;
const make = () => Object.assign(new THREE.Data3DTexture(new Uint16Array(N * 4), X, Y, Z), { format: THREE.RGBAFormat, type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, unpackAlignment: 1, needsUpdate: true });
export const volC = make(), volD = make();
const rgb = new Float32Array(N * 3), dir = new Float32Array(N * 3), known = new Map();
const walls = WALLS.map(w => ({ k: w.axis === 'z' ? 2 : 0, at: (w.line[0] + w.line[1]) / 2, a: w.a, b: w.b, holes: OPENINGS.filter(o => o.wall === w.id && !o.shut).map(o => [o.at - o.w / 2, o.at + o.w / 2, o.y0, o.y1]) }));
function blocked(p, x, y, z) {
  for (const w of walls) { const s = w.k ? p[2] : p[0], t = w.k ? z : x; if (s < w.at === t < w.at) continue; const f = (w.at - s) / (t - s), u = w.k ? p[0] + (x - p[0]) * f : p[2] + (z - p[2]) * f, h = p[1] + (y - p[1]) * f; if (u < w.a || u > w.b || h > 3) continue; if (!w.holes.some(q => u > q[0] && u < q[1] && h > q[2] && h < q[3])) return true; }
  return false;
}
function splat(l) {
  const [px, py, pz, r, g, b] = l, lum = 0.3 * r + 0.55 * g + 0.15 * b, R = Math.min(5.0, 1.6 + 2.6 * Math.sqrt(lum)), out = []; if (lum < 1e-4) return out;
  const lo = (p, o, w, n) => Math.max(0, Math.floor((p - R - o) / w * n)), hi = (p, o, w, n) => Math.min(n - 1, Math.ceil((p + R - o) / w * n));
  for (let k = lo(pz, Z0, D, Z); k <= hi(pz, Z0, D, Z); k++) for (let j = lo(py, Y0, H, Y); j <= hi(py, Y0, H, Y); j++) for (let i = lo(px, X0, W, X); i <= hi(px, X0, W, X); i++) {
    const x = X0 + (i + 0.5) / X * W, y = Y0 + (j + 0.5) / Y * H, z = Z0 + (k + 0.5) / Z * D, q = (px - x) ** 2 + (py - y) ** 2 + (pz - z) ** 2, e = 1 - q / (R * R); if (e <= 0) continue;
    const f = e * e / (0.16 + q); if (f * lum < 0.004 || blocked(l, x, y, z)) continue; out.push((k * Y * X + j * X + i) * 3, f, f * lum / Math.sqrt(q + 0.02), px - x, py - y, pz - z);
  }
  return out;
}
const put = (l, c, s) => { for (let n = 0; n < c.length; n += 6) { const o = c[n], f = c[n + 1] * s, m = c[n + 2] * s; rgb[o] += l[3] * f; rgb[o + 1] += l[4] * f; rgb[o + 2] += l[5] * f; dir[o] += c[n + 3] * m; dir[o + 1] += c[n + 4] * m; dir[o + 2] += c[n + 5] * m; } };
export function setLamps(list) {
  const lamps = new Map(list.map((l, i) => [i, l])); let any = false; for (const key of new Set([...known.keys(), ...lamps.keys()])) { const a = known.get(key), b = lamps.get(key); if (a && b && a.l.every((v, i) => Math.abs(v - b[i]) < 2e-3)) continue; any = true; if (a) put(a.l, a.c, -1); if (b) { const c = splat(b); put(b, c, 1); known.set(key, { l: [...b], c }); } else known.delete(key); }
  if (!any) return false; const C = volC.image.data, V = volD.image.data, one = half(1);
  for (let i = 0, o = 0; i < N * 3; i += 3, o += 4) {
    const r = Math.max(0, rgb[i]), g = Math.max(0, rgb[i + 1]), b = Math.max(0, rgb[i + 2]), l = 0.3 * r + 0.55 * g + 0.15 * b + 1e-3; if (r + g + b < 1e-4 && !C[o + 3]) { C[o + 3] = V[o + 3] = one; continue; }
    C[o] = half(r); C[o + 1] = half(g); C[o + 2] = half(b); C[o + 3] = one; V[o] = half(dir[i] / l); V[o + 1] = half(dir[i + 1] / l); V[o + 2] = half(dir[i + 2] / l); V[o + 3] = one;
  }
  volC.needsUpdate = volD.needsUpdate = true; return true;
}
const mul = (c, k) => c.map(v => v * k), GOLD = [1.0, 0.66, 0.28], AMBER = [1.0, 0.54, 0.20], INK = [0.34, 0.50, 1.0];
export const CHANDELIERS = [[-3.9, 2.28, 7.9, 1.0], [0.1, 2.28, 7.9, 1.0], [-2.8, 2.3, 2.8, 0.9]], LANTERNS = [[1.63, 2.42, 4.1], [1.63, 2.42, -0.7], [-1.35, 2.0, -1.1]];
// two by the arch of each cell, one on the outer corner
export const CELL_LAMPS = [[2.86, 1.95, 5.12], [2.86, 1.95, 2.24], [5.98, 1.92, 2.52]], YARD_LAMPS = [[1.63, 2.3, -3.14], [-3.3, 2.3, -3.14], [-6.0, 2.0, -9.4], [6.0, 2.0, -5.1]];
export const FIXED = [
  ...CHANDELIERS.map(([x, y, z, k]) => ({ at: [x, y, z], color: mul(GOLD, 3.1 * k), halo: 1.1, glare: 0.16 })), ...LANTERNS.map((at, i) => ({ at, color: mul(i === 2 ? AMBER : GOLD, 1.9), halo: 0.7, glare: 0.2, phase: i * 0.3 })),
  ...CELL_LAMPS.map((at, i) => ({ at, color: mul(GOLD, 1.35), halo: 0.6, glare: 0.22, phase: i * 0.27 })), ...YARD_LAMPS.map((at, i) => ({ at, color: mul(i ? GOLD : AMBER, 1.8), halo: 0.8, glare: 0.25, phase: i * 0.2 })),
  { at: [-3.9, 1.6, 10.2], color: mul(INK, 0.9) }, { at: [-5.9, 1.6, 3.1], color: mul(INK, 0.8) }, { at: [-1.4, 1.6, -2.3], color: mul(INK, 0.5) }, { at: [-2.9, 1.4, 5.9], color: mul(AMBER, 0.9) }, { at: [2.6, 0.7, -8.2], color: mul(GOLD, 0.6) }, { at: [2.2, 0.9, -2.0], color: mul(INK, 0.7) },
];
