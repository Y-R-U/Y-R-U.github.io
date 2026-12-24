// Bakes a creature: one smooth skin grown over simple volumes, then hair, teeth and hats added as small pieces. Millimetres, y up, +z forwards, +x its left.
import './three.mjs';
import zlib from 'node:zlib';
import fs from 'node:fs';
import { smin, clamp, mix as lerp, ss, noise, rng } from '../people_code/sdf.mjs';
import { surfaceNets, remesh, fieldNormals, fieldAO, compact } from '../people_code/mesh.mjs';
export { smin, clamp, lerp, ss, noise, rng };
export const G = await import('../../js/props/geo.js');
export const THREE = await import('three');

const unit = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); };
const lin = hex => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };

export class Creature {
  constructor(name) { this.name = name; this.bones = []; this.idx = {}; this.prims = []; this.cuts = []; this.pieces = []; this.meta = {}; this.marks = []; this.zk = 1; this.zo = [0, 0, 0]; this.zt = [0, 0, 0]; }
  // everything added from here on is enlarged about o and moved by t
  zoom(k = 1, o = [0, 0, 0], t = [0, 0, 0]) { this.zk = k; this.zo = o; this.zt = t; return this; }
  z(p) { return p.map((v, i) => this.zo[i] + (v - this.zo[i]) * this.zk + this.zt[i]); }
  unz(p, k, o, t = [0, 0, 0]) { return p.map((v, i) => o[i] + (v - t[i] - o[i]) / k); }
  bone(name, parent, p) { this.idx[name] = this.bones.length; this.bones.push({ name, parent: parent ? this.idx[parent] : -1, p: this.z(p) }); return this; }
  at(name) { return this.bones[this.idx[name]].p; }
  // ellipsoid at c with radii r, turned by e (radians x, y, z). z: colour zone 0..3. k: how softly it melts into what is there
  ell(c, r, { bone, k = 40, zone = 0, e = null } = {}) {
    c = this.z(c); r = r.map(v => v * this.zk); k *= this.zk;
    const m = e ? new THREE.Matrix3().setFromMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...e))).transpose().elements : null;
    this.prims.push({ k, zone, w: this.weigher(bone), R: Math.max(...r), c, d: (x, y, z) => { x -= c[0]; y -= c[1]; z -= c[2]; if (m) { const a = m[0] * x + m[3] * y + m[6] * z, b = m[1] * x + m[4] * y + m[7] * z; z = m[2] * x + m[5] * y + m[8] * z; x = a; y = b; } const X = x / r[0], Y = y / r[1], Z = z / r[2], k0 = Math.sqrt(X * X + Y * Y + Z * Z), k1 = Math.hypot(X / r[0], Y / r[1], Z / r[2]); return k1 < 1e-9 ? -Math.min(...r) : k0 * (k0 - 1) / k1; } }); return this;
  }
  // tapered limb a -> b
  cap(a, b, ra, rb, { bone, k = 30, zone = 0 } = {}) {
    a = this.z(a); b = this.z(b); ra *= this.zk; rb *= this.zk; k *= this.zk;
    const D = b.map((v, i) => v - a[i]), L = D[0] ** 2 + D[1] ** 2 + D[2] ** 2;
    this.prims.push({ k, zone, w: this.weigher(bone, a, D, L), R: Math.sqrt(L) / 2 + Math.max(ra, rb), c: a.map((v, i) => v + D[i] / 2), d: (x, y, z) => { const p = x - a[0], q = y - a[1], s = z - a[2], t = clamp((p * D[0] + q * D[1] + s * D[2]) / L, 0, 1); return Math.hypot(p - D[0] * t, q - D[1] * t, s - D[2] * t) - (ra + (rb - ra) * t); } }); return this;
  }
  mark(name, bone, p, r = 0) { this.marks.push([name, bone, this.z(p).map(x => x / 1000), r * this.zk / 1000]); return this; }
  cut(c, r, k = 12) { this.cuts.push({ c: this.z(c), r: r.map(v => v * this.zk), k: k * this.zk }); return this; }
  // bone: a name, or [[name, t0], [name, t1]...] = share along the limb
  weigher(bone, a, D, L) {
    if (typeof bone === 'string') { const i = this.idx[bone]; if (i === undefined) throw new Error('bone ' + bone); return (x, y, z, add) => add(i, 1); }
    const l = bone.map(([n, t]) => [this.idx[n], t]);
    return (x, y, z, add) => { const t = clamp(((x - a[0]) * D[0] + (y - a[1]) * D[1] + (z - a[2]) * D[2]) / L, 0, 1); let i = 0; while (i < l.length - 2 && t > l[i + 1][1]) i++; const u = l.length < 2 ? 0 : ss(l[i][1], l[i + 1][1], t); add(l[i][0], 1 - u); if (u) add(l[i + 1][0], u); };
  }
  field() {
    const P = this.prims, C = this.cuts, bump = this.bump;
    return (x, y, z) => {
      let d = 1e9; for (const p of P) { if (d < 1e8 && Math.hypot(x - p.c[0], y - p.c[1], z - p.c[2]) - p.R > d + p.k + 5) continue; d = smin(d, p.d(x, y, z), p.k); }
      for (const c of C) { const q = Math.hypot((x - c.c[0]) / c.r[0], (y - c.c[1]) / c.r[1], (z - c.c[2]) / c.r[2]), e = (q - 1) * Math.min(...c.r); d = -smin(-d, e, c.k); }
      return bump && d < 60 ? d + bump(x, y, z) : d;
    };
  }
  weights(x, y, z, soft = this.soft || 15) {
    const D = this.prims.map(p => p.d(x, y, z)), m = Math.min(...D), W = new Map(); this.prims.forEach((p, i) => { const w = Math.exp(-(D[i] - m) / soft); if (w > 0.02) p.w(x, y, z, (b, s) => W.set(b, (W.get(b) || 0) + w * s)); });
    return pack(W);
  }
  zones(x, y, z, soft = 9) { const D = this.prims.map(p => p.d(x, y, z)), m = Math.min(...D), o = [0, 0, 0, 0]; let s = 0; this.prims.forEach((p, i) => { const w = Math.exp(-(D[i] - m) / soft); o[p.zone] += w; s += w; }); return o.map(v => v / s); }

  // Grows the skin. size(x, y, z) = wanted edge length. paint(p, n, z) may change the zones and returns [r, g, b] brightness (1 = as the palette) and how furry.
  skin({ lo, hi, h = 14, size, paint, iters = 12, aoScale = 5, nrm = 3 }) {
    const f = this.field(); let M = surfaceNets(f, lo, hi, h); M = remesh(M, f, size, iters, { h: 1 });
    const V = M.V, n = V.length / 3, N = fieldNormals(f, V, nrm), A = fieldAO(f, V, N, aoScale), P = { V: Float32Array.from(V), N: Float32Array.from(N), T: M.T, mix: [], col: [], fx: [], si: [], sw: [] };
    for (let i = 0; i < n; i++) {
      const p = [V[i * 3], V[i * 3 + 1], V[i * 3 + 2]], nn = [N[i * 3], N[i * 3 + 1], N[i * 3 + 2]], z = this.zones(...p), q = paint(p, nn, z), [si, sw] = this.weights(...p);
      P.mix.push(z); P.col.push([q.c[0] / 2, q.c[1] / 2, q.c[2] / 2, q.glow || 0]); P.fx.push([q.gloss || 0, q.fur ?? 1, A[i], q.aux || 0]); P.si.push(si); P.sw.push(sw);
    }
    this.f = f; this.body = P; this.pieces.push({ part: 'body', ...P }); return P;
  }
  // geo in metres (geo.js) or { V, N, T } in mm. color: hex, or zone: palette slot. bone: name, or p => weights map, or 'skin' = like the skin under it
  piece(geo, { part = 'body', bone = 'skin', color = null, zone = -1, bright = 1, gloss = 0, fur = 0, glow = 0, aux = 0, eye = null, m = null, ao = null, tint = null } = {}) {
    let V, N, T; if (geo.isBufferGeometry) { const g = geo.clone(); g.scale(1000, 1000, 1000); if (m) g.applyMatrix4(m); if (this.zk !== 1 || this.zt.some(Boolean)) g.translate(...this.zo.map(v => -v)).scale(this.zk, this.zk, this.zk).translate(...this.zo).translate(...this.zt); V = g.attributes.position.array; N = g.attributes.normal.array; T = g.index ? [...g.index.array] : Array.from({ length: V.length / 3 }, (_, i) => i); if (m && m.determinant() < 0) for (let i = 0; i < T.length; i += 3) [T[i], T[i + 1]] = [T[i + 1], T[i]]; } else ({ V, N, T } = geo);
    const n = V.length / 3, c0 = color ? lin(color) : [1, 1, 1], o = { part, V: Float32Array.from(V), N: Float32Array.from(N), T, mix: [], col: [], fx: [], si: [], sw: [] }, fixed = typeof bone === 'string' && bone !== 'skin' ? this.idx[bone] : -1; if (fixed === undefined) throw new Error('bone ' + bone);
    for (let i = 0; i < n; i++) {
      const p = [V[i * 3], V[i * 3 + 1], V[i * 3 + 2]], z = [0, 0, 0, 0]; if (zone >= 0) z[zone] = 1; let b = typeof bright === 'function' ? bright(...p, i) : bright; const t = tint ? tint(...p, i) : null; const d = zone >= 0 ? 0.5 : 1, cc = t || c0;
      if (eye) { const e = eye(p, i); o.mix.push([e[0] * 0.5 + 0.5, e[1] * 0.5 + 0.5, e[2] * 0.5 + 0.5, e[3] || 0]); } else o.mix.push(z);
      o.col.push([cc[0] * b * d, cc[1] * b * d, cc[2] * b * d, typeof glow === 'function' ? glow(...p) : glow]); o.fx.push([eye ? 1 : Math.min(0.97, gloss), fur, ao ? ao(...p, i) : 1, typeof aux === 'function' ? aux(...p, i) : aux]);
      const [si, sw] = fixed >= 0 ? [[fixed, 0, 0, 0], [1, 0, 0, 0]] : typeof bone === 'function' ? pack(new Map(Object.entries(bone(p, i)).map(([k, v]) => [this.idx[k], v]))) : this.weights(...p); o.si.push(si); o.sw.push(sw);
    }
    this.pieces.push(o); return this;
  }
  // Hair: small folded blades laid along flow(p, n), denser where want(p, n) is high. len(p) mm
  hair({ n, seed = 1, want, flow, len, width = 0.42, lift = 0.45, bright = 1, bend = 0.35, part = 'body', zoneOf = null, tips = 1.35, gap = 0.55, aux = 0 }) {
    const B = this.body, T = B.T, R = rng(seed), cum = []; let sum = 0; const at = (A, t, k, w = 3) => { const [a, b, c] = [T[t], T[t + 1], T[t + 2]]; return i => A[a * w + i] * k[0] + A[b * w + i] * k[1] + A[c * w + i] * k[2]; }, mid = [1 / 3, 1 / 3, 1 / 3];
    for (let t = 0; t < T.length; t += 3) { const p = [0, 1, 2].map(at(B.V, t, mid)), nn = unit([0, 1, 2].map(at(B.N, t, mid))), a = [0, 1, 2].map(i => B.V[T[t] * 3 + i]), b = [0, 1, 2].map(i => B.V[T[t + 1] * 3 + i] - a[i]), c = [0, 1, 2].map(i => B.V[T[t + 2] * 3 + i] - a[i]); sum += Math.max(0, want(p, nn)) * Math.hypot(b[1] * c[2] - b[2] * c[1], b[2] * c[0] - b[0] * c[2], b[0] * c[1] - b[1] * c[0]); cum.push(sum); }
    const o = { part, V: [], N: [], T: [], mix: [], col: [], fx: [], si: [], sw: [] }, placed = []; let tries = 0;
    while (placed.length < n && tries++ < n * 12) {
      const r = R() * sum; let lo = 0, hi = cum.length - 1; while (lo < hi) { const m = lo + hi >> 1; cum[m] < r ? lo = m + 1 : hi = m; } const t = lo * 3; let u = R(), v = R(); if (u + v > 1) { u = 1 - u; v = 1 - v; } const k = [1 - u - v, u, v], p = [0, 1, 2].map(at(B.V, t, k)), nn = unit([0, 1, 2].map(at(B.N, t, k))), L = len(p, nn) * (0.75 + 0.5 * R());
      if (placed.some(q => Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) < L * gap * 0.5)) continue; placed.push(p);
      let f = flow(p, nn); const j = [R() - 0.5, R() - 0.5, R() - 0.5]; f = f.map((x, i) => x + j[i] * 0.55); const dn = f[0] * nn[0] + f[1] * nn[1] + f[2] * nn[2]; f = unit(f.map((x, i) => x - dn * nn[i])); const s = [nn[1] * f[2] - nn[2] * f[1], nn[2] * f[0] - nn[0] * f[2], nn[0] * f[1] - nn[1] * f[0]], w = L * width / 2, up = lift * (0.6 + 0.8 * R());
      const P = (a, b, c) => p.map((x, i) => x + f[i] * a + nn[i] * b + s[i] * c), dir = [Math.cos(up), Math.sin(up)], q = [P(-L * 0.08, -4, -w), P(-L * 0.08, -4, w), P(dir[0] * L * 0.55, dir[1] * L * 0.55 + L * 0.05, 0), P(dir[0] * L * 0.5, dir[1] * L * 0.42, w * 0.75), P(dir[0] * L * 0.5, dir[1] * L * 0.42, -w * 0.75), P(dir[0] * L, dir[1] * L * (1 - bend), 0)];
      const b0 = o.V.length / 3; q.forEach((x, i) => { o.V.push(...x); const side = [-0.35, 0.35, 0, 0.5, -0.5, 0][i], N = unit(nn.map((y, c) => y + s[c] * side + f[c] * 0.12)); o.N.push(...N); });
      // each corner is coloured like the skin beside it, the tip a little lighter
      const ix = [T[t], T[t + 1], T[t + 2]], mixv = (A, c) => [0, 1, 2, 3].map(i => A[ix[0]][i] * c[0] + A[ix[1]][i] * c[1] + A[ix[2]][i] * c[2]), z = zoneOf ? zoneOf(p, nn, R) : mixv(B.mix, k), col = mixv(B.col, k), fx = mixv(B.fx, k), vary = 0.86 + 0.28 * R(), wv = B.si[ix[0]], ww = B.sw[ix[0]];
      const sk = this.weights(...p); void wv; void ww;
      q.forEach((x, i) => { const g = (i < 2 ? 0.72 : i === 5 ? tips : 1.02) * vary * bright; o.mix.push(z); o.col.push([col[0] * g, col[1] * g, col[2] * g, 0]); o.fx.push([0, 1, i < 2 ? fx[2] * 0.75 : Math.min(1, fx[2] * 1.1), aux]); o.si.push(sk[0]); o.sw.push(sk[1]); });
      for (const [a, b, c] of [[0, 2, 4], [0, 1, 2], [1, 3, 2], [4, 2, 5], [2, 3, 5]]) o.T.push(b0 + a, b0 + b, b0 + c);
    }
    this.pieces.push(o); return this;
  }
  save(dir) {
    const parts = new Map(); for (const p of this.pieces) { if (!parts.has(p.part)) parts.set(p.part, []); parts.get(p.part).push(p); }
    const V = [], N = [], mix = [], col = [], fx = [], si = [], sw = [], T = [], P = {};
    for (const [name, l] of parts) { const s = T.length; for (const p of l) { const b = V.length / 3; for (const v of p.V) V.push(v); for (const v of p.N) N.push(v); for (const k of ['mix', 'col', 'fx', 'si', 'sw']) for (const r of p[k]) ({ mix, col, fx, si, sw })[k].push(...r); for (const t of p.T) T.push(b + t); } P[name] = [s, T.length - s]; }
    for (const a of this.gone || []) P[a] ||= [0, 0];      // things earlier versions wore: a page still open may ask for them
    const n = V.length / 3; if (n > 65535) throw new Error('too many vertices'); const q8 = a => Uint8Array.from(a, v => Math.round(clamp(v, 0, 1) * 255)), arr = { pos: Int16Array.from(V, v => Math.round(v * 12)), nor: Int8Array.from(Array.from({ length: n * 4 }, (_, i) => i % 4 === 3 ? 0 : Math.round(clamp(N[(i >> 2) * 3 + i % 4], -1, 1) * 127))), mix: q8(mix), col: q8(col), fx: q8(fx), si: Uint8Array.from(si), sw: q8(sw), idx: Uint16Array.from(T) };
    for (let i = 0; i < n; i++) { let s = 0; for (let k = 0; k < 4; k++) s += arr.sw[i * 4 + k]; arr.sw[i * 4] += 255 - s; }
    let off = 0; const arrays = {}, bufs = []; for (const [k, a] of Object.entries(arr)) { const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength), pad = (4 - b.length % 4) % 4; arrays[k] = [a.constructor.name, off, a.length]; bufs.push(b, Buffer.alloc(pad)); off += b.length + pad; }
    let head = Buffer.from(JSON.stringify({ name: this.name, bones: this.bones.map(b => [b.name, b.parent, b.p.map(v => +(v / 1000).toFixed(4))]), parts: P, marks: this.marks, ...this.meta, arrays })); head = Buffer.concat([head, Buffer.alloc((4 - (head.length + 4) % 4) % 4, 32)]); const len = Buffer.alloc(4); len.writeUInt32LE(head.length);
    const z = zlib.gzipSync(Buffer.concat([len, head, ...bufs]), { level: 9 }); fs.writeFileSync(`${dir}/${this.name}.bin`, z);
    console.log(this.name, 'verts', n, 'tris', T.length / 3, 'kB', (z.length / 1024).toFixed(0), Object.entries(P).map(([k, v]) => `${k}:${v[1] / 3}`).join(' '));
  }
}
function pack(W) { const l = [...W.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4), s = l.reduce((a, b) => a + b[1], 0); while (l.length < 4) l.push([0, 0]); return [l.map(x => x[0]), l.map(x => x[1] / s)]; }
export const M4 = (p, r = [0, 0, 0], s = [1, 1, 1]) => new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(...(typeof s === 'number' ? [s, s, s] : s)));
export const mm = pts => pts.map(p => p.map(v => v / 1000));
// an eyeball: { mix = direction it faces } so the shader can draw a pupil that follows you
export function eyeball(c, name, p, r, bone, { part = 'body', color = '#ff2210', seg = 14, look = [0, 0, 1] } = {}) {
  const g = G.ball(r / 1000, r / 1000, r / 1000, seg), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(...unit(look))), inv = q.clone().invert(), v = new THREE.Vector3(), P = c.z(p);
  c.piece(g, { part, bone, color, m: new THREE.Matrix4().compose(new THREE.Vector3(...p), q, new THREE.Vector3(1, 1, 1)), eye: a => { v.set(a[0] - P[0], a[1] - P[1], a[2] - P[2]).divideScalar(r * c.zk).applyQuaternion(inv); return [v.x, v.y, v.z, p[0] > 0 ? 1 : 0]; } });
  c.mark(name, bone, p, r);
}
