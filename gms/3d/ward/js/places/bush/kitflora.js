// Leaf cards: quads cut from the atlas. One list entry = [x, y, z,  up x, y, z,  facing x, y, z,  length, width,  cell,  colour r, g, b,  normal x, y, z,  bend]
import * as THREE from 'three';
import { cellUV } from './art.js';
const { hypot } = Math;
const unit = (x, y, z) => { const l = hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };
export class Cards {
  constructor() { this.pos = []; this.nor = []; this.uv = []; this.col = []; this.idx = []; }
  // foot of the card at p; it grows along `up`; faces `face`; n = shading normal at its middle, spread outwards a little
  add(p, up, face, L, W, cell, col, n, bend = 0, sub = null) {
    const u = unit(...up); let f = face, d = f[0] * u[0] + f[1] * u[1] + f[2] * u[2]; f = unit(f[0] - u[0] * d, f[1] - u[1] * d, f[2] - u[2] * d); const r = [u[1] * f[2] - u[2] * f[1], u[2] * f[0] - u[0] * f[2], u[0] * f[1] - u[1] * f[0]], N = unit(...(n || f));
    let [u0, v0, u1, v1] = cellUV(cell); if (sub) { const w = u1 - u0; u1 = u0 + w * sub[1]; u0 += w * sub[0]; } const rows = bend ? 3 : 2, o = this.pos.length / 3;
    for (let j = 0; j < rows; j++) { const t = j / (rows - 1), b = bend * t * t * L, l = L * t * (1 - 0.12 * Math.abs(bend) * t); for (const s of [-1, 1]) {
      this.pos.push(p[0] + u[0] * l + r[0] * s * W / 2 + f[0] * b, p[1] + u[1] * l + r[1] * s * W / 2 + f[1] * b, p[2] + u[2] * l + r[2] * s * W / 2 + f[2] * b);
      this.nor.push(...unit(N[0] + r[0] * s * 0.35 + u[0] * (t - 0.5) * 0.3, N[1] + r[1] * s * 0.35 + u[1] * (t - 0.5) * 0.3, N[2] + r[2] * s * 0.35 + u[2] * (t - 0.5) * 0.3)); this.uv.push(s < 0 ? u0 : u1, v0 + (v1 - v0) * t); this.col.push(col[0], col[1], col[2]); } }
    for (let j = 0; j < rows - 1; j++) { const a = o + j * 2; this.idx.push(a, a + 1, a + 3, a, a + 3, a + 2); } return this;
  }
  geometry() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3)); g.setIndex(this.idx); return g; }
}
