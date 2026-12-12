import { h2 } from '../../sim/rng.js';

// The Folded Throne's own furniture: black stone, gold, deep red.
const GOLD = ['6c4c18', 'b88c30', 'f0d070', 'f8e8b0'], JET = ['060406', '141014', '241c24'], RED = ['3c0808', '6c1418', '9c2024'];
export function props({ Model, Voxels, emis }) {
  const P = {};
  const def = (name, mat, core, fn, o = {}) => { P[name] = { mat, alts: 1, ...o, make: (v) => { const m = new Model({ full: !!o.full, core, mat }); fn(m, v); return m; } }; };
  const B = (m, list) => { for (const [x, y, z, w, h, d, c, t, e] of list) m.box(x, y, z, w, h, d, { c, topC: t || c, e: e || 0 }); };
  const steps = (m, w, d, n, y0 = 0) => { for (let i = 0; i < n; i++) m.box(-w / 2 + i * 3, y0 + i * 3, -d / 2 + i * 2, w - i * 6, 3, d - i * 4, { c: i & 1 ? JET[2] : JET[1], top: 'marbleT' }); };

  // Cho'roch's seat: a dais of black steps, a throne too big for anything with a shape, a crown of folded spires.
  def('throne', 'stone', '0c080c', (m) => {
    steps(m, 96, 40, 4);
    B(m, [[-2, 12, -6, 4, 1, 26, RED[2], RED[1]]]);
    m.box(-24, 12, -12, 48, 14, 18, { c: JET[1], topC: RED[1] }); m.box(-20, 26, -10, 40, 4, 14, { tile: 'velvetT', top: 'velvetT' });
    for (const s of [-1, 1]) B(m, [[s > 0 ? 18 : -30, 12, -12, 12, 30, 18, JET[2], GOLD[1]], [s > 0 ? 18 : -30, 42, -12, 12, 3, 18, GOLD[1], GOLD[2]], [s > 0 ? 22 : -26, 45, -4, 4, 6, 4, GOLD[2], GOLD[3]]]);
    m.box(-20, 30, -14, 40, 70, 6, { c: JET[1], topC: GOLD[1] }); m.box(-16, 34, -8, 32, 60, 1, { tile: 'velvetT' });
    for (let i = 0; i < 7; i++) { const x = -21 + i * 7, h = 12 + Math.abs(3 - i) * -3 + 12 + (i & 1) * 6; B(m, [[x, 100, -14, 4, h, 6, i & 1 ? GOLD[1] : JET[2], GOLD[2]]]); }
    B(m, [[-3, 118, -13, 6, 8, 4, GOLD[2], GOLD[3]], [-6, 58, -7.4, 12, 12, 0.6, 'ff4030', '', 0.8], [-2, 62, -6.6, 4, 4, 0.6, 'ffd0a0', '', 1]]);
    for (const x of [-40, 36]) B(m, [[x, 12, 14, 4, 4, 4, GOLD[1], GOLD[2]]]);
  }, { full: true });
  def('column', 'stone', '0c080c', (m, v) => {
    B(m, [[-9, 0, -7, 18, 5, 14, JET[1], GOLD[1]], [-7, 5, -5, 14, 2, 10, GOLD[1], GOLD[2]]]);
    const top = v === 1 ? 34 : 64;
    for (let y = 7; y < top; y += 4) m.box(-6, y, -4, 12, 4, 8, { c: (y >> 2) & 1 ? JET[2] : JET[1], topC: JET[2] });
    { let x = -2, y = 9; while (y < top - 2) { m.box(x, y, 4, 1, 3, 0.6, { c: GOLD[(y >> 2) & 1 ? 1 : 0] }); y += 3; x += h2(x, y, 1020) > 0.6 ? 1 : h2(y, x, 1021) > 0.6 ? -1 : 0; x = Math.max(-5, Math.min(4, x)); } }
    if (v === 1) { const g = new Voxels(14, 6, 10); g.ball(7, 0, 5, 7, 5, 5, (x, y) => (h2(x, y, 1021) > 0.5 ? JET[2] : '3c343c'), 1.4); m.voxels(g, [-7, top, -5]); }
    else B(m, [[-8, top, -6, 16, 3, 12, GOLD[0], GOLD[1]], [-10, top + 3, -7, 20, 4, 14, JET[1], JET[2]], [-10, top + 6, 7, 20, 1, 0.6, GOLD[1]]]);
  }, { useVariant: true, alts: 2, full: true });
  def('brazier', 'metal', '0c080c', (m) => { B(m, [[-6, 0, -5, 12, 3, 10, JET[1], GOLD[1]], [-2, 3, -2, 4, 16, 4, GOLD[0], GOLD[1]], [-8, 19, -6, 16, 6, 12, GOLD[1], GOLD[0]]]); const g = new Voxels(12, 9, 9); g.ball(6, 0, 4.5, 5.5, 8, 4, (x, y) => emis(y > 5 ? 'ffe0a0' : y > 2 ? 'ff9040' : 'ff4020'), 1.6); m.voxels(g, [-6, 25, -4.5]); });
  def('bannerT', 'cloth', '0c080c', (m, v) => { B(m, [[-1, 0, -1, 2, 62, 2, GOLD[0], GOLD[1]], [-11, 60, 0, 22, 2, 2, GOLD[1], GOLD[2]]]); m.box(-10, 22, 1, 20, 38, 0.8, { tile: 'velvetT' }); for (let x = -10; x < 10; x += 4) m.box(x, 18 + ((x >> 2) & 1) * 2, 1, 4, 4, 0.8, { c: RED[1] }); m.box(-5, 36, 1.9, 10, 10, 0.4, { fit: 's.sigil', c: 'ffffff' }); if (v) m.box(-10, 16, 1, 6, 6, 0.8, { c: '2c0404' }); }, { alts: 2 });
  // The seam: a gold-filled crack where two cities were folded into each other.
  def('seam', 'stone', '0c080c', (m) => { B(m, [[-5, 0, -4, 10, 64, 8, JET[1], JET[2]]]); for (let y = 0; y < 64; y += 4) { const x = (h2(y, 1, 1025) * 3 | 0) - 1; m.box(x - 1, y, 4, 2, 4, 0.6, { c: GOLD[2], e: 0.35 }); } B(m, [[-6, 64, -5, 12, 3, 10, GOLD[1], GOLD[2]]]); });
  // A train carriage folded into a stair: the coach climbs to nowhere.
  def('carstair', 'metal', '1c2430', (m) => {
    for (let i = 0; i < 6; i++) { const x = -60 + i * 20, y = i * 12; m.box(x, y, -14, 22, 14, 28, { tile: 'liveryA', topC: '2c3444', c: 'ffffff' }); m.box(x, y + 14, -14, 22, 2, 28, { c: GOLD[1], topC: '4c4458' }); }
    B(m, [[60, 72, -14, 6, 26, 28, JET[1], GOLD[1]]]);
    for (let i = 0; i < 6; i++) m.box(-56 + i * 20, i * 12 + 4, 14, 8, 6, 0.6, { c: h2(i, 1, 1022) > 0.6 ? 'ffd890' : '0c1420', e: h2(i, 1, 1022) > 0.6 ? 0.5 : 0 });
  }, { full: true });
  def('obelisk', 'stone', '0c080c', (m) => { B(m, [[-10, 0, -8, 20, 6, 16, JET[1], GOLD[1]]]); for (let k = 0; k < 8; k++) m.box(-7 + k * 0.6, 6 + k * 10, -5 + k * 0.4, 14 - k * 1.2, 10, 10 - k * 0.8, { c: JET[k & 1 ? 2 : 1], topC: JET[2] }); B(m, [[-2, 86, -1, 4, 6, 4, GOLD[2], GOLD[3], 0.3]]); m.box(-5, 30, 5, 10, 10, 0.6, { fit: 's.sigil', c: 'ffffff' }); });
  def('chandelier', 'metal', '0c080c', (m) => { const g = new Voxels(40, 8, 24); g.ball(20, 3, 12, 19, 3.5, 11, (x, y, z) => (Math.hypot(x - 20, (z - 12) * 1.7) > 15 ? GOLD[1] : y > 4 ? GOLD[2] : JET[1]), 3); for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.28; g.box(20 + Math.round(Math.cos(a) * 16), 4, 12 + Math.round(Math.sin(a) * 9), 1, 3, 1, i % 3 ? 'e8e0c8' : emis('ffd890')); } m.voxels(g, [-20, 0, -12]); B(m, [[10, 0, 8, 6, 2, 4, 'e8e0c8'], [-16, 0, -2, 4, 1, 6, 'c8c0b0']]); }, { full: true });
  def('urnG', 'metal', '0c080c', (m) => { const g = new Voxels(12, 18, 12); g.ball(6, 7, 6, 5.5, 7, 5.5, (x, y) => (y > 10 ? GOLD[2] : y > 4 ? GOLD[1] : GOLD[0]), 2).box(4, 14, 4, 4, 4, 4, GOLD[1]).box(3, 17, 3, 6, 1, 6, GOLD[2]); m.voxels(g, [-6, 0, -6]); });
  def('goldpile', 'metal', '3c2c10', (m, v) => { const g = new Voxels(28, 7, 18); g.ball(14, 0, 9, 13, 6 - v, 8.5, (x, y, z) => (h2(x, z, 1023 + y) > 0.85 ? 'f8e8b0' : h2(x, z, 1024) > 0.4 ? 'c89838' : 'a87828'), 1.6); m.voxels(g, [-14, 0, -9]); B(m, [[4, 5, -2, 6, 6, 5, RED[1], GOLD[2]], [-8, 4, 0, 3, 7, 2, GOLD[2]]]); }, { alts: 2 });
  def('candelabra', 'metal', '0c080c', (m) => { B(m, [[-5, 0, -4, 10, 2, 8, GOLD[0], GOLD[1]], [-1, 2, -1, 2, 32, 2, GOLD[1]], [-12, 30, -1, 24, 2, 2, GOLD[1], GOLD[2]]]); for (const x of [-12, -1, 10]) { B(m, [[x, 32, -1, 2, 6, 2, 'e8e0c8'], [x, 38, -1, 2, 2, 2, 'ffd890', 'ffd890', 0.9]]); } });
  // A sigil that hovers a hand's width off the floor, turning slowly in nobody's light
  def('sigilT', 'stone', '0c0404', (m) => { m.box(-16, 2, -14, 32, 0.6, 28, { c: '1c0808', topC: '1c0808' }); m.box(-16, 2.6, -14, 32, 0.4, 28, { top: 's.sigil', c: 'ffffff', e: 0.5 }); }, { noShadow: true });
  def('stairT', 'stone', '0c080c', (m) => { for (let i = 0; i < 5; i++) m.box(-24 + i * 2, i * 4, -10 + i * 4, 48 - i * 4, 4, 20 - i * 4, { c: JET[1 + (i & 1)], top: 'marbleT' }); B(m, [[-24, 20, 6, 4, 10, 4, GOLD[1], GOLD[2]], [20, 20, 6, 4, 10, 4, GOLD[1], GOLD[2]]]); });
  def('carpetT', 'cloth', '3c0808', (m) => { m.box(-16, 0, -16, 32, 0.6, 32, { tile: 'velvetT', top: 'velvetT' }); }, { noShadow: true });
  return P;
}
