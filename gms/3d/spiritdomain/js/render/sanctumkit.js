import { Voxels, emis } from './model.js';
import { ramp, mix } from './gearmodels.js';

// The Sanctum courtyard as voxel props (1 voxel = 1/16 m). Coordinates in the layout are metres from its centre;
// the courtyard runs x -9..9, z -7..5.6, with the chapel on the north wall and the gate in the south one.
const V = (w, h, d) => new Voxels(w, h, d);
const hsh = (a, b, c = 0) => { let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const STONE = ['a89480', '9c8874', 'b4a08c', '948070'], MORTAR = '4c3c3c', COPE = 'd4c4a8', WOOD = ramp(['9c6c44', '5c3c2c', 'd8a870']);

// Coursed stone on the face the camera sees (+z), mortar between.
function masonry(v, x0, y0, z, w, h, seed, course = 6) {
  for (let y = y0; y < y0 + h; y++) {
    const row = ((y - y0) / course) | 0, joint = (y - y0) % course === course - 1; let x = x0 - ((row * 7) % 13), k = 0;
    while (x < x0 + w) { const len = 11 + ((hsh(row, k, seed) * 9) | 0), c = STONE[(hsh(k, row, seed + 1) * 4) | 0]; for (let i = Math.max(x, x0); i < Math.min(x + len, x0 + w); i++) v.set(i, y, z, joint || i === x + len - 1 ? MORTAR : c); x += len; k++; }
  }
}
export function floor() {
  const W = 288, D = 202, v = V(W, 1, D), cx = 144, cz = 112;
  for (let j = 0; j < D; j++) {
    const row = (j / 17) | 0, gz = j % 17 === 16, off = (row * 9) % 20;
    for (let i = 0; i < W; i++) {
      const col = ((i + off) / 21) | 0, gx = (i + off) % 21 === 20, r = Math.hypot(i - cx, j - cz);
      let c = gx || gz ? '5c4c48' : STONE[(hsh(col, row, 3) * 4) | 0];
      if (r < 40 && r > 22) c = ((Math.atan2(j - cz, i - cx) * 4 / Math.PI + 8) | 0) % 2 ? (r > 37 || r < 25 ? 'c8a070' : 'b88c5c') : r > 37 || r < 25 ? 'c8a070' : 'a87c54';
      if (!(gx || gz) && hsh(i, j, 9) < 0.012) c = '6c7c4c';
      v.set(i, 0, j, c);
    }
  }
  return { vox: v, pivot: [cx, 0, cz] };
}
// The north wall, with the chapel at its middle: a rose window lit from inside and an open door.
export function northWall() {
  const W = 288, H = 106, D = 34, v = V(W, H, D), back = 8;
  v.box(0, 0, 0, W, 40, back, STONE[1]); masonry(v, 0, 0, back - 1, W, 40, 1); v.box(0, 40, 0, W, 2, back + 1, COPE);
  for (let x = 0; x < W; x += 24) v.box(x, 42, 0, 12, 3, back, COPE);
  const c0 = 100, cw = 88, cd = 26;
  v.box(c0, 0, 0, cw, 80, cd, STONE[0]); masonry(v, c0, 0, cd - 1, cw, 80, 2, 7);
  for (let y = 80; y < H; y++) { const half = Math.round((cw / 2 + 4) * (1 - (y - 80) / (H - 80))); v.box(c0 + cw / 2 - half, y, 0, half * 2, 1, cd + 1, y > H - 3 ? COPE : y % 2 ? '7c5c4c' : '8c6c5c'); }
  v.box(c0 - 4, 78, 0, cw + 8, 3, cd + 2, COPE);
  for (const x of [c0 - 3, c0 + cw - 3]) { v.box(x, 0, cd - 4, 6, 82, 6, STONE[2]); v.box(x, 82, cd - 4, 6, 3, 6, COPE); }
  const mx = c0 + cw / 2, wy = 58;
  for (let y = wy - 12; y <= wy + 12; y++) for (let x = mx - 12; x <= mx + 12; x++) { const r = Math.hypot(x - mx, y - wy), a = Math.atan2(y - wy, x - mx); if (r > 12) continue; v.set(x, y, cd - 1, r > 10.5 ? COPE : r < 2.5 ? emis('fff0c0') : Math.abs(Math.sin(a * 4)) < 0.22 || Math.abs(r - 7) < 0.6 ? '4c3030' : emis(((a * 4 / Math.PI + 8) | 0) % 2 ? 'ffc060' : 'ff9c50')); }
  for (let y = 0; y < 44; y++) for (let x = mx - 13; x <= mx + 13; x++) { const top = y > 30 && Math.hypot(x - mx, y - 30) > 13; if (top) continue; const edge = Math.abs(x - mx) > 11 || (y > 30 && Math.hypot(x - mx, y - 30) > 11); v.set(x, y, cd - 1, edge ? COPE : y < 2 ? emis('ffb060') : y < 5 ? emis('8c4c2c') : '120a14'); for (let z = cd - 10; z < cd - 1; z++) if (!edge) v.set(x, y, z, null); }
  return { vox: v, pivot: [144, 0, 4] };
}
export function sideWall() {
  const L = 202, v = V(8, 26, L);
  v.box(0, 0, 0, 8, 22, L, STONE[1]); v.box(0, 22, 0, 8, 2, L, COPE);
  for (let z = 0; z < L; z += 2) for (let y = 0; y < 22; y++) if (((y / 6 | 0) + (z / 14 | 0)) % 2 === 0 && y % 6 === 5) v.set(0, y, z, MORTAR), v.set(7, y, z, MORTAR);
  for (let z = 0; z < L; z++) { const g = hsh(z >> 2, 1, 5); if (g < 0.55) { const n = 2 + ((g * 14) | 0); for (let y = 24 - n; y < 25; y++) v.set(g < 0.3 ? 0 : 7, y, z, y === 24 ? '5c8c4c' : g < 0.15 ? '3c6c3c' : '4c7c44'); v.set(3, 24, z, '5c8c4c'); if (g < 0.08) v.set(3, 25, z, 'e87c9c'); } }
  return { vox: v, pivot: [4, 0, 0] };
}
export function lowWall(len) {
  const v = V(len, 14, 8); v.box(0, 0, 0, len, 10, 8, STONE[0]); masonry(v, 0, 0, 7, len, 10, 4, 5); v.box(0, 10, 0, len, 2, 8, COPE);
  for (let x = 0; x < len; x++) if (hsh(x >> 1, 2, 7) < 0.35) { v.set(x, 12, 3 + (x % 3), '4c7c44'); if (hsh(x, 3, 7) < 0.12) v.set(x, 13, 4, emis('ffe27a')); }
  return { vox: v, pivot: [len / 2, 0, 4] };
}
export function gatePost() {
  const v = V(12, 40, 12); v.box(1, 0, 1, 10, 26, 10, STONE[2]); masonry(v, 1, 0, 10, 10, 26, 8, 6); v.box(0, 26, 0, 12, 2, 12, COPE);
  v.box(4, 28, 4, 4, 2, 4, '3c3040'); v.box(3, 30, 3, 6, 7, 6, '3c3040'); v.box(4, 31, 3, 4, 5, 6, emis('ffc870')); v.box(4, 31, 4, 4, 5, 4, emis('ffe8b0')); v.box(4, 37, 4, 4, 2, 4, '2c2030');
  return { vox: v, pivot: [6, 0, 6] };
}
export function lampPost() {
  const v = V(10, 46, 10), I = '2c2838'; v.box(3, 0, 3, 4, 3, 4, I); v.box(4, 3, 4, 2, 32, 2, I); v.box(2, 35, 2, 6, 1, 6, I);
  v.box(2, 36, 2, 6, 7, 6, I); v.box(3, 37, 2, 4, 5, 6, emis('ffc070')); v.box(2, 37, 3, 6, 5, 4, emis('ffc070')); v.box(3, 38, 3, 4, 3, 4, emis('fff0c0')); v.box(3, 43, 3, 4, 2, 4, I);
  return { vox: v, pivot: [5, 0, 5] };
}
export function bed(len, seed) {
  const v = V(18, 12, len); v.box(0, 0, 0, 18, 4, len, '7c5c44'); v.box(1, 0, 1, 16, 4, len - 2, '3c2c24');
  const F = ['e86c8c', 'ffd860', 'c8a0ff', 'ff9c50', 'f4f0e0'];
  for (let z = 1; z < len - 1; z++) for (let x = 1; x < 17; x++) { const h = hsh(x, z, seed); if (h < 0.45) { const t = 4 + ((h * 12) | 0); for (let y = 4; y < t; y++) v.set(x, y, z, y === t - 1 && h < 0.16 ? F[(h * 31 | 0) % 5] : h < 0.2 ? '3c7c3c' : '4c8c44'); } }
  return { vox: v, pivot: [9, 0, len / 2] };
}
export function tree() {
  const v = V(56, 80, 56), T = ramp(['6c4c3c', '3c2c2c']);
  v.box(25, 0, 25, 6, 38, 6, T.b); v.box(25, 0, 25, 2, 38, 6, T.l); v.box(22, 0, 22, 12, 3, 12, T.s);
  const G = (x, y, z, n) => (n > 0.55 ? '8cc06c' : n > 0 ? (hsh(x >> 1, y >> 1, z) < 0.5 ? '5c9c4c' : '6cac54') : n > -0.5 ? '4c8044' : '3c6038');
  v.ball(28, 50, 28, 20, 14, 19, G, 2.2); v.ball(17, 58, 26, 11, 10, 11, G, 2.2); v.ball(38, 60, 30, 12, 11, 12, G, 2.2); v.ball(28, 66, 26, 12, 10, 12, G, 2.2);
  for (let k = 0; k < 18; k++) { const x = (hsh(k, 1, 11) * 50 + 3) | 0, y = (hsh(k, 2, 11) * 30 + 40) | 0, z = 46; for (let q = z; q > 0; q--) if (v.get(x, y, q) >= 0) { v.set(x, y, q + 1, emis(k % 3 ? 'ffe8a0' : 'ffc8e0')); break; } }
  return { vox: v, pivot: [28, 0, 28] };
}
export function bench() {
  const v = V(36, 14, 10); for (const x of [2, 30]) v.box(x, 0, 2, 4, 7, 6, WOOD.s);
  v.box(0, 7, 1, 36, 2, 8, WOOD.b); v.box(0, 8, 1, 36, 1, 8, WOOD.l); v.box(0, 9, 0, 36, 5, 2, WOOD.b); v.box(0, 13, 0, 36, 1, 2, WOOD.l);
  return { vox: v, pivot: [18, 0, 5] };
}
export function lectern() {
  const v = V(16, 26, 14); v.box(6, 0, 5, 4, 16, 4, WOOD.s); v.box(3, 0, 3, 10, 2, 8, WOOD.b); v.box(1, 16, 2, 14, 3, 10, WOOD.b);
  for (let x = 2; x < 14; x++) for (let z = 3; z < 11; z++) v.set(x, 19 + (x === 8 ? 0 : 1), z, x === 8 ? '8c6c5c' : emis(z % 3 ? 'fff4dc' : 'e8dcc0'));
  v.box(13, 19, 9, 2, 3, 2, 'f4ecd8'); v.set(13, 22, 9, emis('ffd860')); v.set(14, 23, 9, emis('ffffff'));
  return { vox: v, pivot: [8, 0, 7] };
}
export function shelf() {
  const v = V(44, 40, 10); v.box(0, 0, 0, 44, 40, 10, WOOD.s); v.box(2, 2, 2, 40, 36, 8, '2a1c1c');
  const B = ['8c2c3c', '2c4c7c', '3c6c3c', 'c8a040', '6c3c7c', 'a85c2c', 'e8dcc0'];
  for (const y0 of [3, 15, 27]) { v.box(0, y0 - 1, 0, 44, 1, 10, WOOD.b); let x = 3; while (x < 41) { const w = 2 + ((hsh(x, y0, 4) * 3) | 0), h = 7 + ((hsh(y0, x, 4) * 4) | 0), c = B[(hsh(x, y0, 6) * 7) | 0]; v.box(x, y0, 3, Math.min(w, 41 - x), h, 6, c); v.box(x, y0 + h - 2, 8, Math.min(w, 41 - x), 1, 1, mix(c, 'ffffff', 0.4)); x += w + (hsh(x, y0, 8) < 0.2 ? 2 : 0); } }
  v.box(0, 38, 0, 44, 2, 10, WOOD.l); return { vox: v, pivot: [22, 0, 5] };
}
export function board() {
  const v = V(34, 34, 6); for (const x of [2, 29]) v.box(x, 0, 2, 3, 32, 3, WOOD.s);
  v.box(0, 12, 1, 34, 20, 3, WOOD.b); v.box(1, 13, 3, 32, 18, 1, '5c3c2c'); v.box(0, 31, 0, 34, 3, 5, WOOD.l);
  for (const [x, y, w, h, c] of [[3, 15, 8, 9, 'f4ecd8'], [13, 20, 7, 9, 'ffe8a0'], [22, 14, 9, 8, 'f4ecd8'], [5, 25, 6, 5, 'e8c8c8'], [23, 24, 7, 6, 'f4ecd8']]) { v.box(x, y, 4, w, h, 1, c); for (let k = 1; k < h - 1; k += 2) v.box(x + 1, y + k, 5, w - 2 - (k % 3), 1, 1, '8c7c70'); v.set(x + (w >> 1), y + h - 1, 5, 'c83c3c'); }
  return { vox: v, pivot: [17, 0, 3] };
}
export function cushion() {
  const v = V(24, 8, 22);
  v.ball(12, 2.5, 11, 10, 3, 9, (x, y, z, n) => (Math.abs(Math.hypot(x - 12, (z - 11) * 1.1) - 8.5) < 0.8 ? 'ffd86c' : n > 0.3 ? '8c5cb8' : '6c4c9c'), 2);
  v.box(19, 0, 15, 5, 2, 5, 'c8c8d8'); v.box(20, 1, 16, 3, 1, 3, emis('9ce8ff'));
  return { vox: v, pivot: [12, 0, 11] };
}
// The way into Endless: a door set in the wall that folds in on itself. Sealed until the Mimic is broken.
export function foldDoor(open) {
  const v = V(32, 56, 8), F = open ? '2c1c3c' : '5c5468';
  v.box(0, 0, 0, 32, 54, 8, STONE[2]); masonry(v, 0, 0, 7, 32, 54, 9, 6); v.box(0, 54, 0, 32, 2, 8, COPE);
  for (let y = 0; y < 46; y++) for (let x = 5; x < 27; x++) { const top = y > 34 && Math.hypot(x - 16, y - 34) > 11; if (top) continue; const fold = Math.abs(((x - 16) * 0.7 + y * 0.35) % 6) < 0.8 || Math.abs(((16 - x) * 0.7 + y * 0.35) % 6) < 0.8;
    v.set(x, y, 7, open ? (fold ? emis(y % 4 ? 'b080ff' : 'e8d0ff') : '140a20') : fold ? '4c4458' : F); }
  if (!open) for (let x = 4; x < 28; x++) { v.set(x, 18 + ((x >> 1) % 2), 7, '8c8ca0'); v.set(x, 30 - ((x >> 1) % 2), 7, '8c8ca0'); }
  return { vox: v, pivot: [16, 0, 4] };
}
