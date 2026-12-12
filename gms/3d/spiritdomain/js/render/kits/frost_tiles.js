import { h2 } from '../../sim/rng.js';
import { mix, vnoise } from '../px.js';
import { paintTiles as ashTiles, PAT } from './ashfall_tiles.js';
import { paintStyles, boardSprite, centre } from './kit_walls.js';

// Rime creeps down from the top of every wall and drifts against the foot of it; frost cracks split the glaze.
const rime = (t, k = 1) => {
  for (let x = 0; x < 32; x++) {
    const d = Math.floor(h2(x, 3, 171) * 5 * k) + (x % 9 === 4 ? 3 : 0);
    for (let y = 0; y < d; y++) t.blend(x, 31 - y, y === d - 1 ? 'a8c4dc' : 'dce8f4', 0.7);
    const g = 2 + Math.floor(vnoise(x / 4, 1, 172) * 5 * k);
    for (let y = 0; y < g; y++) t.blend(x, y, y === g - 1 ? '8ca8c8' : 'e8f0fc', 0.75);
  }
  for (let n = 0; n < 10 * k; n++) t.blend(Math.floor(h2(n, 1, 173) * 32), Math.floor(h2(n, 2, 173) * 32), 'f0f8ff', 0.6);
};
const split = (t, seed, c = '1c2434') => { let x = Math.floor(h2(seed, 1, 174) * 24) + 4, y = 0; while (y < 32) { t.set(x, y, c); if (h2(x, y, seed) > 0.6) t.set(x + 1, y, mix(c, 'ffffff', 0.4)); y++; x += h2(y, seed, 175) > 0.66 ? 1 : h2(y, seed, 176) > 0.5 ? -1 : 0; } };
export const STYLES = {
  // London stock brick gone grey-yellow with soot, frost in the joints
  stock: { paint: (t, r) => { PAT.brick(t, r); rime(t); }, ramp: ['262832', '4c4c50', '6c6658', '8c8470', '545058'], trim: ['4c5868', '9cacbc', 'd8e4f0'], core: '3c3c44', pipe: '2c3444' },
  terra: { paint: (t, r) => { PAT.glazed(t, r); t.rect(0, 13, 32, 3, '6c2c24'); t.rect(0, 13, 32, 1, 'b86048'); split(t, 3); rime(t, 0.7); }, ramp: ['5c3428', '8c5038', 'a8684c', 'c88c68', '9c5c40'], trim: ['3c4c3c', '6c8c6c', 'a8c8a8'], core: '6c3c2c', pipe: '3c2420' },
  enamel: { paint: (t, r) => { PAT.panel(t, r); t.rect(0, 22, 32, 4, '2c5c44'); t.rect(0, 22, 32, 1, '5c9c74'); split(t, 7, '3c4c48'); rime(t, 0.6); }, ramp: ['8c8c78', 'b8b4a0', 'd8d4c0', 'f0ecdc', 'c8c4ac'], trim: ['1f4c38', '2c6c4c', '5c9c74'], core: '6c6c5c', pipe: '1f4c38', board: 'c8c4b0' },
  stucco: { paint: (t, r) => { PAT.ashlar(t, r); split(t, 11, '5c6478'); rime(t, 0.8); }, ramp: ['7c8494', 'a8b0bc', 'c8ced8', 'e4e8f0', 'b4b8c8'], trim: ['4c5468', '8c94a8', 'd8dce8'], core: '7c8494', pipe: '4c5468' },
  signal: { paint: (t, r) => { PAT.clap(t, r); t.rect(0, 26, 32, 6, 'd8d0b0'); t.rect(0, 26, 32, 1, 'f0ecd8'); rime(t, 0.8); }, ramp: ['1c3424', '2c4c34', '3c6444', '5c845c', '345a3c'], trim: ['b8b090', 'e0d8b8', 'f8f4e0'], core: '2c3c2c', pipe: '1c2c20', doorC: '6c2c24' },
  iron: {
    paint: (t, [m, s, b, l, a]) => { t.rect(0, 0, 32, 32, b); for (let x = 0; x < 32; x += 16) { t.rect(x, 0, 2, 32, m); t.rect(x + 2, 0, 1, 32, l); } for (const y of [0, 15]) { t.rect(0, y, 32, 2, m); t.rect(0, y + 2, 32, 1, l); for (let x = 1; x < 32; x += 4) t.set(x, y, a); } for (let y = 4; y < 32; y++) for (let x = 3; x < 32; x++) if ((x & 15) > 2 && (y % 15) > 3 && h2(x >> 2, y >> 2, 177) > 0.82) t.set(x, y, s); rime(t, 1.1); },
    ramp: ['1c2430', '2c3c4c', '3c5064', '5c7488', '6c4c3c'], trim: ['2c3c4c', '5c7488', '9cb4c8'], core: '2c3440', pipe: '1c2430',
  },
};
export function paintTiles(a) {
  ashTiles(a);
  paintStyles(a, STYLES);
  const pane = (t, lit) => { t.rect(0, 0, 32, 32, lit ? 'c8a060' : '1c2840', lit ? 150 : 255); for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const n = vnoise(x / 5, y / 4, 178) + (31 - y) / 60; if (n > 0.92) t.set(x, y, lit ? 'f8e0b0' : 'c8dcf0', lit ? 170 : 255); else if (n > 0.78) t.set(x, y, lit ? 'e0b878' : '5c7898', lit ? 160 : 255); } };
  a.tile('glassF', (t) => pane(t, false)); a.tile('glassFLit', (t) => pane(t, true));
  a.tile('shopF0', (t) => { pane(t, false); t.rect(0, 22, 32, 10, '141c2c'); for (let x = 2; x < 30; x += 6) { t.rect(x, 24, 4, 6, ['8c3c3c', 'c8b880', '3c5c8c', 'd8d0c0'][(x / 6) & 3]); t.rect(x, 24, 4, 1, 'f0f4ff'); } });
  a.tile('shopF1', (t) => { pane(t, false); for (let x = 0; x < 32; x++) { const d = Math.abs(x - 15) < 10 ? Math.round(10 - Math.abs(x - 15)) : 0; for (let y = 4; y < 4 + d; y++) t.set(x, y + 4, '06080e'); } });
  a.tile('slateF', (t) => { for (let r = 0; r < 4; r++) for (let x = 0; x < 32; x++) { const xx = (x + (r & 1 ? 4 : 0)) & 31, k = xx & 7, v = h2(xx >> 3, r, 179), c = v < 0.35 ? '3c4458' : '2c3444'; for (let y = 0; y < 8; y++) t.set(x, r * 8 + y, k === 7 || y === 7 ? '141a28' : y < 3 ? (vnoise(x / 3, r * 8 + y, 180) > 0.35 ? 'e8f0fc' : 'b8c8dc') : c); } });
  a.tile('snowTop', (t) => { t.rect(0, 0, 32, 32, 'a8b4c8'); for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const n = vnoise(x / 6, y / 5, 181); if (n > 0.75) t.set(x, y, 'c4cede'); else if (n < 0.22) t.set(x, y, '8494ac'); } });
  a.tile('iceT', (t) => { t.rect(0, 0, 32, 32, '7cb0d8'); for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const n = vnoise(x / 7, y / 9, 182); if (n > 0.7) t.set(x, y, 'c8e4f8'); else if (n < 0.3) t.set(x, y, '4c80b4'); if ((x + y * 2) % 23 === 0) t.set(x, y, 'f4fcff', 90); } });
  a.tile('liveryA', (t) => { t.rect(0, 0, 32, 32, '1f3c5c'); t.rect(0, 20, 32, 3, 'd8c890'); t.rect(0, 23, 32, 9, '142a44'); t.rect(0, 0, 32, 1, '3c5c7c'); for (let x = 3; x < 32; x += 10) t.rect(x, 4, 7, 10, '0c1420'); for (let x = 3; x < 32; x += 10) t.rect(x, 4, 7, 2, 'c8dcf0'); });
  a.tile('liveryB', (t) => { t.rect(0, 0, 32, 32, '5c1c24'); t.rect(0, 20, 32, 3, 'e8d8a0'); t.rect(0, 23, 32, 9, '3c1018'); t.rect(0, 0, 32, 1, '7c3440'); for (let x = 3; x < 32; x += 10) t.rect(x, 4, 7, 10, '0c1018'); for (let x = 3; x < 32; x += 10) t.rect(x, 4, 7, 2, 'd8c8e0'); });
  a.tile('caseT', (t) => { t.rect(0, 0, 32, 32, '6c4c34'); for (let y = 0; y < 32; y += 8) { t.rect(0, y, 32, 1, '4c3424'); t.rect(0, y + 1, 32, 1, '8c6c4c'); } for (let x = 6; x < 32; x += 13) t.rect(x, 0, 2, 32, 'b89c68'); });

  const BOARD = '0c0c10', AMBER = 'ffb040';
  // The departure board counts wrong: every train leaves at a time that does not exist.
  a.add('s.depart', 64, 30, (t) => {
    t.rect(0, 0, 64, 30, BOARD); t.frame(0, 0, 64, 30, '3c3c48'); t.rect(1, 1, 62, 6, '1c1c28'); t.text('DEPARTURES', 4, 2, 'e8e8f0');
    [['00:00', 'NOWHERE'], ['25:61', 'ASHFALL'], ['00:00', 'DELAYED'], ['99:99', 'HOME']].forEach(([tm, dst], i) => { t.text(tm, 3, 8 + i * 5.5 | 0, AMBER, 1, i === 2 ? 255 : 210); t.text(dst, 30, 8 + i * 5.5 | 0, i === 3 ? 'ff6040' : AMBER, 1, i === 2 ? 255 : 200); });
  });
  boardSprite(a, 's.terminus', 128, 20, '1c2c44', 'd8c890', (t) => { centre(t, 'LAST PLATFORM', 3, 'f0e8c8', 2, 255, '0c1424'); t.text('1888', 56, 14, 'a8a080'); });
  boardSprite(a, 's.papers', 92, 13, 'e8e0c4', '1f4c38', (t) => centre(t, 'PLATFORM PAPERS', 4, '1f4c38', 1));
  boardSprite(a, 's.buffet', 92, 13, '1f4c38', 'd8c890', (t) => centre(t, 'THE BUFFET', 4, 'f0e8c8', 1, 255, '0c2418'));
  boardSprite(a, 's.luggage', 92, 13, '2c3c4c', 'c8d8e8', (t) => centre(t, 'LEFT LUGGAGE', 4, 'e8f0f8', 1, 255, '101820'));
  boardSprite(a, 's.hotel', 92, 13, '3c1c2c', 'd8b870', (t) => centre(t, 'TERMINUS HOTEL', 4, 'f8e0a0', 1, 255, '1c0c14'));
  boardSprite(a, 's.lost', 92, 13, '3c3428', 'b8a878', (t) => centre(t, 'LOST PROPERTY', 4, 'e8dcb0', 1, 255, '1c1810'));
  boardSprite(a, 's.pub', 92, 13, '1c2c3c', 'c89848', (t) => centre(t, 'THE SIGNALMAN', 4, 'f8d070', 1, 255));
  a.add('s.clockF', 16, 16, (t) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const d = Math.hypot(x - 7.5, y - 7.5); if (d < 8) t.set(x, y, d > 6.8 ? '1c1c24' : 'f0ecd8', d > 6.8 ? 255 : 200); } t.line(8, 8, 8, 2, '1c1c24'); t.line(8, 8, 8, 3, '1c1c24'); t.line(7, 8, 7, 3, '1c1c24'); });
  a.add('s.platno', 16, 16, (t) => { t.rect(0, 0, 16, 16, '1f3c5c'); t.frame(0, 0, 16, 16, 'e8e8f0'); t.text('9', 6, 5, 'f0f0f8'); });
}
