// Light of the magical world: everything that glows really lights what is round it. All lamps are added up in a coarse 3D grid that the
// shaders read twice (colour, and the direction it mostly comes from), so forty lamps cost no more than one.
import * as THREE from 'three';
import { ROOM } from '../../layout.js';

const X = 36, Y = 18, Z = 38, N = X * Y * Z, W = ROOM.w, D = ROOM.d, H = ROOM.h, REACH = 4.6, half = THREE.DataUtils.toHalfFloat;
const make = () => { const t = new THREE.Data3DTexture(new Uint16Array(N * 4), X, Y, Z); Object.assign(t, { format: THREE.RGBAFormat, type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, unpackAlignment: 1, needsUpdate: true }); return t; };
export const volC = make(), volD = make();
const rgb = new Float32Array(N * 3), dir = new Float32Array(N * 3), known = [];

function splat(l, sign) {
  const [px, py, pz, r, g, b] = l, lum = 0.3 * r + 0.55 * g + 0.15 * b; if (lum < 1e-4) return;
  const R = Math.min(REACH, 1.6 + 2.6 * Math.sqrt(lum)), lo = (p, w, n) => Math.max(0, Math.floor((p - R) / w * n)), hi = (p, w, n) => Math.min(n - 1, Math.ceil((p + R) / w * n));
  for (let k = lo(pz + D / 2, D, Z); k <= hi(pz + D / 2, D, Z); k++) for (let j = lo(py, H, Y); j <= hi(py, H, Y); j++) for (let i = lo(px + W / 2, W, X); i <= hi(px + W / 2, W, X); i++) {
    const dx = px - ((i + 0.5) / X - 0.5) * W, dy = py - (j + 0.5) / Y * H, dz = pz - ((k + 0.5) / Z - 0.5) * D, q = dx * dx + dy * dy + dz * dz, e = 1 - q / (R * R); if (e <= 0) continue;
    const f = sign * e * e / (0.16 + q), o = (k * Y * X + j * X + i) * 3, m = f * lum / Math.sqrt(q + 0.02);
    rgb[o] += r * f; rgb[o + 1] += g * f; rgb[o + 2] += b * f; dir[o] += dx * m; dir[o + 1] += dy * m; dir[o + 2] += dz * m;
  }
}
// lamps: [[x, y, z, r, g, b]...]. Only those that changed are worked out again.
export function setLamps(lamps) {
  let any = false; const n = Math.max(lamps.length, known.length);
  for (let i = 0; i < n; i++) { const a = known[i], b = lamps[i]; if (a && b && a.every((v, k) => Math.abs(v - b[k]) < 1e-3)) continue; any = true; if (a) splat(a, -1); if (b) splat(b, 1); known[i] = b && [...b]; }
  known.length = lamps.length; if (!any) return false;
  const C = volC.image.data, V = volD.image.data, one = half(1);
  for (let i = 0, o = 0; i < N * 3; i += 3, o += 4) {
    const r = Math.max(0, rgb[i]), g = Math.max(0, rgb[i + 1]), b = Math.max(0, rgb[i + 2]), l = 0.3 * r + 0.55 * g + 0.15 * b + 1e-3;
    C[o] = half(r); C[o + 1] = half(g); C[o + 2] = half(b); C[o + 3] = one; V[o] = half(dir[i] / l); V[o + 1] = half(dir[i + 1] / l); V[o + 2] = half(dir[i + 2] / l); V[o + 3] = one;
  }
  volC.needsUpdate = volD.needsUpdate = true; return true;
}

// What always hangs or shines in the ward, whatever is broken. Lanterns hang where the ceiling panels are.
export const LANTERNS = [[-3, -3.05], [3, -3.05], [-3, -1.25], [3, -1.25], [-3, 0.55], [3, 0.55], [-3, 2.35], [3, 2.35]].map(([x, z], i) => [x * (0.93 + 0.05 * Math.sin(i * 2.3)), 3.02 + 0.16 * Math.sin(i * 1.9 + 0.6), z + 0.12 * Math.sin(i * 3.1)]);
const AMBER = [1.0, 0.56, 0.2], MOON = [0.34, 0.62, 1.0], mul = (c, k) => c.map(v => v * k);
export const FIXED = [
  ...LANTERNS.map(([x, y, z], i) => ({ at: [x, y, z], color: mul(AMBER, 1.75), halo: 0.85, glare: 0.3, phase: i * 0.13 })),
  ...[-1.95, -0.65, 0.65, 1.95].map(x => ({ at: [x, 1.95, -4.15], color: mul(MOON, 1.15) })), { at: [0, 1.2, -3.1], color: mul(MOON, 0.55) }, ...[-2.2, -0.3, 1.6, 3.3].map((z, i) => ({ at: [0, 2.7, z], color: i % 2 ? [0.62, 0.52, 0.42] : [0.40, 0.58, 0.60] })),
  { at: [0.9, 1.5, 4.35], color: mul([1, 0.62, 0.25], 0.55) }, { at: [0.9, 2.31, 4.36], color: [0.05, 0.24, 0.10], halo: 0.34, glare: 0.7 }, { at: [-3, 1.72, 4.45], color: [0.42, 0.4, 0.16], halo: 0.34, glare: 0.3 },
];
// falling drops: [x, y, z, metres to fall, colour]
export const DRIPS = [[-1.35, 1.0, 4.35, 0.17, [0.4, 0.85, 1]], ...[[-2.1, -0.65], [2.1, -0.65], [-2.1, 2.95], [2.1, 2.95]].map(([x, z]) => [x, 3.86, z, 3.86, [0.45, 0.8, 1]])];
