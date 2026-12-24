// Implicit-surface helpers. Units: millimetres. Negative = inside.
export const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
export const mix = (a, b, t) => a + (b - a) * t;
export const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const smin = (a, b, k) => { const h = k - Math.abs(a - b); return h <= 0 ? (a < b ? a : b) : (a < b ? a : b) - h * h / (4 * k); };
export const smax = (a, b, k) => -smin(-a, -b, k);
export const gs = (d, s) => Math.exp(-(d * d) / (s * s));
export const g3 = (x, y, z, sx, sy, sz) => Math.exp(-(x * x / (sx * sx) + y * y / (sy * sy) + z * z / (sz * sz)));
export function ell(x, y, z, a, b, c) {
  const X = x / a, Y = y / b, Z = z / c, k0 = Math.sqrt(X * X + Y * Y + Z * Z), u = X / a, v = Y / b, w = Z / c, k1 = Math.sqrt(u * u + v * v + w * w);
  return k1 < 1e-9 ? -Math.min(a, b, c) : k0 * (k0 - 1) / k1;
}
// tapered capsule (linear radius)
export function cap(x, y, z, a, b, ra, rb) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2];
  const t = clamp((px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz), 0, 1);
  return Math.hypot(px - dx * t, py - dy * t, pz - dz * t) - (ra + (rb - ra) * t);
}
// chain of [x,y,z,r] points
export function chain(x, y, z, pts, k = 0) {
  let d = 1e9;
  for (let i = 0; i + 1 < pts.length; i++) { const c = cap(x, y, z, pts[i], pts[i + 1], pts[i][3], pts[i + 1][3]); d = k ? smin(d, c, k) : Math.min(d, c); }
  return d;
}
// monotone cubic through [[x, y], ...] sorted by x
export function curve(pts) {
  const n = pts.length, X = pts.map(p => p[0]), Y = pts.map(p => p[1]), m = new Array(n), d = [];
  for (let i = 0; i < n - 1; i++) d.push((Y[i + 1] - Y[i]) / (X[i + 1] - X[i]));
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) { if (d[i - 1] * d[i] <= 0) m[i] = 0; else { const a = X[i] - X[i - 1], b = X[i + 1] - X[i], w1 = 2 * b + a, w2 = b + 2 * a; m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i]); } }
  return x => {
    if (x <= X[0]) return Y[0] + m[0] * (x - X[0]); if (x >= X[n - 1]) return Y[n - 1] + m[n - 1] * (x - X[n - 1]);
    let i = 0; while (x > X[i + 1]) i++;
    const h = X[i + 1] - X[i], t = (x - X[i]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * Y[i] + (t3 - 2 * t2 + t) * h * m[i] + (3 * t2 - 2 * t3) * Y[i + 1] + (t3 - t2) * h * m[i + 1];
  };
}
export function hash(i, j, k) { let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(k, 1274126177); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; }
export function noise(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = t => t * t * (3 - 2 * t), u = f(x - i), v = f(y - j), w = f(z - k);
  const l = (a, b, t) => a + (b - a) * t, H = hash;
  return 2 * l(l(l(H(i, j, k), H(i + 1, j, k), u), l(H(i, j + 1, k), H(i + 1, j + 1, k), u), v), l(l(H(i, j, k + 1), H(i + 1, j, k + 1), u), l(H(i, j + 1, k + 1), H(i + 1, j + 1, k + 1), u), v), w) - 1;
}
export function rng(seed) { let s = seed >>> 0; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
// same curve, tabulated and blurred so its curvature is continuous
export function soft(pts, s = 5, step = 0.5) {
  const c = curve(pts), a = pts[0][0] - 3 * s, n = Math.ceil((pts.at(-1)[0] + 3 * s - a) / step) + 2, T = new Float64Array(n), r = Math.ceil(3 * s / step);
  for (let i = 0; i < n; i++) { let v = 0, w = 0; for (let k = -r; k <= r; k++) { const g = Math.exp(-0.5 * (k * step / s) ** 2); v += g * c(a + (i + k) * step); w += g; } T[i] = v / w; }
  return x => { const t = clamp((x - a) / step, 0, n - 1.001), i = t | 0; return T[i] + (T[i + 1] - T[i]) * (t - i); };
}
export function spline(P, n = 4) { const o = []; for (let i = 0; i + 1 < P.length; i++) { const a = P[Math.max(i - 1, 0)], b = P[i], c = P[i + 1], d = P[Math.min(i + 2, P.length - 1)]; for (let k = 0; k < n; k++) { const t = k / n; o.push(b.map((_, j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3))); } } o.push(P.at(-1)); return o; }
