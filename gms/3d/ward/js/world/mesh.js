// Collects corners for one piece of the town in small numbers: position 3 floats, normal 3 bytes + surface, colour 3 bytes + one free number, picture place 2 shorts. 24 bytes a corner.
import * as THREE from 'three';
const { sin, cos, hypot, sqrt, round, min, max, PI } = Math;
export const UVK = 512;      // steps to a metre
const col = {}; export function tint(c) { if (typeof c !== 'string') return c; return col[c] ||= (q => [q.r, q.g, q.b])(new THREE.Color(c)); }
export const mul = (c, k) => tint(c).map(v => v * k), mix = (a, b, t) => { a = tint(a); b = tint(b); return a.map((v, i) => v + (b[i] - v) * t); };
const byte = v => max(0, min(255, round(sqrt(max(0, v)) * 255)));      // kept as a root, so that dark colours have steps enough

export class Mesh3 {
  constructor(ox = 0, oz = 0, height = null) { this.ox = ox; this.oz = oz; this.height = height; this.n = 0; this.cap = 4096; this.P = new Float32Array(this.cap * 3); this.N = new Int8Array(this.cap * 4); this.C = new Uint8Array(this.cap * 4); this.T = new Int16Array(this.cap * 2); this.big = []; this.little = []; this.idx = this.big; this.c = 1; this.s = 0; this.x = 0; this.y = 0; this.z = 0; this.drape = false; this.layer = 0; this.rgb = [1, 1, 1]; this.k = 0; this.solids = []; this.floors = []; }
  // for whoever walks here: what stops him (h: how high), and what he stands on (y at z0 and at z1)
  rect(x0, z0, x1, z1) { const x = (x0 + x1) / 2, z = (z0 + z1) / 2; return { x: this.x + x * this.c + z * this.s, z: this.z - x * this.s + z * this.c, hw: Math.abs(x1 - x0) / 2, hd: Math.abs(z1 - z0) / 2, s: this.s, c: this.c }; }
  solid(x0, z0, x1, z1, h = 2.4, tag = 'town') { this.solids.push({ ...this.rect(x0, z0, x1, z1), h, tag }); return this; }
  floor(x0, z0, x1, z1, y, y1 = y) { this.floors.push({ ...this.rect(x0, z0, x1, z1), y0: this.y + y, y1: this.y + y1, drape: this.drape }); return this; }
  grow() { this.cap *= 2; for (const k of ['P', 'N', 'C', 'T']) { const a = new this[k].constructor(this[k].length * 2); a.set(this[k]); this[k] = a; } }
  // surface, colour and the free number for what follows
  mat(layer, color = '#fff', k = 0) { this.layer = layer; const c = tint(color); this.rgb = [byte(c[0]), byte(c[1]), byte(c[2])]; this.k = round(k * 255); return this; }
  // own space for what fn does. drape: heights count from the ground under each corner
  at(x, y, z, yaw, fn, drape = this.drape) { const { c, s, x: X, y: Y, z: Z, drape: D } = this, a = cos(yaw), b = sin(yaw); this.x = X + x * c + z * s; this.z = Z - x * s + z * c; this.y = Y + y; this.c = c * a - s * b; this.s = s * a + c * b; this.drape = drape; fn(this); this.c = c; this.s = s; this.x = X; this.y = Y; this.z = Z; this.drape = D; return this; }
  // small things: not drawn from far away
  fine(fn) { const w = this.idx; this.idx = this.little; fn(this); this.idx = w; return this; }
  v(x, y, z, nx, ny, nz, u = 0, w = 0) {
    if (this.n === this.cap) this.grow(); const i = this.n++, X = this.x + x * this.c + z * this.s, Z = this.z - x * this.s + z * this.c; this.P[i * 3] = X - this.ox; this.P[i * 3 + 1] = this.y + y + (this.drape ? this.height(X, Z) : 0); this.P[i * 3 + 2] = Z - this.oz;
    const A = nx * this.c + nz * this.s, B = -nx * this.s + nz * this.c, l = 127 / (hypot(A, ny, B) || 1), N = this.N, C = this.C; N[i * 4] = A * l; N[i * 4 + 1] = ny * l; N[i * 4 + 2] = B * l; N[i * 4 + 3] = this.layer; C[i * 4] = this.rgb[0]; C[i * 4 + 1] = this.rgb[1]; C[i * 4 + 2] = this.rgb[2]; C[i * 4 + 3] = this.k; this.T[i * 2] = round(u * UVK); this.T[i * 2 + 1] = round(w * UVK); return i;
  }
  tri(a, b, c) { this.idx.push(a, b, c); return this; }
  // flat face, corners against the clock from outside. uv: 'm' in metres from `o`, or [u0, v0, u1, v1]
  quad(a, b, c, d, uv = 'm', o = null) {
    let ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; let U;
    if (uv === 'm') { const L = hypot(ux, uy, uz) || 1; ux /= L; uy /= L; uz /= L; const wx = ny * uz - nz * uy, wy = nz * ux - nx * uz, wz = nx * uy - ny * ux, O = o || [0, 0, 0], f = p => [(p[0] - O[0]) * ux + (p[1] - O[1]) * uy + (p[2] - O[2]) * uz, (p[0] - O[0]) * wx + (p[1] - O[1]) * wy + (p[2] - O[2]) * wz]; U = [f(a), f(b), f(c), f(d)]; } else U = [[uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]]];
    const i = this.v(...a, nx, ny, nz, ...U[0]); this.v(...b, nx, ny, nz, ...U[1]); this.v(...c, nx, ny, nz, ...U[2]); this.v(...d, nx, ny, nz, ...U[3]); this.idx.push(i, i + 1, i + 2, i, i + 2, i + 3); return this;
  }
  face(a, b, c, o = null) { const n = this.idx.length; this.quad(a, b, c, c, 'm', o); this.idx.length = n + 3; return this; }
  // box from corner to corner. skip: letters of the faces left out, of xXyYzZ
  box(x0, y0, z0, x1, y1, z1, skip = 'y') {
    if (!skip.includes('Z')) this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]); if (!skip.includes('z')) this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]); if (!skip.includes('X')) this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]); if (!skip.includes('x')) this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]); if (!skip.includes('Y')) this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]); if (!skip.includes('y')) this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]); return this;
  }
  mid(x, y, z, w, h, d, skip = '') { return this.box(x - w / 2, y - h / 2, z - d / 2, x + w / 2, y + h / 2, z + d / 2, skip); }
  // round post or pipe through points; r: number or f(0..1)
  tube(P, r, n = 6, cap = false) {
    const R = typeof r === 'function' ? r : () => r; let px = 1, py = 0, pz = 0, first = -1; const from = this.n;
    for (let i = 0; i < P.length; i++) { const a = P[max(0, i - 1)], b = P[min(P.length - 1, i + 1)]; let tx = b[0] - a[0], ty = b[1] - a[1], tz = b[2] - a[2]; const l = hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l; if (!i && Math.abs(tx) > 0.9) { px = 0; pz = 1; } const d = px * tx + py * ty + pz * tz; px -= tx * d; py -= ty * d; pz -= tz * d; const q = hypot(px, py, pz) || 1; px /= q; py /= q; pz /= q; const bx = ty * pz - tz * py, by = tz * px - tx * pz, bz = tx * py - ty * px, k = R(i / (P.length - 1));
      for (let j = 0; j <= n; j++) { const w = j / n * 2 * PI, c = cos(w), s = sin(w), nx = px * c + bx * s, ny = py * c + by * s, nz = pz * c + bz * s; this.v(P[i][0] + nx * k, P[i][1] + ny * k, P[i][2] + nz * k, nx, ny, nz, j / n * 0.5, i * 0.5); } }
    void first; for (let i = 0; i < P.length - 1; i++) for (let j = 0; j < n; j++) { const a = from + i * (n + 1) + j, b = a + n + 1; this.idx.push(a, a + 1, b, a + 1, b + 1, b); }
    if (cap) { const i = P.length - 1, a = P[i], b = P[i - 1], t = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], l = hypot(...t), c = this.v(...a, t[0] / l, t[1] / l, t[2] / l); for (let j = 0; j < n; j++) this.idx.push(c, from + i * (n + 1) + j, from + i * (n + 1) + j + 1); } return this;
  }
  // a net of nu x nv pieces over f(u, v) -> [x, y, z]; smooth normals; flip turns it inside out
  net(f, nu, nv, { flip = false, uv = null } = {}) { const o = this.n, e = 1e-3; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const u = i / nu, v = j / nv, p = f(u, v), a = f(max(0, u - e), v), b = f(min(1, u + e), v), c = f(u, max(0, v - e)), d = f(u, min(1, v + e)), U = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], V = [d[0] - c[0], d[1] - c[1], d[2] - c[2]], g = flip ? -1 : 1; let nx = (U[1] * V[2] - U[2] * V[1]) * g, ny = (U[2] * V[0] - U[0] * V[2]) * g, nz = (U[0] * V[1] - U[1] * V[0]) * g; if (hypot(nx, ny, nz) < 1e-12) ny = 1; const l = hypot(nx, ny, nz); const t = uv ? uv(u, v) : [u, v]; this.v(...p, nx / l, ny / l, nz / l, ...t); }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = o + i * (nv + 1) + j, b = a + nv + 1; flip ? this.idx.push(a, a + 1, b, a + 1, b + 1, b) : this.idx.push(a, b, a + 1, a + 1, b, b + 1); } return this; }
  get triangles() { return (this.big.length + this.little.length) / 3; }
  geometry() {
    const g = new THREE.BufferGeometry(), n = this.n, I = new (n > 65535 ? Uint32Array : Uint16Array)(this.big.length + this.little.length); I.set(this.big); I.set(this.little, this.big.length);
    g.setAttribute('position', new THREE.BufferAttribute(this.P.slice(0, n * 3), 3)); const q = new THREE.InterleavedBuffer(this.N.slice(0, n * 4), 4); g.setAttribute('normal', new THREE.InterleavedBufferAttribute(q, 3, 0, true)); g.setAttribute('aLayer', new THREE.InterleavedBufferAttribute(q, 1, 3, true)); g.setAttribute('color', new THREE.BufferAttribute(this.C.slice(0, n * 4), 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(this.T.slice(0, n * 2), 2)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.userData.big = this.big.length; g.computeBoundingSphere(); return g;
  }
}
