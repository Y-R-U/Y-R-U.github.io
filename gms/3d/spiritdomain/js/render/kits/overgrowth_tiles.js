import { h2 } from '../../sim/rng.js';
import { mix, vnoise } from '../px.js';
import { paintTiles as ashTiles, PAT } from './ashfall_tiles.js';
import { paintStyles, boardSprite, centre } from './drowned_walls.js';

// Vines hang over most walls as a cut-out layer (alpha 0 = hole), so the brick shows between the leaves.
const vine = (k) => (m, part, v) => {
  if (part === 'side' || part === 'cornice') { if (part === 'cornice') m.box(-16, -6, 2, 32, 10, 0.6, { tile: 'vineB' }); return; }
  if ((v + k) % 3 === 2 || part === 'boarded') m.box(-16, 0, 1, 32, 32, 0.6, { tile: (v + k) & 1 ? 'vineA' : 'vineB' });
};
export const STYLES = {
  // Glasshouse walls are mostly holes: frames and the panes that survived.
  glasshouse: { paint: (t) => { for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const fx = x % 16, fy = y % 11, pane = (x >> 4) + (y / 11 | 0) * 2, gone = h2(pane, 1, 7) > 0.45; if (fx === 0 || fx === 15 || fy === 0) t.set(x, y, fx === 0 || fy === 0 ? 'c8d0b8' : '8c9880'); else if (gone) { if (h2(x, y, 8) > 0.9 && (fx < 3 || fy < 3)) t.set(x, y, '9cc8b0'); else t.alpha(x, y, 0); } else t.set(x, y, (x + y) % 9 < 2 ? 'a8d0b8' : vnoise(x / 4, y / 4, pane) > 0.6 ? '4c7c58' : '3c6448'); } }, ramp: ['3c4c38', '6c7c60', '8c9880', 'c8d0b8', '5c6c50'], trim: ['6c7c60', 'b8c4a8', 'e8f0d8'], core: '3c4c38', pipe: '8c9880', decor: vine(0) },
  pebble: { paint: (t, [m, s, b, l]) => { t.rect(0, 0, 32, 32, b); for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const k = h2(x >> 1, y >> 1, 21); if (k > 0.8) t.set(x, y, l); else if (k < 0.15) t.set(x, y, s); else if (k < 0.2) t.set(x, y, m); } for (let x = 0; x < 32; x++) { const d = 4 + Math.floor(h2(x, 2, 22) * 5); for (let y = 32 - d; y < 32; y++) t.blend(x, y, '3c5428', 0.5); } }, ramp: ['5c5448', '7c7464', '9c9480', 'b8b09c', '8c7c68'], trim: ['6c6458', 'c8c0a8', 'ece4cc'], core: '6c6458', pipe: 'c8c0a8', decor: vine(1) },
  redbrick: { paint: (t, r) => { PAT.brick(t, r); for (let x = 0; x < 32; x++) if (h2(x, 4, 23) > 0.6) t.blend(x, 31 - (x % 3), '4c6c2c', 0.6); }, ramp: ['3c2420', '6c3428', '8c4430', 'a85c3c', '5c4428'], trim: ['8c8068', 'c8bca0', 'ece0c4'], core: '5c3028', pipe: '3c4430', decor: vine(2) },
  timber: { paint: (t, [m, s, b, l, a]) => { for (let x = 0; x < 32; x++) { const k = x % 8, v = h2(x >> 3, 1, 24); t.rect(x, 0, 1, 32, k === 7 ? m : k === 0 ? l : v < 0.3 ? a : b); } for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) if (vnoise(x / 5, y / 7, 25) > 0.72) t.blend(x, y, '3c5c24', 0.55); }, ramp: ['2c2418', '4c3c28', '6c5434', '8c7048', '5c5c30'], trim: ['3c4428', '6c7c44', 'a8b868'], core: '3c3020', pipe: '2c2418', decor: vine(0) },
  chemist: { paint: (t, r) => PAT.glazed(t, r), ramp: ['1c3c2c', '2c5c3c', '3c7c4c', '5ca068', '4c8c40'], trim: ['c8c0a0', 'ece4c8', 'fffbe8'], core: '2c4c34', pipe: '1c3c2c', decor: vine(1) },
  sage: { paint: (t, r) => PAT.clap(t, r), ramp: ['3c4838', '5c6c54', '7c8c70', 'a0b090', '8c7860'], trim: ['c8b8a0', 'ece0c8', 'fff8e8'], core: '4c5844', pipe: '3c4838', decor: vine(2) },
};
const leaves = (t, seed, dense) => {
  for (let k = 0; k < (dense ? 70 : 42); k++) {
    const x = Math.floor(h2(k, 1, seed) * 32), y = Math.floor(h2(k, 2, seed) * 32), c = ['2c4c1c', '3c6424', '5c8434', '84a844', 'a8c058'][Math.floor(h2(k, 3, seed) * 5)];
    t.art(x - 2, y - 1, ['.cc.', 'cccc', '.cc.'], { c }); t.set(x + 1, y + 2, mix(c, '102008', 0.5));
  }
  for (let x = 0; x < 32; x += 1 + (h2(x, 4, seed) * 7 | 0)) { let xx = x; for (let y = 0; y < 32; y++) { if (h2(xx, y, seed + 1) > 0.85) xx += h2(y, x, seed + 2) > 0.5 ? 1 : -1; t.set(xx, y, '24381c'); } }
};
export function paintTiles(a) {
  ashTiles(a);
  paintStyles(a, STYLES);
  // Vine layers: keep only the drawn texels, everything else is a hole.
  for (const [n, seed, dense] of [['vineA', 31, true], ['vineB', 47, false]]) a.tile(n, (t) => { for (let i = 0; i < 32 * 32; i++) t.d[i * 4 + 3] = 0; leaves(t, seed, dense); for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) if (t.d[(y * 32 + x) * 4 + 3] && vnoise(x / 9, y / 9, seed) < 0.38 - y / 90) t.alpha(x, y, 0); });
  const frontG = (t, broken) => { t.rect(0, 0, 32, 32, '0c140c'); for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const n = vnoise(x / 5, y / 5, 61 + broken); if (n > 0.55) t.set(x, y, n > 0.75 ? '3c6c24' : '24441c'); } for (let x = 0; x < 32; x += 4) t.set(x + (x & 3), 2 + (x % 5), '6c8c58'); if (broken) for (let y = 4; y < 28; y++) for (let x = 6; x < 26; x++) if (Math.hypot(x - 16, (y - 16) * 1.3) < 9 + h2(x, y, 62) * 3) t.alpha(x, y, 0); };
  a.tile('shopG0', (t) => frontG(t, 0)); a.tile('shopG1', (t) => frontG(t, 1));
  a.tile('glassG', (t) => { t.rect(0, 0, 32, 32, '142418'); for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) if ((x + y) % 17 < 2) t.set(x, y, '3c5c44'); else if (vnoise(x / 4, y / 6, 63) > 0.7) t.set(x, y, '2c4424'); });
  a.tile('glassGLit', (t) => { t.rect(0, 0, 32, 32, 'f0b040', 110); t.rect(0, 0, 32, 10, 'ffd070', 140); t.rect(0, 22, 32, 10, 'b8702c', 90); for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) if (vnoise(x / 4, y / 4, 64) > 0.68) t.set(x, y, '1c2c10'); });
  a.tile('paneRoof', (t) => { for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const fx = x % 8, pane = (x >> 3) + (y >> 4) * 4, gone = h2(pane, 3, 65) > 0.55; if (fx === 0 || y % 16 === 0) t.set(x, y, 'c8d0b8'); else if (gone) t.alpha(x, y, 0); else t.set(x, y, (x * 2 + y) % 11 < 2 ? 'b8e0c8' : '5c8c6c'); } });
  a.tile('shM', (t) => { for (let r = 0; r < 4; r++) for (let x = 0; x < 32; x++) { const xx = (x + (r & 1 ? 4 : 0)) & 31, k = xx & 7, v = h2(xx >> 3, r, 66), c = v < 0.3 ? '5c7030' : v < 0.5 ? '8c4c34' : 'a05c3c'; for (let y = 0; y < 8; y++) t.set(x, r * 8 + y, k === 7 || y === 7 ? '3c2420' : y === 0 ? 'c07c54' : c); } for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) if (vnoise(x / 6, y / 4, 67) > 0.62) t.set(x, y, vnoise(x / 2, y / 2, 68) > 0.5 ? '6c8c34' : '4c6c28'); });
  a.tile('tarG', (t) => { t.rect(0, 0, 32, 32, '3c3c34'); for (const [x, y, w, h] of [[2, 3, 13, 9], [17, 14, 13, 12], [5, 20, 9, 8]]) { t.rect(x, y, w, h, '44443a'); t.rect(x, y, w, 1, '54544a'); } for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) if (vnoise(x / 7, y / 5, 69) > 0.6) t.set(x, y, vnoise(x / 2, y / 2, 70) > 0.45 ? '5c7c2c' : '3c5c24'); });
  a.tile('bark', (t) => { for (let x = 0; x < 32; x++) { const c = ['2c2018', '3c2c20', '4c3828', '5c4430'][(x + (h2(x >> 2, 1, 71) * 4 | 0)) % 4]; t.rect(x, 0, 1, 32, c); } for (let y = 0; y < 32; y += 5) for (let x = 0; x < 32; x++) if (h2(x, y, 72) > 0.7) t.set(x, y + (x % 3), '1c140c'); });
  a.tile('hedge', (t) => { t.rect(0, 0, 32, 32, '1c3010'); leaves(t, 73, true); });
  a.tile('terracotta', (t) => { t.rect(0, 0, 32, 32, 'b8643c'); for (let y = 0; y < 32; y += 6) { t.rect(0, y, 32, 1, 'd8845c'); t.rect(0, y + 5, 32, 1, '7c3c24'); } });
  a.tile('f.soil', (t) => { t.rect(0, 0, 32, 32, '2c2018'); for (let k = 0; k < 60; k++) t.set(h2(k, 1, 74) * 32, h2(k, 2, 74) * 32, ['3c2c20', '1c140c', '4c3828'][k % 3]); });
  boardSprite(a, 's.palm', 128, 20, '1c3c24', 'c8d0b8', (t) => { centre(t, 'THE PALM HOUSE', 3, 'e8f0d8', 2, 255, '0c1c10'); });
  boardSprite(a, 's.greenf', 160, 16, '2c4c1c', 'e0c050', (t) => { centre(t, 'GREENFINGERS', 3, 'fff0b0', 2, 255, '1c2c10'); t.art(6, 4, ['.gg.', 'gggg', '.gg.', '..b.', '..b.'], { g: '84c044', b: '6c4c2c' }); t.art(148, 4, ['.gg.', 'gggg', '.gg.', '..b.', '..b.'], { g: '84c044', b: '6c4c2c' }); });
  boardSprite(a, 's.petal', 92, 13, 'e8d0d0', '8c5c6c', (t) => centre(t, 'PETAL & THORN', 4, '8c3c5c', 1));
  boardSprite(a, 's.bloom', 92, 13, '1f6a38', 'e8ffe8', (t) => centre(t, 'BLOOM CHEMIST', 4, 'e8ffe8', 1, 255, '0c2c14'));
  boardSprite(a, 's.tea', 92, 13, '4c2c20', 'c8a060', (t) => centre(t, 'THE POTTING SHED', 4, 'f0d8a0', 1, 255));
  boardSprite(a, 's.post', 92, 13, 'b83c30', 'f0d040', (t) => centre(t, 'POST OFFICE', 4, 'fff0c8', 1, 255, '5c1c14'));
  a.add('s.stopG', 24, 10, (t) => { t.rect(0, 0, 24, 10, 'e8e0c8'); t.rect(0, 0, 10, 10, '2c8c3c'); t.text('B', 3, 3, 'ffffff'); t.text('7', 13, 3, '1c2c18'); });
  a.add('s.cross', 16, 18, (t) => { const c = (x, y, w, h, k, al) => t.rect(x, y, w, h, k, al); c(5, 1, 6, 16, '2f9274', 255); c(0, 6, 16, 6, '2f9274', 255); c(6, 2, 4, 14, 'b8ff70', 240); c(1, 7, 14, 4, 'b8ff70', 240); c(7, 3, 2, 12, 'f0ffe0', 245); });
}
