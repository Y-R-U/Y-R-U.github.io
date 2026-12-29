// Per-person atlas (skin | outfit, 1024x512) and the two materials.
import * as THREE from 'three';
import { image } from './pack.js';

export const SKINS = {   // painted source + multiply tint
  fair: ['fair', '#fbf8f8'], light: ['light', '#f1f1f5'], olive: ['medium', '#f6e2cc'], tan: ['medium', '#dcc6b6'], medium: ['medium', '#efeae8'],
  brown: ['medium', '#b08a74'], dark: ['dark'], deep: ['dark'],      // these two: DEEP
};
export const HAIRCOL = { black: '#1a1614', darkbrown: '#33241b', brown: '#543a29', chestnut: '#6b4027', auburn: '#7a3e22', blond: '#b08d5c', grey: '#9a9894', white: '#d6d3cc' };
export const EYECOL = { brown: '#5b3a20', dark: '#38241a', hazel: '#7a6034', green: '#6a7a4c', blue: '#5f86a4', grey: '#7d8a92' };
const mix = (a, b, k) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();

function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function tint(g, [x, y, w, h], col) { g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = col; g.fillRect(x, y, w, h); g.restore(); }
function mask(img, channel, col, gain = 1) {     // grey mask channel -> coloured layer with alpha
  const c = canvas(img.width, img.height), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height), k = new THREE.Color(col).convertLinearToSRGB(), p = d.data;
  for (let i = 0; i < p.length; i += 4) { const v = p[i + channel]; p[i] = k.r * 255; p[i + 1] = k.g * 255; p[i + 2] = k.b * 255; p[i + 3] = Math.min(255, v * gain); }
  g.putImageData(d, 0, 0); return c;
}
const up = ([x, y, w, h], ox = 0) => [ox + x, 512 - y - h, w, h];

function eye(g, r, col, deep) {
  const [x, y, w, h] = r, cx = x + w / 2, cy = y + h / 2, R = w / 2 * 0.555;      // 0.82 rad from centre to edge, iris half angle 0.455 rad
  const s = g.createRadialGradient(cx, cy, R * 0.8, cx, cy, w * 0.52); s.addColorStop(0, deep ? '#d6cdc2' : '#e3ddd6'); s.addColorStop(0.55, deep ? '#cbbdaf' : '#dbd0c7'); s.addColorStop(1, '#b98f82'); g.fillStyle = s; g.fillRect(x, y, w, h);
  g.save(); g.beginPath(); g.arc(cx, cy, R * 1.04, 0, 7); g.clip();
  const dk = mix(col, '#0b0806', 0.72), lt = mix(col, '#e8d2a4', deep ? 0.12 : 0.28), i = g.createRadialGradient(cx, cy, R * 0.3, cx, cy, R * 1.04);
  i.addColorStop(0, mix(col, '#2a1a0e', 0.35)); i.addColorStop(0.35, lt); i.addColorStop(0.72, col); i.addColorStop(0.9, dk); i.addColorStop(1, 'rgba(60,45,38,0.15)'); g.fillStyle = i; g.fillRect(x, y, w, h);
  g.globalAlpha = 0.35; for (let k = 0; k < 70; k++) { const a = k * 2.399, q = 0.42 + 0.12 * Math.sin(k * 7.1); g.strokeStyle = k % 3 ? dk : lt; g.lineWidth = 0.7; g.beginPath(); g.moveTo(cx + Math.cos(a) * R * q, cy + Math.sin(a) * R * q); g.lineTo(cx + Math.cos(a + 0.05) * R * 0.9, cy + Math.sin(a + 0.05) * R * 0.9); g.stroke(); }
  const low = g.createRadialGradient(cx, cy + R * 0.62, 0, cx, cy + R * 0.62, R * 0.75); low.addColorStop(0, `rgba(255,238,205,${deep ? 0.14 : 0.34})`); low.addColorStop(1, 'rgba(255,238,205,0)'); g.globalAlpha = 1; g.fillStyle = low; g.fillRect(x, y, w, h);
  g.restore(); const p = g.createRadialGradient(cx, cy, R * 0.33, cx, cy, R * 0.43); p.addColorStop(0, '#060505'); p.addColorStop(1, 'rgba(6,5,5,0)'); g.fillStyle = p; g.beginPath(); g.arc(cx, cy, R * 0.45, 0, 7); g.fill();
}
// the painted skins have brown pits round the eyes: the broad shadow is halved, the fine lines stay
async function sockets(g, turn) {
  const X = 128, Y = 120, W = 260, H = 78, d = g.getImageData(X, Y, W, H), p = d.data, s = canvas(W / 10, H / 6), b = canvas(W, H), h = s.getContext('2d'), k = b.getContext('2d'); h.imageSmoothingQuality = 'high'; h.drawImage(g.canvas, X, Y, W, H, 0, 0, W / 10, H / 6); k.drawImage(s, 0, 0, W, H);
  const q = k.getImageData(0, 0, W, H).data, f = g.getImageData(236, 96, 40, 20).data, c = [0, 0, 0]; for (let i = 0; i < f.length; i += 4) for (let j = 0; j < 3; j++) c[j] += f[i + j] * 4 / f.length;
  for (let y = 0; y < H; y++) { if (!(y & 7)) await turn?.(); const v = (y + Y - 164) / (y + Y < 164 ? 30 : 20); for (let x = 0; x < W; x++) { const u = Math.min(Math.abs(x + X - 211), Math.abs(x + X - 305)) / 34, r = u * u + v * v; if (r > 3.2) continue; const i = (y * W + x) * 4, w = Math.exp(-r * 1.1); if (w > 0.03) for (let j = 0; j < 3; j++) p[i + j] = Math.min(255, p[i + j] * Math.min(1.6, Math.max(1, c[j] / Math.max(8, q[i + j]))) ** (0.55 * w)); } }
  g.putImageData(d, X, Y);
}
// Even skin: what lies between a fine line and the whole face (blotches, painted shadows) is taken back to the colour of the cheeks and forehead; lines stay, a little lighter. Lips, nostrils and lids are left alone.
const soft = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, spot = (x, y, cx, cy, rx, ry) => { const u = (x - cx) / rx, v = (y - cy) / ry; return Math.exp(-(u * u + v * v)); };
const FX = 72, FY = 64, FW = 368, FH = 304; let faceMask = null;      // where on the face, and how much; the same for everybody
async function maskOf(turn) {
  const m = new Float64Array(FW * FH); for (let y = 0; y < FH; y++) { if (!(y & 7)) await turn?.(); for (let x = 0; x < FW; x++) {
    const ax = x + FX, ay = y + FY; m[y * FW + x] = soft(72, 130, ax) * soft(440, 385, ax) * soft(80, 104, ay) * soft(366, 320, ay) * (1 - spot(ax, ay, 258, 271, 34, 22)) * (1 - 0.8 * spot(ax, ay, 258, 224, 20, 9)) * (1 - 0.85 * Math.max(spot(ax, ay, 211, 168, 17, 7), spot(ax, ay, 305, 168, 17, 7))); } } return m;
}
async function even(g, wide, mid, from = null, turn = null) {      // from: another face whose fine lines are laid over this one
  const X = FX, Y = FY, W = FW, H = FH, mask = faceMask ||= await maskOf(turn), d = g.getImageData(X, Y, W, H), p = d.data, blur = async (g, n) => { const s = canvas(W / n, H / n), b = canvas(W, H), h = s.getContext('2d'), k = b.getContext('2d', { willReadFrequently: true }); h.imageSmoothingQuality = k.imageSmoothingQuality = 'high'; h.drawImage(g.canvas, X, Y, W, H, 0, 0, s.width, s.height); k.drawImage(s, 0, 0, W, H); await turn?.(); return k.getImageData(0, 0, W, H).data; }, A = await blur(g, 4), B = await blur(g, 16), c = [0, 0, 0]; let F = null, M;
  if (from) { const q = canvas(512, 512), h = q.getContext('2d', { willReadFrequently: true }); h.drawImage(from, 0, 0, 512, 512); F = h.getImageData(X, Y, W, H).data; await turn?.(); M = await blur(h, 5); }
  for (const [x, y] of [[236, 96], [150, 220], [330, 220]]) { const f = g.getImageData(x, y, 36, 24).data; for (let i = 0; i < f.length; i += 4) for (let j = 0; j < 3; j++) c[j] += f[i + j] * 4 / f.length / 3; }
  const T = new Float32Array(1024); for (let i = 0; i < 1024; i++) T[i] = Math.log(Math.max(i, 1) / 128); const ln = v => T[v * 128 | 0], X4 = new Float32Array(2048); for (let i = 0; i < 2048; i++) X4[i] = Math.exp((i - 1024) / 512);      // ratios up to eight
  const far = c.map(q => Float64Array.from({ length: 256 }, (_, b) => wide * ln(Math.min(7.9, q / Math.max(6, b)))));
  for (let y = 0; y < H; y++) { if (!(y & 7)) await turn?.(); for (let x = 0; x < W; x++) {
    const w = mask[y * W + x]; if (w < 0.02) continue; const i = (y * W + x) * 4, line = F ? 0.9 * ln(Math.min(7.9, Math.max(1, F[i + 1]) / Math.max(6, M[i + 1]))) : 0;
    for (let j = 0; j < 3; j++) { const b = B[i + j]; p[i + j] = Math.max(1, p[i + j]) * X4[Math.max(0, Math.min(2047, 1024.5 + 512 * w * (far[j][b] + mid * ln(Math.min(7.9, Math.max(6, b) / Math.max(6, A[i + j]))) + line))) | 0]; }
  } }
  g.putImageData(d, X, Y);
}
// The upper lids are a narrow strip while the eye is open and four times as high when it is closed: the painted folds in it would be drawn out into creases.
// One smooth colour there, a little darker at the lashes and in the fold. EDGE, FOLD: lash line and fold in points of the picture, by points outward from the middle of the eye.
const lid = (T, x) => { let i = 1; while (i < T.length - 1 && x > T[i][0]) i++; const a = T[i - 1], b = T[i], k = Math.min(1, Math.max(0, (x - a[0]) / (b[0] - a[0]))); return a[1] + (b[1] - a[1]) * k; };
const EDGE = [[-16, 168.5], [-12, 167], [-7, 165], [-3.5, 163.3], [0, 162], [4, 161.6], [8, 162], [11, 163], [13, 164], [16, 166.5], [20, 167], [27, 167.5]], FOLD = [[-16, 164.5], [-12, 162.5], [-9, 160.6], [-5, 158], [0, 156.2], [4, 155.8], [9, 156.8], [13, 158.5], [16, 161], [20, 162.5], [27, 163.5]];
function lids(g, fold, red) {
  const X = 178, Y = 146, W = 156, H = 28, d = g.getImageData(X, Y, W, H), p = d.data, o = p.slice(), f = g.getImageData(236, 96, 40, 20).data, c = [0, 0, 0]; for (let i = 0; i < f.length; i += 4) for (let j = 0; j < 3; j++) c[j] += f[i + j] * 4 / f.length;
  for (const [m, s] of [[300, 1], [212, -1]]) { const R = []; for (let x = -20; x <= 30; x++) { const y = Math.round(lid(FOLD, x)) - 4, r = [0, 0, 0]; for (let k = -1; k < 2; k++) for (let j = 0; j < 3; j++) r[j] += o[((y + k - Y) * W + m + s * x - X) * 4 + j] / 3; R.push(r); }
    for (let x = -18; x <= 27; x++) { const e = lid(EDGE, x), u = lid(FOLD, x), a = [0, 0, 0]; let n = 0; for (let k = -9; k <= 9; k++) { const r = R[x + 20 + k]; if (r) { const w = 10 - Math.abs(k); n += w; for (let j = 0; j < 3; j++) a[j] += r[j] * w; } }
      for (let y = Math.floor(u) - 3; y <= e + 3; y++) { const t = (e - y) / (e - u), w = soft(-18, -11, x) * soft(27, 18, x) * soft(1.5, 0.95, t) * soft(e + 3, e + 1, y); if (w <= 0) continue; const k = (1 - 0.20 * soft(0.16, -0.05, t)) * (1 - fold * Math.exp(-(((t - 1) / 0.28) ** 2))), i = ((y - Y) * W + m + s * x - X) * 4; for (let j = 0; j < 3; j++) p[i + j] += ((a[j] / n * 0.7 + c[j] * 0.3) * k * (j ? 1 - red : 1) - p[i + j]) * w; } } }
  g.putImageData(d, X, Y);
}
// the same strip in the relief, laid flat. k: size of that picture against the skin
function flatLids(h, k) { h.save(); h.scale(k, k); h.filter = 'blur(1px)'; h.fillStyle = '#8080ff'; for (const [m, s] of [[300, 1], [212, -1]]) { h.beginPath(); for (let x = -16; x <= 19; x++) h.lineTo(m + s * x, lid(FOLD, x) - 0.5); for (let x = 19; x >= -16; x--) h.lineTo(m + s * x, lid(EDGE, x) + 1.5); h.fill(); } h.restore(); }
// dark skin: the painted picture is far too deep to be lit; the cheeks get this colour and everything else keeps its distance to them
const DEEP = { dark: [127, 96, 80], deep: [104, 78, 65] };
async function deepen(g, to, turn = null) {
  const c = [0, 0, 0]; for (const [x, y] of [[236, 96], [150, 220], [330, 220]]) { const f = g.getImageData(x, y, 36, 24).data; for (let i = 0; i < f.length; i += 4) for (let j = 0; j < 3; j++) c[j] += f[i + j] * 4 / f.length / 3; }
  const L = to.map((t, j) => Uint8ClampedArray.from({ length: 256 }, (_, v) => t * (v / c[j]) ** (v > c[j] ? 0.8 : 0.72)));
  for (const r of [[0, 0, 512, 340], [0, 340, 400, 172]]) { const d = g.getImageData(...r), p = d.data; for (let i = 0; i < p.length; i += 4) for (let j = 0; j < 3; j++) p[i + j] = L[j][p[i + j]]; g.putImageData(d, r[0], r[1]); await turn?.(); }
}
// an empty corner of the picture: upper row above, lower row below
export const TEETH = [456, 102, 52, 44];
function teeth(g, [x, y, w, h]) {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = '#5a211f'; g.fillRect(x, y, w, h);
  const row = (top, tip, W) => {
    const l = g.createLinearGradient(0, top, 0, tip); l.addColorStop(0, '#8d6a5a'); l.addColorStop(0.3, '#d6cab8'); l.addColorStop(0.85, '#dcd4c5'); l.addColorStop(1, '#c4beb3'); g.fillStyle = l; g.fillRect(x, Math.min(top, tip), w, Math.abs(tip - top));
    let a = 0; g.fillStyle = 'rgba(96,66,52,0.34)'; for (const k of W) { for (const s of [-1, 1]) { const c = x + w / 2 + s * a; g.fillRect(c - 0.4, Math.min(top, tip), 0.8, Math.abs(tip - top)); g.beginPath(); g.moveTo(c - 1.3, tip); g.lineTo(c + 1.3, tip); g.lineTo(c, tip + (top - tip) * 0.14); g.fill(); } a += k; }
  };
  row(y + h * 0.13, y + h * 0.49, [10.5, 7.5, 5]); row(y + h * 0.86, y + h * 0.53, [6.5, 6.5, 6.5, 4]); g.restore();
}
function badge(g, [x, y, w, h], name, role) {
  g.fillStyle = '#f4f5f3'; g.fillRect(x, y, w, h); g.fillStyle = '#2D6FA8'; g.fillRect(x, y + h * 0.05, w, h * 0.2); g.fillStyle = '#fff'; g.font = 'bold 9px Arial'; g.textAlign = 'center'; g.fillText('WARD', x + w / 2, y + h * 0.19);
  g.fillStyle = '#c3ced4'; g.fillRect(x + w * 0.31, y + h * 0.31, w * 0.38, h * 0.32); g.fillStyle = '#8a6a55'; g.beginPath(); g.arc(x + w / 2, y + h * 0.43, w * 0.09, 0, 7); g.fill(); g.fillStyle = '#4b6f92'; g.fillRect(x + w * 0.36, y + h * 0.54, w * 0.28, h * 0.09);
  g.fillStyle = '#27343a'; g.font = 'bold 12px Arial'; g.fillText(name, x + w / 2, y + h * 0.77); g.font = '8px Arial'; g.fillText(role, x + w / 2, y + h * 0.88);
}

// plain dark cloth and black shoes out of jeans: the folds stay, the wash goes
async function uniform(g, r, col, turn = null) {
  const k = new THREE.Color(col).convertLinearToSRGB(), rgb = [k.r * 255, k.g * 255, k.b * 255];
  for (const n of ['ll', 'lr']) { const d = g.getImageData(...r[n]), p = d.data; let sum = 0; for (let i = 0; i < p.length; i += 4) sum += p[i + 1]; sum /= p.length / 4; for (let i = 0; i < p.length; i += 4) { const l = Math.min(1.12, 0.45 + 0.55 * Math.sqrt(p[i + 1] / sum)); for (let j = 0; j < 3; j++) p[i + j] = rgb[j] * l; } g.putImageData(d, r[n][0], r[n][1]); await turn?.(); }
  tint(g, r.shoe, '#55565e');
}
export async function atlas({ sex, outfit, file, P, C, eyeCol, hairCol, skin, brow, stubble, aged, colors, lod, turn }) {
  const [src, tone] = SKINS[skin] || SKINS.light, tex = aged && src !== 'dark' ? 'old' : src === 'light' && sex === 'woman' ? 'fair' : src;
  const [sk, skn, cl, cln, br, st, lined] = await Promise.all([image(`skin_${sex}_${tex}`), image(`skin_${sex}_n`), image(`outfit_${sex}_${file}`), image(`outfit_${sex}_${file}_n`), image(`brow_${sex}`), image('stubble'), aged && src === 'dark' ? image(`skin_${sex}_old`) : null]);
  const c = canvas(1024, 512), g = c.getContext('2d'); g.drawImage(sk, 0, 0); await sockets(g, turn); await turn?.(); if (tex === 'old') await even(g, 0.55, 0.5, null, turn); else if (src === 'dark') await even(g, 0.5, 0.45, lined, turn); else if (sex === 'man' || src === 'medium') await even(g, 0.35, 0.4, null, turn); await turn?.(); lids(g, tex === 'fair' ? 0.22 : 0.1, tex === 'fair' ? 0.05 : 0.02); await turn?.(); if (src === 'dark') await deepen(g, DEEP[skin], turn); else tint(g, [0, 0, 512, 512], tone);
  await turn?.(); if (sex === 'man' && stubble > 0) { g.globalAlpha = stubble; g.imageSmoothingEnabled = true; g.drawImage(mask(st, 0, src === 'dark' ? '#120d0b' : '#3c3632'), 0, 0, 512, 362); g.globalAlpha = 1; }
  await turn?.(); const [x0, y0, x1, y1] = P.brow[sex]; g.globalAlpha = 0.72; g.drawImage(mask(br, brow, src === 'dark' ? hairCol.clone().lerp(new THREE.Color('#1c130e'), 0.62) : hairCol, 1.1), x0, 512 - y1, x1 - x0, y1 - y0); g.globalAlpha = 1;
  await turn?.(); teeth(g, up(TEETH)); eye(g, up(P.rects.eye), eyeCol, src === 'dark');
  await turn?.(); g.drawImage(cl, 512, 0); const r = Object.fromEntries(Object.entries(C.rects).map(([k, v]) => [k, up(v, 512)]));
  for (const k of ['front', 'back', 'sl', 'sr']) tint(g, [r[k][0], r[k][1] - 2, r[k][2], r[k][3] + 2], colors.top);      /* some corners lie just above their piece */ for (const k of ['ll', 'lr']) tint(g, r[k], colors.leg);
  if (colors.hood) tint(g, r.badge, colors.top); if (colors.shoe) tint(g, r.shoe, colors.shoe);
  if (colors.uniform) { await turn?.(); await uniform(g, r, colors.uniform, turn); }
  if (outfit === 'nurse') { badge(g, r.badge, colors.name, 'NURSE'); g.fillStyle = '#1f3e63'; g.fillRect(...r.lany); g.fillStyle = '#dfe7ec'; for (let i = 0; i < 9; i++) g.fillRect(r.lany[0] + 12 + i * 22, r.lany[1] + 4, 9, 2); }
  if (outfit === 'patient') { g.fillStyle = '#f2f3f1'; g.fillRect(...r.band); g.fillStyle = '#30383c'; g.font = '7px Arial'; g.fillText('BAY 3   014-882', r.band[0] + 30, r.band[1] + 9); for (let i = 0; i < 16; i++) g.fillRect(r.band[0] + 108 + i * 2.3, r.band[1] + 4, i % 3 ? 1 : 1.6, 6); }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  let normalMap = null;
  await turn?.(); if (lod !== 'low') { const n = canvas(768, 384), h = n.getContext('2d'); h.drawImage(skn, 0, 0); flatLids(h, skn.width / 512); h.drawImage(cln, 384, 0); normalMap = new THREE.CanvasTexture(n); normalMap.anisotropy = 4; }
  return { map, normalMap, deep: src === 'dark' ? 1 : 0, px: 1024 * 512 + (normalMap ? 768 * 384 : 0) };
}
const hairTex = new Map();
export async function hairTexture(name) {
  const img = await image('hair_' + name); if (hairTex.has(name)) return hairTex.get(name);
  const t = new THREE.CanvasTexture(img); t.flipY = true; const c = canvas(img.width, img.height); c.getContext('2d').drawImage(img, 0, 0); t.image = c; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true; hairTex.set(name, t); return t;
}

const FADE = 'if (uFade < 1.0 && uFade <= fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))))) discard;';
export function bodyMaterial({ map, normalMap, deep = 0, fade, hair, eyeRect }) {
  const m = new THREE.MeshStandardMaterial({ map, normalMap, roughness: 1, metalness: 0 }); m.name = 'person'; m.normalScale.set(1, 1);
  const [x, y, w, h] = eyeRect, uEye = { value: new THREE.Vector4(x / 1024, y / 512, w / 1024, h / 512) }, uScalp = { value: new THREE.Color(hair).multiplyScalar(deep ? 0.2 : 0.55) };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uFade: fade, uEye, uScalp, uDeep: { value: deep } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 kind; varying vec4 vKind;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvKind = kind;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uFade, uDeep; uniform vec4 uEye; uniform vec3 uScalp; varying vec4 vKind;')
      .replace('void main() {', `void main() { ${FADE}\n float kSkin = step(0.5, vKind.x), kEye = step(0.5, vKind.y), kCloth = (1.0 - kSkin) * step(0.6, vKind.w), kMouth = (1.0 - kSkin) * (1.0 - kEye) * step(0.40, vKind.w) * step(vKind.w, 0.46);`)
      .replace('#include <map_fragment>', `#include <map_fragment>
        diffuseColor.rgb *= vKind.z; diffuseColor.rgb = mix(diffuseColor.rgb, uScalp, kSkin * smoothstep(0.22, 0.90, vKind.w + 0.24 * (fract(sin(dot(vec2(floor(vMapUv.x * 1500.0 + vMapUv.y * 90.0), 1.0), vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * step(0.02, vKind.w)) * 0.88);
        vec2 eUv = (vMapUv - uEye.xy) / uEye.zw; float lidSh = mix(0.55, 1.0, smoothstep(0.80, 0.56, eUv.y)) * mix(0.78, 1.0, smoothstep(0.40, 0.2, abs(eUv.x - 0.5)));
        diffuseColor.rgb *= mix(1.0, lidSh, kEye);`)
      .replace('#include <roughnessmap_fragment>', `float redness = clamp((diffuseColor.r / max(diffuseColor.g, 0.01) - 2.1) * 0.8, 0.0, 1.0);
        float roughnessFactor = mix(mix(0.42, 0.88, vKind.w), 0.56 - 0.16 * redness + 0.25 * vKind.w, kSkin); roughnessFactor = mix(roughnessFactor, 0.06, kEye);`)
      .replace('vec3 totalDiffuse =', `{ vec3 alb = max(diffuseColor.rgb, vec3(0.004)), irr = (reflectedLight.directDiffuse + reflectedLight.indirectDiffuse) / alb; float lum = dot(irr, vec3(0.3333)), rim = 1.0 - saturate(dot(normal, normalize(vViewPosition)));
          vec3 skinIrr = irr * mix(vec3(1.06, 0.975, 0.93), vec3(1.0), smoothstep(0.25, 1.0, lum)) + lum * rim * rim * vec3(0.07, 0.024, 0.014);
          irr = mix(irr, skinIrr, kSkin) + irr * kCloth * 0.16 * rim * rim * rim; irr *= mix(1.0, min(1.0, 0.6 / max(lum, 0.01)), kMouth); reflectedLight.directSpecular *= 1.0 - 0.8 * kMouth;      // no sun behind the lips

          reflectedLight.indirectDiffuse = irr * alb; reflectedLight.directDiffuse = vec3(0.0); reflectedLight.indirectSpecular *= mix(1.0, 0.62, kSkin);
          // dark skin is read by its shine: broad and soft, on forehead, cheeks, nose and lips
          float sh = saturate(dot(normal, normalize(normalize(vViewPosition) + vec3(-0.22, 0.50, 0.55)))); sh *= sh; sh *= sh; sh *= sh; reflectedLight.directSpecular += uDeep * kSkin * lum * (0.022 * sh + 0.04 * sh * sh * sh) * vec3(1.0, 0.93, 0.84);
          // a window in the eye, wherever the light of the place comes from: up and to one side of whoever looks
          vec3 win = normalize(normalize(vViewPosition) + normalize(vec3(-0.24, 0.27, 0.93))); float gl = dot(normal, win); reflectedLight.directSpecular += kEye * (smoothstep(0.9915, 0.9965, gl) * 1.15 + smoothstep(0.90, 1.0, gl) * 0.05) * min(lum, 1.3) * vec3(1.0, 0.98, 0.95); }
        vec3 totalDiffuse =`);
  };
  m.customProgramCacheKey = () => 'person' + !!normalMap; return m;
}
export function hairMaterial({ map, fade }) {
  const m = new THREE.MeshStandardMaterial({ map, roughness: 0.55, metalness: 0, vertexColors: true, side: THREE.DoubleSide, alphaToCoverage: true }); m.name = 'personHair';
  m.onBeforeCompile = s => {
    s.uniforms.uFade = fade;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uFade;').replace('void main() {', `void main() { ${FADE}`)
      .replace('#include <alphatest_fragment>', 'diffuseColor.a = clamp((diffuseColor.a - 0.38) / max(fwidth(diffuseColor.a) * 1.4, 0.12) + 0.5, 0.0, 1.0); if (diffuseColor.a < 0.12) discard;')
      .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;')
      .replace('vec3 totalDiffuse =', 'float strand = texture2D(map, vMapUv).g; reflectedLight.directSpecular *= 2.2 * strand * strand; reflectedLight.indirectSpecular *= 0.35 + 1.5 * strand * strand;\n vec3 totalDiffuse =')
      .replace('#include <opaque_fragment>', '#include <opaque_fragment>\n gl_FragColor.a = diffuseColor.a;');
  };
  m.customProgramCacheKey = () => 'personHair'; return m;
}
