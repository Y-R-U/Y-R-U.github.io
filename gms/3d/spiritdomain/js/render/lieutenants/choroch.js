import { Model } from '../model.js';

// Cho'roch: a king made of his lieutenants. A tiered black-and-gold robe whose hem is patched from all nine cities, the
// Landlord's roofs for pauldrons with Flatline's records on them, a speaker-rib cuirass round Undertow's porthole full of
// Crucible's slag (the tell), the Gardener's antlers through a crown of folded spires, Suture's needle claw, the 00:00's
// iron legs under the hem and hoses trailing behind. The robe and cuirass are two halves on hinges: at the reveal they
// swing open and there is nothing inside but a violet hollow.
const S = Math.sin, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (k) => 1 - (1 - k) ** 3, sm = (k) => k * k * (3 - 2 * k);
const Y = 16 / 9.6, Z = 16 / 12.8;
const mk = (fn) => { const m = new Model({ full: true, core: '0c080c' }); fn(m); return m; };
const GOLD = ['6c4c18', 'b88c30', 'f0d070', 'f8e8b0'], JET = ['060406', '141014', '241c24', '3c343c'], RED = ['3c0808', '6c1418', '9c2024'];
const G = (i, e = 0) => ({ c: GOLD[i], topC: GOLD[Math.min(3, i + 1)], e }), J = (i) => ({ c: JET[i], topC: JET[Math.min(3, i + 1)] });
// One patch per city: ash, drowned, neon, moss, frost, slag, vesper, carnival, ledger.
const KIT = [['8c3c2c', 'ff8c4c'], ['2c4844', '8cfff0'], ['3c1c4c', 'ff4fd8'], ['3c4c2c', 'b8e05c'], ['46546c', 'c8dcf0'], ['5c3424', 'ff8a2c'], ['3c3444', 'ffd040'], ['8c2028', 'ffd040'], ['c8c4b0', '6c6c80']];
const VOID = { c: '1c0c2c', topC: '2c1840' }, RIB = { c: 'a87cff', e: 0.75 };
const RW = 124, RD = 86, TIERS = 8, TH = 9;

const tierOf = (i) => ({ w: RW - i * 4 - (i > 5 ? (i - 5) * 4 : 0), d: RD - i * 2.5, y: i * TH });
// One hinged half of the robe. s = -1 left, +1 right. Local origin is the hinge on the outer side.
function robeHalf(s) {
  return mk((m) => {
    for (let i = 0; i < TIERS; i++) {
      const { w, d, y } = tierOf(i), x0 = s < 0 ? RW / 2 - w / 2 : -RW / 2, x1 = s < 0 ? RW / 2 : -RW / 2 + w / 2, zb = -d * 0.12, n = 3, pw = (x1 - x0) / n;
      for (let j = 0; j < n; j++) { const pc = i < 2 ? KIT[(i * 3 + j + (s > 0 ? 4 : 0)) % 9][0] : JET[1 + ((i + j) % 2)]; m.box(x0 + j * pw, y, zb, pw, TH, d / 2 - zb, { c: pc, topC: i < 2 ? pc : JET[2] }); }
      if (i % 3 === 0 || i === TIERS - 1) m.box(x0, y + TH - 1.2, d / 2, x1 - x0, 1.2, 1, G(2, 0.15));
      if (i >= 2) for (let j = 1; j < n; j++) m.box(x0 + j * pw - 0.6, y, d / 2, 1.2, TH, 0.8, G(1));
      if (i < 2) for (let j = 0; j < n; j++) { const k = KIT[(i * 3 + j + (s > 0 ? 4 : 0)) % 9]; m.box(x0 + j * pw + pw * 0.3, y + 3, d / 2, pw * 0.4, 3, 0.8, { c: k[1], e: 0.35 }); }
      m.box(s < 0 ? x0 - 1 : x1, y, zb, 1, TH, d / 2 - zb, G(0));
    }
    // candles on the hem (Saint Vesper's), red stitches across the patchwork
    for (let i = 0; i < 6; i++) { const x = s < 0 ? 8 + i * 9 : -8 - i * 9; m.box(x - 1.5, TH * 2, RD / 2 - 6 - (i % 2) * 3, 3, 5, 3, { c: 'f4ecd8', topC: 'fffaf0' }).box(x - 0.5, TH * 2 + 5, RD / 2 - 5 - (i % 2) * 3, 1, 2, 1, { c: 'ffd060', e: 1 }); }
    for (let i = 0; i < 5; i++) m.box(s < 0 ? 12 + i * 10 : -14 - i * 10, TH - 2, RD / 2 + 0.6, 4, 1, 0.6, { c: 'c82c3c' });
    // gold filigree climbing the front
    for (let y = 2 * TH + 2; y < TIERS * TH - 4; y += 4) { const x = (s < 0 ? 46 : -48) + Math.round(S(y * 0.37) * 4); m.box(x, y, (RD - Math.floor(y / TH) * 4) / 2, 2, 3, 0.6, G(2, 0.2)); }
  });
}
function chestHalf(s) {
  return mk((m) => {
    const x0 = s < 0 ? 0 : -40, x1 = s < 0 ? 40 : 0;
    m.box(x0, 0, -6, 40, 34, 34, J(1)).box(s < 0 ? -8 : -40, 32, -8, 48, 14, 38, J(2));
    m.box(s < 0 ? -8 : -40, 45, -8, 48, 1.5, 38, G(2, 0.1));
    // speaker ribs (DJ Flatline), parted down the middle where the porthole sits
    for (let r = 0; r < 5; r++) { const y = 5 + r * 6; m.box(s < 0 ? 6 : -40, y, 28, 34 - (r === 2 ? 10 : 0), 2, 2, G(1)).box(s < 0 ? 6 : -40, y - 1.5, 28.4, 34, 1, 1, { c: '0c080c' }); }
    m.box(s < 0 ? 38 : -40, 0, -6, 2, 46, 36, G(0));
    m.box(x0, -2, -6, x1 - x0, 3, 36, G(1));
    for (let k = 0; k < 3; k++) m.box(s < 0 ? 30 - k * 9 : -33 + k * 9, 38, 30, 5, 5, 1, { c: RED[2], e: 0.25 });
  });
}
function models() {
  const L = robeHalf(-1), Rr = robeHalf(1), cL = chestHalf(-1), cR = chestHalf(1);
  // The back of the robe and the inside: what is left when the halves open.
  const hollow = mk((m) => {
    for (let i = 0; i < TIERS; i++) { const { w, d, y } = tierOf(i), zb = -d * 0.12; m.box(-w / 2, y, -d / 2, w, TH, d / 2 + zb, J(1)); m.box(-w / 2 + 3, y, zb - 1, w - 6, TH, 1, VOID); }
    for (let x = -52; x <= 52; x += 13) m.box(x, 0, -9, 1.4, TIERS * TH - 4, 1, RIB);
    for (let y = 8; y < TIERS * TH; y += 16) m.box(-52, y, -9.4, 104, 1, 0.6, G(2, 0.4));
    m.box(-54, 0.5, -10, 108, 1, 50, { c: '3c1c6c', topC: '6c3cc8', e: 0.45 });
    for (let i = 0; i < 9; i++) m.box(-40 + i * 10, 1, 4 + (i % 3) * 9, 3, 2 + (i % 4), 3, { c: 'c8a8ff', e: 0.9 });
  });
  const back = mk((m) => { m.box(-40, 0, -34, 80, 46, 28, J(1)).box(-38, 2, -7, 76, 42, 1, VOID); for (let x = -32; x <= 32; x += 8) m.box(x, 2, -6.4, 1, 40, 0.6, RIB); m.box(-48, 32, -36, 96, 14, 28, J(2)); });
  // The porthole full of slag: brass ring, grate, a cross of needles. The tell; it whitens on a wind-up.
  const heart = (e, core) => mk((m) => {
    for (let a = 0; a < 16; a++) { const t = a / 16 * 6.283; m.box(Math.cos(t) * 12 - 2, 12 + S(t) * 12 - 2, 0, 4, 4, 4, { c: 'b08038', topC: 'e0c070' }); }
    m.box(-9, 3, 0.5, 18, 18, 2, { c: core, e }).box(-6, 6, 1, 12, 12, 2, { c: core === 'ffffff' ? 'ffffff' : 'ffd070', e });
    for (const x of [-6, -1, 4]) m.box(x, 2, 2.6, 2, 20, 1, { c: '2c2420', topC: '3c3430' });
    m.box(-13, 11, 3, 26, 1, 1, { c: 'c8d0d8', topC: 'ffffff' }).box(-0.5, -1, 3, 1, 26, 1, { c: 'c8d0d8', topC: 'ffffff' });
  });
  // Roof pauldrons (the Landlord) with a chimney and a record on each (DJ Flatline).
  const mantle = (s) => mk((m) => {
    for (let r = 0; r < 6; r++) { const w = 44 - r * 6; m.box(-w / 2, r * 4, -24, w, 4, 50, { c: r % 2 ? 'b05a48' : '8c4438', topC: r % 2 ? 'c86c58' : 'a85040' }); }
    m.box(-24, -2, -25, 48, 3, 52, G(1)); m.box(s * 8 - 4, 18, -10, 8, 16, 8, { c: '6c3830', topC: '8c4c40' }).box(s * 8 - 5, 33, -11, 10, 2, 10, G(2));
    const cx = s * 23; m.box(cx - 1, 2, -12, 2, 22, 22, { c: '141014' }).box(cx - 1.4, 9, -5, 2.8, 8, 8, { c: 'ff4fd8', e: 0.6 }).box(cx - 1.6, 12, -2, 3.2, 2, 2, { c: 'a8f8ff', e: 1 });
    for (let k = 0; k < 4; k++) m.box(-20 + k * 12, 6 + (k % 2) * 3, 26, 6, 4, 1, { c: 'ffc870', e: 0.45 });
  });
  const arm = mk((m) => { m.box(-8, -64, -8, 16, 66, 16, J(1)).box(-9, -12, -9, 18, 3, 18, G(1)).box(-9, -40, -9, 18, 2, 18, G(2)).box(-10, -64, -10, 20, 8, 20, { c: RED[1], topC: RED[2] }).box(-10.5, -57, -10.5, 21, 1, 21, G(2)); });
  const sceptre = mk((m) => {
    m.box(-2, -30, -2, 4, 150, 4, G(1)); for (let y = -20; y < 110; y += 18) m.box(-3, y, -3, 6, 2, 6, G(2));
    // a star folded in on itself, with an eye of red glass
    for (const [x, y, z, w, h] of [[-10, 118, -3, 20, 6], [-3, 111, -3, 6, 20], [-8, 114, -6, 6, 6], [2, 122, 0, 6, 6], [-12, 124, -2, 5, 5], [7, 110, -4, 5, 5]]) m.box(x, y, z, w, h, 6, G(2, 0.15));
    m.box(-3, 117, 2.6, 6, 6, 2, { c: 'ff4030', e: 1 }).box(-1, 119, 4, 2, 2, 1, { c: 'ffd0a0', e: 1 });
  });
  const claw = mk((m) => { m.box(-7, -10, -7, 14, 12, 14, J(2)).box(-7.5, -2, -7.5, 15, 2, 15, G(1)); for (const [x, z] of [[-5, -4], [-1, 2], [3, -2], [5, 4]]) m.box(x, -44, z, 2, 34, 2, { c: 'c8d0d8', topC: 'ffffff' }).box(x, -46, z, 2, 2, 2, { c: 'ffffff', e: 0.9 }); });
  const collar = mk((m) => { m.box(-30, 0, -20, 60, 22, 8, J(2)).box(-30, 0, -20, 8, 26, 40, J(1)).box(22, 0, -20, 8, 26, 40, J(1)).box(-31, 24, -21, 10, 2, 42, G(2)).box(21, 24, -21, 10, 2, 42, G(2)); m.box(-14, -2, -12, 28, 10, 22, VOID); });
  // A gold face with no face: a seam down the middle and the 00:00's dead red eyes.
  const mask = (cracked) => mk((m) => {
    const rows = [[10, 0], [14, 3], [16, 7], [16, 13], [15, 19], [13, 25], [10, 30], [6, 34]];
    for (const [hw, y] of rows) m.box(-hw, y, 0, hw * 2, 6, 6, G(cracked ? 1 : 2));
    m.box(-0.5, 2, 6, 1, 34, 0.8, { c: '0c080c' });
    for (const x of [-9, 4]) m.box(x, 18, 6.2, 5, 3, 0.6, { c: 'ff3020', e: 0.9 }).box(x + 1, 19, 6.6, 3, 1, 0.4, { c: '200404' });
    if (cracked) { m.box(-3, 4, 6.4, 6, 26, 0.6, { c: '2c1840' }).box(-2, 8, 6.8, 4, 18, 0.4, { c: 'a87cff', e: 0.9 }); for (let i = 0; i < 6; i++) m.box(-6 + (i % 3) * 5, 6 + i * 4, 6.6, 2, 1, 0.4, { c: 'f8e8b0' }); }
  });
  // Folded spires: each one bent sideways part-way up like a page folded back; the Landlord's chimney is one of them.
  const crown = (broken) => mk((m) => {
    m.box(-24, 0, -18, 48, 6, 36, G(1)).box(-25, 5, -19, 50, 1.5, 38, G(3, 0.2));
    const N = broken ? [0, 1, 2, 3] : [0, 1, 2, 3, 4, 5, 6];
    for (const i of N) { const x = -21 + i * 7, h = 12 + (3 - Math.abs(3 - i)) * 6, bend = (i % 2 ? 1 : -1) * 3; m.box(x, 6, 14, 4, h * 0.5, 4, i % 2 ? J(2) : G(1)).box(x + bend, 6 + h * 0.5, 14, 4, h * 0.5, 4, i % 2 ? G(1) : J(2)).box(x + bend * 2, 6 + h, 14, 4, 4, 4, G(2, 0.3)); }
    if (!broken) m.box(-3, 4, 16, 6, 30, 6, { c: '6c3830', topC: '8c4c40' }).box(-4, 34, 15, 8, 3, 8, G(2)).box(-2, 37, 17, 4, 3, 4, { c: 'ff7030', e: 0.8 });
    else for (let i = 0; i < 4; i++) m.box(4 + i * 5, 6, 14 - i * 2, 4, 2, 4, J(2));
  });
  const crownBit = mk((m) => { for (let i = 0; i < 3; i++) m.box(-6 + i * 5, i * 6, 0, 4, 10, 4, i % 2 ? J(2) : G(1)); m.box(-3, 18, -2, 8, 4, 8, G(2)); });
  const antler = (s) => mk((m) => {
    let x = 0, y = 0; for (let i = 0; i < 9; i++) { m.box(x, y, -2, 4, 6, 4, { c: 'd8c8a0', topC: 'f4ecd8' }); if (i % 3 === 2) m.box(x + s * 4, y + 3, -1, s * 6 > 0 ? 6 : -6, 2, 2, { c: 'd8c8a0' }).box(x + s * 9, y + 4, -1, 2, 2, 2, { c: 'b8ff5c', e: 0.9 }); x += s * 3; y += 5; }
    m.box(x, y, -2, 3, 3, 3, { c: 'b8ff5c', e: 1 });
  });
  const hose = mk((m) => { for (let i = 0; i < 10; i++) m.box(-3 + Math.round(S(i * 0.8) * 3), -i * 3.4, -i * 5, 6, 5, 6, { c: i % 3 ? '2c4844' : '1c2c2c', topC: '46695c' }); m.box(-4, -36, -52, 8, 6, 8, { c: 'b08038', topC: 'e0c070' }).box(-2, -36, -56, 4, 4, 4, { c: '8cfff0', e: 0.6 }); });
  const leg = mk((m) => { m.box(-5, -60, -5, 10, 62, 10, { c: '2c3448', topC: '46546c' }).box(-6, -34, -6, 12, 5, 12, { c: '8c2c34', topC: 'b04048' }).box(-7, -64, -9, 14, 6, 18, { c: '1c2030', topC: '3c4860' }).box(-2, -20, 4, 4, 12, 2, { c: 'c8dcf0' }); });
  const cape = mk((m) => {
    for (let i = 0; i < 12; i++) { const w = 120 + i * 4, y = -i * 10 - 10; m.box(-w / 2, y, -4 - i, w, 10, 6, { c: i % 2 ? JET[1] : JET[2], topC: JET[3] }); m.box(-w / 2 + 6 + (i * 13) % 40, y + 4, 2 - i, 30, 1.2, 0.6, G(1)); m.box(w / 2 - 36 - (i * 7) % 30, y + 2, 2 - i, 26, 1.2, 0.6, G(1)); }
    m.box(-62, -2, -6, 124, 4, 10, G(1)); m.box(-58, -124, -18, 116, 4, 22, { c: RED[1], topC: RED[2] });
  });
  return { L, R: Rr, cL, cR, hollow, back, heart: heart(0.85, 'ff7a1c'), heartDim: heart(0.35, 'c84818'), heartHot: heart(1, 'ffffff'), mantleL: mantle(-1), mantleR: mantle(1), arm, sceptre, claw, collar, mask: mask(false), maskCracked: mask(true), crown: crown(false), crownBroken: crown(true), crownBit, antlerL: antler(-1), antlerR: antler(1), hose, leg, cape };
}

const TOP = TIERS * TH;
const slots = {
  hollow: { at: [0, 0, 0] }, robeL: { at: [-RW / 2, 0, 0] }, robeR: { at: [RW / 2, 0, 0] },
  core: { at: [0, TOP * Y, 0] }, back: { at: [0, 0, 0], parent: 'core' }, chestL: { at: [-40, 0, 0], parent: 'core' }, chestR: { at: [40, 0, 0], parent: 'core' }, heart: { at: [0, 8 * Y, 29 * Z], parent: 'core' },
  cape: { at: [0, 44 * Y, -32 * Z], parent: 'core' },
  mantleL: { at: [-8, 46 * Y, 0], parent: 'chestL' }, mantleR: { at: [8, 46 * Y, 0], parent: 'chestR' },
  armL: { at: [-26, 8 * Y, 0], parent: 'mantleL' }, armR: { at: [26, 8 * Y, 0], parent: 'mantleR' }, handL: { at: [0, -64 * Y, 0], parent: 'armL' }, handR: { at: [0, -64 * Y, 4], parent: 'armR' },
  head: { at: [0, 46 * Y, 0], parent: 'core' }, collar: { at: [0, 0, 0], parent: 'head' }, mask: { at: [0, 4 * Y, 4 * Z], parent: 'head' }, crown: { at: [0, 36 * Y, -6 * Z], parent: 'mask' },
  antlerL: { at: [-16, 24 * Y, -2 * Z], parent: 'mask' }, antlerR: { at: [12, 24 * Y, -2 * Z], parent: 'mask' },
  hose0: { at: [-34, 28 * Y, -40 * Z] }, hose1: { at: [-12, 22 * Y, -42 * Z] }, hose2: { at: [12, 22 * Y, -42 * Z] }, hose3: { at: [34, 28 * Y, -40 * Z] },
  legA: { at: [-40, 10 * Y, 24 * Z] }, legB: { at: [40, 10 * Y, 24 * Z] }, legC: { at: [-40, 10 * Y, -24 * Z] }, legD: { at: [40, 10 * Y, -24 * Z] },
};

function animate(J, s) {
  const t = s.time, m = s.mt, e = s.e || {}, go = clamp(s.speed / 2.5, 0, 1) * (s.move ? 0.4 : 1), b = S(t * 1.1), w = t * 5;
  J.root.y += 8 + b * 1.5; J.core.rx = 0.03; J.core.ry = 0; J.head.rx = -0.06 + S(t * 0.6) * 0.03; J.head.rz = S(t * 0.4) * 0.03; J.head.ry = clamp(s.look || 0, -1, 1) * 0.25;
  J.robeL.ry = J.robeR.ry = 0; J.chestL.ry = J.chestR.ry = 0; J.robeL.rz = J.robeR.rz = 0;
  J.mantleL.rz = J.mantleR.rz = 0; J.armL.rz = 0.22; J.armR.rz = -0.22; J.armL.rx = J.armR.rx = -0.1; J.handL.rx = J.handR.rx = 0; J.handR.ry = 0; J.cape.rx = 0.12 + go * 0.25 + b * 0.02;
  for (let i = 0; i < 4; i++) { const h = J['hose' + i]; h.rx = S(t * 1.3 + i) * 0.12; h.rz = S(t * 0.9 + i * 2) * 0.1; }
  for (const [k, ph] of [['legA', 0], ['legB', 3.14], ['legC', 3.14], ['legD', 0]]) { J[k].rx = S(w + ph) * 0.45 * go; J[k].y = Math.max(0, S(w + ph)) * 4 * go; }
  J.root.y += Math.abs(S(w)) * 2 * go; J.root.rx = go * 0.05;
  const lift = (k) => { J.armL.rx = J.armR.rx = -2.4 * k; J.armL.rz = 0.5 * k + 0.2; J.armR.rz = -0.5 * k - 0.2; };
  if (s.act === 'intro') {
    const k = sm(clamp((s.t - 5.6) / 1.8, 0, 1));
    J.root.y -= 26 * (1 - k); J.core.rx = -0.18 * (1 - k); J.head.rx = 0.25 * (1 - k) - 0.06; J.armL.rz = 1.1 * (1 - k) + 0.22 * k; J.armR.rz = -1.1 * (1 - k) - 0.22 * k; J.armL.rx = J.armR.rx = -0.6 * (1 - k);
    for (const l of ['legA', 'legB']) J[l].rx = -1.2 * (1 - k);
    if (s.t > 2.4 && s.t < 5.6) { const q = sm(clamp((s.t - 2.4) / 0.8, 0, 1)) * (1 - sm(clamp((s.t - 5) / 0.6, 0, 1))); J.armR.rx = -1.4 * q; J.armR.rz = -0.4; J.head.rx = -0.15 * q; }
  } else if (s.move === 'scepter') { const ph = m % 0.95, k = ease(clamp(ph / 0.7, 0, 1)), sw = (e.swing || 1); J.armR.rx = -1.8 + 0.6 * k; J.armR.rz = -0.4 - sw * (1.4 - 2.4 * k) * 0.5; J.core.ry = sw * (0.4 - 0.8 * k); J.armL.rz = 0.6; }
  else if (s.move === 'tide' || s.move === 'court') { const k = ease(clamp(m / 0.9, 0, 1)); lift(k); J.head.rx = -0.3 * k; if (s.move === 'court') J.armR.rx = -2.8 * k; }
  else if (s.move === 'blackout' || s.move === 'blackout2') { const q = Math.abs(S(m / 0.42 * 3.14)); J.core.rx = 0.1 * q; J.head.rx = 0.25 * q - 0.1; J.armL.rz = 0.9; J.armR.rz = -0.9; J.armL.rx = J.armR.rx = -0.6 - 0.3 * q; }
  else if (s.move === 'roots') { const k = ease(clamp(m / 0.8, 0, 1)); J.core.rx = 0.4 * k; J.armL.rx = J.armR.rx = -0.7 * k; J.armL.rz = 0.1; J.armR.rz = -0.1; J.head.rx = 0.4 * k; J.root.y -= 6 * k; }
  else if (s.move === 'express' || s.move === 'express2') { const run = e.lift ? 1 : 0, k = ease(clamp(m / 0.8, 0, 1)); J.core.rx = 0.35 * k + 0.15 * run; J.armL.rx = J.armR.rx = 0.9 * k; J.cape.rx = 0.4 + 0.7 * run; for (const [l, p] of [['legA', 0], ['legB', 3.14], ['legC', 3.14], ['legD', 0]]) J[l].rx = S(t * 22 + p) * 0.8 * run; J.root.y += run * Math.abs(S(t * 22)) * 4; }
  else if (s.move === 'pour') { const k = ease(clamp(m / 0.6, 0, 1)); J.armL.rx = -2.2 * k; J.armL.rz = 0.9; J.handL.rx = 1.2 * k; J.core.ry = 0.3 * k; J.armR.rz = -0.5; }
  else if (s.move === 'stitch') { const q = S(m * 14); J.armL.rx = -1.5 + q * 0.6; J.armL.rz = 0.4; J.handL.rx = -0.5 - q * 0.4; J.head.rx = 0.2; J.armR.rx = -0.4; }
  else if (s.move === 'fold' || s.move === 'fold2') { const open = ease(clamp(m / 0.8, 0, 1)), close = sm(clamp((m - 0.8) / 1.6, 0, 1)); J.armL.rz = 1.6 * open - 1.3 * close + 0.2; J.armR.rz = -1.6 * open + 1.3 * close - 0.2; J.armL.rx = J.armR.rx = -1.3 * close - 0.2; J.head.rx = -0.35 * open + 0.3 * close; J.core.rx = -0.1 * open; }
  else if (s.move === 'walls' || s.move === 'walls2') { const k = ease(clamp(m / 1.2, 0, 1)); J.armL.rx = J.armR.rx = 0.8 - 3 * k; J.armL.rz = 0.5; J.armR.rz = -0.5; J.core.rx = 0.2 - 0.35 * k; }
  else if (s.move === 'mirror') { const k = ease(clamp(m / 0.6, 0, 1)); J.armL.rx = -1.57 * k; J.armL.rz = 0.05; J.handL.rx = -1.2 * k; J.head.ry = 0; J.core.ry = S(t * 3) * 0.05; }
  else if (s.act === 'stagger') { const a = 1 - s.k * 0.6; J.core.rx = 0.35 * a; J.head.rx = 0.35 * a; J.root.x = S(t * 31) * 2 * a; J.armL.rz = 1; J.armR.rz = -1; J.armL.rx = S(t * 17) * 0.4; J.armR.rx = -S(t * 17) * 0.4; }
  else if (s.act === 'husk') {
    // Frozen mid-stagger, then glitching, then the two halves swing open on their hinges.
    const g = e.glitch || 0, open = ease(clamp(((e.peelT ?? -1)) / 1.4, 0, 1));
    J.core.rx = 0.3; J.head.rx = 0.3 + open * 0.5; J.head.rz = open * 0.4; J.armL.rz = 1 + open * 0.6; J.armR.rz = -1 - open * 0.6; J.armL.rx = J.armR.rx = 0.2;
    if (g > 0) { J.root.x = (((t * 97) % 1) - 0.5) * 10 * g; J.head.x = (((t * 131) % 1) - 0.5) * 8 * g; J.root.ry = (((t * 53) % 1) - 0.5) * 0.4 * g; }
    J.robeL.ry = -1.5 * open; J.robeR.ry = 1.5 * open; J.robeL.rz = 0.1 * open; J.robeR.rz = -0.1 * open; J.chestL.ry = -1.7 * open; J.chestR.ry = 1.7 * open; J.root.y -= 8 + 18 * open; J.cape.rx = 0.12 + 0.6 * open;
    for (const l of ['legA', 'legB', 'legC', 'legD']) J[l].rx = 0.9 * open;
  }
  if (e.seated && s.act !== 'intro') J.root.y -= 20;
}

export function chorochBody(A) {
  const M = models(); for (const k in M) A.definePart('ch.' + k, M[k]);
  return {
    rig: { slots, animate }, tilt: 0.1, goo: ['241c24', 'f0d070'], glow: 'ff9a3c', tell: 'heart', glass: ['ch.heartDim', 'ch.heart', 'ch.heartHot'],
    parts: { hollow: 'ch.hollow', robeL: 'ch.L', robeR: 'ch.R', core: null, back: 'ch.back', chestL: 'ch.cL', chestR: 'ch.cR', heart: 'ch.heart', cape: 'ch.cape', mantleL: 'ch.mantleL', mantleR: 'ch.mantleR',
      armL: 'ch.arm', armR: 'ch.arm', handL: 'ch.claw', handR: 'ch.sceptre', head: null, collar: 'ch.collar', mask: 'ch.mask', crown: 'ch.crown', antlerL: 'ch.antlerL', antlerR: 'ch.antlerR',
      hose0: 'ch.hose', hose1: 'ch.hose', hose2: 'ch.hose', hose3: 'ch.hose', legA: 'ch.leg', legB: 'ch.leg', legC: 'ch.leg', legD: 'ch.leg' },
    breaks: [[], [['crown', 'ch.crownBroken', 'ch.crownBit']], [['antlerL', null, 'ch.antlerL'], ['mask', 'ch.maskCracked', null], ['hose1', null, 'ch.hose']], [['antlerR', null, 'ch.antlerR'], ['hose3', null, 'ch.hose']]],
    peel: [['mask', 'ch.maskCracked'], ['crown', 'ch.crownBroken'], ['heart', 'ch.heartDim'], ['handR', 'ch.sceptre']],
    death: [], gone: [],
  };
}
