// Everything that burns in the keep, added up in one coarse 3D grid. Walls stop light; doors and windows let it through, and no light reaches another floor.
import * as THREE from 'three';
import { WALLS, OPENINGS, STAIR, C } from '../../../places/site/plan.js';
import { BOX } from './world.js';
const [W, H, D] = BOX.size, [X0, Y0, Z0] = BOX.min, X = 48, Y = 11, Z = 136, N = X * Y * Z, half = THREE.DataUtils.toHalfFloat, floor = z => z < -8.3 ? 0 : z < 8.3 ? 1 : 2;
const make = () => Object.assign(new THREE.Data3DTexture(new Uint16Array(N * 4), X, Y, Z), { format: THREE.RGBAFormat, type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, unpackAlignment: 1, needsUpdate: true });
export const volC = make(), volD = make();
const rgb = new Float32Array(N * 3), dir = new Float32Array(N * 3), known = new Map();
const walls = [0, 1, 2].map(i => [...WALLS.filter(w => w.i === i && w.kind !== 'rail').map(w => ({ k: w.axis === 'z' ? 2 : 0, at: (w.line[0] + w.line[1]) / 2, a: w.a, b: w.b, holes: OPENINGS.filter(o => o.wall === w.id).map(o => [o.at - o.w / 2, o.at + o.w / 2, o.y0, o.y1]) })),
  { k: 2, at: C[i] + STAIR.v1, a: STAIR.x0, b: STAIR.x1, holes: [] }, { k: 0, at: STAIR.x0, a: C[i] + STAIR.v0, b: C[i] + STAIR.v1, holes: [] }]);
function blocked(l, p, x, y, z) {
  for (const w of l) { const s = w.k ? p[2] : p[0], t = w.k ? z : x; if (s < w.at === t < w.at) continue; const f = (w.at - s) / (t - s), u = w.k ? p[0] + (x - p[0]) * f : p[2] + (z - p[2]) * f, h = p[1] + (y - p[1]) * f; if (u < w.a || u > w.b || h > 3) continue; if (!w.holes.some(q => u > q[0] && u < q[1] && h > q[2] && h < q[3])) return true; }
  return false;
}
function splat(l) {
  const [px, py, pz, r, g, b] = l, lum = 0.3 * r + 0.55 * g + 0.15 * b, R = Math.min(5.4, 1.7 + 2.6 * Math.sqrt(lum)), out = [], F = floor(pz), near = walls[F].filter(w => Math.abs(w.at - (w.k ? pz : px)) < R); if (lum < 1e-4) return out;
  const lo = (p, o, w, n) => Math.max(0, Math.floor((p - R - o) / w * n)), hi = (p, o, w, n) => Math.min(n - 1, Math.ceil((p + R - o) / w * n));
  for (let k = lo(pz, Z0, D, Z); k <= hi(pz, Z0, D, Z); k++) { const z = Z0 + (k + 0.5) / Z * D; if (floor(z) !== F) continue; for (let j = lo(py, Y0, H, Y); j <= hi(py, Y0, H, Y); j++) for (let i = lo(px, X0, W, X); i <= hi(px, X0, W, X); i++) {
    const x = X0 + (i + 0.5) / X * W, y = Y0 + (j + 0.5) / Y * H, q = (px - x) ** 2 + (py - y) ** 2 + (pz - z) ** 2, e = 1 - q / (R * R); if (e <= 0) continue;
    const f = e * e / (0.55 + q); if (f * lum < 0.004 || blocked(near, l, x, y, z)) continue; out.push((k * Y * X + j * X + i) * 3, f, f * lum / Math.sqrt(q + 0.02), px - x, py - y, pz - z);
  } }
  return out;
}
// the fires that never move are worked out one by one while the place is being built
const ready = new Map();
export async function warm(turn) { for (const f of FIXED) { const l = [...f.at, ...f.color], id = l.join(); if (ready.has(id)) continue; await turn(true); ready.set(id, splat(l)); } }
const put = (l, c, s) => { for (let n = 0; n < c.length; n += 6) { const o = c[n], f = c[n + 1] * s, m = c[n + 2] * s; rgb[o] += l[3] * f; rgb[o + 1] += l[4] * f; rgb[o + 2] += l[5] * f; dir[o] += c[n + 3] * m; dir[o + 1] += c[n + 4] * m; dir[o + 2] += c[n + 5] * m; } };
export function setLamps(list) {
  const lamps = new Map(list.map((l, i) => [i, l])); let any = false; for (const key of new Set([...known.keys(), ...lamps.keys()])) { const a = known.get(key), b = lamps.get(key); if (a && b && a.l.every((v, i) => Math.abs(v - b[i]) < 2e-3)) continue; any = true; if (a) put(a.l, a.c, -1); if (b) { const c = ready.get(b.join()) || splat(b); put(b, c, 1); known.set(key, { l: [...b], c }); } else known.delete(key); }
  if (!any) return false; const A = volC.image.data, V = volD.image.data, one = half(1);
  for (let i = 0, o = 0; i < N * 3; i += 3, o += 4) {
    const r = Math.max(0, rgb[i]), g = Math.max(0, rgb[i + 1]), b = Math.max(0, rgb[i + 2]), l = 0.3 * r + 0.55 * g + 0.15 * b + 1e-3; if (r + g + b < 1e-4 && !A[o + 3]) { A[o + 3] = V[o + 3] = one; continue; }
    A[o] = half(r); A[o + 1] = half(g); A[o + 2] = half(b); A[o + 3] = one; V[o] = half(dir[i] / l); V[o + 1] = half(dir[i + 1] / l); V[o + 2] = half(dir[i + 2] / l); V[o + 3] = one;
  }
  volC.needsUpdate = volD.needsUpdate = true; return true;
}
const FIRE = [1.0, 0.44, 0.13], WAX = [1.0, 0.60, 0.25], COLD = [0.36, 0.55, 0.72], mul = (c, k) => c.map(v => v * k), on = (i, x, y, v) => [x, y, C[i] + v];
// camp fires that belong to somebody: js/game/tuning.js has who
export const CAMPS = [[-4.6, C[0] + 2.0, 0], [-4.6, C[1] - 2.2, 1], [2.6, C[2] + 2.8, 2]];
export const TORCHES = [[0, 'n', 0.0, 1.75], [0, 'p', C[0] - 0.2, 1.75], [1, 'p', C[1] - 0.6, 1.75], [1, 's', -2.7, 1.75], [0, 's', 2.6, 1.75]];
export const FIXED = [
  ...CAMPS.map(([x, z], i) => ({ at: [x, 0.55, z], color: mul(FIRE, 4.2), halo: 1.1, glare: 0.10, phase: i * 0.3 })),
  { at: on(0, 0.0, 1.95, -5.35), color: mul(FIRE, 2.0), halo: 0.6, glare: 0.16 }, { at: on(0, 3.28, 1.95, -0.2), color: mul(FIRE, 2.0), halo: 0.6, glare: 0.16, phase: 0.4 }, { at: on(1, 3.28, 1.95, -0.6), color: mul(FIRE, 2.0), halo: 0.6, glare: 0.16, phase: 0.7 }, { at: on(1, -2.7, 1.95, 5.38), color: mul(FIRE, 1.9), halo: 0.6, glare: 0.16, phase: 0.2 }, { at: on(0, 2.6, 1.95, 5.38), color: mul(FIRE, 1.9), halo: 0.6, glare: 0.16, phase: 0.6 },
  { at: on(0, 5.9, 1.9, -4.9), color: mul(WAX, 1.9), halo: 0.5, glare: 0.14 }, { at: on(0, 5.8, 1.6, 2.0), color: mul(FIRE, 1.7) }, { at: on(1, 5.8, 2.25, 2.3), color: mul(WAX, 3.1), halo: 0.9, glare: 0.12 }, { at: on(1, 5.6, 2.25, -3.6), color: mul(WAX, 2.5), halo: 0.8, glare: 0.12 },
  { at: on(0, -7.0, 1.6, -2.2), color: mul(COLD, 0.8) }, { at: on(1, -7.0, 1.7, 0.4), color: mul(COLD, 0.7) }, { at: on(2, 6.6, 0.8, -4.6), color: mul(COLD, 0.5) },
];
