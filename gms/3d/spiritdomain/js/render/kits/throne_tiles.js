import { h2 } from '../../sim/rng.js';
import { mix, vnoise } from '../px.js';
import { paintTiles as ashTiles, PAT } from './ashfall_tiles.js';
import { paintStyles, boardSprite, centre } from './kit_walls.js';
import { paintTiles as drowned } from './drowned_tiles.js';
import { paintTiles as neon } from './neon_tiles.js';
import { paintTiles as overgrowth } from './overgrowth_tiles.js';
import { paintTiles as frost } from './frost_tiles.js';
import { paintTiles as slag } from './slag_tiles.js';
import { paintTiles as vesper } from './vesper_tiles.js';
import { paintTiles as carnival } from './carnival_tiles.js';
import { paintTiles as heights } from './heights_tiles.js';

// Gold runs through the black stone like cracks that have been filled: the veins of the Folded Throne.
const veins = (t, k = 1, seed = 1) => {
  for (let i = 0; i < 2 * k; i++) { let x = Math.floor(h2(i, seed, 1001) * 32), y = 0; while (y < 32) { t.set(x, y, h2(x, y, 1002 + seed) > 0.8 ? 'f8e090' : 'c89838'); if (h2(x, y, 1003) > 0.75) t.set(x + 1, y, '8c6420'); y++; x += h2(y, i + seed, 1004) > 0.66 ? 1 : h2(y, i, 1005) > 0.5 ? -1 : 0; } }
};
export const STYLES = {
  obsidian: { paint: (t, r) => { PAT.ashlar(t, r); veins(t, 1, 1); }, ramp: ['040304', '141014', '1c161c', '342834', '2c2028'], trim: ['6c4c18', 'b88c30', 'f0d070'], core: '141014', pipe: '6c4c18', doorC: '3c0808' },
  gilded: { paint: (t, [m, s, b, l, a]) => { t.rect(0, 0, 32, 32, b); t.frame(0, 0, 32, 32, a); t.frame(2, 2, 28, 28, mix(a, m, 0.4)); t.frame(4, 4, 24, 24, a); for (const [x, y] of [[4, 4], [27, 4], [4, 27], [27, 27]]) t.rect(x - 1, y - 1, 3, 3, 'f8e090'); for (let y = 6; y < 26; y++) for (let x = 6; x < 26; x++) if (vnoise(x / 3, y / 3, 1006) > 0.72) t.set(x, y, s); }, ramp: ['040304', '1c1418', '100c10', '2c242c', 'b88c30'], trim: ['6c4c18', 'b88c30', 'f0d070'], core: '100c10', pipe: '6c4c18', doorC: '3c0808' },
  basalt: { paint: (t, r) => { PAT.brick(t, r); veins(t, 0.5, 3); }, ramp: ['060406', '1c1a1c', '2a262a', '3c363c', '241c24'], trim: ['3c2c1c', '8c6c30', 'c8a050'], core: '1c1a1c', pipe: '3c2c1c', doorC: '2c0606' },
  porphyry: { paint: (t, r) => { PAT.ashlar(t, r); veins(t, 0.5, 5); }, ramp: ['1c0406', '3c0c10', '4c1014', '6c1c20', '5c1418'], trim: ['6c4c18', 'b88c30', 'f0d070'], core: '3c0c10', pipe: '6c4c18', doorC: '0c0404' },
  jet: { paint: (t, [m, s, b, l, a]) => { for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const k = (x & 7) === 7 || (y & 15) === 15; t.set(x, y, k ? a : (x & 7) === 0 ? l : vnoise(x / 2, y / 6, 1007) > 0.66 ? s : b); } }, ramp: ['020202', '18141c', '0c0a0e', '2c2834', '8c6c28'], trim: ['3c2c1c', '8c6c30', 'd8b060'], core: '0c0a0e', pipe: '3c2c1c', doorC: '2c0606' },
  sigil: { paint: (t, [m, s, b, l, a]) => { t.rect(0, 0, 32, 32, b); for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const d = Math.hypot(x - 15.5, y - 15.5); if (Math.abs(d - 11) < 0.8 || (Math.abs(x - 15.5) < 0.8 && d < 11) || (Math.abs(y - 15.5) < 0.8 && d < 11)) t.set(x, y, a, 230); else if (d < 11 && vnoise(x / 3, y / 3, 1008) > 0.7) t.set(x, y, s); } t.frame(0, 0, 32, 32, m); }, ramp: ['040304', '1c1418', '120e12', '2c242c', 'e8b848'], trim: ['6c4c18', 'b88c30', 'f0d070'], core: '120e12', pipe: '6c4c18', doorC: '3c0808' },
};
// Paints every earlier city's tiles too, so their walls and props can be folded into the palace. First name wins.
export function paintTiles(a) {
  const once = Object.create(a);
  once.add = (n, w, h, p) => { if (!a.has(n)) a.add(n, w, h, p); return once; };
  once.tile = (n, p) => once.add(n, 32, 32, p);
  ashTiles(once);
  paintStyles(once, STYLES);
  const pane = (t, lit) => { t.rect(0, 0, 32, 32, lit ? 'e8b858' : '0c080c', lit ? 140 : 255); for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { if (x % 8 === 0 || y % 11 === 0) t.set(x, y, '6c4c18'); else if (vnoise(x / 4, y / 4, 1010) > 0.74) t.set(x, y, lit ? 'fff0b0' : '3c1c1c', lit ? 170 : 255); } };
  once.tile('glassT', (t) => pane(t, false)); once.tile('glassTLit', (t) => pane(t, true));
  once.tile('shopT0', (t) => { pane(t, false); t.rect(0, 20, 32, 12, '0c080c'); for (let x = 3; x < 30; x += 6) { t.rect(x, 22, 3, 8, 'b88c30'); t.set(x + 1, 22, 'f8e090'); } });
  once.tile('shopT1', (t) => { pane(t, false); for (let x = 0; x < 32; x++) { const d = Math.abs(x - 15) < 11 ? Math.round(11 - Math.abs(x - 15)) : 0; for (let y = 3; y < 3 + d; y++) t.set(x, y + 4, '020102'); } });
  once.tile('marbleT', (t) => { t.rect(0, 0, 32, 32, '141014'); for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) if (vnoise(x / 4, y / 6, 1011) > 0.7) t.set(x, y, '201a20'); veins(t, 0.5, 7); t.frame(0, 0, 32, 32, '060406'); });
  once.tile('velvetT', (t) => { for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) t.set(x, y, (x & 3) === 0 ? '4c0c10' : vnoise(x / 3, y / 8, 1012) > 0.6 ? '7c1c20' : '6c1418'); t.rect(0, 0, 32, 2, 'b88c30'); t.rect(0, 30, 32, 2, 'b88c30'); });
  once.tile('goldT', (t) => { for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const n = vnoise(x / 3, y / 3, 1013); t.set(x, y, n > 0.75 ? 'f8e090' : n > 0.45 ? 'c89838' : n > 0.2 ? 'a87828' : '6c4c18'); } });
  once.add('s.throne', 160, 22, (t) => { t.rect(0, 0, 160, 22, '0c080c'); t.frame(0, 0, 160, 22, 'b88c30'); t.frame(2, 2, 156, 18, '6c1418'); centre(t, 'THE FOLDED THRONE', 6, 'f0d070', 2, 255, '3c0808'); });
  once.add('s.sigil', 32, 32, (t) => { for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const d = Math.hypot(x - 15.5, y - 15.5), a = Math.atan2(y - 15.5, x - 15.5); if (d > 15.5) continue; const on = Math.abs(d - 13) < 1 || Math.abs(d - 8) < 0.8 || (d < 13 && d > 8 && Math.abs(Math.sin(a * 3.5)) < 0.12) || (d < 6 && Math.abs(Math.sin(a * 2)) < 0.15); t.set(x, y, on ? 'ff5040' : '0c0404', on ? 200 : 255); } });
  for (const k of [drowned, neon, overgrowth, frost, slag, vesper, carnival, heights]) k(once);
}
