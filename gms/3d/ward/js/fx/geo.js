import * as THREE from 'three';
// Flat- or smooth-shaded body plus an inside-out copy (aHull = 1) that the shader swells into an ink outline: one draw for both.
export function withHull(src, { flat = true, hull = true, extra = [] } = {}) {
  const g = flat && src.index ? src.toNonIndexed() : src, pos = g.attributes.position, n = pos.count;
  if (flat || !g.attributes.normal) g.computeVertexNormals();
  const nor = g.attributes.normal, sum = new Map(), key = i => `${Math.round(pos.getX(i) * 1e4)},${Math.round(pos.getY(i) * 1e4)},${Math.round(pos.getZ(i) * 1e4)}`;
  const m = hull ? 2 : 1, P = new Float32Array(n * 3 * m), N = new Float32Array(n * 3 * m), H = new Float32Array(n * m), I = [];
  P.set(pos.array.subarray(0, n * 3)); N.set(nor.array.subarray(0, n * 3));
  const idx = g.index ? g.index.array : null, count = idx ? idx.length : n;
  for (let i = 0; i < count; i++) I.push(idx ? idx[i] : i);
  if (hull) {
    for (let i = 0; i < n; i++) { const k = key(i), s = sum.get(k) || sum.set(k, [0, 0, 0]).get(k); s[0] += nor.getX(i); s[1] += nor.getY(i); s[2] += nor.getZ(i); }
    P.set(pos.array.subarray(0, n * 3), n * 3);
    for (let i = 0; i < n; i++) { const s = sum.get(key(i)), l = Math.hypot(...s) || 1; for (let a = 0; a < 3; a++) N[(n + i) * 3 + a] = s[a] / l; H[n + i] = 1; }
    for (let i = 0; i < count; i += 3) I.push(I[i] + n, I[i + 2] + n, I[i + 1] + n);
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(P, 3)); out.setAttribute('normal', new THREE.BufferAttribute(N, 3)); out.setAttribute('aHull', new THREE.BufferAttribute(H, 1));
  for (const e of extra) { const a = g.attributes[e], A = new Float32Array(n * a.itemSize * m); A.set(a.array.subarray(0, n * a.itemSize)); if (hull) A.set(a.array.subarray(0, n * a.itemSize), n * a.itemSize); out.setAttribute(e, new THREE.BufferAttribute(A, a.itemSize)); }
  out.setIndex(I); return out;
}
export function crystalGeo() {
  const R = [[0, 0.115], [0.12, 0.15], [0.68, 0.125], [1, 0]], S = 6, P = [];
  const at = (r, i) => { const a = (i % S) / S * 6.2832, w = R[r][1] * (1 + 0.16 * Math.sin(i % S * 2.4 + 1)), y = R[r][0] + (r === 2 ? 0.11 * Math.sin((i % S) * 1.9) : 0); return r === 3 ? [0.02, 1, -0.015] : [Math.cos(a) * w, y, Math.sin(a) * w]; };
  for (let r = 0; r < 3; r++) for (let i = 0; i < S; i++) { const a = at(r, i), b = at(r, i + 1), c = at(r + 1, i), d = at(r + 1, i + 1); P.push(...a, ...c, ...b); if (r < 2) P.push(...b, ...c, ...d); }
  for (let i = 1; i < S - 1; i++) P.push(...at(0, 0), ...at(0, i), ...at(0, i + 1));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); return withHull(g);
}
export function rockGeo() {
  const g = new THREE.IcosahedronGeometry(0.5, 1), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = 1 + 0.28 * Math.sin(v.x * 9 + 1) * Math.cos(v.y * 8) + 0.16 * Math.sin(v.z * 13); v.multiplyScalar(k); v.y *= 0.8; p.setXYZ(i, v.x, v.y, v.z); }
  return withHull(g);
}
export function blobGeo() { const g = new THREE.SphereGeometry(1, 28, 20); return withHull(g, { flat: false }); }
// Unit tube for the bramble shader: x = angle, y = along, z = radius multiplier; `normal` holds (thorn side, thorn flag, 0)
export function vineGeo(segs = 26, sides = 7, thorns = 15) {
  const P = [], N = [], H = [], I = [], tube = (h) => {
    const o = P.length / 3;
    for (let i = 0; i <= segs; i++) for (let j = 0; j <= sides; j++) { P.push(j / sides * 6.2832, i / segs, 1); N.push(0, 0, 0); H.push(h); }
    for (let i = 0; i < segs; i++) for (let j = 0; j < sides; j++) { const a = o + i * (sides + 1) + j, b = a + 1, c = a + sides + 1, d = c + 1; h ? I.push(a, c, b, b, c, d) : I.push(a, b, c, b, d, c); }
  };
  tube(0); tube(1);
  for (let t = 0; t < thorns; t++) for (const h of [0, 1]) {
    const u = 0.06 + 0.86 * t / thorns, a = t * 2.4, o = P.length / 3, w = 0.42, du = 0.017;
    for (const [da, d, r, sx] of [[-w, 0, 0.8, -1], [w, 0, 0.8, 1], [0, -du, 0.8, 0], [0, du, 0.8, 0], [0, du * 1.1, 3.1, 0]]) { P.push(a + da, u + d, r); N.push(sx, 1, d / du); H.push(h); }
    const f = [[2, 1, 4], [1, 3, 4], [3, 0, 4], [0, 2, 4]]; for (const [x, y, z] of f) h ? I.push(o + x, o + z, o + y) : I.push(o + x, o + y, o + z);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aHull', new THREE.Float32BufferAttribute(H, 1)); g.setIndex(I); return g;
}
