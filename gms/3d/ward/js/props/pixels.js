// The woven and grained surfaces of the furniture as plain numbers. Knows nothing of three.js: it runs in the worker (js/engine/paint.js).
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
const hh = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const pn = (x, y, p, py = p) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), q = (a, b) => hh(((a % p) + p) % p, ((b % py) + py) % py); return lerp(lerp(q(i, j), q(i + 1, j), u), lerp(q(i, j + 1), q(i + 1, j + 1), u), v); };
function normalMap(n, fn, k) {
  const data = new Uint8ClampedArray(n * n * 4), H = new Float32Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) H[j * n + i] = fn(i / n, j / n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const a = (H[j * n + (i + n - 1) % n] - H[j * n + (i + 1) % n]) * k, b = (H[((j + 1) % n) * n + i] - H[((j + n - 1) % n) * n + i]) * k, l = Math.hypot(a, b, 1), o = (j * n + i) * 4;
    data[o] = (a / l * 0.5 + 0.5) * 255; data[o + 1] = (b / l * 0.5 + 0.5) * 255; data[o + 2] = (1 / l * 0.5 + 0.5) * 255; data[o + 3] = 255;
  }
  return data;
}
const cell = t => { const a = Math.abs((t * 8) % 1 - 0.5) * 2; return clamp((a - 0.35) / 0.5); };
const waffleH = (u, v) => { const a = cell(u), b = cell(v); return Math.max(a, b) * 0.8 + a * b * 0.2; };
const PIXELS = {
  linenN: () => normalMap(512, (u, v) => { const w = pn(u * 4, v * 4, 4) * 0.5, a = 1 - Math.abs(pn(u * 7 + v * 2 + w, v * 1.6 + w, 100) * 2 - 1); let s = 0; const e = (x) => Math.min(1, Math.min(x, 1 - x) * 8); s = a ** 3 * 0.5 * e(u) * e(v); const d = 1 - Math.abs(pn(u * 13 - v * 3, v * 2.5, 100) * 2 - 1); return s + d ** 4 * 0.14 * e(u) * e(v) + ((Math.floor(u * 256) + Math.floor(v * 256)) % 2) * 0.012; }, 7),
  waffleN: () => normalMap(256, waffleH, 4),
  waffle: () => { const n = 256, data = new Uint8ClampedArray(n * n * 4); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = 178 + 77 * waffleH(i / n, j / n) - 10 * hh(i, j), o = (j * n + i) * 4; data[o] = data[o + 1] = data[o + 2] = k; data[o + 3] = 255; } return data; },
  grainN: () => normalMap(256, (u, v) => pn(u * 40, v * 40, 40) * 0.6 + pn(u * 85, v * 85, 85) * 0.4, 2),
  wood: () => { const n = 512, data = new Uint8ClampedArray(n * n * 4); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const u = i / n, v = j / n, w = pn(u * 3, v * 2, 3, 2) * 0.5, q = Math.sin((u * 9 + w * 1.4) * 6.283) * 0.5 + 0.5, f = pn(u * 128, v * 6, 128, 6) * 0.6 + pn(u * 60, v * 3, 60, 3) * 0.4, k = 255 * (0.985 - 0.09 * q ** 3 - 0.13 * f), o = (j * n + i) * 4; data[o] = k; data[o + 1] = k * 0.985; data[o + 2] = k * 0.96; data[o + 3] = 255; } return data; },
};
export const PAINTED = Object.keys(PIXELS), surface = name => PIXELS[name]();
