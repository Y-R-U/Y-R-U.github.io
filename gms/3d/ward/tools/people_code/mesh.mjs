// Mesh extraction (surface nets) and adaptive isotropic remeshing against an implicit field.
export function grad(f, x, y, z, h, o) {
  const a = f(x + h, y - h, z - h), b = f(x - h, y - h, z + h), c = f(x - h, y + h, z - h), d = f(x + h, y + h, z + h);
  o[0] = (a - b - c + d) / (4 * h); o[1] = (-a - b + c + d) / (4 * h); o[2] = (-a + b - c + d) / (4 * h); return o;
}
const G = [0, 0, 0];
export function project(f, V, i, h = 0.4, it = 3, max = 4) {
  let x = V[i], y = V[i + 1], z = V[i + 2];
  for (let n = 0; n < it; n++) {
    const d = f(x, y, z); if (Math.abs(d) < 0.01) break;
    grad(f, x, y, z, h, G); const l = G[0] * G[0] + G[1] * G[1] + G[2] * G[2]; if (l < 1e-6) break;
    let s = d / Math.max(l, 0.25); const m = Math.abs(s) * Math.sqrt(l); if (m > max) s *= max / m;
    x -= G[0] * s; y -= G[1] * s; z -= G[2] * s;
  }
  V[i] = x; V[i + 1] = y; V[i + 2] = z;
}
export function surfaceNets(f, lo, hi, h) {
  const nx = Math.ceil((hi[0] - lo[0]) / h) + 1, ny = Math.ceil((hi[1] - lo[1]) / h) + 1, nz = Math.ceil((hi[2] - lo[2]) / h) + 1;
  const F = new Float32Array(nx * ny * nz).fill(NaN), B = 8, id = (i, j, k) => i + nx * (j + ny * k), rad = B * h * 0.87 * 1.9 + 2;
  for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) {
    const d = f(lo[0] + (i + B / 2) * h, lo[1] + (j + B / 2) * h, lo[2] + (k + B / 2) * h); if (Math.abs(d) > rad) continue;
    for (let c = k; c <= Math.min(k + B, nz - 1); c++) for (let b = j; b <= Math.min(j + B, ny - 1); b++) for (let a = i; a <= Math.min(i + B, nx - 1); a++) {
      const n = id(a, b, c); if (F[n] !== F[n]) F[n] = f(lo[0] + a * h, lo[1] + b * h, lo[2] + c * h);
    }
  }
  const V = [], T = [], cell = new Int32Array(nx * ny * nz).fill(-1);
  const C = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]], E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], v = new Float32Array(8);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let neg = 0, bad = false; for (let q = 0; q < 8; q++) { v[q] = F[id(i + C[q][0], j + C[q][1], k + C[q][2])]; if (v[q] !== v[q]) { bad = true; break; } if (v[q] < 0) neg++; }
    if (bad || !neg || neg === 8) continue;
    let x = 0, y = 0, z = 0, n = 0;
    for (const [a, b] of E) if (v[a] < 0 !== v[b] < 0) { const t = v[a] / (v[a] - v[b]), A = C[a], D = C[b]; x += A[0] + (D[0] - A[0]) * t; y += A[1] + (D[1] - A[1]) * t; z += A[2] + (D[2] - A[2]) * t; n++; }
    cell[id(i, j, k)] = V.length / 3; V.push(lo[0] + (i + x / n) * h, lo[1] + (j + y / n) * h, lo[2] + (k + z / n) * h);
  }
  const quad = (a, b, c, d, fl) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (fl) T.push(a, c, b, a, d, c); else T.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const a = F[id(i, j, k)]; if (a !== a) continue;
    const X = F[id(i + 1, j, k)], Y = F[id(i, j + 1, k)], Z = F[id(i, j, k + 1)];
    if (X === X && a < 0 !== X < 0) quad(cell[id(i, j - 1, k - 1)], cell[id(i, j, k - 1)], cell[id(i, j, k)], cell[id(i, j - 1, k)], a > 0);
    if (Y === Y && a < 0 !== Y < 0) quad(cell[id(i - 1, j, k - 1)], cell[id(i - 1, j, k)], cell[id(i, j, k)], cell[id(i, j, k - 1)], a > 0);
    if (Z === Z && a < 0 !== Z < 0) quad(cell[id(i - 1, j - 1, k)], cell[id(i, j - 1, k)], cell[id(i, j, k)], cell[id(i - 1, j, k)], a > 0);
  }
  return biggest({ V, T });
}
export function compact({ V, T }) {
  const m = new Int32Array(V.length / 3).fill(-1), v = [], t = [];
  for (const i of T) { if (m[i] < 0) { m[i] = v.length / 3; v.push(V[i * 3], V[i * 3 + 1], V[i * 3 + 2]); } t.push(m[i]); }
  return { V: v, T: t, map: m };
}
export function biggest(M, min = 0.12) {       // drop stray islands
  const n = M.V.length / 3, p = new Int32Array(n).map((_, i) => i), find = a => { while (p[a] !== a) a = p[a] = p[p[a]]; return a; }, T = M.T;
  for (let i = 0; i < T.length; i += 3) { const a = find(T[i]); p[find(T[i + 1])] = a; p[find(T[i + 2])] = find(T[i]); }
  const c = new Map(); for (let i = 0; i < T.length; i += 3) { const r = find(T[i]); c.set(r, (c.get(r) || 0) + 1); }
  const max = Math.max(...c.values()), out = []; for (let i = 0; i < T.length; i += 3) if (c.get(find(T[i])) >= max * min) out.push(T[i], T[i + 1], T[i + 2]);
  return compact({ V: M.V, T: out });
}
const key = (a, b) => a < b ? a * 2097152 + b : b * 2097152 + a;
function triN(V, a, b, c, o) {
  const ax = V[a * 3], ay = V[a * 3 + 1], az = V[a * 3 + 2], ux = V[b * 3] - ax, uy = V[b * 3 + 1] - ay, uz = V[b * 3 + 2] - az, vx = V[c * 3] - ax, vy = V[c * 3 + 1] - ay, vz = V[c * 3 + 2] - az;
  o[0] = uy * vz - uz * vy; o[1] = uz * vx - ux * vz; o[2] = ux * vy - uy * vx; return o;
}
const len = (V, a, b) => Math.hypot(V[a * 3] - V[b * 3], V[a * 3 + 1] - V[b * 3 + 1], V[a * 3 + 2] - V[b * 3 + 2]);
function v2t(n, T) { const s = new Int32Array(n + 1); for (const i of T) s[i + 1]++; for (let i = 0; i < n; i++) s[i + 1] += s[i]; const o = s.slice(), l = new Int32Array(T.length); for (let i = 0; i < T.length; i++) l[o[T[i]]++] = i / 3 | 0; return { s, l }; }

export function remesh(M, f, size, iters = 14, opt = {}) {
  let { V, T } = M; const proj = i => project(f, V, i * 3, opt.h || 0.4, 2, 3), n1 = [0, 0, 0], n2 = [0, 0, 0];
  let S = null; const sz = i => size(V[i * 3], V[i * 3 + 1], V[i * 3 + 2]);
  const sizes = () => { S = new Float32Array(V.length / 3 + 0); for (let i = 0; i < S.length; i++) S[i] = sz(i); S = Array.from(S); };
  for (let it = 0; it < iters; it++) {
    sizes();
    // split
    for (let rep = 0; rep < 2; rep++) {
      const E = new Map(); for (let t = 0; t < T.length; t += 3) for (let e = 0; e < 3; e++) { const a = T[t + e], b = T[t + (e + 1) % 3], k = key(a, b); if (!E.has(k)) E.set(k, [a, b, t, -1]); else E.get(k)[3] = t; }
      const L = []; for (const e of E.values()) { const l = len(V, e[0], e[1]), s = Math.min(S[e[0]], S[e[1]]); if (l > 1.35 * s) L.push([l / s, e]); }
      if (!L.length) break; L.sort((a, b) => b[0] - a[0]); const used = new Uint8Array(T.length / 3);
      for (const [, [a, b, t0, t1]] of L) {
        if (used[t0 / 3] || t1 >= 0 && used[t1 / 3]) continue;
        const m = V.length / 3; V.push((V[a * 3] + V[b * 3]) / 2, (V[a * 3 + 1] + V[b * 3 + 1]) / 2, (V[a * 3 + 2] + V[b * 3 + 2]) / 2); proj(m); S.push(sz(m));
        for (const t of [t0, t1]) { if (t < 0) continue; used[t / 3] = 1; const i = [0, 1, 2].find(e => T[t + e] !== a && T[t + e] !== b), c = T[t + i], p = T[t + (i + 1) % 3], q = T[t + (i + 2) % 3]; T[t] = c; T[t + 1] = p; T[t + 2] = m; T.push(c, m, q); }
      }
    }
    // collapse
    for (let rep = 0; rep < 3; rep++) {
      const n = V.length / 3, A = v2t(n, T), seen = new Set(), L = [];
      for (let t = 0; t < T.length; t += 3) for (let e = 0; e < 3; e++) { const a = T[t + e], b = T[t + (e + 1) % 3], k = key(a, b); if (seen.has(k)) continue; seen.add(k); const l = len(V, a, b), s = Math.max(S[a], S[b]); if (l < 0.78 * s) L.push([l / s, a, b]); }
      if (!L.length) break; L.sort((a, b) => a[0] - b[0]); const lock = new Uint8Array(n), dead = new Uint8Array(T.length / 3); let cnt = 0;
      const ring = v => { const r = new Set(); for (let i = A.s[v]; i < A.s[v + 1]; i++) for (let e = 0; e < 3; e++) { const u = T[A.l[i] * 3 + e]; if (u !== v) r.add(u); } return r; };
      for (const [, a, b] of L) {
        if (lock[a] || lock[b]) continue; const ra = ring(a), rb = ring(b); let common = 0; for (const u of ra) if (rb.has(u)) common++; if (common !== 2) continue;
        const wa = S[a] < S[b] * 0.8 ? 1 : S[b] < S[a] * 0.8 ? 0 : 0.5, sv = [V[a * 3], V[a * 3 + 1], V[a * 3 + 2]], sb = [V[b * 3], V[b * 3 + 1], V[b * 3 + 2]];
        const p = sv.map((c, i) => c * wa + sb[i] * (1 - wa)); let ok = true;
        const N0 = []; for (const v of [a, b]) for (let i = A.s[v]; i < A.s[v + 1]; i++) { const t = A.l[i] * 3, q = [T[t], T[t + 1], T[t + 2]]; if (q.includes(a) && q.includes(b)) continue; triN(V, ...q, n1); N0.push([q, n1.slice()]); }
        for (let i = 0; i < 3; i++) V[a * 3 + i] = p[i]; proj(a); for (let i = 0; i < 3; i++) V[b * 3 + i] = V[a * 3 + i];
        const sa = sz(a);
        for (const [q, n0] of N0) { triN(V, ...q, n2); const d = n0[0] * n2[0] + n0[1] * n2[1] + n0[2] * n2[2]; if (d < 0.5 * Math.hypot(...n0) * Math.hypot(...n2)) { ok = false; break; } }
        if (ok) for (const r of [ra, rb]) for (const u of r) if (u !== a && u !== b && len(V, a, u) > 1.45 * Math.max(sa, S[u])) { ok = false; break; }
        if (!ok) { for (let i = 0; i < 3; i++) { V[a * 3 + i] = sv[i]; V[b * 3 + i] = sb[i]; } continue; }
        S[a] = sa; cnt++; for (const r of [ra, rb]) for (const u of r) lock[u] = 1; lock[a] = lock[b] = 1;
        for (let i = A.s[b]; i < A.s[b + 1]; i++) { const t = A.l[i] * 3; for (let e = 0; e < 3; e++) if (T[t + e] === b) T[t + e] = a; if (T[t] === T[t + 1] || T[t + 1] === T[t + 2] || T[t] === T[t + 2]) dead[t / 3] = 1; }
      }
      const nt = []; for (let t = 0; t < T.length; t += 3) if (!dead[t / 3]) nt.push(T[t], T[t + 1], T[t + 2]); T = nt;
      const c = compact({ V, T }), s2 = new Array(c.V.length / 3); c.map.forEach((m, i) => { if (m >= 0) s2[m] = S[i]; }); V = c.V; T = c.T; S = s2;
      if (cnt < 5) break;
    }
    // flip
    {
      const n = V.length / 3, val = new Int32Array(n); const E = new Map();
      for (let t = 0; t < T.length; t += 3) for (let e = 0; e < 3; e++) { const a = T[t + e], b = T[t + (e + 1) % 3], k = key(a, b); val[a]++; if (!E.has(k)) E.set(k, [a, b, t, -1]); else E.get(k)[3] = t; }
      const used = new Uint8Array(T.length / 3);
      for (const [, [a, b, t0, t1]] of E) {
        if (t1 < 0 || used[t0 / 3] || used[t1 / 3]) continue; const o = t => { for (let e = 0; e < 3; e++) if (T[t + e] !== a && T[t + e] !== b) return T[t + e]; }, c = o(t0), d = o(t1); if (c === d || E.has(key(c, d))) continue;
        const q = (i, x) => (val[i] + x - 6) ** 2, before = q(a, 0) + q(b, 0) + q(c, 0) + q(d, 0), after = q(a, -1) + q(b, -1) + q(c, 1) + q(d, 1); if (after >= before) continue;
        if (len(V, c, d) > 1.5 * Math.max(S[c], S[d])) continue;
        triN(V, T[t0], T[t0 + 1], T[t0 + 2], n1); triN(V, T[t1], T[t1 + 1], T[t1 + 2], n2); const cs = (u, v) => (u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / (Math.hypot(...u) * Math.hypot(...v) + 1e-12);
        if (cs(n1, n2) < 0.86) continue; const s = [n1[0] + n2[0], n1[1] + n2[1], n1[2] + n2[2]];
        let i = 0; while (T[t0 + i] !== c) i++; const p = T[t0 + (i + 1) % 3], r = T[t0 + (i + 2) % 3];     // c,p,r and d,r,p
        const x = triN(V, c, p, d, [0, 0, 0]), y = triN(V, c, d, r, [0, 0, 0]); if (cs(x, s) < 0.8 || cs(y, s) < 0.8) continue;
        T[t0] = c; T[t0 + 1] = p; T[t0 + 2] = d; T[t1] = c; T[t1 + 1] = d; T[t1 + 2] = r; used[t0 / 3] = used[t1 / 3] = 1; val[a]--; val[b]--; val[c]++; val[d]++; E.delete(key(a, b)); E.set(key(c, d), [c, d, t0, t1]);
      }
    }
    // tangential smoothing
    {
      const n = V.length / 3, acc = new Float64Array(n * 4), N = new Float64Array(n * 3);
      for (let t = 0; t < T.length; t += 3) { const [a, b, c] = [T[t], T[t + 1], T[t + 2]]; triN(V, a, b, c, n1); const ar = Math.hypot(...n1) / 2, sm = (S[a] + S[b] + S[c]) / 3, w = ar / (sm * sm); for (const v of [a, b, c]) { for (let i = 0; i < 3; i++) { acc[v * 4 + i] += w * (V[a * 3 + i] + V[b * 3 + i] + V[c * 3 + i]) / 3; N[v * 3 + i] += n1[i]; } acc[v * 4 + 3] += w; } }
      const O = V.slice();
      for (let v = 0; v < n; v++) { const w = acc[v * 4 + 3]; if (!w) continue; const l = Math.hypot(N[v * 3], N[v * 3 + 1], N[v * 3 + 2]) || 1; let dx = acc[v * 4] / w - O[v * 3], dy = acc[v * 4 + 1] / w - O[v * 3 + 1], dz = acc[v * 4 + 2] / w - O[v * 3 + 2]; const d = (dx * N[v * 3] + dy * N[v * 3 + 1] + dz * N[v * 3 + 2]) / (l * l); V[v * 3] += 0.6 * (dx - d * N[v * 3]); V[v * 3 + 1] += 0.6 * (dy - d * N[v * 3 + 1]); V[v * 3 + 2] += 0.6 * (dz - d * N[v * 3 + 2]); proj(v); }
    }
  }
  // iron out triangles that ended up facing the wrong way
  for (let r = 0; r < 12; r++) {
    const n = V.length / 3, bad = new Set(), g = [0, 0, 0]; for (let t = 0; t < T.length; t += 3) { const q = [T[t], T[t + 1], T[t + 2]], N = triN(V, ...q, n1).slice(), c = [0, 1, 2].map(k => (V[q[0] * 3 + k] + V[q[1] * 3 + k] + V[q[2] * 3 + k]) / 3); grad(f, ...c, 1, g); if ((N[0] * g[0] + N[1] * g[1] + N[2] * g[2]) < 0.15 * Math.hypot(...N) * Math.hypot(...g)) q.forEach(v => bad.add(v)); }
    if (!bad.size) break; const nb = Array.from({ length: n }, () => null); for (const v of bad) nb[v] = new Set(); for (let t = 0; t < T.length; t += 3) for (let e = 0; e < 3; e++) { const v = T[t + e]; if (nb[v]) { nb[v].add(T[t + (e + 1) % 3]); nb[v].add(T[t + (e + 2) % 3]); } }
    for (let k = 0; k < 4; k++) for (const v of bad) { const s = [0, 0, 0]; for (const u of nb[v]) for (let c = 0; c < 3; c++) s[c] += V[u * 3 + c] / nb[v].size; for (let c = 0; c < 3; c++) V[v * 3 + c] = s[c]; proj(v); }
  }
  return compact({ V, T });
}
// Remove the side where h(p) > 0, cutting triangles exactly on h = 0. Vertices close to the cut are snapped to it.
export function clip(M, h, f, snap = 0.3, both = false) {
  const V = M.V.slice(), T = M.T, n = V.length / 3, H = new Float64Array(n), g = [0, 0, 0], near = new Float64Array(n).fill(1e9);
  for (let i = 0; i < n; i++) H[i] = h(V[i * 3], V[i * 3 + 1], V[i * 3 + 2]);
  for (let t = 0; t < T.length; t += 3) for (let e = 0; e < 3; e++) { const a = T[t + e], b = T[t + (e + 1) % 3], l = len(V, a, b); near[a] = Math.min(near[a], l); near[b] = Math.min(near[b], l); }
  for (let i = 0; i < n; i++) { grad(h, V[i * 3], V[i * 3 + 1], V[i * 3 + 2], 0.3, g); const l2 = g[0] ** 2 + g[1] ** 2 + g[2] ** 2; if (l2 > 1e-6 && Math.abs(H[i]) / Math.sqrt(l2) < snap * near[i]) { const o = [V[i * 3], V[i * 3 + 1], V[i * 3 + 2]]; for (let r = 0; r < 3; r++) { const d = h(V[i * 3], V[i * 3 + 1], V[i * 3 + 2]); grad(h, V[i * 3], V[i * 3 + 1], V[i * 3 + 2], 0.3, g); const q = g[0] ** 2 + g[1] ** 2 + g[2] ** 2 || 1; for (let k = 0; k < 3; k++) V[i * 3 + k] -= g[k] * d / q; if (f) project(f, V, i * 3, 0.4, 1, 2); } if (Math.hypot(V[i * 3] - o[0], V[i * 3 + 1] - o[1], V[i * 3 + 2] - o[2]) > near[i] * 0.8) { V[i * 3] = o[0]; V[i * 3 + 1] = o[1]; V[i * 3 + 2] = o[2]; } else H[i] = 0; } }
  const E = new Map(), out = [], far = [], cut = (a, b) => { const k = key(a, b); if (E.has(k)) return E.get(k); const t = H[a] / (H[a] - H[b]), m = V.length / 3; for (let i = 0; i < 3; i++) V.push(V[a * 3 + i] + (V[b * 3 + i] - V[a * 3 + i]) * t); E.set(k, m);
    if (f) { const o = [V[m * 3], V[m * 3 + 1], V[m * 3 + 2]], L = Math.min(len(V, a, b), 12) * 0.35; for (let r = 0; r < 4; r++) { const d = h(V[m * 3], V[m * 3 + 1], V[m * 3 + 2]); grad(h, V[m * 3], V[m * 3 + 1], V[m * 3 + 2], 0.3, g); const q = g[0] ** 2 + g[1] ** 2 + g[2] ** 2; if (q < 1e-4) break; const s = Math.max(-L, Math.min(L, d / Math.sqrt(q))) / Math.sqrt(q); for (let i = 0; i < 3; i++) V[m * 3 + i] -= g[i] * s; project(f, V, m * 3, 0.4, 1, 2); } if (Math.hypot(V[m * 3] - o[0], V[m * 3 + 1] - o[1], V[m * 3 + 2] - o[2]) > L * 1.5) for (let i = 0; i < 3; i++) V[m * 3 + i] = o[i]; }
    return m; };
  for (let t = 0; t < T.length; t += 3) {
    const q = [T[t], T[t + 1], T[t + 2]], s = q.map(i => Math.sign(H[i])); if (s.every(x => x <= 0)) { if (s.some(x => x < 0)) out.push(...q); continue; } if (s.every(x => x >= 0)) { if (both) far.push(...q); continue; }
    const poly = []; for (let e = 0; e < 3; e++) { const a = q[e], b = q[(e + 1) % 3]; if (H[a] <= 0) poly.push(a); if (H[a] * H[b] < 0) poly.push(cut(a, b)); }
    for (let i = 1; i + 1 < poly.length; i++) out.push(poly[0], poly[i], poly[i + 1]);
    if (both) { const po = []; for (let e = 0; e < 3; e++) { const a = q[e], b = q[(e + 1) % 3]; if (H[a] >= 0) po.push(a); if (H[a] * H[b] < 0) po.push(cut(a, b)); } for (let i = 1; i + 1 < po.length; i++) far.push(po[0], po[i], po[i + 1]); }
  }
  if (both) { const on = new Set(E.values()); for (let i = 0; i < n; i++) if (H[i] === 0) on.add(i); return { V, T: [...out, ...far], on }; }       // same mesh with an edge loop along h = 0
  return compact({ V, T: out });
}
export function boundary(T) {        // loops of vertex indices, in triangle winding order
  const E = new Map(); for (let t = 0; t < T.length; t += 3) for (let e = 0; e < 3; e++) E.set(T[t + e] + '_' + T[t + (e + 1) % 3], [T[t + e], T[t + (e + 1) % 3]]);
  const nx = new Map(); for (const [a, b] of E.values()) if (!E.has(b + '_' + a)) nx.set(a, b);
  const loops = []; while (nx.size) { const s = nx.keys().next().value, l = [s]; let c = nx.get(s); nx.delete(s); while (c !== undefined && c !== s) { l.push(c); const n = nx.get(c); nx.delete(c); c = n; } loops.push(l); } return loops;
}
export function fieldNormals(f, V, h = 0.5) { const N = new Float32Array(V.length), g = [0, 0, 0]; for (let i = 0; i < V.length; i += 3) { const s = typeof h === 'function' ? h(V[i], V[i + 1], V[i + 2]) : h; grad(f, V[i], V[i + 1], V[i + 2], s, g); const l = Math.hypot(...g) || 1; N[i] = g[0] / l; N[i + 1] = g[1] / l; N[i + 2] = g[2] / l; } return N; }
export function fieldAO(f, V, N, scale = 1) { const A = new Float32Array(V.length / 3); for (let i = 0; i < A.length; i++) { let o = 0, w = 1; for (const d of [1.5, 4, 9, 18, 32]) { const s = d * scale, v = f(V[i * 3] + N[i * 3] * s, V[i * 3 + 1] + N[i * 3 + 1] * s, V[i * 3 + 2] + N[i * 3 + 2] * s); o += w * Math.max(0, (s - v) / s); w *= 0.75; } A[i] = Math.max(0, 1 - o / 3.05); } return A; }
