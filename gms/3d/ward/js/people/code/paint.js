// Skin, eye and hair textures, painted per person from the rest positions of the head mesh (head-local mm).
const clamp = (x, a, b) => x < a ? a : x > b ? b : x, mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const hash = (i, j, k) => { let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(k, 1274126177); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
export function noise(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let u = x - i, v = y - j, w = z - k; u *= u * (3 - 2 * u); v *= v * (3 - 2 * v); w *= w * (3 - 2 * w); const H = hash, l = mix;
  return 2 * l(l(l(H(i, j, k), H(i + 1, j, k), u), l(H(i, j + 1, k), H(i + 1, j + 1, k), u), v), l(l(H(i, j, k + 1), H(i + 1, j, k + 1), u), l(H(i, j + 1, k + 1), H(i + 1, j + 1, k + 1), u), v), w) - 1;
}
export const rng = seed => { let s = seed >>> 0; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
const g2 = (x, y, a, b) => Math.exp(-(x * x / (a * a) + y * y / (b * b)));
export const hex = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255].map(v => v / 255); };
const ramp = pts => x => { let i = 0; while (i < pts.length - 2 && x > pts[i + 1][0]) i++; const [a, b] = [pts[i], pts[i + 1]], t = clamp((x - a[0]) / (b[0] - a[0]), 0, 1); return mix(a[1], b[1], t * t * (3 - 2 * t)); };

export function paintSkin(skin, o) {
  const { meta, a } = skin, W = o.size || 512, F = meta.face, P = F.P, S = 1 / 16, off = meta.headOrigin, man = meta.sex === 'man', seed = o.seed || 1, R = rng(seed * 31 + 7);
  const px = new Uint8Array(W * W * 4), done = new Uint8Array(W * W), base = o.tone, dark = 1 - (base[0] * 0.3 + base[1] * 0.59 + base[2] * 0.11), warm = mix(1, 0.55, ss(0.35, 0.75, dark));
  const lip = base.map((v, i) => v * mix((man ? [0.86, 0.70, 0.69] : [0.87, 0.64, 0.65])[i], [0.80, 0.68, 0.68][i], ss(0.4, 0.75, dark)) + (o.lipTint?.[i] || 0)), hc = o.hair, brow = hc.map((v, i) => mix(v, base[i] * 0.35, 0.35)), k = man ? 1 : 0.95;
  const line = ramp([[0, (man ? 71 : 68) + o.recede * 12], [16, (man ? 73 : 68) + o.recede * 24], [29, (man ? 71 : 62) + o.recede * 22], [40, (man ? 55 : 48) + o.recede * 8], [48, 33], [55, man ? 8 : 12], [59, man ? -16 : 0], [65, man ? -18 : -4], [70, 4], [76, 16], [98, 15], [108, -8], [120, -42], [140, -66], [180, -70]]);
  const sf = 0.78 + 0.26 * ss(0.25, 0.6, hc[1]);
  const freckles = []; if (o.freckles) for (let i = 0; i < 150 * o.freckles; i++) freckles.push([(R() - 0.5) * 96, 12 - R() * 52, 0.4 + R() * 0.6]);
  const moles = [...Array(R() * 4 | 0)].map(() => [(R() < 0.5 ? -1 : 1) * (18 + R() * 40), 5 - R() * 95, 0.4 + R() * 0.6]);
  const curveAt = (T, i0, x, j) => { const f = clamp(x - i0, 0, T.length - 1.001), i = f | 0; return mix(T[i][j], T[i + 1][j], f - i); };
  const c = [0, 0, 0], tint = (r, g, b, t) => { c[0] = mix(c[0], r, t); c[1] = mix(c[1], g, t); c[2] = mix(c[2], b, t); }, mul = (r, g, b, t) => { c[0] *= mix(1, r, t); c[1] *= mix(1, g, t); c[2] *= mix(1, b, t); };
  const by = P.browY - 1 + (o.browLift || 0), bt = o.browThick;
  function shade(x, y, z, kind, q) {
    const X = Math.abs(x), front = ss(10, 45, z), low = ss(-165, -125, y), n1 = low * noise(x / 16, y / 16, z / 16 + seed), n2 = low * noise(x / 5, y / 5, z / 5), n3 = low * noise(x / 1.6, y / 1.6, z / 1.6); let gloss = 0.56;
    c[0] = base[0]; c[1] = base[1]; c[2] = base[2];
    const v = 1 + 0.03 * n1 + 0.02 * n2 + 0.025 * n3; mul(v, v, v, 1); mul(1.02, 0.97, 0.95, 0.5 + 0.5 * n1);
    if (y > 15) mul(1.02, 1.01, 0.96, front * 0.8);
    const red = warm * o.flush; mul(1.02, 0.86, 0.86, red * front * (0.48 * g2(X - 40, y + 30, 19, 17) + 0.12 * n1 * g2(X - 40, y + 30, 26, 22))); mul(1.02, 0.86, 0.86, red * front * 0.6 * g2(X, y - (P.my + 30), 15, 10)); mul(1.02, 0.80, 0.78, red * 0.6 * ss(66, 76, X) * ss(-50, -40, y) * (1 - ss(18, 26, y)) * ss(-48, -36, z) * (1 - ss(0, 10, z)));
    if (man || o.beard) { const b = o.beard * ss(-26, -52, y + 14 * ss(30, 62, X)) * ss(-128, -108, y) * ss(-2, 22, z + 10) * (1 - g2(X, y - P.my, 25, 7)) * (1 - 0.8 * g2(X - 34, y + 42, 18, 13)); if (b > 0) { const s = 0.75 + 0.5 * noise(x / 0.9, y / 1.1, z / 0.9); tint(mix(base[0] * 0.66, hc[0], 0.35), mix(base[1] * 0.68, hc[1], 0.35), mix(base[2] * 0.74, hc[2], 0.35), clamp(b * s * 0.62, 0, 0.92)); gloss += 0.1 * b; } }
    if (z > 55) {                                                       // eyes and brows
      const ox = X - P.ex, oy = y - P.ey, up = curveAt(F.lid, -18, ox, 0), lo = curveAt(F.lid, -18, ox, 1), inn = ss(P.inX - 9, P.inX + 2, ox) * (1 - ss(P.outX - 2, P.outX + 9, ox));
      mul(0.93, 0.85, 0.83, 0.55 * warm * inn * g2(0, oy - up - 3, 1, 5.5)); mul(0.84, 0.76, 0.80, (0.42 + 0.5 * o.age) * g2(ox + 3, oy - lo + 7, 14, 5)); mul(0.93, 0.88, 0.88, 0.5 * g2(ox + 17, oy, 7, 9));
      if (kind === 1) { tint(base[0] * 0.92, base[1] * 0.80, base[2] * 0.77, 0.75); gloss = 0.3; if (ox < P.inX + 4) tint(0.80 * mix(1, base[0], 0.6), 0.54 * mix(1, base[1], 0.6), 0.52 * mix(1, base[2], 0.6), 0.6); }
      const lash = ss(P.inX - 0.5, P.inX + 5, ox) * (1 - ss(P.outX, P.outX + 3.5, ox)); mul(0.30, 0.24, 0.22, lash * (0.9 * ss(1.5, 0.1, Math.abs(oy - up - 0.4)) * (oy > lo + 2 ? 1 : 0) + (man ? 0.3 : 0.42) * ss(1.1, 0, Math.abs(oy - lo + 0.5)) * (oy < up - 2 ? 1 : 0)));
      const u = clamp((X - 11) / 45, -0.2, 1.2), yc = by + (man ? 0 : 1.2) + 4.4 * Math.sin(clamp(u * 0.78, 0, 1) * Math.PI * 0.95) - 5.4 * u * u, th = (man ? 4.4 : 3.1) * bt * (1 - 0.72 * ss(0.45, 1.05, u)) * (0.72 + 0.28 * ss(0, 0.25, u)), d = (y - yc) / th;
      if (u > -0.1 && u < 1.1 && Math.abs(d) < 1.6) { const s = noise((X - (y - yc) * (0.9 + 1.6 * u)) / 0.85, y / 5 + 40, x > 0 ? 3 : 9), e = ss(1.25, 0.45, Math.abs(d) + 0.3 * s) * ss(-0.05, 0.12, u + 0.05 * s) * (1 - ss(0.92, 1.04, u)); tint(brow[0], brow[1], brow[2], clamp(e * (0.80 + 0.35 * s), 0, 0.95)); gloss += 0.15 * e; }
    }
    if (y < P.my + 16 && y > P.my - 20 && z > 55) {                      // lips
      const ml = curveAt(F.mouth, 0, X, 0), mu = curveAt(F.mouth, 0, X, 1), mo = curveAt(F.mouth, 0, X, 2), e = o.lipEdge || 1.1, inside = Math.min(ss(-e, e, mu - y + 0.2), ss(-e, e, y - mo + 0.1)) * (1 - ss(P.mw - 2.5, P.mw + 0.5, X)), st = noise(x / 0.9, y / 6, 5);
      tint(lip[0] * (y > ml ? 0.92 : 1.0), lip[1] * (y > ml ? 0.88 : 1), lip[2] * (y > ml ? 0.88 : 1), inside * 0.80); mul(0.93, 0.9, 0.9, inside * (0.5 + 0.5 * st)); gloss = mix(gloss, man ? 0.46 : 0.36, inside);
      mul(0.45, 0.30, 0.28, (1 - ss(P.mw - 1, P.mw + 1.8, X)) * ss(1.3, 0.15, Math.abs(y - ml)) * 0.55); gloss = mix(gloss, 0.95, inside * ss(1.8, 0.5, Math.abs(y - ml))); mul(0.84, 0.74, 0.72, 0.5 * g2(X - P.mw - 1, y - ml, 3.5, 3));
    }
    if (kind === 2) { tint(0.16, 0.045, 0.04, 0.55 + 0.45 * q); gloss = 0.6; }
    mul(0.30, 0.18, 0.15, 0.95 * g2(X - 7.6 * P.noseW, y - (P.my + 20.6), 3.9, 3.6) * ss(P.my + 26, P.my + 21, y) * ss(78, 86, z) * ss(119, 113, z));      // nostrils
    if (o.age > 0.2 && z > 30) { const w = o.age; for (const h of [30, 39, 48]) mul(0.80, 0.75, 0.73, w * 0.6 * front * ss(0.9, 0, Math.abs(y - h - 2.5 * Math.cos(x / 17) - 1.6 * noise(x / 14, h, 1))) * ss(46, 26, X)); const cx = X - P.ex - 21, cy2 = y - P.ey; if (cx > 0 && cx < 15) mul(0.84, 0.78, 0.76, w * 0.7 * ss(1, 0.1, Math.abs(((Math.atan2(cy2 - 0.5, cx + 4) / 0.36 + 0.5) % 1 + 1) % 1 - 0.5) * (cx + 4) * 0.4) * ss(15, 6, cx) * ss(0, 2.5, cx) * ss(13, 7, Math.abs(cy2))); const sp = noise(x / 3.6 + 50, y / 3.6, z / 3.6 + 7); mul(0.86, 0.78, 0.72, w * 0.28 * ss(0.5, 0.75, sp) * ss(-110, -90, y)); }
    for (const f of freckles) { const d = (x - f[0]) ** 2 + (y - f[1]) ** 2; if (d < 4 && z > 40) mul(0.80, 0.66, 0.55, ss(1.7, 0.2, d) * f[2] * 0.32); }
    for (const f of moles) { const d = Math.hypot(x - f[0], y - f[1]); if (d < 3 && z > 20) mul(0.45, 0.33, 0.28, ss(f[2] + 0.5, f[2] - 0.3, d) * 0.8); }
    if (o.scalp > 0) { const az = Math.atan2(X, z + 4) * 57.3, e = y - line(az) * k - 2.2 * noise(x / 6, y / 9, z / 6) - 1.5 * noise(x / 2.5, 3, z / 2.5), st = noise(x / 1.0, y / 3.5, z / 1.0); if (e > -6 && !(X > 71 && y < 14 && z < 12 && z > -46 && kind === 0 && e < 2)) { const m = ss(-3, 8, e + 2.5 * st) * o.scalp; tint(hc[0] * sf, hc[1] * sf, hc[2] * sf, clamp(m * (0.93 + 0.1 * st), 0, 0.97)); gloss = mix(gloss, 0.97, m); } }
    return gloss;
  }
  const U = a.hu, I = a.hi, V = a.hp, Z = a.ht, K = W / 65535, p = (i, j) => V[i * 3 + j] * S - off[j];
  const put = (i, g) => { for (let j = 0; j < 3; j++) px[i * 4 + j] = clamp(c[j], 0, 1) * 255; px[i * 4 + 3] = clamp(g, 0, 1) * 255; done[i] = 1; };
  for (let t = 0; t < I.length; t += 3) {
    const A = I[t], B = I[t + 1], C = I[t + 2], ax = U[A * 2] * K - 0.5, ay = U[A * 2 + 1] * K - 0.5, bx = U[B * 2] * K - 0.5, by2 = U[B * 2 + 1] * K - 0.5, cx = U[C * 2] * K - 0.5, cy = U[C * 2 + 1] * K - 0.5, d = (bx - ax) * (cy - ay) - (cx - ax) * (by2 - ay); if (d < 1e-6) continue; const kind = Math.max(Z[A], Z[B], Z[C]);
    for (let y = Math.max(0, Math.floor(Math.min(ay, by2, cy))), y1 = Math.min(W - 1, Math.ceil(Math.max(ay, by2, cy))); y <= y1; y++) for (let x = Math.max(0, Math.floor(Math.min(ax, bx, cx))), x1 = Math.min(W - 1, Math.ceil(Math.max(ax, bx, cx))); x <= x1; x++) {
      const v = ((x - ax) * (cy - ay) - (cx - ax) * (y - ay)) / d, w = ((bx - ax) * (y - ay) - (x - ax) * (by2 - ay)) / d, u = 1 - v - w; if (u < -0.01 || v < -0.01 || w < -0.01) continue;
      put(y * W + x, shade(p(A, 0) * u + p(B, 0) * v + p(C, 0) * w, p(A, 1) * u + p(B, 1) * v + p(C, 1) * w, p(A, 2) * u + p(B, 2) * v + p(C, 2) * w, kind, 1));
    }
  }
  for (let r = 0; r < 5; r++) { const D = done.slice(); for (let y = 1; y < W - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; if (D[i]) continue; let n = 0; const s = [0, 0, 0, 0]; for (const j of [i - 1, i + 1, i - W, i + W]) if (D[j]) { n++; for (let q = 0; q < 4; q++) s[q] += px[j * 4 + q]; } if (n) { for (let q = 0; q < 4; q++) px[i * 4 + q] = s[q] / n; done[i] = 1; } } }
  for (let i = 0; i < W * W; i++) if (!done[i]) { for (let j = 0; j < 3; j++) px[i * 4 + j] = base[j] * 255; px[i * 4 + 3] = 145; }
  for (let y = 0; y < 5; y++) for (let x = W - 5; x < W; x++) for (let j = 0; j < 3; j++) px[(y * W + x) * 4 + j] = Math.min(1, o.scalp > 0.5 ? hc[j] * sf : base[j]) * 255;      // back of the skull
  return { px, W };
}

export function paintEye(iris, seed, W = 128) {        // planar, centred on the pupil; the disc spans the front hemisphere
  const px = new Uint8Array(W * W * 4), r0 = 0.47;
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
    const dx = (x + 0.5) / W * 2 - 1, dy = (y + 0.5) / W * 2 - 1, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx); let c = [0.90, 0.875, 0.855]; const vein = ss(0.55, 1, r) * ss(0.35, 0.75, noise(Math.cos(a) * 9 + r * 2, Math.sin(a) * 9, seed + r * 3)); c = c.map((v, i) => v * mix(1, [0.97, 0.80, 0.78][i], ss(0.55, 1, r) * 0.55 + vein * 0.35));
    const fib = noise(Math.cos(a) * 13, Math.sin(a) * 13, r * 5 + seed), q = r / r0; let I = iris.map((v, i) => v * (0.80 + 0.40 * fib) * mix(1.5, 0.95, ss(0.35, 0.8, q)) + 0.05 * ss(0.65, 0.4, q) * [1, 0.7, 0.3][i]); I = I.map(v => v * mix(1, 0.32, ss(0.78, 1.0, q)) * (0.82 - 0.42 * dy / r0)); const pu = ss(0.40, 0.34, q); I = I.map(v => mix(v, 0.012, pu));
    const e = ss(r0 + 0.025, r0 - 0.03, r), i = (y * W + x) * 4; for (let j = 0; j < 3; j++) px[i + j] = clamp(mix(c[j], I[j], e), 0, 1) * 255; px[i + 3] = 255;
  }
  return { px, W };
}
// Four strand clumps side by side; root at v = 0. Alpha is widened per mip so distant hair keeps its cover.
export function paintHair(curly) {
  const W = 256, H = 256, px = new Uint8Array(W * H * 4), R = rng(curly ? 5 : 3), al = new Float32Array(W * H), lu = new Float32Array(W * H).fill(0.5);
  for (let c = 0; c < 4; c++) for (let s = 0; s < 52; s++) {
    const q = (s + R()) / 52, x0 = 4 + q * 56, edge = Math.min(q, 1 - q) * 2, w = 0.55 + R() * 1.05, L = (0.55 + 0.45 * Math.sqrt(edge)) * (0.70 + 0.30 * R()), st = R() * R() * 0.24, br = 0.40 + 0.60 * R(), wob = (R() - 0.5) * (curly ? 24 : 7), ph = R() * 6, f = curly ? 9 : 2.2;
    for (let y = 0; y < H; y++) { const v = y / H; if (v < st || v > L) continue; const x = c * 64 + 32 + (x0 - 32) * (1 - 0.42 * v * v) + wob * Math.sin(v * f + ph) * v, ww = w * (1 - 0.55 * ss(L * 0.55, L, v)), t = ss(st, st + 0.08, v); for (let i = Math.floor(x - ww - 1); i <= x + ww + 1; i++) { if (i < c * 64 + 1 || i > c * 64 + 62) continue; const a = ss(ww + 0.7, ww - 0.4, Math.abs(i - x)) * t, j = y * W + i; if (a > al[j] * 0.8) lu[j] = mix(lu[j], br, a); al[j] = Math.max(al[j], a); } }
  }
  for (let i = 0; i < W * H; i++) { px[i * 4] = px[i * 4 + 1] = px[i * 4 + 2] = clamp(lu[i], 0, 1) * 255; px[i * 4 + 3] = clamp(al[i], 0, 1) * 255; }
  return { px, W, H };
}
