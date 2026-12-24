// node surface.mjs <dir>   writes frost.raw (thickness, arrival, normal x, normal y), crack.raw (depth, arrival, bevel, soft noise), leaf.raw (12 cells of 128: relief, opacity, tone, veins)
import fs from 'node:fs';
const dir = process.argv[2], S = 1024, { sin, cos, PI, hypot, min, max, floor, sqrt, abs, exp } = Math, TAU = PI * 2;
let s = 4242; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647, cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const T = new Float32Array(65536).map(rnd), nz = (x, y, p) => { const i = floor(x), j = floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), t = (q, r) => T[(((r % p + p) % p) * 251 + ((q % p + p) % p)) & 65535]; return (t(i, j) * (1 - a) + t(i + 1, j) * a) * (1 - b) + (t(i, j + 1) * (1 - a) + t(i + 1, j + 1) * a) * b; };
const fbm = (u, v, p, o = 5) => { let r = 0, k = 0.5, q = 0; for (let i = 0; i < o; i++) { r += nz(u * p, v * p, p) * k; q += k; k *= 0.55; p *= 2; } return r / q; };
const wrap = x => (x % S + S) % S;

{ // ---- frost ferns, tiling
  const H = new Float32Array(S * S), A = new Float32Array(S * S).fill(9);
  const dab = (x, y, r, h, t) => { const R = Math.ceil(r); for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const X = floor(x) + i, Y = floor(y) + j, d = hypot(X + 0.5 - x, Y + 0.5 - y) / r; if (d >= 1) continue; const k = wrap(Y) * S + wrap(X), v = h * (1 - d) ** 0.8; if (v > H[k]) H[k] = v; if (t < A[k]) A[k] = t; } };
  const grow = (x, y, a, len, w, bend, t, level) => { const step = 1.1, n = floor(len / step); let side = rnd() < 0.5 ? 1 : -1, gap = 0; const every = level === 0 ? 7 : 4.6; for (let i = 0; i < n; i++) { const u = i / n; a += bend * step / 100 + (rnd() - 0.5) * 0.03; x += cos(a) * step; y += sin(a) * step; t += step; const ww = w * (1 - u * 0.75) + 0.55; dab(x, y, ww, (0.55 + 0.45 * (1 - u)) * (level === 0 ? 1 : level === 1 ? 0.85 : 0.65), t);
    if (level < 2 && (gap += step) > every * (0.75 + rnd() * 0.5)) { gap = 0; side = -side; const L = len * (level === 0 ? 0.36 : 0.3) * sin(PI * min(1, 0.14 + u * 0.86)) ** 0.8 * (0.65 + rnd() * 0.6); if (L > 3) grow(x, y, a + side * (0.78 + rnd() * 0.22), L, w * 0.55, -side * 0.5, t, level + 1); } } };
  const pts = []; for (let k = 0; k < 4000 && pts.length < 64; k++) { const x = rnd() * S, y = rnd() * S; if (pts.every(p => { const dx = abs(p[0] - x), dy = abs(p[1] - y); return hypot(min(dx, S - dx), min(dy, S - dy)) > 88; })) pts.push([x, y]); }
  for (const [x, y] of pts) { const n = 2 + floor(rnd() * 4), a0 = rnd() * TAU, t0 = rnd() * 130; for (let i = 0; i < n; i++) grow(x, y, a0 + i / n * TAU + (rnd() - 0.5) * 0.9, 70 + rnd() * 160, 2.3, (rnd() - 0.5) * 1.6, t0, 0); }
  const o = Buffer.alloc(S * S * 4), F = new Float32Array(S * S), Tm = new Float32Array(S * S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const k = y * S + x, u = x / S, v = y / S, g = fbm(u, v, 96, 3), c = fbm(u, v, 7, 4), fine = max(0, 1 - abs(fbm(u + c * 0.03, v, 40, 3) - 0.5) * 9), film = 0.1 + 0.34 * ss(0.32, 0.72, c) * (0.45 + 0.9 * g) + 0.16 * fine; F[k] = max(H[k] * (0.7 + 0.5 * g), film); Tm[k] = H[k] > film ? cl(A[k] / 330) * 0.75 : 0.35 + 0.6 * c * (0.7 + 0.6 * g); }
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const k = y * S + x, dx = F[y * S + wrap(x + 1)] - F[y * S + wrap(x - 1)], dy = F[wrap(y + 1) * S + x] - F[wrap(y - 1) * S + x]; o[k * 4] = 255 * cl(F[k]); o[k * 4 + 1] = 255 * cl(Tm[k]); o[k * 4 + 2] = 127.5 - 200 * cl(dx, -0.6, 0.6); o[k * 4 + 3] = 127.5 - 200 * cl(dy, -0.6, 0.6); }
  fs.writeFileSync(dir + '/frost.raw', o);
}
{ // ---- broken floor
  const D = new Float32Array(S * S).fill(99), W = new Float32Array(S * S), C = S / 2, segs = [];
  const walk = (x, y, a, len, w, fork, depth) => { const a0 = a, st = 11, n = max(2, floor(len / st)); for (let i = 0; i < n; i++) { a += (rnd() - 0.5) * 0.5 - (a - a0) * 0.12; if (rnd() < 0.1) a += (rnd() - 0.5) * 1.1; const nx = x + cos(a) * st, ny = y + sin(a) * st, w0 = w * (1 - i / n) + 0.5; segs.push([x, y, nx, ny, w0]); if (depth && rnd() < fork) walk(nx, ny, a + (rnd() < 0.5 ? -1 : 1) * (0.5 + rnd() * 0.7), len * (1 - i / n) * 0.55, w0 * 0.65, fork * 0.8, depth - 1); x = nx; y = ny; } };
  for (let i = 0; i < 12; i++) walk(C + (rnd() - 0.5) * 30, C + (rnd() - 0.5) * 30, i / 12 * TAU + rnd() * 0.4, C * (0.62 + rnd() * 0.4), 5.5, 0.085, 2);
  for (const R of [70, 118, 190, 290]) { let a = rnd() * TAU; for (let k = 0; k < 7; k++) { const span = 0.5 + rnd() * 0.75; let px, py; for (let q = 0; q <= 12; q++) { const b = a + span * q / 12, r = R * (1 + 0.09 * (rnd() - 0.5) + 0.1 * sin(b * 3 + R)), x = C + cos(b) * r, y = C + sin(b) * r; if (q) segs.push([px, py, x, y, 3.4 * (1 - R / 420)]); px = x; py = y; } a += span + rnd() * 0.45; } }
  for (const [x0, y0, x1, y1, w] of segs) { const m = 26, dx = x1 - x0, dy = y1 - y0, L = dx * dx + dy * dy; for (let y = max(0, floor(min(y0, y1) - m)); y < min(S, max(y0, y1) + m); y++) for (let x = max(0, floor(min(x0, x1) - m)); x < min(S, max(x0, x1) + m); x++) { const k = cl(((x - x0) * dx + (y - y0) * dy) / L), d = hypot(x - x0 - dx * k, y - y0 - dy * k) - w, i = y * S + x; if (d < D[i]) { D[i] = d; W[i] = w; } } }
  const E = new Float32Array(S * S); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const k = y * S + x, n = fbm(x / S, y / S, 60, 4) - 0.5, d = D[k] + n * 5; E[k] = -exp(-max(0, d + W[k]) / 7) * min(1, W[k] / 3.5); }
  const o = Buffer.alloc(S * S * 4); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const k = y * S + x, r = hypot(x - C, y - C) / C, n = fbm(x / S, y / S, 60, 4) - 0.5, crush = ss(0.2, 0.05, r + n * 0.35) * (0.3 + 0.7 * ss(0.45, 0.62, fbm(x / S, y / S, 34, 4))), e = ss(1, 0.9, r), X = (E[k + (x < S - 2 ? 2 : 0)] - E[k - (x > 1 ? 2 : 0)]) + (E[min(S - 1, y + 2) * S + x] - E[max(0, y - 2) * S + x]);
    o[k * 4] = 255 * cl(max(ss(1.4, -1.2, D[k] + n * 5), crush * 0.85) * e); o[k * 4 + 1] = 255 * cl(r); o[k * 4 + 2] = 127.5 + 150 * cl(-X * e + crush * n * 0.9, -0.8, 0.8); o[k * 4 + 3] = 255 * cl((fbm(x / S, y / S, 6, 6) - 0.5) * 1.7 + 0.5); }
  fs.writeFileSync(dir + '/crack.raw', o);
}
{ // ---- leaves: 0-3 bramble leaves, 4-5 slim leaves, 6-7 blossom petals, 8-11 dry leaf scraps
  const P = 128, o = Buffer.alloc(12 * P * P * 4); for (let c = 0; c < 12; c++) for (let y = 0; y < P; y++) for (let x = 0; x < P; x++) {
    let u = (x + 0.5) / P * 2 - 1, v = 1 - (y + 0.5) / P * 2; const t = (v + 0.94) / 1.86, slim = c === 4 || c === 5, petal = c === 6 || c === 7, dry = c > 7; u += 0.09 * sin(t * 3 + c * 2) * (petal ? 0 : 1);
    let w = t > 0 && t < 1 ? (petal ? 0.62 * sin(PI * t ** 1.3) ** 0.55 : (slim ? 0.26 : 0.56) * sin(PI * t ** 0.72) ** 0.9 * (1 - 0.25 * t)) : -1; const q = t * (slim ? 26 : 17) + abs(u) * 5; if (!petal) w *= 0.9 + 0.13 * (q % 1); if (dry) w *= 0.75 + 0.5 * nz(t * 5 + c * 9, u > 0 ? 3 : 8, 64);
    let ins = w - abs(u); if (!petal && t < 0.1) ins = max(ins, 0.03 - abs(u)); const vein = max(exp(-abs(u) * 34), 0.75 * exp(-abs(((t * 7 - abs(u) * 3.4 + 40) % 1) - 0.5) * 17) * (abs(u) < w * 0.93 ? 1 : 0)), i = (y * P * 12 + c * P + x) * 4;
    o[i] = 255 * cl(0.5 + 0.28 * sin((t * 7 - abs(u) * 3.4) * TAU) * (petal ? 0.1 : 0.55) - 0.35 * vein + 0.25 * (abs(u) / 0.55)); o[i + 1] = 255 * ss(-0.012, 0.02, ins); o[i + 2] = 255 * cl(0.25 + 0.6 * nz(x / 19 + c * 7, y / 19, 64) + 0.2 * nz(x / 5, y / 5, 64)); o[i + 3] = 255 * cl(petal ? vein * 0.25 : vein); }
  fs.writeFileSync(dir + '/leaf.raw', o);
}
