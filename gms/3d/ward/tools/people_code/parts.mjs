// Shared bake steps: UVs, normal maps, morphs, file output.
import fs from 'node:fs'; import zlib from 'node:zlib';
import { project, grad } from './mesh.mjs';
export const DATA = new URL('../../js/people/code/data/', import.meta.url).pathname;
export function meshNormals(V, T) {
  const N = new Float64Array(V.length);
  for (let t = 0; t < T.length; t += 3) {
    const q = [T[t] * 3, T[t + 1] * 3, T[t + 2] * 3], e = (a, b) => [V[b] - V[a], V[b + 1] - V[a + 1], V[b + 2] - V[a + 2]];
    const u = e(q[0], q[1]), v = e(q[0], q[2]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1;
    for (let i = 0; i < 3; i++) { const a = e(q[i], q[(i + 1) % 3]), b = e(q[i], q[(i + 2) % 3]), w = Math.acos(Math.max(-1, Math.min(1, (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / (Math.hypot(...a) * Math.hypot(...b) || 1)))) / l; for (let k = 0; k < 3; k++) N[q[i] + k] += n[k] * w; }
  }
  for (let i = 0; i < N.length; i += 3) { const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1; N[i] /= l; N[i + 1] /= l; N[i + 2] /= l; }
  return N;
}
const area2 = (U, a, b, c) => (U[b * 2] - U[a * 2]) * (U[c * 2 + 1] - U[a * 2 + 1]) - (U[c * 2] - U[a * 2]) * (U[b * 2 + 1] - U[a * 2 + 1]);
// Relax only the neighbourhood of folded triangles until none is flipped.
export function unfold(U, T, n, sign, pinned = () => false, rim = () => true, always = () => false) {
  const nb = Array.from({ length: n }, () => new Set()); for (let t = 0; t < T.length; t += 3) for (let e = 0; e < 3; e++) { nb[T[t + e]].add(T[t + (e + 1) % 3]); nb[T[t + (e + 1) % 3]].add(T[t + e]); }
  const cnt = new Map(); for (let t = 0; t < T.length; t += 3) for (let e = 0; e < 3; e++) { const a = T[t + e], b = T[t + (e + 1) % 3], k = Math.min(a, b) + '_' + Math.max(a, b); cnt.set(k, (cnt.get(k) || 0) + 1); }
  const edge = new Uint8Array(n); for (const [k, c] of cnt) if (c === 1) k.split('_').forEach(i => { if (rim(+i)) edge[i] = 1; });
  if (process.env.DBG) { const h = {}; for (const [k, c] of cnt) if (c !== 2) { h[c] = (h[c] || 0) + 1; } console.log('edges', h); const z = []; for (let v = 0; v < n; v++) if (nb[v].size && nb[v].size < 3) z.push(v); console.log('low valence', z.length, z.slice(0, 9).map(v => [v, ...nb[v]].join('/'))); }
  let bad = 0; const free = new Uint8Array(n);
  const ok = new Uint8Array(n); { let S = new Set(); for (let t = 0; t < T.length; t += 3) if (area2(U, T[t], T[t + 1], T[t + 2]) * sign <= 1e-9) for (let e = 0; e < 3; e++) S.add(T[t + e]); for (let r = 0; r < 4; r++) for (const v of [...S]) for (const u of nb[v]) S.add(u); for (const v of S) ok[v] = 1; }
  for (let round = 0; round < 24; round++) {
    bad = 0; const add = new Set(); for (let t = 0; t < T.length; t += 3) if (area2(U, T[t], T[t + 1], T[t + 2]) * sign <= 1e-9) { bad++; for (let e = 0; e < 3; e++) add.add(T[t + e]); }
    if (!bad) break; for (let g = 0; g < 1 + round / 8; g++) for (const v of [...add]) for (const u of nb[v]) add.add(u);
    for (const v of add) if (!edge[v] && !pinned(v) && (ok[v] || always(v))) free[v] = 1;
    for (let k = 0; k < 220; k++) for (let v = 0; v < n; v++) if (free[v]) { let x = 0, y = 0; for (const u of nb[v]) { x += U[u * 2]; y += U[u * 2 + 1]; } U[v * 2] = x / nb[v].size; U[v * 2 + 1] = y / nb[v].size; }
  }
  return bad;
}
export function raster(U, T, W, H, fn, skip) {
  for (let t = 0; t < T.length; t += 3) {
    if (skip?.(t / 3)) continue; const [a, b, c] = [T[t], T[t + 1], T[t + 2]], X = i => U[i * 2] * W - 0.5, Y = i => U[i * 2 + 1] * H - 0.5, ax = X(a), ay = Y(a), bx = X(b), by = Y(b), cx = X(c), cy = Y(c), d = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay); if (Math.abs(d) < 1e-9) continue;
    for (let y = Math.max(0, Math.floor(Math.min(ay, by, cy))); y <= Math.min(H - 1, Math.ceil(Math.max(ay, by, cy))); y++) for (let x = Math.max(0, Math.floor(Math.min(ax, bx, cx))); x <= Math.min(W - 1, Math.ceil(Math.max(ax, bx, cx))); x++) {
      const v = ((x - ax) * (cy - ay) - (cx - ax) * (y - ay)) / d, w = ((bx - ax) * (y - ay) - (x - ax) * (by - ay)) / d, u = 1 - v - w; if (u >= -0.02 && v >= -0.02 && w >= -0.02) fn(x, y, a, b, c, u, v, w, t / 3);
    }
  }
}
export function dilate(P, F, W, H, ch, n) { for (let k = 0; k < n; k++) { const G = F.slice(); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (F[i]) continue; let c = 0; const s = new Float64Array(ch); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a, Y = y + b; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const j = Y * W + X; if (F[j]) { c++; for (let q = 0; q < ch; q++) s[q] += P[j * ch + q]; } } if (c) { for (let q = 0; q < ch; q++) P[i * ch + q] = s[q] / c; G[i] = 1; } } F.set(G); } }
// Tangent-space normals for three.js' derivative-based tangent frame (getTangentFrame), so no tangents are stored.
export function bakeNormals({ V, T, U, N }, f, W, H, { h = 0.35, skip, gain = 1, reach = 3 } = {}) {
  const P = new Float32Array(W * H * 3), F = new Uint8Array(W * H), g = [0, 0, 0], p = [0, 0, 0];
  raster(U, T, W, H, (x, y, a, b, c, u, v, w) => {
    for (let k = 0; k < 3; k++) p[k] = V[a * 3 + k] * u + V[b * 3 + k] * v + V[c * 3 + k] * w; const o = p.slice(); project(f, p, 0, h, 2, reach); if (Math.hypot(p[0] - o[0], p[1] - o[1], p[2] - o[2]) > reach * 1.6) { p[0] = o[0]; p[1] = o[1]; p[2] = o[2]; }
    grad(f, ...p, h, g); let l = Math.hypot(...g) || 1; const hi = g.map(q => q / l), n = [0, 1, 2].map(k => N[a * 3 + k] * u + N[b * 3 + k] * v + N[c * 3 + k] * w); l = Math.hypot(...n) || 1; for (let k = 0; k < 3; k++) n[k] /= l;
    const q0 = [0, 1, 2].map(k => V[b * 3 + k] - V[a * 3 + k]), q1 = [0, 1, 2].map(k => V[c * 3 + k] - V[a * 3 + k]), s0 = [U[b * 2] - U[a * 2], U[b * 2 + 1] - U[a * 2 + 1]], s1 = [U[c * 2] - U[a * 2], U[c * 2 + 1] - U[a * 2 + 1]];
    const X = (A, B) => [A[1] * B[2] - A[2] * B[1], A[2] * B[0] - A[0] * B[2], A[0] * B[1] - A[1] * B[0]], flat = q => { const d = q[0] * n[0] + q[1] * n[1] + q[2] * n[2]; return q; };
    const r1 = X(flat(q1), n), r0 = X(n, flat(q0)), Tt = [0, 1, 2].map(k => r1[k] * s0[0] + r0[k] * s1[0]), B = [0, 1, 2].map(k => r1[k] * s0[1] + r0[k] * s1[1]), det = Math.max(Tt[0] ** 2 + Tt[1] ** 2 + Tt[2] ** 2, B[0] ** 2 + B[1] ** 2 + B[2] ** 2), sc = 1 / Math.sqrt(det || 1); for (let k = 0; k < 3; k++) { Tt[k] *= sc; B[k] *= sc; }
    const c0 = X(B, n), D = Tt[0] * c0[0] + Tt[1] * c0[1] + Tt[2] * c0[2]; let m = [0, 0, 1];
    if (Math.abs(D) > 1e-5) { const d3 = (A, Q) => A[0] * Q[0] + A[1] * Q[1] + A[2] * Q[2], c1 = X(n, Tt), c2 = X(Tt, B); m = [d3(hi, c0) / D * gain, d3(hi, c1) / D * gain, d3(hi, c2) / D]; }
    m[2] = Math.max(m[2], 0.25); l = Math.hypot(...m); const i = y * W + x; for (let k = 0; k < 3; k++) P[i * 3 + k] = m[k] / l; F[i] = 1;
  }, skip);
  dilate(P, F, W, H, 3, 6);
  const o = Buffer.alloc(W * H * 3); for (let i = 0; i < W * H; i++) for (let k = 0; k < 3; k++) o[i * 3 + k] = Math.round((F[i] ? P[i * 3 + k] : k === 2 ? 1 : 0) * 127.5 + 127.5);
  return o;
}
export function png(file, W, H, rgb) {
  const crcT = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ n >>> 1 : n >>> 1; return n >>> 0; }), crc = b => { let c = ~0; for (const x of b) c = crcT[(c ^ x) & 255] ^ c >>> 8; return ~c >>> 0; };
  const chunk = (t, d) => { const o = Buffer.alloc(12 + d.length); o.writeUInt32BE(d.length, 0); o.write(t, 4); d.copy(o, 8); o.writeUInt32BE(crc(o.subarray(4, 8 + d.length)), 8 + d.length); return o; };
  const raw = Buffer.alloc(H * (W * 3 + 1)), pa = (a, b, c) => { const p = a + b - c, x = Math.abs(p - a), y = Math.abs(p - b), z = Math.abs(p - c); return x <= y && x <= z ? a : y <= z ? b : c; };
  for (let y = 0; y < H; y++) { const r = (H - 1 - y) * W * 3, q = r + W * 3; raw[y * (W * 3 + 1)] = 4; for (let i = 0; i < W * 3; i++) raw[y * (W * 3 + 1) + 1 + i] = rgb[r + i] - pa(i > 2 ? rgb[r + i - 3] : 0, y ? rgb[q + i] : 0, y && i > 2 ? rgb[q + i - 3] : 0); }   // flipped so that v = 0 is the bottom row
  const h = Buffer.alloc(13); h.writeUInt32BE(W, 0); h.writeUInt32BE(H, 4); h[8] = 8; h[9] = 2;
  fs.writeFileSync(DATA + file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', h), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))])); return fs.statSync(DATA + file).size;
}
export function rbf(A, B) {                 // smooth warp taking landmarks A to B
  const n = A.length, m = n + 4, M = Array.from({ length: m }, () => new Float64Array(m + 3)), d = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
  for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) M[i][j] = d(A[i], A[j]); M[i][i] += 0.4; [1, ...A[i]].forEach((v, k) => { M[i][n + k] = M[n + k][i] = v; }); for (let k = 0; k < 3; k++) M[i][m + k] = B[i][k] - A[i][k]; }
  for (let c = 0; c < m; c++) { let p = c; for (let r = c; r < m; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;[M[c], M[p]] = [M[p], M[c]]; for (let r = 0; r < m; r++) if (r !== c) { const f = M[r][c] / M[c][c]; if (f) for (let k = c; k < m + 3; k++) M[r][k] -= f * M[c][k]; } }
  const W = M.map((r, i) => [0, 1, 2].map(k => r[m + k] / r[i]));
  return p => { const o = [0, 1, 2].map(k => p[k] + W[n][k] + W[n + 1][k] * p[0] + W[n + 2][k] * p[1] + W[n + 3][k] * p[2]); for (let i = 0; i < n; i++) { const r = d(p, A[i]); for (let k = 0; k < 3; k++) o[k] += W[i][k] * r; } return o; };
}
export function smoothWeights(W, T, n, k, lambda = 0.5, keep = () => false) {    // W: array of Map-like plain arrays [n][bones]
  const nb = Array.from({ length: n }, () => new Set()); for (let t = 0; t < T.length; t += 3) for (let e = 0; e < 3; e++) { nb[T[t + e]].add(T[t + (e + 1) % 3]); nb[T[t + (e + 1) % 3]].add(T[t + e]); }
  for (let r = 0; r < k; r++) { const O = W.map(w => w.slice()); for (let v = 0; v < n; v++) { if (keep(v) || !nb[v].size) continue; for (let b = 0; b < O[v].length; b++) { let s = 0; for (const u of nb[v]) s += O[u][b]; W[v][b] = O[v][b] * (1 - lambda) + lambda * s / nb[v].size; } } }
}
export function top4(W) { const n = W.length, I = new Uint8Array(n * 4), Q = new Uint8Array(n * 4); W.forEach((w, v) => { const s = w.map((x, b) => [x, b]).sort((a, b) => b[0] - a[0]).slice(0, 4), t = s.reduce((a, x) => a + x[0], 0) || 1; let left = 255; s.forEach(([x, b], i) => { const q = i === 3 ? 0 : Math.round(x / t * 255); I[v * 4 + i] = x > 0 ? b : 0; Q[v * 4 + i] = q; left -= q; }); const e = left; if (e > 0 && s[3][0] > 0) Q[v * 4 + 3] = e; else Q[v * 4] += e; }); return { I, Q }; }
// container: gzip( u32 json length | json | arrays )
export function save(file, meta, arrays) {
  let off = 0; const L = [], A = {}; for (const [k, a] of Object.entries(arrays)) { const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength), pad = (4 - b.length % 4) % 4; A[k] = [a.constructor.name, off, a.length]; L.push(b, Buffer.alloc(pad)); off += b.length + pad; }
  let j = JSON.stringify({ ...meta, arrays: A }); while ((j.length + 4) % 4) j += ' '; if (Buffer.byteLength(j) !== j.length) throw new Error('ascii only'); const h = Buffer.alloc(4); h.writeUInt32LE(j.length, 0);
  const z = zlib.gzipSync(Buffer.concat([h, Buffer.from(j), ...L]), { level: 9 }); fs.writeFileSync(DATA + file, z); return z.length;
}
export const q16 = (V, s) => { const o = new Int16Array(V.length); for (let i = 0; i < o.length; i++) { const v = Math.round(V[i] * s); if (v > 32767 || v < -32768) throw new Error('range'); o[i] = v; } return o; };
export const q8 = (V, s) => { const o = new Int8Array(V.length); for (let i = 0; i < o.length; i++) o[i] = Math.max(-127, Math.min(127, Math.round(V[i] * s))); return o; };

export function mendNormals(f, V, N, n, h) { const g = [0, 0, 0]; for (let i = 0; i < n * 3; i += 3) { grad(f, V[i], V[i + 1], V[i + 2], h, g); const l = Math.hypot(...g) || 1; if ((g[0] * N[i] + g[1] * N[i + 1] + g[2] * N[i + 2]) / l < 0.55) for (let k = 0; k < 3; k++) N[i + k] = g[k] / l; } }
