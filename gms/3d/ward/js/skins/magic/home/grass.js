// Long grass that lies down where someone walks and shines there for a while. The trail is a small picture of the garden, kept on the processor:
// rg = which way it was pushed, b = how flat, a = how bright.
import * as THREE from 'three';
import { isGrass, PATCH, BEDS, ROUNDS } from '../../../places/home/plan.js';
import { rng, noise } from './kit.js';
import { TRAIL } from './world.js';

const NX = 110, NZ = 94, N = NX * NZ, flat = new Float32Array(N), lit = new Float32Array(N), px = new Float32Array(N), pz = new Float32Array(N), data = new Uint8Array(N * 4).fill(0);
for (let i = 0; i < N; i++) data[i * 4] = data[i * 4 + 1] = 128;
export const trail = Object.assign(new THREE.DataTexture(data, NX, NZ, THREE.RGBAFormat), { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, needsUpdate: true });
let live = 0;
export function tread(x, z, r = 0.34, glow = 1) {
  const cx = (x - TRAIL.x) / TRAIL.w * NX - 0.5, cz = (z - TRAIL.z) / TRAIL.d * NZ - 0.5, q = r / TRAIL.w * NX; if (cx < -3 || cz < -3 || cx > NX + 3 || cz > NZ + 3) return;
  for (let j = Math.max(0, Math.floor(cz - q)); j <= Math.min(NZ - 1, Math.ceil(cz + q)); j++) for (let i = Math.max(0, Math.floor(cx - q)); i <= Math.min(NX - 1, Math.ceil(cx + q)); i++) { const dx = i - cx, dz = j - cz, d = Math.hypot(dx, dz) / q; if (d >= 1) continue; const o = j * NX + i, k = 1 - d * d; if (k > flat[o]) { flat[o] = k; px[o] = dx / (d * q + 0.1); pz[o] = dz / (d * q + 0.1); } lit[o] = Math.max(lit[o], k * glow); }
  live = 9;
}
export function trailStep(dt) {
  if (live <= 0) return; live -= dt; const a = Math.exp(-dt / 1.9), b = Math.exp(-dt / 3.2);
  for (let i = 0, o = 0; i < N; i++, o += 4) { if (flat[i] < 0.004 && lit[i] < 0.004) { if (data[o + 2] || data[o + 3]) data[o + 2] = data[o + 3] = 0; continue; } flat[i] *= a; lit[i] *= b; data[o] = 128 + 127 * px[i]; data[o + 1] = 128 + 127 * pz[i]; data[o + 2] = 255 * flat[i]; data[o + 3] = 255 * lit[i]; }
  trail.needsUpdate = true;
}
// height of the grass at a spot: a lawn to fight on in the middle, a jungle along the edges
const tall = (x, z) => { let d = 9; for (const b of BEDS) d = Math.min(d, Math.hypot(Math.max(b[0] - x, 0, x - b[2]), Math.max(b[1] - z, 0, z - b[3]))); for (const c of ROUNDS) d = Math.min(d, Math.hypot(x - c[0], z - c[1]) - c[2]); const e = Math.max(0, 1 - d / 0.75); const w = Math.max(0, 1 - Math.min(x + 7.2, 7.2 - x, 11.4 - z) / 0.9); return 0.20 + 0.09 * noise(x * 0.8 + 3, z * 0.8) + 0.30 * Math.max(e * e, w * w) + 0.09 * Math.max(0, noise(x * 2.3, z * 2.3 + 8)); };
export function meadow(quality) {
  const R = rng(23), s = { low: 0.28, medium: 0.21, high: 0.182, ultra: 0.125 }[quality] || 0.165, pos = [], nor = [], uv = [], u1 = [], col = [], ix = [], c = new THREE.Color(), PAL = ['#41583a', '#5c6e3a', '#365040', '#7e7a48', '#30493e'];
  const blade = (x, z, h, w, a, lean, k, glow = 0) => { const o = pos.length / 3, dx = Math.cos(a) * w, dz = Math.sin(a) * w, lx = -Math.sin(a) * lean, lz = Math.cos(a) * lean, ph = (x * 0.31 + z * 0.17) % 1; pos.push(x - dx, 0, z - dz, x + dx, 0, z + dz, x - dx * 0.72 + lx * 0.32, h * 0.56, z - dz * 0.72 + lz * 0.32, x + dx * 0.72 + lx * 0.32, h * 0.56, z + dz * 0.72 + lz * 0.32, x + lx, h, z + lz); for (let q = 0; q < 5; q++) { nor.push(lx * 2, 0.95, lz * 2); const t = [0, 0, 0.5, 0.5, 1][q]; uv.push(t, Math.abs(ph)); u1.push(0, 0); const l = glow ? 1 : [0.8, 0.8, 1.15, 1.15, 1.75][q]; col.push(k.r * l, k.g * l, k.b * l, 1 - glow * t); } ix.push(o, o + 1, o + 3, o, o + 3, o + 2, o + 2, o + 3, o + 4); };
  for (let z = -0.95; z < 11.4; z += s) for (let x = -7.2; x < 7.2; x += s) {
    const X = x + (R() - 0.5) * s * 1.7, Z = z + (R() - 0.5) * s * 1.5; if (!isGrass(X, Z, 0.02) || Math.hypot(X - PATCH[0], Z - PATCH[1]) < PATCH[2]) continue; const h0 = tall(X, Z), n = quality === 'low' ? 2 : 3;
    for (let i = 0; i < n; i++) { const bx = X + (R() - 0.5) * 0.16, bz = Z + (R() - 0.5) * 0.16, a = R() * 6.283, h = h0 * (0.65 + 0.6 * R()); c.set(PAL[(noise(X * 0.6, Z * 0.6) * 1.6 + 1.4 + R() * 1.7) | 0] || PAL[0]).multiplyScalar(0.85 + 0.35 * R()); blade(bx, bz, h, 0.0065 + 0.0065 * R(), a, h * (0.20 + 0.6 * R()), c); }
    // seed heads: a stalk that has gone to straw, heavy at the top
    if (R() < 0.05 + 0.35 * Math.max(0, h0 - 0.26)) { const a = R() * 6.283, h = Math.min(0.62, h0 * 1.55 + 0.10 * R()), l = h * 0.28, dx = -Math.sin(a), dz = Math.cos(a); c.set('#6f6748'); blade(X, Z, h, 0.0035, a, l, c); c.set(R() < 0.5 ? '#8f8460' : '#776a4c'); for (let q = 0; q < 3; q++) blade(X + dx * l * 0.55, Z + dz * l * 0.55, h * 1.12, 0.011, a + q * 1.05, l * 0.7, c); }
  }
  const g = new THREE.BufferGeometry(); for (const [n, a, k] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['uv1', u1, 2], ['color', col, 4]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, k));
  // the blades in any order, so that a part of the list is a thinner meadow everywhere (thinner())
  const n = ix.length / 9; for (let i = n - 1; i > 0; i--) { const j = R() * (i + 1) | 0; for (let q = 0; q < 9; q++) [ix[i * 9 + q], ix[j * 9 + q]] = [ix[j * 9 + q], ix[i * 9 + q]]; } g.setIndex(ix); return g;
}
// high: how far above the lawn the eyes are. From up there a blade is less than a pixel wide
export const thinner = (g, high) => { const k = Math.min(1, Math.max(0, (high - 7) / 4)); g.setDrawRange(0, Math.round(g.index.count / 9 * (1 - 0.5 * k)) * 9); };
