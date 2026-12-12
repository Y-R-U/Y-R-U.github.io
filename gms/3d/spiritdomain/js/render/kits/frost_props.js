import { h2 } from '../../sim/rng.js';

// Station furniture of Last Platform. Pixels: 16 across, 9.6 up and 12.8 deep per metre.
export function props({ Model, Voxels, emis }) {
  const P = {};
  const def = (name, mat, core, fn, o = {}) => { P[name] = { mat, alts: 1, ...o, make: (v) => { const m = new Model({ full: !!o.full, core, mat }); fn(m, v); return m; } }; };
  const B = (m, list) => { for (const [x, y, z, w, h, d, c, t, e] of list) m.box(x, y, z, w, h, d, { c, topC: t || c, e: e || 0 }); };
  const snow = (m, x, y, z, w, d) => m.box(x, y, z, w, 2, d, { c: 'c8d4e8', top: 'snowTop' });
  const icicles = (m, x0, x1, y, z, seed) => { for (let x = x0; x < x1; x += 3) { const h = 2 + Math.floor(h2(x, seed, 190) * 6); m.box(x, y - h, z, 1.4, h, 1.2, { c: 'b8dcf8', topC: 'e8f4ff' }); } };

  // Trains locked in a sheet of ice: the lower body is inside a translucent-looking block, snow on the roof.
  const carriage = (m, tile, v, loco) => {
    m.box(-72, 0, -15, 144, 6, 30, { tile: 'iceT', top: 'iceT' });
    m.box(-70, 6, -13, 140, 26, 26, { tile, topC: '2c3444', c: 'ffffff' });
    if (loco) { m.box(-74, 6, -12, 10, 20, 24, { tile, topC: '2c3c4c', c: 'd0d0d8' }); B(m, [[-76, 12, 2, 3, 3, 0.6, 'fff0b0', 'fff0b0', 0.3], [-76, 12, -6, 3, 3, 0.6, 'fff0b0', 'fff0b0', 0.3], [40, 32, -4, 8, 8, 8, '1c1c24', '2c2c38']]); }
    else B(m, [[-72, 8, -4, 2, 22, 8, '2c2c38', '4c4c58'], [70, 8, -4, 2, 22, 8, '2c2c38', '4c4c58']]);
    for (let i = 0; i < 5; i++) { const x = -66 + i * 27 + (v * 7) % 9, w = 10 + ((i * 7 + v) % 4) * 4; snow(m, x, 32, -10 + (i & 1) * 4, w, 14); }
    icicles(m, -66, 66, 32, 13, v + (loco ? 7 : 0));
    for (let i = 0; i < 6; i++) m.box(-60 + i * 22 + (v & 1) * 4, 6, 15, 10 + (i % 3) * 4, 4 + (i & 1) * 3, 1.5, { c: 'a8d0f0', topC: 'd8f0ff' });
    if (v === 2 && !loco) B(m, [[-20, 12, 13.2, 18, 12, 0.6, '06080c']]);
  };
  def('loco', 'metal', '1c2430', (m, v) => carriage(m, v & 1 ? 'liveryB' : 'liveryA', v, true), { full: true, alts: 3 });
  def('coach', 'metal', '1c2430', (m, v) => carriage(m, v & 1 ? 'liveryB' : 'liveryA', v, false), { full: true, alts: 3 });
  def('buffer', 'metal', '2c1c1c', (m) => { B(m, [[-16, 0, -6, 32, 10, 12, '3c2c2c', '5c4040'], [-14, 10, -4, 28, 4, 8, 'c83c2c', 'e85c40'], [-12, 6, 6, 6, 6, 4, '6c6c78', '9c9ca8'], [6, 6, 6, 6, 6, 4, '6c6c78', '9c9ca8'], [-2, 14, 0, 4, 4, 2, 'ff4030', 'ff6050', 0.6]]); snow(m, -14, 14, -4, 28, 8); });
  def('iceblock', 'glass', '3c6c9c', (m, v) => { m.box(-11, 0, -7, 22, 14, 14, { tile: 'iceT', top: 'iceT' }); m.box(-6, 14, -4, 12, 6, 8, { tile: 'iceT', top: 'snowTop' }); B(m, [[-4, 3, 7, 6, 8, 0.4, '2c3c5c'], [3, 5, 7, 3, 3, 0.4, v & 1 ? '8c3c3c' : 'c8b880']]); }, { full: true });
  def('drift', 'leaf', '8ca0bc', (m) => { const g = new Voxels(30, 7, 16); g.ball(15, 0, 8, 14, 5, 7.5, (x, y, z) => { const k = h2(x >> 1, z >> 1, 195); return k > 0.85 ? 'c8d4e4' : k < 0.2 ? '8c9cb4' : 'aab8cc'; }, 1.3); m.voxels(g, [-15, 0, -8]); });
  def('lampS', 'metal', '1c1c24', (m, v) => {
    B(m, [[-3, 0, -2, 6, 3, 5, '2c2c38', '4c4c58'], [-1, 3, 0, 2, 40, 2, '3c3c48', '5c5c68'], [-1, 41, 0, 10, 2, 2, '3c3c48', '5c5c68']]);
    if (v === 1) B(m, [[5, 36, -1, 7, 5, 4, '2c2c38', '4c4c58']]); else B(m, [[5, 36, -1, 7, 5, 4, 'ff9a3c', 'ffc070', 0.75], [6, 35, 3, 5, 1, 0.4, 'ffd890', 'ffd890', 0.9]]);
    snow(m, -1, 43, -1, 10, 4); icicles(m, 5, 12, 36, 2, 3);
  }, { useVariant: true });
  def('deptboard', 'metal', '0c0c10', (m) => { B(m, [[-36, 0, -2, 3, 26, 3, '2c2c38', '4c4c58'], [33, 0, -2, 3, 26, 3, '2c2c38', '4c4c58'], [-38, 26, -3, 76, 34, 4, '14141c', '2c2c38']]); m.box(-32, 29, 1, 64, 30, 0.6, { fit: 's.depart', c: 'ffffff' }); snow(m, -38, 60, -3, 76, 4); icicles(m, -36, 36, 26, 1, 5); });
  def('clockpost', 'metal', '1c1c24', (m) => { B(m, [[-2, 0, -2, 4, 30, 4, '2c3c34', '4c5c50'], [-9, 30, -3, 18, 18, 6, '1f3c2c', '2c5c44']]); m.box(-8, 31, 3, 16, 16, 0.6, { fit: 's.clockF', c: 'ffffff' }); snow(m, -9, 48, -3, 18, 6); });
  def('signal', 'metal', '1c1c24', (m, v) => { B(m, [[-1, 0, -1, 2, 44, 2, '4c4c58', '6c6c78'], [-4, 36, 1, 8, 14, 3, '14141c', '2c2c38'], [-2, 44, 4, 4, 3, 0.6, v ? '40ff70' : 'ff3c30', '', 0.95], [-2, 38, 4, 4, 3, 0.6, '2c1c1c'], [-14, 50, 0, 14, 3, 2, 'c83c2c', 'e8e0d8']]); snow(m, -4, 50, 1, 8, 3); }, { useVariant: true, alts: 2 });
  def('canopy', 'metal', '1c2430', (m) => { B(m, [[-2, 0, -2, 4, 40, 4, '2c3c4c', '4c5c6c'], [-6, 38, -3, 12, 3, 6, '3c4c5c', '5c6c7c'], [-30, 41, -7, 60, 2, 14, '1c2430', '2c3444'], [-30, 40, 7, 60, 3, 1, '3c4c5c']]); snow(m, -24, 43, -5, 22, 8); snow(m, 6, 43, -3, 16, 6); icicles(m, -28, 28, 40, 8, 9); m.box(-8, 30, 3, 16, 8, 0.6, { fit: 's.platno', c: 'ffffff' }); }, { full: true });
  def('ltrolley', 'wood', '2c2420', (m) => { B(m, [[-20, 4, -8, 40, 2, 16, '5c4c3c', '7c6c58'], [-20, 6, -8, 2, 12, 16, '3c3c48', '5c5c68'], [-18, 0, -8, 4, 4, 2, '1c1c24'], [14, 0, -8, 4, 4, 2, '1c1c24'], [-18, 0, 6, 4, 4, 2, '1c1c24'], [14, 0, 6, 4, 4, 2, '1c1c24']]); m.box(-14, 6, -6, 14, 8, 11, { tile: 'caseT' }); m.box(2, 6, -5, 12, 6, 10, { c: '3c4c6c', topC: '5c6c8c' }); m.box(-12, 14, -4, 10, 5, 8, { c: '8c3c3c', topC: 'a85c4c' }); snow(m, 2, 12, -5, 12, 10); });
  def('cases', 'cloth', '2c2420', (m) => { m.box(-12, 0, -6, 14, 8, 10, { tile: 'caseT' }); B(m, [[3, 0, -5, 10, 10, 8, '3c4c6c', '5c6c8c'], [-10, 8, -4, 10, 5, 7, '8c3c3c', 'a85c4c'], [5, 10, -3, 5, 1, 2, '1c1c24'], [-6, 13, -2, 4, 1, 2, '1c1c24']]); snow(m, -12, 8, -6, 6, 10); });
  def('mailbags', 'cloth', '3c3428', (m) => { for (const [x, z, k] of [[-10, -4, 0], [2, -5, 1], [-4, 3, 2], [-6, -2, 3]]) { const g = new Voxels(10, 9, 9); g.ball(5, 3.5, 4.5, 4.6, 4.2, 4.2, (x2, y) => (y > 6 ? '8c7c60' : k & 1 ? 'a89878' : '9c8c6c'), 2); g.box(4, 7, 4, 2, 2, 2, '5c4c38'); m.voxels(g, [x, k === 3 ? 7 : 0, z]); } }, { full: true });
  def('ticketmac', 'metal', '1c1c24', (m) => { B(m, [[-7, 0, -4, 14, 22, 8, '1f3c5c', '2c5c7c'], [-5, 12, 4, 10, 6, 0.6, '5cc8ff', '', 0.5], [-5, 5, 4, 10, 2, 0.6, '0c0c14'], [-7, 22, -4, 14, 2, 8, 'c8d8e8', 'e8f0f8']]); }, { useVariant: false });
  def('urn', 'metal', '2c2c38', (m) => { B(m, [[-20, 0, -6, 40, 10, 12, '3c3c48', '5c5c68'], [-12, 10, -4, 10, 12, 8, 'b8b8c0', 'd8d8e0'], [4, 10, -3, 12, 2, 6, 'e8e0d0', 'f8f0e0'], [6, 12, -2, 3, 2, 3, 'e8e0d0'], [11, 12, -2, 3, 2, 3, 'e8e0d0']]); });
  def('racks', 'metal', '2c2c38', (m) => { B(m, [[-24, 0, -6, 2, 26, 12, '3c3c48'], [22, 0, -6, 2, 26, 12, '3c3c48']]); for (const y of [0, 9, 18]) { m.box(-22, y + 1, -6, 44, 1, 12, { c: '4c4c58', topC: '6c6c78' }); for (let i = 0; i < 4; i++) m.box(-20 + i * 11, y + 2, -4, 9, 6, 8, h2(i, y, 191) > 0.5 ? { tile: 'caseT' } : { c: ['3c4c6c', '8c3c3c', '4c5c3c'][i % 3], topC: '6c6c78' }); } });
  def('umbrellas', 'cloth', '1c1c24', (m) => { m.box(-6, 0, -4, 12, 10, 8, { c: '3c3c48', topC: '1c1c24' }); for (let i = 0; i < 5; i++) m.box(-5 + i * 2.4, 6, -2 + (i & 1) * 2, 2, 12 + (i % 3) * 2, 2, { c: ['1c1c24', '5c1c2c', '1c3c5c'][i % 3] }); });
  def('levers', 'metal', '2c1c1c', (m) => { m.box(-24, 0, -4, 48, 4, 8, { c: '3c3c48', topC: '5c5c68' }); for (let i = 0; i < 8; i++) m.box(-22 + i * 6, 4, -1 + (i & 1) * 2, 2, 14 - (i % 3) * 2, 2, { c: ['c83c2c', 'e8e0d0', '2c3c8c', 'e8c040'][i % 4], topC: 'f0f0f0' }); });
  return P;
}
