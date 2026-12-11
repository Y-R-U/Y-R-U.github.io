import * as THREE from 'three';
import { PX, PY, PZ } from '../config.js';
import { h2 } from '../sim/rng.js';
import { rgb } from './px.js';
import { ATLAS } from './atlas.js';

// Models are authored in SCREEN PIXELS, not metres: x across, y up a wall, z along the ground towards the viewer
// (+z is the front). A box(…, w, h, d) shows w*h px of front and w*d px of top, exactly.
//
//   const m = new Model();
//   m.box(x, y, z, w, h, d, { c:'rrggbb', tile:'brick', top:'cap', topC:'rrggbb', fit:'sign.name', e:0..1 })
//
// tile = 32 px texture anchored to the model origin. fit = sprite stretched 1:1 onto the front face. c tints.
export class Model {
  constructor(o = {}) { this.boxes = []; this.vox = []; this.full = !!o.full; this.core = o.core || '6b4a44'; this.mat = o.mat || 'brick'; }
  box(x, y, z, w, h, d, o = {}) { this.boxes.push({ x, y, z, w, h, d, ...(typeof o === 'string' ? { c: o } : o) }); return this; }
  voxels(grid, at = [0, 0, 0], unit = 'px') { this.vox.push({ grid, at, unit }); return this; }
  bounds() {
    let X0 = 1e9, X1 = -1e9, Y1 = 0, Z0 = 1e9, Z1 = -1e9;
    for (const b of this.boxes) { X0 = Math.min(X0, b.x); X1 = Math.max(X1, b.x + b.w); Y1 = Math.max(Y1, b.y + b.h); Z0 = Math.min(Z0, b.z); Z1 = Math.max(Z1, b.z + b.d); }
    return { X0, X1, Y1, Z0, Z1 };
  }
}

export class GeoBuffer {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; }
  // a = corner, e1/e2 edges, uv corner u0,v0 spanning du,dv (atlas px, v down)
  quad(a, e1, e2, n, u0, v0, du, dv, col, em) {
    const k = this.p.length / 3;
    const P = [[0, 0], [1, 0], [1, 1], [0, 1]];
    for (const [s, t] of P) {
      this.p.push(a[0] + e1[0] * s + e2[0] * t, a[1] + e1[1] * s + e2[1] * t, a[2] + e1[2] * s + e2[2] * t);
      this.n.push(n[0], n[1], n[2]);
      this.u.push((u0 + du * s) / ATLAS, (v0 + dv * t) / ATLAS);
      this.c.push(col[0], col[1], col[2], Math.round(em * 255));
    }
    this.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.p), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(this.n.map((v) => Math.round(v * 127))), 3, true));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(this.u), 2));
    g.setAttribute('tone', new THREE.BufferAttribute(new Uint8Array(this.c), 4, true));
    g.setIndex(new THREE.BufferAttribute(new Uint32Array(this.i), 1));
    return g;
  }
}

const WHITE = [255, 255, 255];
const mod = (a, n) => ((a % n) + n) % n;

function face(buf, atlas, b, which) {
  const { x, y, z, w, h, d } = b;
  let tile = b.tile, col = b.c ? rgb(b.c) : WHITE;
  if (which === 'top') { if (b.top) tile = b.top; else if (b.topC) tile = null; if (b.topC) col = rgb(b.topC); else if (b.top && !b.keepC) col = WHITE; }
  if (which === 'side' && b.side) tile = b.side;
  const em = which === 'top' && b.eTop !== undefined ? b.eTop : b.e || 0;
  let org, U, V, n, uLen, vLen, uA, vA, su, sv;   // U,V = world step per px; uA,vA = anchored px of the first texel
  if (which === 'front') { org = [x, y + h, z + d]; U = [1, 0, 0]; V = [0, -1, 0]; n = [0, 0, 1]; uLen = w; vLen = h; uA = x + 16; vA = 32 - (y + h); }
  else if (which === 'back') { org = [x + w, y + h, z]; U = [-1, 0, 0]; V = [0, -1, 0]; n = [0, 0, -1]; uLen = w; vLen = h; uA = x + 16; vA = 32 - (y + h); }
  else if (which === 'top') { org = [x, y + h, z]; U = [1, 0, 0]; V = [0, 0, 1]; n = [0, 1, 0]; uLen = w; vLen = d; uA = x + 16; vA = z; }
  else if (which === 'left') { org = [x, y + h, z]; U = [0, 0, 1]; V = [0, -1, 0]; n = [-1, 0, 0]; uLen = d; vLen = h; uA = z; vA = 32 - (y + h); }
  else if (which === 'right') { org = [x + w, y + h, z + d]; U = [0, 0, -1]; V = [0, -1, 0]; n = [1, 0, 0]; uLen = d; vLen = h; uA = z; vA = 32 - (y + h); }
  if (which === 'bottom') { org = [x, y, z + d]; U = [1, 0, 0]; V = [0, 0, -1]; n = [0, -1, 0]; uLen = w; vLen = d; uA = 0; vA = 0; tile = null; }
  const S = [PX, PY, PZ], m3 = (v) => [v[0] * S[0], v[1] * S[1], v[2] * S[2]];
  if (b.fit && which === 'front') {
    const r = atlas.get(b.fit), fx = b.fx || 0, fy = b.fy || 0;
    buf.quad(m3(org), m3([w, 0, 0]), m3([0, -h, 0]), n, r.x + fx, r.y + fy, w, h, col, em);
    return;
  }
  if (!tile) { const r = atlas.get('white'); buf.quad(m3(org), m3(U.map((v) => v * uLen)), m3(V.map((v) => v * vLen)), n, r.x + 8, r.y + 8, 1, 1, col, em); return; }
  const r = atlas.get(tile);
  for (su = 0; su < uLen;) {
    const u0 = mod(uA + su, 32), lu = Math.min(uLen - su, 32 - u0);
    for (sv = 0; sv < vLen;) {
      const v0 = mod(vA + sv, 32), lv = Math.min(vLen - sv, 32 - v0);
      const a = [0, 1, 2].map((i) => org[i] + U[i] * su + V[i] * sv);
      buf.quad(m3(a), m3(U.map((v) => v * lu)), m3(V.map((v) => v * lv)), n, r.x + u0, r.y + v0, lu, lv, col, em);
      sv += lv;
    }
    su += lu;
  }
}

export function buildGeometry(model, atlas) {
  const buf = new GeoBuffer();
  for (const b of model.boxes) {
    if (b.w <= 0 || b.h <= 0 || b.d <= 0) continue;
    face(buf, atlas, b, 'top'); face(buf, atlas, b, 'front'); face(buf, atlas, b, 'left');
    if (model.full || b.full) { face(buf, atlas, b, 'right'); face(buf, atlas, b, 'back'); }
  }
  for (const v of model.vox) meshVoxels(buf, v.grid, v.at, v.unit);
  if (!buf.p.length) buf.quad([0, -50, 0], [0.01, 0, 0], [0, 0, 0.01], [0, 1, 0], 8, 8, 1, 1, WHITE, 0);
  return buf.geometry();
}

// ---- voxels -------------------------------------------------------------------------------------------------------
export class Voxels {
  constructor(w, h, d) { this.w = w; this.h = h; this.d = d; this.v = new Int32Array(w * h * d).fill(-1); }
  idx(x, y, z) { return (y * this.d + z) * this.w + x; }
  in(x, y, z) { return x >= 0 && y >= 0 && z >= 0 && x < this.w && y < this.h && z < this.d; }
  get(x, y, z) { return this.in(x, y, z) ? this.v[this.idx(x, y, z)] : -1; }
  set(x, y, z, c) { if (this.in(x, y, z)) this.v[this.idx(x, y, z)] = c === null ? -1 : parseInt(c, 16); return this; }
  box(x, y, z, w, h, d, c) { for (let k = y; k < y + h; k++) for (let j = z; j < z + d; j++) for (let i = x; i < x + w; i++) this.set(i, k, j, c); return this; }
  // c may be a colour or (x,y,z,ny) => colour|null; ny is -1..1 from the bottom to the top of the ellipsoid
  ball(cx, cy, cz, rx, ry, rz, c, p = 2.4) {
    for (let y = 0; y < this.h; y++) for (let z = 0; z < this.d; z++) for (let x = 0; x < this.w; x++) {
      const a = Math.abs(x + 0.5 - cx) / rx, b = Math.abs(y + 0.5 - cy) / ry, e = Math.abs(z + 0.5 - cz) / rz;
      if (Math.pow(a, p) + Math.pow(b, p) + Math.pow(e, p) <= 1) {
        const col = typeof c === 'function' ? c(x, y, z, (y + 0.5 - cy) / ry) : c;
        if (col !== undefined && col !== false) this.set(x, y, z, col);
      }
    }
    return this;
  }
  // repaint only voxels that exist
  paint(x, y, z, c) { if (this.get(x, y, z) >= 0) this.set(x, y, z, c); return this; }
}

// Greedy mesh. Alpha of a voxel colour is unused; emissive voxels use a palette trick: add 0x1000000 via emis().
export const emis = (hex) => (parseInt(hex, 16) + 0x1000000).toString(16);
function meshVoxels(buf, g, at, unit) {
  const S = unit === 'px' ? [PX, PY, PZ] : [unit, unit, unit];
  const dims = [g.w, g.h, g.d];
  for (let ax = 0; ax < 3; ax++) for (const dir of [1, -1]) {
    if (unit === 'px' && ((ax === 1 && dir === -1) || (ax === 2 && dir === -1))) continue;
    const ua = (ax + 1) % 3, va = (ax + 2) % 3, U = dims[ua], V = dims[va], mask = new Int32Array(U * V);
    const n = [0, 0, 0]; n[ax] = dir;
    for (let s = 0; s < dims[ax]; s++) {
      const q = [0, 0, 0];
      for (let v = 0; v < V; v++) for (let u = 0; u < U; u++) {
        q[ax] = s; q[ua] = u; q[va] = v;
        const c = g.get(q[0], q[1], q[2]);
        q[ax] = s + dir;
        mask[v * U + u] = c >= 0 && g.get(q[0], q[1], q[2]) < 0 ? c : -1;
      }
      for (let v = 0; v < V; v++) for (let u = 0; u < U;) {
        const c = mask[v * U + u];
        if (c < 0) { u++; continue; }
        let w = 1; while (u + w < U && mask[v * U + u + w] === c) w++;
        let h = 1; outer: for (; v + h < V; h++) for (let k = 0; k < w; k++) if (mask[(v + h) * U + u + k] !== c) break outer;
        const a = [0, 0, 0], e1 = [0, 0, 0], e2 = [0, 0, 0];
        a[ax] = s + (dir > 0 ? 1 : 0); a[ua] = u; a[va] = v; e1[ua] = w; e2[va] = h;
        const P = a.map((t, i) => (t + at[i]) * S[i]), E1 = e1.map((t, i) => t * S[i]), E2 = e2.map((t, i) => t * S[i]);
        const col = [(c >> 16) & 255, (c >> 8) & 255, c & 255], em = c >= 0x1000000 ? 1 : 0;
        if (dir > 0) buf.quad(P, E1, E2, n, 8, 8, 1, 1, col, em); else buf.quad(P, E2, E1, n, 8, 8, 1, 1, col, em);
        for (let k = 0; k < h; k++) for (let i = 0; i < w; i++) mask[(v + k) * U + u + i] = -1;
        u += w;
      }
    }
  }
}

// ---- damage -------------------------------------------------------------------------------------------------------
// Bite a stepped silhouette out of a box model. variant: 0 bitten in the middle, 1 low on the left/far side, 2 low on
// the right/near side. Returns a new model; exposed tops take the model's `core` colour.
export function chew(model, variant = 0, seed = 1, keep = 1) {
  const out = new Model({ full: model.full, core: model.core, mat: model.mat });
  const B = model.bounds(), W = B.X1 - B.X0, D = B.Z1 - B.Z0, H = B.Y1;
  const core = { c: model.core };
  const prof = (t, k) => {
    const j = (h2(k, seed, 1) - 0.5) * 0.24;
    const base = variant === 0 ? 0.2 + 1.1 * Math.abs(t - 0.5) * 1.5 : variant === 1 ? 0.1 + 0.85 * t : 0.95 - 0.85 * t;
    return Math.max(0.08, (base + j) * keep);
  };
  const flat = H < 12 && D > 12;
  const alongZ = !flat && D > W * 1.5, G = 4;
  for (const b of model.boxes) {
    if (flat) {
      for (let x = b.x; x < b.x + b.w;) {
        const x1 = Math.min(b.x + b.w, (Math.floor(x / G) + 1) * G), k = Math.floor(x / G);
        const lim = B.Z0 + D * Math.min(1, prof((x - B.X0) / W, k) + 0.12);
        const z1 = Math.min(b.z + b.d, Math.round(lim));
        if (z1 > b.z) out.box(x, b.y, b.z, x1 - x, b.h, z1 - b.z, { ...b, front: undefined, x: x, y: b.y, z: b.z, w: x1 - x, h: b.h, d: z1 - b.z });
        x = x1;
      }
      continue;
    }
    const a0 = alongZ ? b.z : b.x, len = alongZ ? b.d : b.w, A0 = alongZ ? B.Z0 : B.X0, L = alongZ ? D : W;
    for (let a = a0; a < a0 + len;) {
      const a1 = Math.min(a0 + len, (Math.floor(a / G) + 1) * G), k = Math.floor(a / G);
      const lim = Math.round(H * prof((a + 1 - A0) / L, k));
      const top = Math.min(b.y + b.h, lim), cut = top < b.y + b.h;
      if (top > b.y) {
        const o = { ...b, ...(alongZ ? { z: a, d: a1 - a } : { x: a, w: a1 - a }), h: top - b.y };
        if (b.fit) { o.fx = (b.fx || 0) + (alongZ ? 0 : a - b.x); o.fy = (b.fy || 0) + (b.y + b.h - top); }
        if (cut) { o.topC = core.c; o.top = undefined; }
        out.boxes.push(o);
      }
      a = a1;
    }
  }
  const pal = [model.core, ...model.boxes.slice(0, 4).map((b) => b.c).filter(Boolean)];
  for (let i = 0; i < 5; i++) {
    const s = 2 + Math.floor(h2(i, seed, 8) * 3);
    if (!flat) out.box(Math.round(B.X0 + h2(i, seed, 6) * (W - s)), 0, Math.round(B.Z1 + h2(i, seed, 7) * 5 - 1), s, 1 + (s >> 1), s - 1, pal[i % pal.length]);
  }
  return out;
}

// A designed heap: big slabs at the bottom, small chunks on top, dust skirt.
export function heap(pal, seed, w = 26, h = 10, d = 18, extras = null) {
  const m = new Model({ full: true, core: pal[0] });
  const R = (k) => h2(k, seed, 77);
  for (let i = 0; i < 30; i++) {
    const ring = i / 30, a = R(i) * 6.283, rr = (1 - ring * 0.85);
    const s = i < 8 ? 5 + Math.floor(R(i + 40) * 4) : 2 + Math.floor(R(i + 40) * 4);
    const x = Math.round(Math.cos(a) * rr * (w / 2 - s / 2) - s / 2), z = Math.round(Math.sin(a) * rr * (d / 2 - 2) - 2);
    const y = Math.max(0, Math.round(ring * ring * (h - 2) * (1 - rr * 0.4)));
    const c = pal[Math.floor(R(i + 90) * pal.length)];
    m.box(x, 0, z, s, y + 1 + Math.floor(R(i + 130) * 3), Math.max(2, s - 2), c);
  }
  extras?.(m, R);
  return m;
}
