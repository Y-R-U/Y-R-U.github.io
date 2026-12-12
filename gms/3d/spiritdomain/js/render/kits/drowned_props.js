import { h2 } from '../../sim/rng.js';

// Street furniture of the Drowned Quarter. Pixels: 16 across, 9.6 up and 12.8 deep per metre; y 0 is the waterline.
export function props({ Model, Voxels, emis }) {
  const P = {};
  const def = (name, mat, core, fn, o = {}) => { P[name] = { mat, alts: 1, ...o, make: (v) => { const m = new Model({ full: !!o.full, core, mat }); fn(m, v); return m; } }; };
  const B = (m, list) => { for (const [x, y, z, w, h, d, c, t, e] of list) m.box(x, y, z, w, h, d, { c, topC: t || c, e: e || 0 }); };

  // Cars sit in the flood up to the sills: the lower body is drowned colour, glass is gone, weed hangs off the arches.
  const CAR = [['9c3c3c', 'c86454'], ['3c5c8c', '6c8cb8'], ['c8b070', 'e8d498'], ['4c6c58', '7c9c7c']];
  def('car.sunk', 'metal', '1c2830', (m, v) => {
    const [c, l] = CAR[v % 4], k = v & 1;
    B(m, [[-33, 0, -11, 66, 3, 23, c, l], [-31, 0, 12, 62, 2, 0.6, '1c3438'], [-33, 1, 11.4, 4, 2, 0.6, 'f0e8c0', 'f0e8c0', 0.2],
      [-18 + k * 4, 3, -9, 34, 7, 19, c, l], [-16 + k * 4, 3, 10, 30, 6, 0.6, '141c24'], [-18 + k * 4, 3, -9.5, 1, 6, 19, '141c24'], [-18 + k * 4, 10, -9, 34, 1, 19, l, l]]);
    for (let i = 0; i < 7; i++) m.box(-30 + i * 9 + (i & 1), 0, 11.6 + (i % 3) * 0.3, 3 + (i % 3), 0.5, 1.5, { c: 'a8d0c8', topC: 'c8e8e0' });
    for (let i = 0; i < 4; i++) m.box(-24 + i * 14, 3, 10.4, 2, 3 + (i % 2), 0.6, { c: '2c5a3c' });
    m.box(-10 + k * 6, 11, -4, 8, 1, 6, { c: '2c5a3c', topC: '3c6c44' });
  }, { full: true, alts: 4 });
  def('van.sunk', 'metal', '1c2830', (m) => {
    B(m, [[-38, 0, -12, 76, 13, 25, 'a8aca0', 'b8bcb0'], [-38, 0, 13, 76, 2, 0.6, '1c3438'], [-38, 4, 13, 76, 2, 0.6, '2c5c7c'], [20, 4, 13, 16, 7, 0.6, '141c24'],
      [-34, 4, 13, 14, 7, 0.6, '141c24'], [-38, 13, -12, 76, 2, 25, '8c9088', 'a0a498'], [-10, 6, 13, 24, 5, 0.4, '2c5c7c'], [-30, 15, -8, 20, 1, 12, '2c5a3c', '3c6c44']]);
    for (let i = 0; i < 9; i++) m.box(-36 + i * 9, 0, 13.2, 3, 0.5, 1.5, { c: 'a8d0c8', topC: 'c8e8e0' });
  }, { full: true });
  def('shelter', 'glass', '2c3c48', (m) => {
    B(m, [[-30, 0, -8, 3, 26, 3, '3c4c5c', '6c7c8c'], [27, 0, -8, 3, 22, 3, '3c4c5c', '6c7c8c'], [-32, 26, -10, 64, 2, 16, '4c5c6c', '8c9cac'], [-28, 4, -7, 55, 18, 1, '3c5c6c', '5c8c9c']]);
    m.box(-28, 4, -6, 55, 18, 0.5, { tile: 'shopD1', c: 'a0c8d0' });
    B(m, [[-24, 5, -2, 40, 2, 5, '6c5040', '8c6c58'], [-6, 22, -6, 24, 5, 0.6, 'ffffff']]); m.box(-6, 22, -5.4, 24, 5, 0.4, { fit: 's.stop' });
    for (let i = 0; i < 5; i++) m.box(-30 + i * 14, 0, -9, 3, 4 + (i % 2) * 3, 2, { c: '2c5a3c' });
  }, { full: true });
  def('mooring', 'metal', '1c1c24', (m) => {
    B(m, [[-4, 0, -3, 8, 12, 6, '2c2c38', '4c4c5c'], [-5, 12, -4, 10, 3, 8, '3c3c4c', '6c6c7c'], [-3, 15, -2, 6, 1, 4, '6c6c7c', '9c9cac'], [-5, 6, 3, 10, 2, 0.6, 'b8a478'], [4, 4, -1, 12, 1.4, 2, 'b8a478', 'd8c498']]);
    m.box(-4, 0, 3, 8, 3, 0.6, { c: '2c5a3c' });
  });
  def('buoy', 'metal', '5c1c1c', (m, v) => {
    const g = new Voxels(10, 14, 10), c = v ? ['e8c040', '2c2c38'] : ['d83c3c', 'f0e8dc'];
    g.ball(5, 4, 5, 5, 5, 5, (x, y) => (y < 3 ? '1c3c3c' : (y >> 1) & 1 ? c[0] : c[1]), 2);
    g.box(4, 8, 4, 2, 5, 2, '3c3c48'); g.set(4, 13, 4, emis(v ? 'ffe070' : 'ff6050')); g.set(5, 13, 4, emis(v ? 'ffe070' : 'ff6050'));
    m.voxels(g, [-5, 0, -5]);
  }, { useVariant: true, alts: 2 });
  def('rowboat', 'wood', '3c2c24', (m, v) => {
    const t = v ? 'hullB' : 'hullR';
    m.box(-28, 0, -8, 56, 7, 16, { tile: t, topC: '5c4030' }); m.box(-34, 2, -5, 6, 6, 10, { tile: t, topC: '5c4030' }); m.box(28, 2, -5, 6, 6, 10, { tile: t, topC: '5c4030' });
    B(m, [[-26, 5, -6, 52, 1, 12, '3c5c64', '4c7c80'], [-10, 6, -7, 3, 2, 14, '8c6c50', 'b89070'], [10, 6, -7, 3, 2, 14, '8c6c50', 'b89070'], [-18, 7, -1, 36, 1, 2, 'b8a070', 'd8c090']]);
  }, { full: true, useVariant: true, alts: 2 });
  def('lifering', 'metal', '3c3c48', (m) => {
    B(m, [[-1, 0, -1, 3, 26, 3, '4c4c5c', '7c7c8c'], [-8, 26, -2, 18, 3, 5, '6c5c4c', '9c8c7c']]);
    const g = new Voxels(12, 12, 2); for (let y = 0; y < 12; y++) for (let x = 0; x < 12; x++) { const d = Math.hypot(x - 5.5, y - 5.5); if (d < 6 && d > 3) g.set(x, y, 0, Math.floor(Math.atan2(y - 5.5, x - 5.5) * 1.27 + 4) & 1 ? 'e84c3c' : 'f4ece0'); }
    m.voxels(g, [-5, 10, 2]);
  });
  def('pots', 'wood', '3c2c24', (m) => {
    for (const [x, y, z] of [[-12, 0, -4], [2, 0, -5], [-6, 8, -3], [-10, 0, 4], [6, 0, 3]]) { m.box(x, y, z, 12, 8, 8, { tile: 'net', topC: '8c7458' }); m.box(x, y, z, 12, 1, 8, { c: '6c5040' }); }
    B(m, [[-14, 0, -6, 2, 0.6, 18, '3c5c48']]);
  }, { full: true });
  def('fishcrates', 'wood', '3c3c48', (m) => {
    for (const [x, y, z, c] of [[-13, 0, -5, '3c7cb8'], [1, 0, -5, 'e0c040'], [-12, 6, -4, '3c7cb8'], [-6, 0, 4, 'e0c040']]) {
      B(m, [[x, y, z, 13, 6, 9, c, c], [x + 1, y + 5, z + 1, 11, 1, 7, '9cc8d8', 'c8e8f0']]);
      for (let i = 0; i < 3; i++) m.box(x + 2 + i * 3, y + 6, z + 2 + (i & 1) * 2, 2, 1, 4, { c: 'b8c0c8', topC: 'd8e0e8' });
    }
  }, { full: true });
  def('roadsign', 'metal', '2c2c38', (m) => { B(m, [[-1, 0, -1, 2, 20, 2, '6c7080', '9ca0b0']]); m.box(-8, 20, 1, 16, 16, 1, { fit: 's.roadD' }); B(m, [[-8, 20, 0, 16, 16, 1, '8c8c98']]); m.box(-1, 0, 1, 2, 4, 1, { c: '2c5a3c' }); });
  def('weedheap', 'leaf', '1c3c2c', (m) => {
    const g = new Voxels(24, 6, 16); g.ball(12, 0, 8, 11, 5.5, 7.5, (x, y) => ['1c3c2c', '2c5a3c', '3c4c30', '4c7c48', '6c8c58'][Math.min(4, y)], 1.6);
    m.voxels(g, [-12, 0, -8]); B(m, [[-6, 3, -1, 3, 4, 1, 'd8d0b8'], [5, 2, 3, 6, 2, 2, '9c4c3c']]);
  });
  def('pontoon', 'wood', '3c2c24', (m) => {
    for (let i = 0; i < 4; i++) m.box(-16 + i * 8, 2, -16, 7, 2, 32, { tile: 'plank', top: 'plank', c: 'b8b8b0' });
    B(m, [[-16, 0, -16, 32, 2, 32, '2c3c3c', '3c4c4c'], [-17, 0, 14, 4, 8, 4, '3c3030', '5c4c44'], [13, 0, 14, 4, 8, 4, '3c3030', '5c4c44'], [-17, 0, -16, 4, 8, 4, '3c3030', '5c4c44'], [13, 0, -16, 4, 8, 4, '3c3030', '5c4c44']]);
  }, { full: true });
  def('lampD', 'metal', '1c2c30', (m, v) => {
    B(m, [[-3, 0, -2, 6, 3, 5, '2c3c40', '4c6060'], [-1, 3, 0, 2, 37, 2, '34484c', '5c7474'], [-5, 40, -2, 10, 2, 6, '2c3c40', '5c7474']]);
    if (v === 1) B(m, [[-4, 42, -1, 8, 8, 5, '1c2c30', '3c5050'], [-2, 43, 4, 4, 5, 0.3, '2c4040']]);
    else B(m, [[-4, 42, -1, 8, 8, 5, '5cd0b8', '9cf0e0', 0.55], [-2, 43, 4, 4, 5, 0.3, 'c8fff0', 'c8fff0', 0.8]]);
    B(m, [[-5, 50, -2, 10, 2, 7, '34484c', '6c8484']]);
    for (let i = 0; i < 4; i++) m.box(-2 + (i & 1) * 2, 6 + i * 7, 2, 2, 5 + (i % 2) * 3, 0.6, { c: i & 1 ? '2c5a3c' : '4c7c48' });
  }, { useVariant: true });
  def('nets', 'cloth', '3c3428', (m) => {
    B(m, [[-26, 0, -2, 2, 30, 2, '4c3c30', '6c5c48'], [24, 0, -2, 2, 30, 2, '4c3c30', '6c5c48'], [-26, 30, -2, 52, 2, 2, '4c3c30', '6c5c48']]);
    m.box(-24, 8, -1, 48, 22, 0.6, { tile: 'net', c: 'ffffff' });
    for (let i = 0; i < 5; i++) m.box(-20 + i * 10, 12 + (i % 2) * 6, 0, 4, 4, 1, { tile: 'cfloat' });
  });
  def('tidepost', 'wood', '2c2c38', (m) => { B(m, [[-6, 0, -2, 12, 34, 2, '2c3c48', '4c5c68']]); m.box(-6, 0, 0, 12, 32, 0.6, { fit: 's.tide' }); });
  def('neonpole', 'metal', '0c1014', (m) => { B(m, [[-1, 0, -1, 2, 26, 2, '2c3038', '4c5058']]); m.box(-20, 26, 0, 40, 18, 2, { fit: 'n.fish', c: 'ffffff', topC: '1c2428' }); }, { noShadow: false });
  def('crane', 'metal', '3c3030', (m) => {
    B(m, [[-6, 0, -6, 12, 4, 12, '3c3c48', '5c5c6c'], [-2, 4, -2, 4, 70, 4, 'c87830', 'e89848'], [-2, 74, -2, 50, 4, 4, 'c87830', 'e89848'], [-24, 74, -2, 22, 4, 4, 'c87830', 'e89848'], [-24, 66, -6, 10, 8, 12, '4c4c5c', '6c6c7c'], [44, 30, 0, 1, 44, 1, '8c8c98'], [41, 24, -2, 7, 6, 5, '3c3c48', '5c5c68']]);
    for (let y = 8; y < 72; y += 8) m.box(-2, y, 2, 4, 1, 0.6, { c: '7c4820' });
  });
  return P;
}
