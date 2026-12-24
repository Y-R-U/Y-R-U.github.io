// Paints the atlas of js/fx/atlas.js; no three.js here, so that a worker can do it.
// Every effect texture in one 1024 atlas, drawn from distance fields so shapes stay crisp at any size and can be eroded.
// R height (0 outside, 0.15 at the edge, 1 in the middle)  G inner detail  B erosion noise  A soft halo
const SIZE = 1024, GRID = 8;
const CELLS = {}, CELL_RECTS = [];
const { sqrt, abs, sin, cos, min, max, PI, floor, hypot, atan2 } = Math;
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const T = new Float32Array(4096).map(() => rnd());
function noise(x, y) {
  const i = floor(x), j = floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  const t = (p, q) => T[((q & 63) << 6) | (p & 63)];
  return (t(i, j) * (1 - a) + t(i + 1, j) * a) * (1 - b) + (t(i, j + 1) * (1 - a) + t(i + 1, j + 1) * a) * b;
}
const fbm = (x, y) => noise(x, y) * 0.5 + noise(x * 2.1 + 9, y * 2.1) * 0.3 + noise(x * 4.3, y * 4.3 + 5) * 0.2;
// signed "insideness" -> height with the edge at 0.15
const H = (inside, deep, soft = 0.06) => inside >= 0 ? 0.15 + 0.85 * clamp(inside / deep) : 0.15 * clamp(1 + inside / soft);
const seg = (x, y, s) => { const dx = s[2] - s[0], dy = s[3] - s[1], k = clamp(((x - s[0]) * dx + (y - s[1]) * dy) / (dx * dx + dy * dy)); return (s[4] + (s[5] - s[4]) * k) - hypot(x - s[0] - dx * k, y - s[1] - dy * k); };
const segs = (list, deep, soft) => (x, y, o) => { let b = -9; for (const s of list) { const d = seg(x, y, s); if (d > b) b = d; } o.h = H(b, deep, soft); };

function puff(n, r0, r1) {
  const L = [[0, 0, r0]]; for (let i = 0; i < n; i++) { const a = i / n * 2 * PI + rnd() * 0.5, r = r1 * (0.75 + rnd() * 0.5); L.push([cos(a) * (0.84 - r), sin(a) * (0.84 - r), r]); }
  return (x, y, o) => {
    let b = -9, g = 0.5; for (const [cx, cy, r] of L) { const d = r - hypot(x - cx, y - cy); if (d > b) { b = d; g = 0.5 + ((x - cx) * -0.4 + (y - cy) * 0.75) / r * 0.62 + (d < r * 0.2 ? -0.16 : 0); } }
    o.h = H(b, 0.42); o.g = clamp(g);
  };
}
function flame(sway, fat, lick) {
  return (x, y, o) => {
    const t = (y + 0.92) / 1.84, s = sway * sin(t * 3.4) * t; let b = -9;
    if (t > 0) { const w = fat * sqrt(clamp(t * 5)) * (1 - t) ** 0.8 * (1 + 0.25 * sin(t * 9 + sway * 9)); b = w - abs(x - s); }
    for (const k of [-1, 1]) { const u = (y + 0.75) / (lick * (k > 0 ? 1 : 0.72)); if (u > 0 && u < 1) { const c = k * (0.16 + fat * 0.62 * sqrt(u) + 0.1 * u * u); b = max(b, 0.15 * (1 - u) ** 0.7 * min(1, u * 6) - abs(x - c)); } }
    o.h = H(b, fat * 0.95); o.g = clamp(0.85 - t * 0.55);
  };
}
const small = [
  ['puff0', puff(7, 0.5, 0.36)], ['puff1', puff(6, 0.45, 0.42)], ['puff2', puff(9, 0.55, 0.28)],
  ['flame0', flame(0.3, 0.42, 1.0)], ['flame1', flame(-0.4, 0.36, 1.25)], ['flame2', flame(0.16, 0.5, 0.8)],
  ['star', (x, y, o) => { const q = sqrt(abs(x)) + sqrt(abs(y)); o.h = H(0.98 - q, 0.7, 0.1); }],
  ['needle', (x, y, o) => { const w = 0.17 * (1 - abs(y)) ** 0.8 * (y > 0 ? 1 : 0.8); o.h = abs(y) < 0.98 ? H(w - abs(x), 0.15) : 0; }],
  ['leaf', (x, y, o) => { const t = (y + 0.9) / 1.8, w = t > 0 && t < 1 ? 0.5 * sin(PI * t ** 0.8) ** 0.85 : -1; const b = max(w - abs(x), t < 0.2 && t > -0.05 ? 0.045 - abs(x) : -1); o.h = H(b, 0.4); o.g = abs(x) < 0.04 || abs(((y + abs(x) * -0.9) * 4.2) % 1) < 0.14 ? 0.05 : x > 0 ? 0.4 : 0.85; }],
  ['flake', (() => { const L = []; for (let i = 0; i < 6; i++) { const a = i * PI / 3, c = cos(a), s = sin(a); L.push([0, 0, c * 0.86, s * 0.86, 0.085, 0.05]); for (const r of [0.36, 0.6]) for (const k of [-1, 1]) L.push([c * r, s * r, c * r + cos(a + k) * 0.27, s * r + sin(a + k) * 0.27, 0.06, 0.035]); } return segs(L, 0.075); })()],
  ['petal', (x, y, o) => { const t = (y + 0.85) / 1.6, w = t > 0 && t < 1 ? 0.62 * sin(PI * t ** 1.5) ** 0.7 : -1; o.h = H(w - abs(x) - (t > 0.8 ? 0.35 * max(0, 0.14 - abs(x)) * (t - 0.8) * 9 : 0), 0.5); o.g = 0.35 + 0.5 * t; }],
  ['drop', (x, y, o) => { const r = hypot(x, y + 0.25); let b = 0.5 - r; const t = (y + 0.1) / 0.95; if (t > 0 && t < 1) b = max(b, 0.5 * (1 - t) ** 1.4 - abs(x)); o.h = H(b, 0.48); o.g = hypot(x + 0.16, y + 0.05) < 0.13 ? 1 : 0.4; }],
  ['shard', (x, y, o) => { const a = [0.62 * 0.8 + 0.6 * y * 0 - (x * 0.92 + y * 0.32), 0.42 + x * 0.9 - y * 0.42, 0.78 + y * 0.96 + x * 0.12]; o.h = H(min(...a), 0.32); o.g = x * 0.8 + y > 0.05 ? 0.95 : 0.2; }],
  ['clover', (x, y, o) => { let b = -9; for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; b = max(b, 0.34 - hypot(x - cos(a) * 0.38, y - sin(a) * 0.38)); } b = max(b, 0.2 - hypot(x, y)); o.h = H(b, 0.32); o.g = hypot(x, y) < 0.16 ? 1 : 0.45; }],
  ['heart', (x, y, o) => { const X = abs(x) * 1.25, Y = y * 1.2 - 0.18 + 0.05; const q = (X * X + Y * Y - 0.55) ** 3 - X * X * Y * Y * Y * 1.2; o.h = H(clamp(-q * 6, -0.3, 0.5), 0.45, 0.12); o.g = hypot(x + 0.3, y - 0.3) < 0.13 ? 1 : 0.4; }],
  ['ringlet', (x, y, o) => { const r = hypot(x, y), a = atan2(y, x); const w = 0.05 + 0.05 * max(0, cos(a - 2.3)); let b = w - abs(r - 0.8); b = max(b, 0.09 - hypot(x + 0.38, y - 0.4)); o.h = H(b, 0.09); }],
  ['soft', (x, y, o) => { o.h = 0; o.a = clamp(1 - hypot(x, y)) ** 2; }],
  ['blob', (x, y, o) => { const a = atan2(y, x), r = 0.62 + 0.12 * sin(a * 3 + 1) + 0.09 * sin(a * 5); o.h = H(r - hypot(x, y), 0.6); o.g = hypot(x + 0.2, y - 0.25) < 0.16 ? 1 : 0.4; }],
  ['splat', (() => { const L = [[0, 0, 0.42]]; for (let i = 0; i < 11; i++) { const a = i * 0.571 * 1.02 + rnd() * 0.3, r = 0.5 + rnd() * 0.33; L.push([cos(a) * r, sin(a) * r, 0.05 + rnd() * 0.07], [cos(a) * r * 0.65, sin(a) * r * 0.65, 0.11]); } return (x, y, o) => { let b = -9; for (const [a, c, r] of L) b = max(b, r - hypot(x - a, y - c)); o.h = H(b, 0.34); }; })()],
  ['chip', (x, y, o) => { o.h = H(min(0.5 - abs(x * 0.9 + y * 0.35), 0.42 - abs(y * 0.9 - x * 0.2), 0.62 - abs(x + y)), 0.36); o.g = y > x * 0.4 ? 0.9 : 0.2; }],
];
const RUNES = [
  [[0, -0.7, 0, 0.7], [0, 0.7, 0.42, 0.3], [0, 0.15, 0.42, -0.25], [-0.36, -0.7, 0.36, -0.7]],
  [[-0.4, -0.7, 0, 0.7], [0, 0.7, 0.4, -0.7], [-0.52, 0.05, 0.52, 0.05]],
  [[-0.35, -0.7, -0.35, 0.7], [-0.35, 0.7, 0.4, 0.15], [0.4, 0.15, -0.35, -0.1], [0.05, 0.05, 0.42, -0.7]],
  [[0, -0.75, 0, 0.75], [-0.45, 0.4, 0, 0], [0.45, 0.4, 0, 0], [-0.3, -0.5, 0.3, -0.5]],
];
RUNES.forEach((r, i) => small.push(['rune' + i, segs(r.map(s => [...s, 0.11, 0.09]), 0.1)]));

const radial = (n, build) => { const L = []; for (let i = 0; i < n; i++) build(i / n * 2 * PI + (rnd() - 0.5) * 0.35, L, i); return L; };
function walk(L, x, y, a, len, w, bend, depth, fork) {
  const steps = 5; for (let i = 0; i < steps; i++) {
    const l = len / steps, na = a + (rnd() - 0.5) * bend, w2 = w * (1 - (i + 1) / steps) + 0.006, nx = x + cos(na) * l, ny = y + sin(na) * l;
    L.push([x, y, nx, ny, w * (1 - i / steps) + 0.006, w2]);
    if (depth && i > 0 && rnd() < fork) walk(L, nx, ny, na + (rnd() < 0.5 ? -1 : 1) * (0.5 + rnd() * 0.5), len * 0.38, w2 * 0.8, bend, depth - 1, fork);
    x = nx; y = ny;
  }
}
const angular = (n, lo, hi) => { const v = Array.from({ length: n }, (_, i) => i % 2 ? lo * (0.8 + rnd() * 0.45) : hi * (0.66 + rnd() * 0.36)); return a => { const f = (a / (2 * PI) + 1) % 1 * n, i = floor(f), u = f - i; return v[i % n] * (1 - u) + v[(i + 1) % n] * u; }; };
const big = [
  ['burst', (() => { const f = angular(26, 0.4, 0.98); return (x, y, o) => { const r = hypot(x, y), R = f(atan2(y, x)); o.h = H((R - r) * 0.8, 0.5); o.g = 0.5; }; })()],
  ['ring', (x, y, o) => { const r = hypot(x, y), a = atan2(y, x), n = fbm(cos(a) * 3 + 8, sin(a) * 3 + 8), w = 0.05 + 0.13 * n; const R = 0.84; o.h = H(r > R ? 0.07 + 0.05 * n - (r - R) : (w - (R - r) * 0.62) , 0.1); o.g = clamp(0.2 + (r - R + 0.16) * 3.5); }],
  ['hoop', (x, y, o) => { const r = hypot(x, y); o.h = H(max(0.035 - abs(r - 0.9), 0.014 - abs(r - 0.8)), 0.035, 0.03); }],
  ['crack', (() => { const L = radial(9, (a, l) => walk(l, 0, 0, a, 0.75 + rnd() * 0.2, 0.055, 0.8, 2, 0.6)); const s = segs(L, 0.05, 0.03); return (x, y, o) => { s(x, y, o); o.g = 1 - hypot(x, y) * 1.1; }; })()],
  ['fern', (() => { const L = radial(11, (a, l, i) => { const R = i % 2 ? 0.66 : 0.92; let x = 0, y = 0; for (let k = 0; k < 7; k++) { const r = R / 7, b = a + 0.14 * sin(k + i), nx = x + cos(b) * r, ny = y + sin(b) * r, w = 0.034 * (1 - k / 8); l.push([x, y, nx, ny, w, w * 0.8]); if (k) for (const q of [-1, 1]) { const m = 0.2 * (1 - k / 8.5) + 0.03; l.push([nx, ny, nx + cos(b + q * 0.95) * m, ny + sin(b + q * 0.95) * m, w * 0.75, 0.006]); } x = nx; y = ny; } }); const s = segs(L, 0.034, 0.03); return (x, y, o) => { s(x, y, o); const r = hypot(x, y); o.a = 0.75 * smooth(0.98, 0.35, r); o.g = 0.7; }; })()],
  ['scorch', (x, y, o) => { const r = hypot(x, y), n = fbm(x * 3 + 20, y * 3 + 20), a = atan2(y, x), e = fbm(cos(a) * 4 + 30, sin(a) * 4 + r * 1.5); o.h = H(0.58 + e * 0.42 - r, 0.75, 0.12); const v = abs(fbm(x * 4 + 3, y * 4 + 7) - 0.5); o.g = clamp((1 - v * 16) * smooth(0.75, 0.2, r)) ; o.h = min(o.h, 0.6 + n * 0.3); }],
  ['circle', (() => {
    const L = []; for (const k of [0, 1]) for (let i = 0; i < 3; i++) { const a = i * 2 * PI / 3 + k * PI / 3 + PI / 2, b = a + 2 * PI / 3; L.push([cos(a) * 0.62, sin(a) * 0.62, cos(b) * 0.62, sin(b) * 0.62, 0.02, 0.02]); }
    for (let i = 0; i < 12; i++) { const a = i * PI / 6, R = RUNES[i % 4]; const c = cos(a - PI / 2), s = sin(a - PI / 2); for (const q of R) { const m = (X, Y) => [cos(a) * 0.785 + (X * c - Y * s) * 0.085, sin(a) * 0.785 + (X * s + Y * c) * 0.085]; L.push([...m(q[0], q[1]), ...m(q[2], q[3]), 0.013, 0.013]); } }
    const f = segs(L, 0.018, 0.025); return (x, y, o) => { f(x, y, o); const r = hypot(x, y); o.h = max(o.h, H(max(0.024 - abs(r - 0.93), 0.014 - abs(r - 0.645), 0.02 - abs(r - 0.25)), 0.02, 0.025)); };
  })()],
  ['swirl', (x, y, o) => { const r = hypot(x, y), a = atan2(y, x), q = ((a * 3 / (2 * PI) + 2.1 * Math.log(r + 0.12)) % 1 + 2) % 1, w = 0.34 * (1 - r) ** 0.5 + 0.02; o.h = r < 0.97 ? H((w - abs(q - 0.5)) * r * 1.6, 0.3 * r + 0.03) : 0; o.g = 1 - r; }],
];

export function paintAtlas() {
  const data = new Uint8Array(SIZE * SIZE * 4), o = { h: 0, g: 0.5, a: -1 }, cell = SIZE / GRID, used = new Uint8Array(GRID * GRID);
  const put = (name, fn, n) => {
    let cx = 0, cy = 0; find: for (cy = 0; cy <= GRID - n; cy++) for (cx = 0; cx <= GRID - n; cx++) { let ok = true; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) ok &&= !used[(cy + j) * GRID + cx + i]; if (ok) break find; }
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) used[(cy + j) * GRID + cx + i] = 1;
    const px = cell * n, X0 = cx * cell, Y0 = cy * cell, S = CELL_RECTS.length * 11.3;
    CELLS[name] = CELL_RECTS.length; CELL_RECTS.push([(X0 + 1) / SIZE, (Y0 + 1) / SIZE, (px - 2) / SIZE, (px - 2) / SIZE]);
    for (let y = 0; y < px; y++) for (let x = 0; x < px; x++) {
      const u = ((x + 0.5) / px * 2 - 1) * 1.04, v = ((y + 0.5) / px * 2 - 1) * 1.04, r = hypot(u, v), k = ((Y0 + y) * SIZE + X0 + x) * 4;
      o.h = 0; o.g = 0.5; o.a = -1; fn(u, v, o);
      const edge = smooth(1.03, 0.96, max(abs(u), abs(v)));
      data[k] = clamp(o.h * edge) * 255; data[k + 1] = clamp(o.g) * 255; data[k + 2] = clamp((fbm(u * 3 + S, v * 3 + S) - 0.2) * 1.6) * 255;
      data[k + 3] = clamp(o.a >= 0 ? o.a : 0.7 * clamp(1 - r) ** 2.6) * 255;
    }
  };
  big.forEach(([n, f]) => put(n, f, 2)); small.forEach(([n, f]) => put(n, f, 1));
  return { data, cells: CELLS, rects: CELL_RECTS };
}
