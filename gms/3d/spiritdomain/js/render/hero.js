import { Voxels } from './model.js';

// The wanderer's parts. Voxel volumes are painted by hand: light from the upper left, shade hue-shifted to violet.
// Pivot = the joint, in voxels. +z is the face.
const SK = { l: 'ffdcb4', b: 'f4b888', s: 'd08468', d: '8c4c50' };
const HR = { l: 'ffa850', b: 'ec6c34', s: 'b8403c', d: '782840' };
const CL = { l: '5cd0c4', b: '2c98a4', s: '1c6488', d: '1c3c64' };
const TN = { l: 'fff4dc', b: 'ecd4b0', s: 'b89490', d: '705470' };
const LE = { l: 'b87850', b: '885040', s: '583440', d: '382438' };
const GD = { l: 'fff0a8', b: 'f0b848', s: 'b07038' };

export function heroParts(A) {
  // head: 16 wide, 14 tall, 14 deep
  const h = new Voxels(18, 18, 16);
  h.ball(9, 8, 8, 8, 7.6, 7, (x, y, z, n) => (n < -0.72 ? SK.s : x < 5 && n > -0.2 ? SK.l : SK.b), 3);
  const F = (x, y, c) => { for (let z = 15; z > 6; z--) if (h.get(x, y, z) >= 0) { h.set(x, y, z, c); return; } };
  for (const x0 of [4, 11]) { for (const x of [x0, x0 + 1, x0 + 2]) { F(x, 7, '4c2c48'); } F(x0, 6, 'fffaf0'); F(x0, 5, 'fffaf0'); F(x0, 4, 'd8c8d8'); for (const x of [x0 + 1, x0 + 2]) { F(x, 6, '203068'); F(x, 5, '3888d8'); F(x, 4, '6cd0f0'); } F(x0 + 1, 6, 'ffffff'); F(x0, 3, SK.s); F(x0 + 1, 3, SK.s); F(x0 + 2, 3, SK.s); }
  for (const x of [4, 5, 6]) F(x, 9, HR.s); for (const x of [11, 12, 13]) F(x, 9, HR.s);
  F(3, 3, 'f09078'); F(14, 3, 'f09078'); F(8, 2, SK.d); F(9, 2, SK.d); F(8, 4, SK.s);
  A.definePart('hero.head', h, { pivot: [9, 0, 8] });

  // hair: swept, spiky, one long lock over the left eye
  const r = new Voxels(26, 26, 24), R = (x, y, z, rx, ry, rz, c, p) => r.ball(x, y, z, rx, ry, rz, c, p);
  // strands run front to back; a lit band crosses the crown
  const strand = (x) => [0, 0, 0, 0, 0, 2, 0, 0, 0, 2][((x % 10) + 10) % 10];
  const shade = (x, y, z, n) => { const k = strand(x + (z >> 2)); const lit = z > 10 && z < 14 && n > 0.3 && x < 17; return k === 2 && !lit ? HR.s : lit ? HR.l : n < -0.2 ? HR.s : HR.b; };
  R(13, 13.5, 9.6, 8.8, 6.4, 7.9, shade, 2.8);
  for (let y = 0; y < 26; y++) for (let x = 0; x < 26; x++) for (let z = 15; z < 24; z++) { const fringe = 14 + [-5, -4, -2, -1, 0, 1, 0, -1, -2, -1, 0, 1, 1, 0, -1, -2, -4, -5][Math.max(0, Math.min(17, x - 4))]; if (y < fringe || z > 17) r.set(x, y, z, null); }
  for (let y = 4; y < 13; y++) for (let z = 3; z < 14; z++) { const c = (y + z) % 4 === 0 ? HR.s : y < 6 ? HR.d : HR.b; if (z < 12 - (12 - y) * 0.5 || z < 6) { r.set(4, y, z, c); r.set(21, y, z, HR.s); } if (z < 5) for (let x = 5; x < 21; x++) r.set(x, y, z, (x * 3 + y) % 5 === 0 ? HR.d : HR.s); }
  for (const [x, y, z, dx, dy, dz, n] of [[8, 18, 9, -0.5, 0.8, -0.2, 5], [13, 19, 8, 0.1, 0.9, -0.3, 6], [18, 18, 9, 0.6, 0.7, -0.2, 5], [20, 13, 5, 0.7, 0.1, -0.5, 5], [6, 13, 5, -0.7, 0.1, -0.5, 5], [13, 14, 2, 0, 0.1, -0.9, 4], [15, 19, 13, 0.5, 0.6, 0.4, 4]]) for (let i = 0; i < n; i++) R(x + dx * i, y + dy * i, z + dz * i, 2.4 * (1 - i / n) + 0.7, 2.2 * (1 - i / n) + 0.7, 2.4 * (1 - i / n) + 0.7, i > n - 3 ? HR.l : HR.b);
  for (const [x, y] of [[16, 11], [17, 10], [17, 9], [18, 8], [18, 7], [17, 11], [18, 9], [18, 10]]) r.set(x, y + 3, 17, y > 9 ? HR.l : HR.b);
  A.definePart('hero.hair', r, { pivot: [13, 4, 10] });

  // torso: cream tunic, leather straps, gold buckle, teal scarf
  const t = new Voxels(14, 12, 10);
  t.ball(7, 4.5, 5, 5.2, 5.6, 3.9, (x, y, z) => (y < 2 ? TN.s : x < 5 ? TN.l : x > 9 ? TN.s : TN.b), 3.4);
  for (let x = 0; x < 14; x++) for (let z = 0; z < 10; z++) { t.paint(x, 2, z, LE.b); t.paint(x, 1, z, LE.s); if (z > 4) t.paint(x, Math.round(9 - (x - 2) * 0.62), z, LE.b); }
  for (let z = 9; z > 5; z--) { t.paint(6, 2, z, GD.b); t.paint(7, 2, z, GD.l); t.paint(6, 1, z, GD.s); t.paint(7, 1, z, GD.b); }
  for (let x = 1; x < 13; x++) for (let z = 1; z < 10; z++) { const d = ((x - 6.5) / 5.6) ** 2 + ((z - 4.8) / 4.5) ** 2; if (d < 1) { t.set(x, 9, z, z > 6 ? CL.l : CL.b); t.set(x, 8, z, d > 0.45 ? (x < 6 ? CL.b : CL.s) : TN.b); } }
  t.box(3, 5, 8, 3, 4, 2, CL.b).box(3, 4, 8, 2, 1, 2, CL.s).box(3, 8, 8, 3, 1, 2, CL.l);
  A.definePart('hero.torso', t, { pivot: [7, 0, 5] });

  // cloak hangs from the shoulders, pivot at the collar
  const c = new Voxels(14, 15, 5);
  for (let y = 0; y < 15; y++) { const w = 4.6 + (14 - y) * 0.16; for (let x = 0; x < 14; x++) if (Math.abs(x - 6.5) < w) { if (y === 0 && x % 3 === 1) continue; const fold = (x + (y >> 3)) % 4; const col = y < 2 ? GD.b : fold === 0 ? CL.s : fold === 2 ? CL.l : CL.b; c.set(x, y, 2 - (fold === 0 ? 1 : 0), col); c.set(x, y, 2, y < 2 ? GD.s : fold === 0 ? CL.d : col); } }
  A.definePart('hero.cloak', c, { pivot: [7, 14, 2] });

  for (const [n, s] of [['armL', 1], ['armR', -1]]) {
    const a = new Voxels(5, 9, 5); a.ball(2.5, 4.5, 2.5, 2.4, 4.6, 2.4, (x, y) => (y < 2 ? SK.b : y === 2 ? GD.b : y < 5 ? LE.b : s < 0 || x < 2 ? TN.l : TN.b), 3); a.box(1, 0, 1, 3, 2, 3, SK.b); a.paint(1, 1, 3, SK.l);
    A.definePart('hero.' + n, a, { pivot: [2.5, 8, 2.5] });
    const l = new Voxels(6, 8, 7); l.box(1, 3, 1, 4, 5, 4, '48507c'); l.box(1, 3, 1, 1, 5, 4, '6470a0'); l.box(1, 0, 1, 4, 4, 5, LE.b); l.box(1, 0, 1, 4, 1, 6, LE.d); l.box(1, 3, 1, 4, 1, 4, LE.l); l.box(1, 1, 5, 4, 1, 1, LE.l);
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
  return { head: 'hero.head', hair: 'hero.hair', torso: 'hero.torso', cloak: 'hero.cloak', armL: 'hero.armL', armR: 'hero.armR', legL: 'hero.legL', legR: 'hero.legR', weapon: 'sword.basic', offhand: 'wardlight' };
}
const VOX = 1 / 16;
