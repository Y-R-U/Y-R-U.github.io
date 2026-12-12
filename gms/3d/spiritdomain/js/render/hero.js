import { Voxels, emis } from './model.js';

// The wanderer's parts. Voxel volumes are painted by hand: light from the upper left, shade hue-shifted to violet.
// Pivot = the joint, in voxels. +z is the face.
const SK = { l: 'ffdcb4', b: 'f4b888', s: 'd08468', d: '8c4c50' };
const LE = { l: 'b87850', b: '885040', s: '583440', d: '382438' };
const GD = { l: 'fff0a8', b: 'f0b848', s: 'b07038' };

export function heroParts(A) {
  // head: 16 wide, 14 tall, 14 deep
  const h = new Voxels(18, 18, 16);
  h.ball(9, 8, 8, 8, 7.6, 7, (x, y, z, n) => (n < -0.72 ? SK.s : x < 5 && n > -0.2 ? SK.l : SK.b), 3);
  const F = (x, y, c) => { for (let z = 15; z > 6; z--) if (h.get(x, y, z) >= 0) { h.set(x, y, z, c); return; } };
  for (const x0 of [4, 11]) { for (const x of [x0, x0 + 1, x0 + 2]) { F(x, 7, '4c2c48'); } F(x0, 6, 'fffaf0'); F(x0, 5, 'fffaf0'); F(x0, 4, 'd8c8d8'); for (const x of [x0 + 1, x0 + 2]) { F(x, 6, '203068'); F(x, 5, '3888d8'); F(x, 4, '6cd0f0'); } F(x0 + 1, 6, 'ffffff'); F(x0, 3, SK.s); F(x0 + 1, 3, SK.s); F(x0 + 2, 3, SK.s); }
  for (const x of [4, 5, 6]) F(x, 9, '2a2a3a'); for (const x of [11, 12, 13]) F(x, 9, '2a2a3a');
  F(3, 3, 'f09078'); F(14, 3, 'f09078'); F(8, 2, SK.d); F(9, 2, SK.d); F(8, 4, SK.s);
  A.definePart('hero.head', h, { pivot: [9, 0, 8] });

  // hood up over short black hair: a shell round the head, open at the face, peaked at the back
  const HD = { l: '2c2f42', b: '17171f', s: '101016', d: '09090d' }, HB = { l: '2a2c3c', b: '15151d', s: '0c0c12' };
  const r = new Voxels(26, 26, 24);
  r.ball(13, 12.6, 9.6, 10.2, 9.8, 9.8, (x, y, z, n) => (n < -0.5 ? HD.d : x < 9 && y > 12 ? HD.l : n < 0 ? HD.s : HD.b), 2.6);
  r.ball(13, 19.6, 2.4, 2.6, 2.4, 2.2, (x, y) => (y > 20 ? HD.l : HD.b), 2);   // the point lies back and down, never up
  for (let y = 0; y < 26; y++) for (let x = 0; x < 26; x++) for (let z = 0; z < 24; z++) {
    if (r.get(x, y, z) < 0) continue; const X = Math.abs(x - 13), inner = ((x - 13) / 8.6) ** 2 + ((y - 12.4) / 8.4) ** 2 + ((z - 10) / 8.2) ** 2 < 1;
    if (inner || (z > 12 && X < 7.5 - Math.max(0, y - 13) * 0.45 && y < 18.5 && y > 3) || (y < 5 && z > 7) || y < 2) r.set(x, y, z, null);
  }
  // From behind: a seam down the crown and the hood's point hanging down the back, so it reads as cloth, not hair.
  for (let y = 4; y < 22; y++) { const tail = y < 13, w = tail ? 1 + (y - 4) * 0.3 : 0.5; for (let x = 0; x < 26; x++) { if (Math.abs(x - 13) > w) continue; for (let z = 0; z < 12; z++) if (r.get(x, y, z) >= 0) { r.set(x, y, z, x === 13 ? HD.d : tail ? ((x + y) % 3 ? HD.l : HD.b) : HD.s); break; } } }
  // the lip round the face is folded cloth, a shade lighter, so the opening reads as a hood and not a haircut
  for (let y = 3; y < 21; y++) for (let x = 0; x < 26; x++) for (let z = 23; z > 9; z--) { if (r.get(x, y, z) < 0) continue; const X = Math.abs(x - 13); if (X < 10 && (y > 17 || X > 6)) r.set(x, y, z, (x + y) % 5 ? '262838' : '3a3e5a'); break; }
  for (let x = 7; x < 20; x++) { const k = [1, 2, 1, 3, 2, 1, 2, 3, 1, 2, 1, 2, 1][x - 7]; for (let i = 0; i < k; i++) for (let z = 15; z < 18; z++) r.set(x, 17 - i, z, i === 0 && x < 12 ? HB.l : (x + i) % 3 ? HB.b : HB.s); }
  A.definePart('hero.hair', r, { pivot: [13, 4, 10] });

  // torso: the cloak closed over the chest, a dark tunic showing at the slit, a silver clasp at the throat
  const CF = { l: '2c2e40', b: '17171f', s: '0f0f15', d: '08080c' };
  const t = new Voxels(14, 12, 10);
  t.ball(7, 4.5, 5, 5.2, 5.6, 3.9, (x, y, z) => (y < 2 ? CF.s : x < 4 ? CF.l : x > 9 ? CF.s : CF.b), 3.4);
  for (let y = 0; y < 8; y++) for (let z = 9; z > 3; z--) { const x = 7; if (t.get(x, y, z) >= 0) { t.set(x, y, z, '24202c'); t.set(x - 1, y, z, CF.l); break; } }
  for (let x = 1; x < 13; x++) for (let z = 1; z < 10; z++) { const d = ((x - 6.5) / 5.6) ** 2 + ((z - 4.8) / 4.5) ** 2; if (d < 1) { t.set(x, 9, z, z > 6 ? CF.l : CF.b); t.set(x, 8, z, d > 0.45 ? (x < 6 ? CF.l : CF.s) : CF.b); } }
  t.box(6, 7, 9, 2, 2, 1, 'a8b0c8').set(6, 8, 9, 'e0e8f8');
  for (const [x, y] of [[3, 5], [10, 3], [5, 1]]) for (let z = 9; z > 3; z--) if (t.get(x, y, z) >= 0) { t.set(x, y, z, emis('5c6894')); break; }
  A.definePart('hero.torso', t, { pivot: [7, 0, 5] });

  // black cloak from the shoulders. Three copies differ only in which few threads glint; the renderer cycles them slowly.
  const CK = { l: '2a2c3e', b: '17171f', s: '0f0f16', d: '08080c' }, GL = [[[3, 6], [10, 11], [6, 13], [12, 3]], [[9, 4], [4, 10], [11, 7], [1, 3]], [[6, 8], [2, 13], [8, 2], [12, 11]]];
  const cloak = (glints) => {
    const c = new Voxels(16, 16, 5);
    for (let y = 0; y < 16; y++) { const w = 5 + (15 - y) * 0.2; for (let x = 0; x < 16; x++) if (Math.abs(x - 7.5) < w) { if (y === 0 && x % 3 === 1) continue; const fold = (x + (y >> 3)) % 4, col = y < 2 ? CK.l : fold === 0 ? CK.s : fold === 2 ? CK.l : CK.b; c.set(x, y, 2 - (fold === 0 ? 1 : 0), col); c.set(x, y, 2, y < 2 ? CK.s : fold === 0 ? CK.d : col); } }
    for (const [x, y] of glints) for (const [gx, gy, hex] of [[x + 1, y, 'c8d4ff'], [x + 1, y + 1, '7884c0']]) for (let z = 0; z < 5; z++) if (c.get(gx, gy, z) >= 0) { c.set(gx, gy, z, emis(hex)); break; }
    return c;
  };
  A.definePart('hero.cloak', cloak([])); GL.forEach((g, i) => A.definePart('hero.cloak' + i, cloak(g)));

  for (const [n, s] of [['armL', 1], ['armR', -1]]) {
    const a = new Voxels(5, 9, 5); a.ball(2.5, 4.5, 2.5, 2.4, 4.6, 2.4, (x, y) => (y < 2 ? SK.b : y === 2 ? '0c0c12' : s < 0 || x < 2 ? '2a2c3e' : '17171f'), 3); a.box(1, 0, 1, 3, 2, 3, SK.b); a.paint(1, 1, 3, SK.l);
    A.definePart('hero.' + n, a, { pivot: [2.5, 8, 2.5] });
    const l = new Voxels(6, 8, 7); l.box(1, 3, 1, 4, 5, 4, '1c1c26'); l.box(1, 3, 1, 1, 5, 4, '2c2e3e'); l.box(1, 0, 1, 4, 4, 5, '2a2026'); l.box(1, 0, 1, 4, 1, 6, '120e12'); l.box(1, 3, 1, 4, 1, 4, '3c3038'); l.box(1, 1, 5, 4, 1, 1, '3c3038');
    A.definePart('hero.' + n.replace('arm', 'leg'), l, { pivot: [3, 7, 3] });
  }
  // starting sword; blade runs along +y from the grip
  const w = new Voxels(7, 26, 3);
  w.box(3, 0, 1, 1, 5, 1, LE.b).set(3, 0, 1, GD.b); w.box(1, 5, 0, 5, 1, 3, GD.b); w.box(2, 5, 1, 3, 2, 1, GD.l);
  for (let y = 6; y < 25; y++) { const tip = y > 22; if (!tip) w.set(2, y, 1, 'f4fcff'); w.set(3, y, 1, 'b8d8f0'); if (y < 24) w.set(4, y, 1, '6c98c8'); }
  A.definePart('sword.basic', w, { pivot: [3, 2, 1], unit: VOX });
  // wardlight: a little lantern on the off hand
  const g = new Voxels(7, 9, 7); g.box(1, 0, 1, 5, 1, 5, GD.s); g.ball(3.5, 3.5, 3.5, 2.2, 2.8, 2.2, '1fff0b0', 2.5); g.box(1, 6, 1, 5, 1, 5, GD.b); g.box(2, 7, 2, 3, 1, 3, GD.l); for (const [x, z] of [[1, 1], [5, 1], [1, 5], [5, 5]]) g.box(x, 1, z, 1, 5, 1, GD.s);
  A.definePart('wardlight', g, { pivot: [3.5, 8, 3.5] });
  return heroParts.last = { head: 'hero.head', hair: 'hero.hair', torso: 'hero.torso', cloak: 'hero.cloak', armL: 'hero.armL', armR: 'hero.armR', legL: 'hero.legL', legR: 'hero.legR', weapon: 'sword.basic', offhand: 'wardlight' };
}
const VOX = 1 / 16;
