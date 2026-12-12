import { h2 } from '../../sim/rng.js';
import { mix, vnoise } from '../px.js';
import { paintTiles as ashTiles, PAT } from './ashfall_tiles.js';
import { paintStyles, boardSprite, centre } from './kit_walls.js';

// Faded paint: sun-bleached patches and rust runs from every nail.
const fade = (t, k = 1, c = 'e8d8b8') => {
  for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const n = vnoise(x / 7, y / 6, 801); if (n > 0.78 - 0.08 * k) t.blend(x, y, c, 0.28); else if (n < 0.16) t.shade(x, y, 0.82, '1c0810'); }
  for (let x = 0; x < 32; x++) if (h2(x, 1, 802) > 0.9) { const l = 4 + Math.floor(h2(x, 2, 802) * 12); for (let y = 0; y < l; y++) t.blend(x, 6 + y, '5c2818', 0.4 - y / l * 0.3); }
};
export const STYLES = {
  // red-and-cream tent canvas, sagging at the seams
  canvas: { paint: (t, [m, s, b, l, a]) => { for (let x = 0; x < 32; x++) { const red = ((x >> 3) & 1) === 0; for (let y = 0; y < 32; y++) t.set(x, y, (x & 7) === 7 ? m : red ? (y % 16 === 15 ? s : b) : (y % 16 === 15 ? mix(l, m, 0.3) : l)); } for (let y = 0; y < 32; y += 16) t.rect(0, y, 32, 1, m); fade(t, 1.4); }, ramp: ['3c1418', '6c2024', '9c3430', 'c8b898', 'b8a080'], trim: ['5c4024', 'a88038', 'd8b860'], core: '5c1c1c', pipe: '3c2c1c', doorC: '2c0c10' },
  // carved fairground panels: oxblood boards framed in tarnished gold scrollwork
  gilt: { paint: (t, [m, s, b, l, a]) => { t.rect(0, 0, 32, 32, b); t.frame(1, 1, 30, 30, a); t.frame(3, 3, 26, 26, mix(a, m, 0.5)); for (const [x, y] of [[4, 4], [27, 4], [4, 27], [27, 27]]) { t.rect(x - 1, y - 1, 3, 3, a); t.set(x, y, 'f0d890'); } t.art(11, 11, ['..a..a..', '.a.aa.a.', 'a..ll..a', '.a.aa.a.', '..a..a..'], { a, l }); t.rect(0, 0, 32, 1, l); t.rect(0, 31, 32, 1, m); fade(t, 0.8, 'c89070'); }, ramp: ['200810', '4c1418', '6c1c20', '8c3028', 'b8903c'], trim: ['6c4c20', 'b8903c', 'e8c870'], core: '4c1418', pipe: '2c1c10', doorC: '1c0c0c' },
  // silvered panels throwing back a stretched street
  mirror: { paint: (t, [m, s, b, l, a]) => { for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const w = Math.sin(y / 4 + (x >> 4) * 2.1) * 3, k = ((x + w) & 15); t.set(x, y, k < 1 ? m : k < 4 ? l : k > 13 ? s : vnoise((x + w) / 3, y / 9, 803) > 0.6 ? l : b); } for (let x = 0; x < 32; x += 16) { t.rect(x, 0, 2, 32, a); t.rect(x + 2, 0, 1, 32, '3c2c14'); } t.rect(0, 0, 32, 2, a); t.rect(0, 30, 32, 2, '3c2c14'); }, ramp: ['1c2028', '5c6470', '8c94a0', 'c8d0d8', 'b89040'], trim: ['5c4420', 'a8843c', 'e0c070'], core: '3c4048', pipe: '2c2c34', doorC: '14181c', glass: ['glassM', 'glassM', 'glassMLit', 'void'] },
  // black planks, painted eyes and dripping green
  ghost: { paint: (t, [m, s, b, l, a]) => { for (let x = 0; x < 32; x++) { const p = x >> 3, v = h2(p, 1, 804); for (let y = 0; y < 32; y++) t.set(x, y, (x & 7) === 7 ? m : (x & 7) === 0 ? s : v > 0.6 ? mix(b, l, 0.25) : b); } for (let x = 0; x < 32; x++) if (h2(x, 3, 805) > 0.62) { const l2 = 2 + Math.floor(h2(x, 4, 805) * 10); for (let y = 0; y < l2; y++) t.set(x, y, y === l2 - 1 ? '6cd870' : a); } t.art(9, 14, ['.ww...ww.', 'wkkw.wkkw', '.ww...ww.'], { w: 'e8e0b0', k: '101010' }); }, ramp: ['060608', '141418', '1c1c22', '34343c', '2c8c3c'], trim: ['1c1c22', '3c3c44', '8c8c94'], core: '141418', pipe: '0c0c0c', doorC: '4c0c10' },
  // showman's wagon: cream tongue-and-groove, green lining, red rule
  caravan: { paint: (t, [m, s, b, l, a]) => { for (let y = 0; y < 32; y++) { const v = h2(y >> 2, 1, 806); t.rect(0, y, 32, 1, (y & 3) === 3 ? s : (y & 3) === 0 ? l : v > 0.7 ? mix(b, s, 0.3) : b); } t.rect(0, 12, 32, 2, a); t.rect(0, 14, 32, 1, '8c2420'); t.rect(0, 0, 32, 2, a); fade(t, 0.8, 'f0e8d0'); }, ramp: ['3c3428', '8c8064', 'b8ac88', 'd8ccac', '2c5c3c'], trim: ['1c3c28', '2c5c3c', 'c8a860'], core: '6c6450', pipe: '1c3c28', doorC: '6c1c1c', board: 'c8bca0' },
  // plank hoarding with torn posters for sideshows
  hoard: { paint: (t, r) => { PAT.clap(t, r); for (const [x, y, w, h, c] of [[2, 4, 12, 14, 'd8c890'], [18, 10, 11, 16, 'c84c40']]) { t.rect(x, y, w, h, c); t.rect(x + 2, y + 2, w - 4, 2, '2c1c18'); t.rect(x + 2, y + 6, w - 6, 1, '2c1c18'); for (let i = 0; i < w; i++) if (h2(i, x, 807) > 0.5) t.set(x + i, y + h - 1 - Math.floor(h2(i, y, 808) * 3), r[1]); } fade(t, 1); }, ramp: ['2c1c14', '4c3424', '6c4c34', '8c6c4c', '5c3c2c'], trim: ['3c2c1c', '6c5034', 'a08058'], core: '4c3424', pipe: '2c1c14' },
};
export function paintTiles(a) {
  ashTiles(a);
  paintStyles(a, STYLES);
  const pane = (t, lit, k) => { t.rect(0, 0, 32, 32, lit ? 'e8b070' : '1c0c14', lit ? 150 : 255); for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const n = vnoise(x / 4, y / 5, 810 + k); if (n > 0.86) t.set(x, y, lit ? 'fff0c0' : '5c4c60', lit ? 170 : 255); else if (n > 0.72) t.set(x, y, lit ? 'f0c888' : '34243c', lit ? 160 : 255); } };
  a.tile('glassC', (t) => pane(t, false, 0)); a.tile('glassCLit', (t) => pane(t, true, 0));
  // mirror glass: stretched highlights, never a true reflection
  a.tile('glassM', (t) => { for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const w = Math.sin(y / 3) * 4 + Math.sin(x / 5) * 2, k = (x + w + 64) % 11; t.set(x, y, k < 2 ? 'd8e0f0' : k < 4 ? '8c98b0' : '2c3444'); } });
  a.tile('glassMLit', (t) => { for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const w = Math.sin(y / 3) * 4, k = (x + w + 64) % 9; t.set(x, y, k < 2 ? 'fff4e0' : '9ca8c0', k < 2 ? 160 : 255); } });
  a.tile('shopC0', (t) => { pane(t, false, 1); t.rect(0, 20, 32, 12, '1c0c10'); for (let x = 2; x < 30; x += 5) { const c = ['e8d870', 'f0a0b8', 'c83c3c', 'f8f0e0'][(x / 5) & 3]; t.rect(x, 22 + (x % 3), 3, 7, c); t.set(x + 1, 22 + (x % 3), 'ffffff'); } });
  a.tile('shopC1', (t) => { pane(t, false, 2); for (let x = 0; x < 32; x++) { const d = Math.abs(x - 15) < 11 ? Math.round(11 - Math.abs(x - 15)) : 0; for (let y = 3; y < 3 + d; y++) t.set(x, y + 4, '08040a'); } });
  a.tile('tentT', (t) => { for (let x = 0; x < 32; x++) for (let y = 0; y < 32; y++) { const red = ((x >> 3) & 1) === 0; t.set(x, y, (x & 7) === 7 ? '2c0c10' : red ? '8c2c2c' : 'b8a888'); } for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) if (vnoise(x / 6, y / 6, 811) > 0.74) t.blend(x, y, '3c1c1c', 0.4); });
  a.tile('tentY', (t) => { for (let x = 0; x < 32; x++) for (let y = 0; y < 32; y++) { const yel = ((x >> 3) & 1) === 0; t.set(x, y, (x & 7) === 7 ? '2c1c0c' : yel ? 'b89038' : '6c2c3c'); } for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) if (vnoise(x / 6, y / 6, 812) > 0.74) t.blend(x, y, '2c1c10', 0.4); });
  a.tile('tarC', (t) => { t.rect(0, 0, 32, 32, '2c2024'); for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const n = vnoise(x / 5, y / 4, 813); if (n > 0.72) t.set(x, y, '3c2c30'); else if (n < 0.2) t.set(x, y, '1c1418'); } for (let y = 0; y < 32; y += 8) t.rect(0, y, 32, 1, '140c10'); });
  a.tile('plateC', (t) => { t.rect(0, 0, 32, 32, '3c3c44'); for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) if (((x + y) & 3) === 0 && (x & 1)) t.set(x, y, '5c5c68'); t.frame(0, 0, 32, 32, '24242c'); });
  a.tile('gondolaT', (t) => { t.rect(0, 0, 32, 32, '8c2c2c'); t.rect(0, 0, 32, 3, 'd8b860'); t.rect(0, 14, 32, 2, 'd8b860'); t.rect(0, 29, 32, 3, '4c1418'); });

  const sign = (n, text, bg, edge, fg, sh = '14060a') => boardSprite(a, n, 92, 13, bg, edge, (t) => centre(t, text, 4, fg, 1, 255, sh));
  // Bulb lettering: every letter edged in bulbs, a few still burning (alpha < 255 glows)
  const bulbs = (t, w, h, seed) => { for (let x = 2; x < w - 1; x += 3) for (const y of [1, h - 2]) { const on = h2(x, y, seed) > 0.35; t.set(x, y, on ? 'fff0a0' : '5c4c3c', on ? 200 : 255); } };
  a.add('s.mirrors', 160, 22, (t) => { t.rect(0, 0, 160, 22, '4c1418'); t.frame(0, 0, 160, 22, 'b8903c'); bulbs(t, 160, 22, 820); centre(t, 'HALL OF MIRRORS', 5, 'f0d890', 2, 255, '1c0408'); });
  a.add('s.ghost', 92, 18, (t) => { t.rect(0, 0, 92, 18, '0c0c0c'); t.frame(0, 0, 92, 18, '2c8c3c'); for (let x = 1; x < 91; x++) if (h2(x, 1, 821) > 0.7) t.rect(x, 17 - 3, 1, 3, '2c8c3c'); centre(t, 'GHOST TRAIN', 4, '8cf080', 2, 230, '0c2c10'); });
  sign('s.floss', 'CANDYFLOSS', 'e8a8b8', 'f8e8e0', '6c1c2c', 'f8d8e0');
  sign('s.arcade', 'PENNY ARCADE', '4c1418', 'b8903c', 'f0d890');
  sign('s.zola', 'MADAME ZOLA', '2c1c3c', 'b8903c', 'e8c870');
  sign('s.bingo', 'PRIZE BINGO', 'c8a040', '4c1418', '4c1418', 'e8d080');
  sign('s.bigtop', 'BIG TOP BAR', '6c2024', 'e8d8b8', 'f8e8c8');
  sign('s.shy', 'COCONUT SHY', 'c8b898', '6c2024', '6c2024', 'f0e8d0');
  sign('s.side', 'TWO-HEADED CALF', '1c1410', 'a88038', 'd8c8a0');
  sign('s.lost', 'LOST CHILDREN', 'd8ccac', '2c5c3c', '2c5c3c', 'f0e8d0');
  sign('s.toffee', 'TOFFEE APPLES', '6c1c1c', 'e8c870', 'f8e0a0');
  a.add('s.funf', 40, 12, (t) => { t.rect(0, 0, 40, 12, '8c2c2c'); t.frame(0, 0, 40, 12, 'd8b860'); centre(t, 'ADMIT', 4, 'f8e8c0', 1); });
  a.add('s.zolaEye', 16, 16, (t) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const d = Math.hypot(x - 7.5, (y - 7.5) * 1.8); if (d < 7.5) t.set(x, y, d < 2.5 ? '101010' : d < 4.5 ? '6c3cc8' : 'f0e8d0', d < 4.5 && d >= 2.5 ? 200 : 255); } });
  a.add('s.strength', 8, 32, (t) => { for (let y = 0; y < 32; y++) t.rect(0, y, 8, 1, ['c83c30', 'e89030', 'e8d040', '6cc040'][y >> 3]); for (let y = 0; y < 32; y += 4) t.rect(0, y, 8, 1, '2c1410'); });
}
