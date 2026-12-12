import { h2 } from '../../sim/rng.js';

// The funfair that never left. Pixels: 16 across, 9.6 up and 12.8 deep per metre.
const BULB = ['fff0a0', 'ffb060', 'ff6050', 'fff8e0'];
export function props({ Model, Voxels, emis }) {
  const P = {};
  const def = (name, mat, core, fn, o = {}) => { P[name] = { mat, alts: 1, ...o, make: (v) => { const m = new Model({ full: !!o.full, core, mat }); fn(m, v); return m; } }; };
  const B = (m, list) => { for (const [x, y, z, w, h, d, c, t, e] of list) m.box(x, y, z, w, h, d, { c, topC: t || c, e: e || 0 }); };
  const bulb = (m, x, y, z, seed, live = 0.55) => { const on = h2(x | 0, y | 0, seed) < live; m.box(x, y, z, 2, 2, 1.5, { c: on ? BULB[(h2(y | 0, x | 0, seed) * 4) | 0] : '3c3028', e: on ? 0.9 : 0 }); };
  // A disc on the ground, sliced into rows along z so it reads round from the camera.
  const disc = (m, cx, y, cz, rx, rz, h, o, rows = 8) => { for (let i = 0; i < rows; i++) { const z0 = -rz + (2 * rz * i) / rows, zc = z0 + rz / rows, w = Math.max(2, Math.round(rx * Math.sqrt(Math.max(0, 1 - (zc / rz) ** 2))) * 2); m.box(Math.round(cx) - w / 2, y, Math.round(cz + z0), w, h, Math.ceil((2 * rz) / rows), typeof o === 'function' ? o(i) : o); } };

  // The big wheel: rim, spokes and gondolas face the camera; variant 1 has lost a quarter of its rim and most cars.
  def('bigwheel', 'metal', '2c1c1c', (m, v) => {
    const R = 112, RY = 96, HY = 108, gone = (a) => v === 1 && a > 0.35 && a < 1.7;
    B(m, [[-76, 0, -8, 152, 4, 16, '3c2c2c', '5c4848'], [-40, 4, -6, 80, 6, 12, '6c2024', '9c3430'], [-12, 10, -4, 24, 14, 8, '8c2c2c', 'b8903c']]);
    m.box(-20, 16, 4, 40, 8, 0.6, { fit: 's.funf', c: 'ffffff' });
    for (const s of [-1, 1]) for (let k = 0; k < 16; k++) { const t = k / 16; B(m, [[s * (62 - t * 60) - 3, 10 + t * (HY - 10), s > 0 ? -3 : 1, 6, (HY - 10) / 16 + 1, 3, '4c4048', '6c6070']]); }
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * Math.PI * 2; if (gone(a)) continue;
      const x = Math.cos(a) * R, y = HY + Math.sin(a) * RY;
      m.box(x - 4, y - 3, -1, 8, 6, 3, { c: i & 1 ? '8c8c98' : '6c6c78', topC: 'b8b8c0' }); m.box(x * 0.9 - 2, HY + (y - HY) * 0.9 - 2, 0, 4, 3, 1, { c: '4c4c58' });
      if (i % 3 === 0) bulb(m, x - 1, y - 1, 2, 830 + v, 0.5);
    }
    for (let s = 0; s < 12; s++) {
      const a = (s / 12) * Math.PI * 2 + 0.2; if (gone(a) && s & 1) continue;
      for (let k = 1; k < 14; k++) { const f = k / 14; m.box(Math.cos(a) * R * f - 1.5, HY + Math.sin(a) * RY * f - 1.5, -0.5, 3, 3, 1, { c: '5c5c68', topC: '8c8c98' }); }
      if (gone(a) || (v === 1 && s % 3 === 1)) continue;
      const gx = Math.cos(a) * R, gy = HY + Math.sin(a) * RY;
      B(m, [[gx - 1, gy - 8, 0, 2, 6, 1, '3c3c48'], [gx - 10, gy - 22, -4, 20, 14, 8, s & 1 ? '8c2c2c' : 'b89038', 'd8b860'], [gx - 11, gy - 10, -5, 22, 3, 10, '4c1418', 'e8c870'], [gx - 8, gy - 18, 4.2, 16, 5, 0.6, '1c0c10']]);
    }
    m.box(-6, HY - 5, 0, 12, 10, 2, { c: 'b8903c', topC: 'e8c870' });
    if (v === 1) { B(m, [[70, 2, 6, 20, 13, 8, '8c2c2c', 'b89038'], [90, 0, 10, 8, 3, 6, '6c6c78'], [54, 26, 1, 2, 40, 1, '3c3c48']]); m.box(46, 14, -2, 18, 13, 8, { c: 'b89038', topC: 'd8b860' }); }
  }, { useVariant: true, alts: 2, full: true });

  // Carousel: a striped canopy over a turned platform of horses on brass poles.
  def('carousel', 'wood', '4c1418', (m) => {
    disc(m, 0, 0, 0, 58, 44, 4, (i) => ({ c: '4c3424', topC: i & 1 ? '6c4c34' : '5c4030' }), 10);
    disc(m, 0, 4, 0, 50, 38, 1, { c: 'b8903c', topC: '8c6c38' }, 8);
    B(m, [[-5, 4, -5, 10, 32, 10, 'b8903c', 'e8c870'], [-8, 4, -8, 16, 12, 16, '6c1c20', '8c2c2c']]);
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * Math.PI * 2, x = Math.cos(a) * 40, z = Math.sin(a) * 30, up = (k & 1) * 3;
      if (z < -26) continue;
      B(m, [[x - 0.5, 5, z, 1, 30, 1, 'e8c870'], [x - 7, 10 + up, z - 2, 14, 6, 4, k % 3 ? 'e8e0d0' : '3c2c2c', 'f0e8d8'], [x + 4, 14 + up, z - 1.5, 4, 6, 3, k % 3 ? 'e8e0d0' : '3c2c2c'], [x - 6, 6 + up, z - 1, 2, 5, 2, '8c7c6c'], [x + 3, 6 + up, z - 1, 2, 5, 2, '8c7c6c'], [x - 2, 16 + up, z - 2.5, 5, 1, 5, 'c83c3c', 'c83c3c']]);
    }
    for (let t = 0; t < 4; t++) disc(m, 0, 34 + t * 3, 0, 60 - t * 13, 46 - t * 10, 3, { tile: t & 1 ? 'tentY' : 'tentT', top: t & 1 ? 'tentY' : 'tentT' }, 8 - t);
    for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2, z = Math.sin(a) * 46; if (z < 0) continue; bulb(m, Math.cos(a) * 60 - 1, 32, z, 831, 0.45); }
    B(m, [[-2, 46, -2, 4, 8, 4, 'b8903c', 'e8c870'], [0, 54, 0, 8, 5, 1, 'c83c3c']]);
  }, { full: true });

  // Helter-skelter: a tall striped tower with the mat slide wrapping its front.
  def('helter', 'wood', '3c1c1c', (m) => {
    B(m, [[-20, 0, -14, 40, 90, 28, '8c2c2c', '6c2024']]);
    for (let y = 0; y < 90; y += 10) m.box(-20, y, 14, 40, 5, 0.4, { c: 'c8b898' });
    for (let t = 0; t < 4; t++) disc(m, 0, 90 + t * 6, 0, 26 - t * 6, 18 - t * 4, 6, { tile: 'tentT', top: 'tentT' }, 6);
    B(m, [[-1, 114, -1, 2, 10, 2, '3c3c48'], [1, 118, 0, 9, 5, 1, 'e8c870']]);
    for (let k = 0; k < 4; k++) for (let i = 0; i < 12; i++) { const y = 84 - k * 22 - i * 1.8, x = (k & 1 ? 1 : -1) * (-22 + i * 4); m.box(x - 3, y, 15, 7, 2, 4, { c: 'b89038', topC: 'e8c870' }); m.box(x - 3, y + 2, 18, 7, 2, 1, { c: '6c2024' }); }
    B(m, [[18, 0, 16, 18, 3, 12, 'b89038', 'e8c870'], [-6, 0, 14, 12, 26, 2, '2c0c10']]);
  }, { full: true });

  def('dodgem', 'metal', '2c1c1c', (m, v) => {
    const c = ['c83c30', '3c6cb8', 'e8b838', '3c9c5c'][v % 4];
    B(m, [[-14, 0, -10, 28, 5, 20, '1c1c1c', '2c2c2c'], [-12, 5, -8, 24, 7, 16, c, c], [-10, 12, -6, 12, 6, 10, c], [-8, 12, -5, 9, 2, 8, '1c1418', '2c2428'], [8, 12, -4, 3, 4, 3, '3c3c44', '6c6c78'], [9, 16, -3, 1, 28, 1, '5c5c68'], [7, 42, -4, 5, 3, 3, 'ffe080', 'ffe080', 0.7]]);
  }, { full: true, alts: 4 });
  def('dodgerail', 'wood', '1c1c1c', (m) => { for (let x = -16; x < 16; x += 8) B(m, [[x, 0, -3, 8, 6, 6, (x / 8) & 1 ? 'c8b898' : '8c2c2c', '3c3c3c']]); });
  def('ghostcar', 'wood', '0c0c0c', (m, v) => { B(m, [[-14, 0, -8, 28, 4, 16, '1c1c1c'], [-14, 4, -8, 28, 10, 16, '2c2c34', '3c3c44'], [-12, 14, -6, 24, 2, 12, '1c0c0c', '4c0c10'], [-18, 4, -6, 6, 14, 12, '1c1c22', '34343c']]); B(m, [[-17, 12, 6, 5, 4, 0.6, '8cf080', '8cf080', v ? 0 : 0.8], [-6, 6, 8, 14, 6, 0.6, '6c1c1c']]); }, { full: true, alts: 2 });

  // Stalls: a striped canopy on poles over a counter.
  const stall = (m, tile, counter, under) => {
    B(m, [[-22, 0, -10, 2, 34, 2, '6c5034'], [20, 0, -10, 2, 34, 2, '6c5034'], [-22, 0, 8, 2, 30, 2, '6c5034'], [20, 0, 8, 2, 30, 2, '6c5034']]);
    m.box(-20, 0, 6, 40, 12, 6, { c: counter, topC: 'd8c8a0' }); under?.(m);
    m.box(-25, 30, -12, 50, 5, 24, { tile, top: tile });
    for (let x = -24; x < 26; x += 6) m.box(x, 26, 12, 4, 4, 1, { c: (x / 6) & 1 ? 'c8b898' : '8c2c2c' });
  };
  def('coconut', 'wood', '3c2c1c', (m) => stall(m, 'tentT', '6c2024', (mm) => { for (let i = 0; i < 5; i++) { B(mm, [[-16 + i * 8, 0, -6, 1, 20, 1, '8c6c48'], [-17.5 + i * 8, 20, -7, 4, 4, 3, i === 2 ? '1c1c1c' : '6c4424', '8c6040']]); } B(mm, [[-18, 0, -8, 36, 3, 2, 'd8c8a0']]); }), { full: true });
  def('popcorn', 'wood', '3c1c1c', (m) => { B(m, [[-12, 0, -8, 24, 4, 16, '2c2c2c'], [-12, 4, -8, 24, 14, 16, 'c83c30', 'e8c870'], [-10, 18, -6, 20, 14, 12, 'e8e0c0', 'f8f0d8'], [-10, 32, -6, 20, 2, 12, 'c83c30', 'e8c870'], [-8, 20, 6.2, 16, 9, 0.6, 'f8e8a0', 'f8e8a0', 0.25], [-14, 0, -2, 3, 6, 3, '1c1c1c'], [11, 0, -2, 3, 6, 3, '1c1c1c']]); for (let i = 0; i < 8; i++) m.box(-8 + h2(i, 1, 832) * 14, 20, -4 + h2(i, 2, 832) * 8, 2, 2 + (i % 3), 2, { c: 'f8f0c8' }); }, { full: true });
  def('floss', 'wood', '3c1c1c', (m) => { B(m, [[-12, 0, -8, 24, 16, 16, 'e8a8b8', 'f8d8e0'], [-12, 6, 8, 24, 2, 0.6, 'f8e8f0'], [-6, 16, -5, 12, 6, 10, 'c8c8d0', 'e8e8f0']]); const g = new Voxels(14, 10, 12); g.ball(7, 5, 6, 6.5, 4.5, 5.5, (x, y) => (y > 6 ? 'f8d0e0' : 'e8a0b8'), 2); m.voxels(g, [-7, 20, -6]); for (const x of [-9, 6]) B(m, [[x, 16, 4, 1, 12, 1, 'e8e0d0'], [x - 2, 26, 3, 5, 5, 4, 'f0b8c8', 'f8d8e0']]); }, { full: true });
  def('ducks', 'wood', '2c1c1c', (m) => { disc(m, 0, 0, 0, 22, 14, 8, { c: '6c2024', topC: '1c3048' }, 6); for (let i = 0; i < 6; i++) { const x = -14 + i * 5.5, z = -6 + (i % 3) * 5; B(m, [[x, 8, z, 4, 3, 3, 'e8c838', 'f0d850'], [x + 2, 11, z + 1, 2, 2, 2, 'e8c838', 'f0d850'], [x + 4, 11, z + 1.5, 1, 1, 1, 'e87830']]); } });
  def('strength', 'wood', '2c1c1c', (m) => { B(m, [[-8, 0, -6, 16, 4, 12, '4c3424', '6c4c34'], [-3, 4, -2, 6, 80, 4, '6c2024', 'b8903c'], [-4, 84, -3, 8, 6, 6, 'c8a040', 'f0d070'], [-6, 2, 4, 6, 3, 3, '8c8c98'], [6, 0, 2, 3, 22, 2, '5c4030'], [5, 18, -1, 5, 3, 7, '8c8c98', 'b8b8c0']]); m.box(-2, 10, 2, 4, 70, 0.6, { fit: 's.strength', c: 'ffffff' }); }, { full: true });
  def('booth', 'wood', '3c1c1c', (m) => { B(m, [[-10, 0, -8, 20, 24, 16, '6c2024', 'b8903c'], [-8, 10, 8, 16, 10, 0.6, '1c0c10'], [-12, 24, -10, 24, 4, 20, 'b8903c', 'e8c870'], [-6, 28, -6, 12, 6, 12, '8c2c2c', 'e8c870'], [-10, 4, 8, 20, 4, 1, 'd8c8a0']]); m.box(-8, 21, 8.2, 16, 4, 0.5, { c: 'f8e8c0', e: 0.3 }); });
  // A bulb string on a pole: the lamp of the funfair.
  def('bulbpole', 'metal', '2c1c1c', (m, v) => { B(m, [[-3, 0, -2, 6, 3, 5, '3c2c2c', '5c4848'], [-1, 3, 0, 2, 40, 2, '8c2c2c', 'c8b898'], [-8, 42, 0, 16, 2, 2, '3c3c48']]); for (let i = 0; i < 6; i++) bulb(m, -8 + i * 3, 38 - Math.abs(i - 2.5) * 0.8, 2, 833 + v, v ? 0.15 : 0.85); }, { useVariant: true, alts: 2 });
  // Bunting: triangles strung between two poles above the walk.
  def('bunting', 'cloth', '3c1c1c', (m, v) => { const C = ['b83c34', 'd8b848', 'e8dcc0', '3c6c9c', 'c86c84']; B(m, [[-64, 0, 0, 2, 42, 2, '5c4030'], [62, 0, 0, 2, 42, 2, '5c4030']]); for (let i = 0; i < 21; i++) { const x = -62 + i * 6, y = 40 - Math.sin((i / 20) * Math.PI) * 8; m.box(x, y, 0.5, 6, 1, 1, '2c2020'); if (h2(i, v, 834) > 0.2) for (let k = 0; k < 3; k++) m.box(x + 1 + k, y - 1 - (3 - k) * 2 + 1, 1, 4 - k * 1.3, (3 - k) * 2, 0.5, { c: C[(i + v) % 5] }); } }, { useVariant: true, alts: 2, noShadow: true });
  def('balloons', 'cloth', '3c1c1c', (m, v) => { B(m, [[-1, 0, -1, 2, 4, 2, '4c4048']]); for (let i = 0; i < 5; i++) { if (v && i % 2) continue; const x = -6 + i * 3, y = 26 + (i % 3) * 5; m.box(x + 1, 3, 0, 0.6, y - 3, 0.6, 'c8c0b8'); const g = new Voxels(5, 6, 5); g.ball(2.5, 3, 2.5, 2.5, 3, 2.5, ['c83c3c', 'e8c838', 'e8a0b8', '3c8cc8', 'e8e0d0'][i], 2); m.voxels(g, [x - 1.5, y, -2.5]); } }, { useVariant: true, alts: 2 });
  def('clownbin', 'metal', '2c1c1c', (m) => { B(m, [[-6, 0, -5, 12, 12, 10, 'e8e0d0', 'c83c3c'], [-3, 7, 5, 2, 2, 0.6, '101010'], [1, 7, 5, 2, 2, 0.6, '101010'], [-1, 4, 5, 2, 2, 0.6, 'e83c30'], [-4, 2, 5, 8, 1, 0.6, 'c83c3c'], [-7, 12, -6, 14, 2, 12, '3c6cb8', '5c8cd8'], [-3, 14, -3, 6, 4, 6, 'e8c838', 'f0d850']]); });
  def('horse', 'wood', '3c2c1c', (m, v) => { B(m, [[-14, 0, -3, 22, 8, 7, 'e8e0d0', 'f0e8d8'], [7, 4, -2.5, 6, 10, 6, 'e8e0d0', 'f0e8d8'], [10, 12, -2, 7, 4, 5, 'e8e0d0'], [-6, 8, -3.2, 8, 1, 7.4, 'c83c3c'], [-1, 0, -6, 1, 1, 26, 'e8c870'], [-14, 4, 4, 6, 3, 1, 'b8903c'], [8, 11, 3.6, 1, 1, 0.6, '101010']]); if (v) m.box(-18, 0, -2, 5, 4, 5, { c: 'e8e0d0' }); }, { full: true, alts: 2 });
  def('teacup', 'wood', '2c1c1c', (m, v) => { const c = ['e8a8b8', '8cc8d8', 'e8d080'][v % 3]; disc(m, 0, 0, 0, 18, 14, 3, { c: '2c2c2c' }, 5); disc(m, 0, 3, 0, 16, 12, 12, { c, topC: '2c1c20' }, 6); B(m, [[14, 6, -2, 5, 8, 3, c], [-16, 13, -1, 32, 2, 1.5, 'e8e0d0'], [-2, 3, -2, 4, 14, 4, 'b8903c', 'e8c870']]); }, { full: true, alts: 3 });
  def('mirrorS', 'glass', '2c2420', (m, v) => { B(m, [[-10, 0, -3, 20, 3, 6, '5c4420', 'a8843c'], [-9, 3, -1, 18, 34, 2, 'a8843c', 'e0c070']]); m.box(-7, 5, 1, 14, 30, 0.6, { tile: v ? 'glassMLit' : 'glassM', c: 'ffffff' }); }, { full: true, alts: 2 });
  def('prizes', 'cloth', '3c2c1c', (m) => { for (let i = 0; i < 4; i++) { const g = new Voxels(9, 11, 8), c = ['c8905c', 'e8a8b8', '8cb8d8', 'e8d8b0'][i]; g.ball(4.5, 3.5, 4, 4, 3.5, 3.5, c, 2).ball(4.5, 8, 4, 3, 2.8, 3, c, 2).set(3, 8, 7, '101010').set(5, 8, 7, '101010').set(2, 10, 4, c).set(6, 10, 4, c); m.voxels(g, [-18 + i * 9, (i & 1) * 2, -4 + (i % 3) * 2]); } });
  // Giant bulb letters spelling FUN; most of the bulbs are dead.
  const LET = { F: ['###', '#..', '##.', '#..', '#..'], U: ['#.#', '#.#', '#.#', '#.#', '###'], N: ['#..#', '##.#', '#.##', '#..#', '#..#'] };
  def('funletter', 'metal', '2c1c1c', (m, v) => { const g = LET['FUN'[v % 3]]; B(m, [[-14, 0, -4, 28, 3, 8, '3c2c2c', '5c4848']]); g.forEach((r, j) => [...r].forEach((c, i) => { if (c !== '#') return; const x = -12 + i * 8, y = 3 + (4 - j) * 8; m.box(x, y, -2, 8, 8, 4, { c: 'c83c30', topC: 'e86050' }); bulb(m, x + 3, y + 3, 2, 835 + v * 7, 0.3); })); }, { useVariant: true, alts: 3 });
  def('cable', 'metal', '141414', (m) => { for (let i = 0; i < 8; i++) m.box(-30 + i * 8, 0, Math.round(Math.sin(i) * 3), 8, 1, 2, '1c1c1c'); }, { noShadow: true });
  def('caravanP', 'wood', '3c3428', (m, v) => { B(m, [[-30, 4, -12, 60, 28, 24, v ? 'b8ac88' : '2c5c3c', 'c8bca0'], [-32, 32, -14, 64, 3, 28, '6c2020', '8c3030'], [-24, 14, 12, 12, 10, 0.6, '1c140c'], [2, 4, 12, 10, 22, 0.6, '6c1c1c'], [-26, 0, -10, 6, 6, 4, '2c2c2c'], [18, 0, -10, 6, 6, 4, '2c2c2c'], [-26, 0, 8, 6, 6, 4, '2c2c2c'], [18, 0, 8, 6, 6, 4, '2c2c2c'], [-38, 2, -1, 8, 2, 2, '3c3c3c'], [-30, 12, 12.2, 60, 2, 0.6, 'c8a860']]); }, { full: true, alts: 2 });
  def('pennyfall', 'metal', '2c1c1c', (m, v) => { B(m, [[-9, 0, -6, 18, 16, 12, '6c2024', 'b8903c'], [-8, 16, -5, 16, 14, 10, '3c2c2c', 'b8903c'], [-6, 18, 5.2, 12, 10, 0.6, v ? '1c1418' : 'f0c870', '', v ? 0 : 0.35], [-9, 30, -6, 18, 3, 12, 'b8903c', 'e8c870'], [-7, 8, 6, 14, 2, 0.6, 'e8c870']]); for (let i = 0; i < 4; i++) m.box(-5 + i * 3, 19, 4, 2, 1, 1, { c: 'e8c870' }); }, { alts: 2 });
  return P;
}
