// Every lamp of the street over there, added up in one flat texture over the park: any number of them for the price of one look-up. Height above ground is handled in the shader.
import * as THREE from 'three';
import { GRID, landAt } from '../../../places/road/plan.js';
const W = 304, H = 224, w = GRID.nx * GRID.c, h = GRID.nz * GRID.c, sx = w / W, sz = h / H, half = THREE.DataUtils.toHalfFloat, { max, min, sqrt, floor, ceil } = Math;
const still = new Float32Array(W * H * 3), all = new Float32Array(W * H * 3), tex = Object.assign(new THREE.DataTexture(new Uint16Array(W * H * 4), W, H, THREE.RGBAFormat, THREE.HalfFloatType), { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
export const GLOW = { value: tex };
function splat(to, [x, y, z, r, g, b]) {
  const lum = 0.3 * r + 0.55 * g + 0.15 * b; if (lum < 0.004) return; const R = min(7, 1.1 + 2.3 * sqrt(lum)), up = (y - landAt(x, z)) ** 2 * 0.45, i0 = max(0, floor((x - R - GRID.x0) / sx)), i1 = min(W - 1, ceil((x + R - GRID.x0) / sx)), j0 = max(0, floor((z - R - GRID.z0) / sz)), j1 = min(H - 1, ceil((z + R - GRID.z0) / sz));
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const dx = GRID.x0 + (i + 0.5) * sx - x, dz = GRID.z0 + (j + 0.5) * sz - z, e = 1 - (dx * dx + dz * dz + up) / (R * R); if (e <= 0) continue; const f = e * e, o = (j * W + i) * 3; to[o] += r * f; to[o + 1] += g * f; to[o + 2] += b * f; }
}
function send() { const d = tex.image.data, one = half(1); for (let i = 0, o = 0; i < all.length; i += 3, o += 4) { d[o] = half(all[i]); d[o + 1] = half(all[i + 1]); d[o + 2] = half(all[i + 2]); d[o + 3] = one; } tex.needsUpdate = true; }
let last = [];
// what always shines
export function setStill(list) { still.fill(0); for (const l of list) splat(still, l); setLamps(last); }
// what shines as long as it is whole: called whenever something with a light of its own was broken or put right
export function setLamps(list) { last = list; all.set(still); for (const l of list) splat(all, l); send(); }
