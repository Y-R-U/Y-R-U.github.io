import { textureMode } from '../../props/textures.js';
// Painted textures: an atlas of leaves and flowers, lawn, gravel, brick, clipped hedge, bark, and one sheet of signs and shop fronts.
import * as THREE from 'three';
import { drain } from '../../engine/turn.js';
import { rng } from './plan.js';
const { sin, cos, PI, max, min, abs, hypot } = Math, made = {}, TAU = 2 * PI;
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const rgb = (r, g, b, a = 1) => `rgba(${r | 0},${g | 0},${b | 0},${a})`, mul = (c, k) => rgb(c[0] * k, c[1] * k, c[2] * k), mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
// 4 x 4 cells; v runs up from the stem (same layout as the bush's cards)
export const CELL = { figA: 0, figB: 1, jacA: 2, jacB: 3, jacLeaf: 4, planeA: 5, planeB: 6, palm: 7, box: 8, rose: 9, reed: 10, cattail: 11, lavender: 12, daisy: 13, tuft: 14, petal: 15 };

function leaf(x, px, py, a, L, W, c, { rib = true, tip = 0.62 } = {}) {      // pointed oval, lit half and shaded half
  x.save(); x.translate(px, py); x.rotate(a); const half = s => { x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(L * 0.15, s * W, L * tip, s * W * 1.05, L, 0); x.closePath(); x.fill(); }; x.fillStyle = mul(c, 1.14); half(-1); x.fillStyle = mul(c, 0.84); half(1); if (rib) { x.strokeStyle = mul(c, 1.42); x.globalAlpha = 0.55; x.lineWidth = max(0.7, W * 0.1); x.beginPath(); x.moveTo(0, 0); x.lineTo(L * 0.94, 0); x.stroke(); } x.restore();
}
const stem = (x, p, w, c) => { x.strokeStyle = c; x.lineWidth = w; x.lineCap = 'round'; x.beginPath(); p.forEach((q, i) => x[i ? 'lineTo' : 'moveTo'](...q)); x.stroke(); };
// a full clump: leaves from dark at the back to light in front, inside a ragged disc
function clump(x, n, R, { N = 150, L = 0.17, W = 0.045, c, d, fan = 1, r = 0.42, rib = true, tip }) {
  for (let i = 0; i < N; i++) { const t = i / N, a = R() * TAU, q = r * Math.sqrt(R()) * (1.02 - 0.24 * t) * (0.9 + 0.2 * sin(a * 3 + 1)), px = n * (0.5 + cos(a) * q), py = n * (0.5 + sin(a) * q), k = 0.45 + 0.65 * t + 0.18 * (R() - 0.5), out = Math.atan2(py - n * 0.5, px - n * 0.5) + (R() - 0.5) * 1.9 * fan, l = n * L * (0.7 + 0.5 * R()); leaf(x, px - cos(out) * l * 0.5, py - sin(out) * l * 0.5, out, l, n * W * (0.8 + 0.4 * R()), mix(d, c, R()).map(v => v * k), { rib, tip }); }
}
const PAINT = {
  figA: (x, n, R) => clump(x, n, R, { N: 120, L: 0.21, W: 0.05, c: [96, 118, 48], d: [52, 84, 34] }), figB: (x, n, R) => clump(x, n, R, { N: 100, L: 0.24, W: 0.058, c: [112, 122, 56], d: [60, 90, 36] }),
  jac(x, n, R, green) { for (let i = 0; i < 330; i++) { const t = i / 330, a = R() * TAU, q = 0.43 * Math.sqrt(R()) * (0.86 + 0.2 * sin(a * 4 + 2)), px = n * (0.5 + cos(a) * q), py = n * (0.5 + sin(a) * q), b = 0.62 + 0.5 * t + 0.16 * (R() - 0.5), h = R(), s = n * 0.034 * (0.8 + 0.5 * R()), c = mix([134, 98, 196], [176, 146, 226], h); if (green && i % 5 === 0) { leaf(x, px, py, R() * TAU, n * 0.13, n * 0.017, [112 * b, 130 * b, 58 * b], { rib: false }); continue; } x.save(); x.translate(px, py); x.rotate(PI / 2 + (R() - 0.5) * 2.2); x.fillStyle = mul(c, b); x.beginPath(); x.moveTo(-s, -s * 0.3); x.quadraticCurveTo(s * 0.6, -s * 0.5, s * 1.35, -s * 0.95); x.quadraticCurveTo(s * 1.6, 0, s * 1.35, s * 0.95); x.quadraticCurveTo(s * 0.6, s * 0.5, -s, s * 0.3); x.fill(); x.fillStyle = mul(c, b * 1.22); x.beginPath(); x.ellipse(s * 1.2, 0, s * 0.42, s * 0.8, 0, 0, 7); x.fill(); x.fillStyle = mul(c, b * 0.55); x.beginPath(); x.ellipse(s * 1.24, 0, s * 0.18, s * 0.4, 0, 0, 7); x.fill(); x.restore(); } },
  jacLeaf(x, n, R) { stem(x, [[n / 2, n], [n / 2, n * 0.05]], n * 0.012, '#6d7a3c'); for (let i = 0; i < 17; i++) { const t = i / 17, y = n * (0.95 - 0.88 * t), L = n * 0.44 * sin(PI * min(1, 0.25 + t * 0.75)); for (const s of [-1, 1]) for (let j = 0; j < 13; j++) { const u = (j + 0.6) / 13, b = 0.8 + 0.35 * R(); x.fillStyle = rgb(104 * b, 132 * b, 56 * b); x.beginPath(); x.ellipse(n / 2 + s * L * u, y - L * 0.32 * u, n * 0.012, n * 0.018, s * 0.5, 0, 7); x.fill(); } } },
  planeA: (x, n, R) => clump(x, n, R, { N: 170, L: 0.15, W: 0.048, c: [138, 152, 60], d: [78, 112, 42], tip: 0.5 }), planeB: (x, n, R) => clump(x, n, R, { N: 130, L: 0.17, W: 0.055, c: [160, 164, 72], d: [92, 124, 48], tip: 0.5 }),
  palm(x, n, R) { stem(x, [[n / 2, n], [n / 2, n * 0.02]], n * 0.03, '#a29a55'); for (let i = 0; i < 74; i++) { const t = i / 74, y = n * (0.98 - 0.94 * t), L = n * 0.47 * sin(PI * min(1, 0.18 + t * 0.78)) ** 0.7, b = 0.65 + 0.45 * R(); for (const s of [-1, 1]) leaf(x, n / 2, y, s > 0 ? -0.62 - 0.3 * t : PI + 0.62 + 0.3 * t, L * (0.9 + 0.15 * R()), n * 0.011, [126 * b, 142 * b, 66 * b], { rib: false }); } },
  box: (x, n, R) => clump(x, n, R, { N: 260, L: 0.085, W: 0.03, c: [118, 146, 52], d: [58, 94, 34], rib: false, tip: 0.55 }),
  rose: (x, n, R) => { stem(x, [[n / 2, n], [n * 0.47, n * 0.5], [n / 2, n * 0.2]], n * 0.018, '#6a6a35'); clump(x, n, R, { N: 74, L: 0.19, W: 0.065, c: [104, 132, 58], d: [52, 88, 40], tip: 0.55 }); },
  reed(x, n, R, tail) { for (let i = 0; i < 34; i++) { const b = 0.55 + 0.6 * i / 34, x0 = n * (0.3 + 0.4 * R()), a = (R() - 0.5) * 0.55, L = n * (0.55 + 0.42 * R()), w = n * (0.012 + 0.008 * R()), tx = x0 + a * L, bend = (R() - 0.5) * n * 0.1, dry = R() < 0.3, c = dry ? [176, 156, 92] : [112, 140, 62]; x.fillStyle = mul(c, b); x.beginPath(); x.moveTo(x0 - w, n); x.quadraticCurveTo(x0 + a * L * 0.4 - w + bend, n - L * 0.6, tx, n - L); x.quadraticCurveTo(x0 + a * L * 0.4 + w + bend, n - L * 0.6, x0 + w, n); x.fill(); } if (tail) for (let i = 0; i < 4; i++) { const px = n * (0.32 + 0.12 * i), t = n * (0.05 + 0.12 * R()); stem(x, [[px, n], [px + 4, t]], n * 0.009, '#8c8a4a'); stem(x, [[px + 3.4, t + n * 0.05], [px + 2.6, t + n * 0.2]], n * 0.036, '#6b4224'); stem(x, [[px + 2.6, t + n * 0.06], [px + 1.8, t + n * 0.19]], n * 0.01, '#94683f'); } },
  lavender(x, n, R) { for (let i = 0; i < 40; i++) { const x0 = n * (0.42 + 0.16 * R()), a = (R() - 0.5) * 0.9, L = n * (0.55 + 0.38 * R()), tx = x0 + a * L * 0.8, ty = n - L, b = 0.65 + 0.5 * i / 40; stem(x, [[x0, n], [(x0 + tx) / 2 + 3, n - L * 0.5], [tx, ty]], n * 0.008, mul([132, 146, 104], b)); for (let k = 0; k < 9; k++) { const t = k / 9 * 0.3, px = tx + (x0 - tx) * t, py = ty + (n - ty) * t; x.fillStyle = mul(mix([118, 88, 178], [164, 134, 214], R()), b); x.beginPath(); x.ellipse(px + (R() - 0.5) * n * 0.022, py, n * 0.016, n * 0.013, R(), 0, 7); x.fill(); } } },
  daisy(x, n, R) { clump(x, n, R, { N: 110, L: 0.14, W: 0.032, c: [120, 146, 62], d: [66, 100, 40], rib: false }); for (let i = 0; i < 17; i++) { const a = i * 2.4, q = n * 0.36 * Math.sqrt((i + 0.6) / 17), px = n / 2 + cos(a) * q, py = n / 2 + sin(a) * q, r = n * (0.05 + 0.018 * R()), b = 0.86 + 0.18 * R(); x.fillStyle = rgb(250 * b, 250 * b, 250 * b); for (let p = 0; p < 9; p++) { x.beginPath(); x.ellipse(px + cos(p * 0.698) * r * 0.62, py + sin(p * 0.698) * r * 0.62, r * 0.46, r * 0.24, p * 0.698, 0, 7); x.fill(); } x.fillStyle = '#c98f28'; x.beginPath(); x.arc(px, py, r * 0.27, 0, 7); x.fill(); } },
  tuft(x, n, R) { for (let i = 0; i < 70; i++) { const b = 0.6 + 0.5 * i / 70, x0 = n * (0.3 + 0.4 * R()), a = (R() - 0.5) * 1.5, L = n * (0.4 + 0.5 * R()), w = n * 0.012; x.fillStyle = mul(mix([92, 122, 40], [150, 158, 66], R()), b); x.beginPath(); x.moveTo(x0 - w, n); x.quadraticCurveTo(x0 + a * L * 0.2, n - L * 0.7, x0 + a * L * 0.6, n - L); x.quadraticCurveTo(x0 + a * L * 0.2 + w * 2, n - L * 0.6, x0 + w, n); x.fill(); } },
  petal(x, n) { [[164, 130, 220], [206, 56, 74], [238, 226, 206], [150, 142, 60]].forEach((c, i) => leaf(x, n * (0.125 + 0.25 * i), n * 0.94, -PI / 2, n * 0.86, n * 0.1, c, { rib: i === 3 })); },
};
const LIST = [['figA'], ['figB'], ['jac', false], ['jac', true], ['jacLeaf'], ['planeA'], ['planeB'], ['palm'], ['box'], ['rose'], ['reed', false], ['reed', true], ['lavender'], ['daisy'], ['tuft'], ['petal']];
export const atlas = size => made.atlas || drain(atlasSteps(size));
export function* atlasSteps(size = 1024) {
  if (textureMode !== 'original') size = Math.min(size, 512);
  if (made.atlas) return made.atlas; const n = size / 4, out = new Uint8Array(size * size * 4);
  for (const [k, [fn, ...a]] of LIST.entries()) { yield;
    const c = canvas(n, n), x = c.getContext('2d', { willReadFrequently: true }), pad = n * 0.03; x.translate(pad, pad); x.scale(1 - 2 * pad / n, 1 - 2 * pad / n); PAINT[fn](x, n, rng(k * 7 + 3), ...a);
    const d = x.getImageData(0, 0, n, n).data; let m = [0, 0, 0], w = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) { m[0] += d[i]; m[1] += d[i + 1]; m[2] += d[i + 2]; w++; } m = m.map(v => v / max(1, w)); const ox = (k % 4) * n, oy = size - ((k >> 2) + 1) * n;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const s = (j * n + i) * 4, o = ((oy + n - 1 - j) * size + ox + i) * 4, al = d[s + 3], q = al / 255; for (let e = 0; e < 3; e++) out[o + e] = al > 8 ? d[s + e] * q + m[e] * (1 - q) : m[e]; out[o + 3] = al; }     // no dark rims
  }
  const t = new THREE.DataTexture(out, size, size); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return made.atlas ||= t;
}
const tex = (c, wrap = true) => { const t = new THREE.CanvasTexture(c); if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.minFilter = THREE.LinearMipmapLinearFilter; return t; };
const tiled = (n, x, y, r, f) => { for (const a of [-n, 0, n]) for (const b of [-n, 0, n]) if (x + a > -r && x + a < n + r && y + b > -r && y + b < n + r) f(x + a, y + b); };
export function lawn(n = textureMode === 'original' ? 1024 : 768) {       // short mown grass, blade by blade. One tile = 1.8 m
  if (made.lawn) return made.lawn; const c = canvas(n, n), x = c.getContext('2d'), R = rng(12), u = n / 1024; x.fillStyle = '#4b5f24'; x.fillRect(0, 0, n, n); x.lineCap = 'round';
  for (let i = 0; i < 500; i++) { const r = (20 + 70 * R()) * u, px = R() * n, py = R() * n; x.fillStyle = R() < 0.5 ? 'rgba(112,124,48,.12)' : 'rgba(40,62,22,.14)'; tiled(n, px, py, r, (a, b) => { x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); }); }
  for (let i = 0; i < 15000; i++) { const t = i / 15000, px = R() * n, py = R() * n, a = R() * TAU, L = (9 + 17 * R()) * u, b = 0.55 + 0.62 * t + 0.2 * (R() - 0.5), q = R(), col = q < 0.16 ? [158, 146, 82] : q < 0.6 ? [104, 130, 48] : [126, 146, 58]; x.strokeStyle = mul(col, b); x.lineWidth = (1.3 + 1.5 * R()) * u; tiled(n, px, py, L, (e, f) => { x.beginPath(); x.moveTo(e, f); x.quadraticCurveTo(e + cos(a) * L * 0.6, f + sin(a) * L * 0.6, e + cos(a + 0.4) * L, f + sin(a + 0.4) * L); x.stroke(); }); }
  for (let i = 0; i < 26; i++) { const px = R() * n, py = R() * n; tiled(n, px, py, 12, (e, f) => { for (let k = 0; k < 3; k++) { x.fillStyle = 'rgb(108,142,66)'; x.beginPath(); x.arc(e + cos(k * 2.1) * 4.4 * u, f + sin(k * 2.1) * 4.4 * u, 4 * u, 0, 7); x.fill(); } }); }
  return made.lawn = tex(c);
}
export function gravel(n = 512) {      // crushed granite, raked. One tile = 1.3 m
  if (made.gravel) return made.gravel; const c = canvas(n, n), x = c.getContext('2d'), R = rng(23); x.fillStyle = '#a58b6b'; x.fillRect(0, 0, n, n);
  for (let i = 0; i < 9000; i++) { const b = 0.62 + 0.62 * R(), r = 0.8 + 3.6 * R() ** 3, px = R() * n, py = R() * n, q = R(), k = q < 0.6 ? [196, 168, 132] : q < 0.85 ? [168, 138, 112] : [150, 146, 142]; tiled(n, px, py, r + 2, (a, d) => { x.fillStyle = 'rgba(70,50,34,.35)'; x.beginPath(); x.arc(a + r * 0.3, d + r * 0.45, r * 1.1, 0, 7); x.fill(); x.fillStyle = mul(k, b); x.beginPath(); x.ellipse(a, d, r, r * 0.8, b * 5, 0, 7); x.fill(); }); }
  return made.gravel = tex(c);
}
export function brick(n = 512) {       // herringbone in old reds. One tile = 0.96 m, eight half bricks
  if (made.brick) return made.brick; const c = canvas(n, n), x = c.getContext('2d'), R = rng(31), s = n / 8; x.fillStyle = '#6e5a4a'; x.fillRect(0, 0, n, n); const tone = {};
  const lay = (i, j, w, h) => { const k = ((i % 8 + 8) % 8) + ',' + ((j % 8 + 8) % 8) + w, q = tone[k] ||= [0.74 + 0.4 * R(), R()], col = mix([168, 88, 62], [146, 98, 76], q[1]); x.fillStyle = mul(col, q[0]); x.beginPath(); x.roundRect(i * s + 2.5, j * s + 2.5, w * s - 5, h * s - 5, 5); x.fill(); x.fillStyle = 'rgba(255,226,190,.12)'; x.fillRect(i * s + 5, j * s + 4, w * s - 10, 4); x.fillStyle = 'rgba(30,14,8,.2)'; x.fillRect(i * s + 5, j * s + h * s - 8, w * s - 10, 4); };
  for (let j = -2; j < 10; j++) for (let i = -2; i < 10; i++) { const k = ((i - j) % 4 + 4) % 4; if (k === 0) lay(i, j, 2, 1); else if (k === 3) lay(i, j, 1, 2); }
  for (let i = 0; i < 2600; i++) { x.fillStyle = R() < 0.5 ? 'rgba(40,24,16,.16)' : 'rgba(240,214,180,.13)'; x.fillRect(R() * n, R() * n, 1 + 3 * R(), 1 + 2 * R()); }
  return made.brick = tex(c);
}
export const hedge = () => made.hedge || drain(hedgeSteps());
export function* hedgeSteps(n = 512) {       // a clipped face of small leaves. One tile = 0.8 m
  if (made.hedge) return made.hedge; const c = canvas(n, n), x = c.getContext('2d'), R = rng(41); x.fillStyle = '#1f3014'; x.fillRect(0, 0, n, n);
  for (let i = 0; i < 4600; i++) { if (i % 150 === 149) yield; const t = i / 4600, px = R() * n, py = R() * n, a = R() * TAU, L = 15 + 13 * R(), b = 0.36 + 0.72 * t + 0.2 * (R() - 0.5), k = mix([62, 98, 34], [126, 148, 56], R()).map(v => v * b); tiled(n, px, py, L + 4, (e, f) => leaf(x, e, f, a, L, L * 0.33, k, { rib: false, tip: 0.55 })); }
  return made.hedge ||= tex(c);
}
export function bark(n = 512) {        // grey and neutral, tinted per tree
  if (made.bark) return made.bark; const c = canvas(n, n), x = c.getContext('2d'), R = rng(37); x.fillStyle = '#9a948a'; x.fillRect(0, 0, n, n);
  for (let i = 0; i < 900; i++) { const px = R() * n, py = R() * n, L = 24 + 110 * R(), W = 3 + 9 * R(), b = 0.66 + 0.6 * R(), w = (R() - 0.5) * 16; tiled(n, px, py, L + 20, (e, f) => { x.fillStyle = 'rgba(48,40,34,.35)'; x.beginPath(); x.moveTo(e + 2, f); x.quadraticCurveTo(e + W + w + 4, f + L / 2, e + 3, f + L); x.quadraticCurveTo(e - W * 0.5 + w + 4, f + L / 2, e + 2, f); x.fill(); x.fillStyle = rgb(176 * b, 168 * b, 154 * b, 0.75); x.beginPath(); x.moveTo(e, f); x.quadraticCurveTo(e + W + w, f + L / 2, e, f + L); x.quadraticCurveTo(e - W * 0.5 + w, f + L / 2, e, f); x.fill(); }); }
  return made.bark = tex(c);
}
export const freeArt = () => { for (const k in made) { made[k].dispose?.(); delete made[k]; } };
export { made, canvas, tex, rgb, abs, hypot };
