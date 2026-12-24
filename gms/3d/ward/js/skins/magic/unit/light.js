// Everything that glows in the Low Tide House, added up in one coarse 3D grid. Walls stop light; openings let it through. The sun is not in here: it comes from what reality baked.
import * as THREE from 'three';
import { WALLS, OPENINGS, ROOMS } from '../../../places/unit/plan.js';
export const BOX = { min: [-9.3, 0, -11.8], size: [18.6, 3.6, 23.6] };
const [W, H, D] = BOX.size, [X0, Y0, Z0] = BOX.min, X = 64, Y = 11, Z = 80, N = X * Y * Z, half = THREE.DataUtils.toHalfFloat;
const make = () => Object.assign(new THREE.Data3DTexture(new Uint16Array(N * 4), X, Y, Z), { format: THREE.RGBAFormat, type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, unpackAlignment: 1, needsUpdate: true });
export const volC = make(), volD = make();
const rgb = new Float32Array(N * 3), dir = new Float32Array(N * 3), known = new Map();
const walls = WALLS.filter(w => !w.garden).map(w => ({ k: w.axis === 'z' ? 2 : 0, at: (w.line[0] + w.line[1]) / 2, a: w.a, b: w.b, holes: OPENINGS.filter(o => o.wall === w.id && !o.shut).map(o => [o.at - o.w / 2, o.at + o.w / 2, o.y0, o.y1]) }));
function blocked(p, x, y, z) {
  for (const w of walls) { const s = w.k ? p[2] : p[0], t = w.k ? z : x; if (s < w.at === t < w.at) continue; const f = (w.at - s) / (t - s), u = w.k ? p[0] + (x - p[0]) * f : p[2] + (z - p[2]) * f, h = p[1] + (y - p[1]) * f; if (u < w.a || u > w.b || h > 2.9) continue; if (!w.holes.some(q => u > q[0] && u < q[1] && h > q[2] && h < q[3])) return true; }
  return false;
}
function splat(l) {
  const [px, py, pz, r, g, b] = l, lum = 0.3 * r + 0.55 * g + 0.15 * b, R = Math.min(4.6, 1.5 + 2.4 * Math.sqrt(lum)), out = []; if (lum < 1e-4) return out;
  const lo = (p, o, w, n) => Math.max(0, Math.floor((p - R - o) / w * n)), hi = (p, o, w, n) => Math.min(n - 1, Math.ceil((p + R - o) / w * n));
  for (let k = lo(pz, Z0, D, Z); k <= hi(pz, Z0, D, Z); k++) for (let j = lo(py, Y0, H, Y); j <= hi(py, Y0, H, Y); j++) for (let i = lo(px, X0, W, X); i <= hi(px, X0, W, X); i++) {
    const x = X0 + (i + 0.5) / X * W, y = Y0 + (j + 0.5) / Y * H, z = Z0 + (k + 0.5) / Z * D, q = (px - x) ** 2 + (py - y) ** 2 + (pz - z) ** 2, e = 1 - q / (R * R); if (e <= 0) continue;
    const f = e * e / (0.18 + q); if (f * lum < 0.004 || blocked(l, x, y, z)) continue; out.push((k * Y * X + j * X + i) * 3, f, f * lum / Math.sqrt(q + 0.02), px - x, py - y, pz - z);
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
const mul = (c, k) => c.map(v => v * k), HONEY = [1.0, 0.68, 0.34], ROSE = [1.0, 0.50, 0.42], AQUA = [0.35, 0.95, 0.90], MOON = [0.72, 0.78, 1.0];
// moon jellies: x, y, z, size, colour name
export const JELLIES = [[1.55, 2.0, -2.85, 0.20, 'rose'], [2.95, 2.02, -2.85, 0.18, 'aqua'], [-2.9, 2.28, -3.4, 0.26, 'honey'], [6.5, 2.3, -3.7, 0.22, 'honey'], [-7.1, 2.32, -3.7, 0.17, 'moon'], [0.8, 2.3, -9.9, 0.2, 'rose']];
export const HALL = [-6.2, -2.6, 4.4, 7.6].map(x => [x, 2.5, -7.18]);
export const QUIET = { x: -6.5, z: -9.7 };
const C = { rose: ROSE, aqua: AQUA, honey: HONEY, moon: MOON };
export const FIXED = [
  ...JELLIES.map(([x, y, z, r, c], i) => ({ at: [x, y - 0.05, z], color: mul(C[c], 1.35 + r * 2), halo: 0.55 + r, glare: 0.10, phase: i * 0.2 })), ...HALL.map((at, i) => ({ at, color: mul(i % 2 ? HONEY : ROSE, 1.5), halo: 0.45, glare: 0.10, phase: i * 0.3 })),
  { at: [QUIET.x, 1.0, QUIET.z], color: mul(HONEY, 0.9) }, { at: [-4.4, 2.0, -7.6], color: mul(AQUA, 0.5) },
];
void ROOMS;
