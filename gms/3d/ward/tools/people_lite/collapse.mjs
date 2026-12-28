// Takes corners away one by one, always the one that is missed least. A corner is only ever pulled on to a neighbour, so whatever is left is an old corner with everything it carries:
// weights, picture places, shapes of the face. Error: distance from the old planes in every posture, plus slipping of picture, shading and light (Garland/Heckbert, Hoppe).
class Heap { constructor() { this.a = []; } push(x) { const a = this.a; let i = a.push(x) - 1; while (i) { const p = (i - 1) >> 1; if (a[p][0] <= x[0]) break; a[i] = a[p]; i = p; } a[i] = x; } pop() { const a = this.a, r = a[0], x = a.pop(); if (a.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= a.length) break; if (c + 1 < a.length && a[c + 1][0] < a[c][0]) c++; if (a[c][0] >= x[0]) break; a[i] = a[c]; i = c; } a[i] = x; } return r; } }
// pos: [Float32Array], weight: [number], index, near(t): importance of a triangle, attrs: [{ a, n, scale }], base: which posture joins corners and carries the pictures, same: keys that must agree to be one point
export function reduce({ pos, weight, index, near, attrs, base = 0, targets, extra = null, edge = 1, thin = 0, lock = null, until = 0 }) {
  const nv = pos[0].length / 3, S = pos.length, B = pos[base], pt = new Int32Array(nv), key = new Map(); let np = 0; const of = [];
  for (let i = 0; i < nv; i++) { const k = `${Math.round(B[i * 3] * 5e4)},${Math.round(B[i * 3 + 1] * 5e4)},${Math.round(B[i * 3 + 2] * 5e4)}${extra ? ',' + extra[i] : ''}`; let p = key.get(k); if (p === undefined) { key.set(k, p = np++); of.push([]); } pt[i] = p; of[p].push(i); }
  let nt = 0; const T = [], imp = []; for (let t = 0; t < index.length / 3; t++) { const a = index[t * 3], b = index[t * 3 + 1], c = index[t * 3 + 2], w = near(t); if (w <= 0 || pt[a] === pt[b] || pt[b] === pt[c] || pt[a] === pt[c]) continue; T.push([a, b, c]); imp.push(w); nt++; }
  const K = attrs.reduce((s, a) => s + a.n, 0), A = new Float64Array(nv * K); { let o = 0; for (const a of attrs) { for (let i = 0; i < nv; i++) for (let j = 0; j < a.n; j++) A[i * K + o + j] = a.a[i * a.n + j] * a.scale; o += a.n; } }
  const Q = new Float64Array(np * S * 10), AQ = new Float64Array(nv * 10), AB = new Float64Array(nv * K * 4), AW = new Float64Array(nv), tris = Array.from({ length: np }, () => new Set());
  const nrm = (P, a, b, c) => { const ux = P[b * 3] - P[a * 3], uy = P[b * 3 + 1] - P[a * 3 + 1], uz = P[b * 3 + 2] - P[a * 3 + 2], vx = P[c * 3] - P[a * 3], vy = P[c * 3 + 1] - P[a * 3 + 1], vz = P[c * 3 + 2] - P[a * 3 + 2]; return [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]; };
  const plane = (arr, o, x, y, z, d, w) => { arr[o] += w * x * x; arr[o + 1] += w * x * y; arr[o + 2] += w * x * z; arr[o + 3] += w * x * d; arr[o + 4] += w * y * y; arr[o + 5] += w * y * z; arr[o + 6] += w * y * d; arr[o + 7] += w * z * z; arr[o + 8] += w * z * d; arr[o + 9] += w * d * d; };
  const at = (q, o, x, y, z) => q[o] * x * x + 2 * q[o + 1] * x * y + 2 * q[o + 2] * x * z + 2 * q[o + 3] * x + q[o + 4] * y * y + 2 * q[o + 5] * y * z + 2 * q[o + 6] * y + q[o + 7] * z * z + 2 * q[o + 8] * z + q[o + 9];
  const edges = new Map(); for (let t = 0; t < nt; t++) for (let j = 0; j < 3; j++) { const a = pt[T[t][j]], b = pt[T[t][(j + 1) % 3]], k = a < b ? a * np + b : b * np + a; (edges.get(k) || edges.set(k, []).get(k)).push([t, j]); }
  for (let t = 0; t < nt; t++) {
    const V = T[t]; V.forEach(v => tris[pt[v]].add(t));
    for (let s = 0; s < S; s++) { const P = pos[s], n = nrm(P, ...V), l = Math.hypot(...n); if (l < 1e-12) continue; const x = n[0] / l, y = n[1] / l, z = n[2] / l, d = -(x * P[V[0] * 3] + y * P[V[0] * 3 + 1] + z * P[V[0] * 3 + 2]), w = l / 2 * imp[t] * weight[s] / 3; for (const v of V) plane(Q, (pt[v] * S + s) * 10, x, y, z, d, w); }
    // the pictures as slopes over the triangle
    const P = B, n = nrm(P, ...V), l2 = n[0] ** 2 + n[1] ** 2 + n[2] ** 2; if (l2 < 1e-20) continue; const w = Math.sqrt(l2) / 2 * imp[t] / 3, p0 = V[0] * 3, e1 = [0, 1, 2].map(j => P[V[1] * 3 + j] - P[p0 + j]), e2 = [0, 1, 2].map(j => P[V[2] * 3 + j] - P[p0 + j]), c1 = [e2[1] * n[2] - e2[2] * n[1], e2[2] * n[0] - e2[0] * n[2], e2[0] * n[1] - e2[1] * n[0]], c2 = [n[1] * e1[2] - n[2] * e1[1], n[2] * e1[0] - n[0] * e1[2], n[0] * e1[1] - n[1] * e1[0]];
    for (let k = 0; k < K; k++) { const s0 = A[V[0] * K + k], d1 = A[V[1] * K + k] - s0, d2 = A[V[2] * K + k] - s0, g = [0, 1, 2].map(j => (d1 * c1[j] + d2 * c2[j]) / l2), d = s0 - g[0] * P[p0] - g[1] * P[p0 + 1] - g[2] * P[p0 + 2]; for (const v of V) { plane(AQ, v * 10, g[0], g[1], g[2], d, w); const o = (v * K + k) * 4; AB[o] += w * g[0]; AB[o + 1] += w * g[1]; AB[o + 2] += w * g[2]; AB[o + 3] += w * d; } } for (const v of V) AW[v] += w;
  }
  const rim = new Set(); for (const l of edges.values()) if (l.length === 1) { const [t, j] = l[0], a = T[t][j], b = T[t][(j + 1) % 3]; rim.add(pt[a]); rim.add(pt[b]);
    for (let s = 0; s < S; s++) { const P = pos[s], n = nrm(P, ...T[t]), e = [0, 1, 2].map(i => P[b * 3 + i] - P[a * 3 + i]), m = [e[1] * n[2] - e[2] * n[1], e[2] * n[0] - e[0] * n[2], e[0] * n[1] - e[1] * n[0]], l = Math.hypot(...m) || 1, x = m[0] / l, y = m[1] / l, z = m[2] / l, L = e[0] ** 2 + e[1] ** 2 + e[2] ** 2; for (const v of [a, b]) plane(Q, (pt[v] * S + s) * 10, x, y, z, -(x * P[a * 3] + y * P[a * 3 + 1] + z * P[a * 3 + 2]), L * imp[t] * weight[s] * edge); } }
  const dead = new Uint8Array(np), stamp = new Int32Array(np), gone = new Uint8Array(nt), H = new Heap(); let live = nt;
  // cost of pulling a on to b, or null: every corner of a needs a partner at b that it is joined to
  function look(a, b) {
    const map = new Map(); let shared = 0; for (const t of tris[a]) { const V = T[t], i = V.findIndex(v => pt[v] === a), k = V.findIndex(v => pt[v] === b); if (k >= 0) { shared++; const h = map.get(V[i]); if (h !== undefined && h !== V[k]) return null; map.set(V[i], V[k]); } }
    if (!shared) return null; if (rim.has(a) && (!rim.has(b) || shared > 1)) return null;
    for (const t of tris[a]) if (!map.has(T[t].find(v => pt[v] === a))) return null;
    const ring = p => { const s = new Set(); for (const t of tris[p]) for (const v of T[t]) if (pt[v] !== p) s.add(pt[v]); return s; }, ra = ring(a), rb = ring(b); let c = 0; for (const x of ra) if (rb.has(x)) c++; if (c !== shared) return null;
    let e = 0; const v0 = of[b][0]; for (let s = 0; s < S; s++) { const P = pos[s], x = P[v0 * 3], y = P[v0 * 3 + 1], z = P[v0 * 3 + 2]; e += Math.max(0, at(Q, (a * S + s) * 10, x, y, z)); }
    let long = 0; for (const t of tris[a]) { const V = T[t]; if (V.some(v => pt[v] === b)) continue; const W = V.map(v => map.get(v) ?? v); for (let s = 0; s < S; s++) { const n = nrm(pos[s], ...V), m = nrm(pos[s], ...W), ln = Math.hypot(...n), lm = Math.hypot(...m), d = n[0] * m[0] + n[1] * m[1] + n[2] * m[2]; if (s === base ? d < 0.35 * ln * lm || lm < 1e-9 : d < -0.1 * ln * lm) return null; if (s === base && thin) { let L = 0; for (let j = 0; j < 3; j++) { const p = W[j] * 3, q = W[(j + 1) % 3] * 3; L = Math.max(L, (B[p] - B[q]) ** 2 + (B[p + 1] - B[q + 1]) ** 2 + (B[p + 2] - B[q + 2]) ** 2); } long += Math.max(0, L - 6 * lm) * lm * imp[t]; } } }
    e += long * thin; const p = v0 * 3; for (const [v, w] of map) { let f = at(AQ, v * 10, B[p], B[p + 1], B[p + 2]); for (let k = 0; k < K; k++) { const s = A[w * K + k], o = (v * K + k) * 4; f += AW[v] * s * s - 2 * s * (AB[o] * B[p] + AB[o + 1] * B[p + 1] + AB[o + 2] * B[p + 2] + AB[o + 3]); } e += Math.max(0, f); }
    return { e, map };
  }
  const held = new Set(); if (lock) for (const v of lock) held.add(pt[v]);      // corners that stay down to `until` triangles
  const offer = a => { if (dead[a] || held.has(a)) return; let best = null, to = -1; const s = new Set(); for (const t of tris[a]) for (const v of T[t]) if (pt[v] !== a) s.add(pt[v]); for (const b of s) { const r = look(a, b); if (r && (!best || r.e < best.e)) { best = r; to = b; } } stamp[a]++; if (best) H.push([best.e, a, to, stamp[a]]); };
  for (let p = 0; p < np; p++) if (tris[p].size) offer(p);
  const out = [], snap = () => { const l = []; for (let t = 0; t < nt; t++) if (!gone[t]) l.push(...T[t]); return Uint32Array.from(l); }; targets = [...targets].sort((a, b) => b - a); let err = 0;
  while (targets.length) {
    while (targets.length && live <= targets[0]) { out.push({ tris: live, index: snap(), err }); targets.shift(); } if (!targets.length) break; if (held.size && live <= until) { const l = [...held]; held.clear(); for (const p of l) if (tris[p].size) offer(p); }
    if (!H.a.length) { out.push({ tris: live, index: snap(), err, stuck: true }); break; } const [e, a, b, s] = H.pop(); if (dead[a] || stamp[a] !== s) continue; const r = look(a, b); if (!r) { offer(a); continue; } err = Math.max(err, e);
    for (const t of [...tris[a]]) { const V = T[t]; if (V.some(v => pt[v] === b)) { gone[t] = 1; live--; for (const v of V) tris[pt[v]].delete(t); continue; } T[t] = V.map(v => r.map.get(v) ?? v); tris[a].delete(t); tris[b].add(t); }
    for (let s = 0; s < S * 10; s++) Q[b * S * 10 + s] += Q[a * S * 10 + s];
    for (const [v, w] of r.map) { for (let j = 0; j < 10; j++) AQ[w * 10 + j] += AQ[v * 10 + j]; for (let j = 0; j < K * 4; j++) AB[w * K * 4 + j] += AB[v * K * 4 + j]; AW[w] += AW[v]; }
    dead[a] = 1; const ring = new Set([b]); for (const t of tris[b]) for (const v of T[t]) ring.add(pt[v]); for (const p of ring) offer(p);
  }
  return out;
}
