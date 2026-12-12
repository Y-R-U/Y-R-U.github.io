import { Model } from '../model.js';

// Sister Suture: a nun sewn together from the congregation. A habit of mismatched patches with red seams, a cracked
// porcelain face in a white wimple, a halo of needles, and a stained-glass rose in her chest (the tell: it floods white
// on a wind-up). Two long needle-arms; two borrowed arms with candles, which she unpicks in phase 2.
const S = Math.sin, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (k) => 1 - (1 - k) ** 3;
const Y = 16 / 9.6, Z = 16 / 12.8;
const mk = (fn) => { const m = new Model({ full: true, core: '1c1420' }); fn(m); return m; };
const PATCH = ['2c2834', '4c4458', '6c6070', '3c3444', '8c7c84', '5c4c5c', 'b8a898'], SEAM = { c: '8c1c2c', topC: 'b03040' }, LINEN = { c: 'e8e0d0', topC: 'fffaf0' }, LINEN2 = { c: 'c8c0b0', topC: 'e8e0d0' };
const SKINS = ['e8c8b0', 'c89878', '8c6450', 'd8b8a8'], NEEDLE = { c: 'c8d0d8', topC: 'ffffff' }, GOLD = { c: 'c8a040', topC: 'ffe080' };
const GLASS = ['ff3c48', '3c7cff', 'ffd040', '48d878', 'b048ff'];

function models() {
  const robe = mk((m) => {
    for (let i = 0; i < 8; i++) { const w = 74 - i * 4.5, d = 54 - i * 3, y = i * 8; for (let j = 0; j < 5; j++) { const pc = PATCH[(i * 3 + j * 5 + (j * i) % 3) % 7]; m.box(-w / 2 + j * w / 5, y, -d / 2, w / 5, 8, d, { c: pc, topC: pc }); } }
    for (let j = 1; j < 5; j++) for (let i = 0; i < 8; i++) { const w = 74 - i * 4.5; if ((i + j) % 3) m.box(-w / 2 + j * w / 5 - 0.5, i * 8, 27 - i * 1.5, 1, 8, 1, SEAM); }
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; m.box(Math.cos(a) * 40 - 1.5, 0, S(a) * 30 - 1.5, 3, 5, 3, { c: 'f4ecd8', topC: 'fffaf0' }).box(Math.cos(a) * 40 - 0.5, 5, S(a) * 30 - 0.5, 1, 2, 1, { c: 'ffd060', e: 1 }); }
    for (const [x, y] of [[-30, 4], [-10, 16], [18, 6], [8, 30], [-18, 42], [14, 46]]) for (let k = 0; k < 3; k++) m.box(x + k * 3, y, 31 - y / 3.3, 1.2, 3, 1, { c: 'f0d8c0' });
    m.box(-44, 0, -32, 88, 2, 64, { c: '1c1420', topC: '2c2434' });
  });
  const chest = mk((m) => {
    m.box(-22, 0, -14, 44, 30, 28, { c: PATCH[2], topC: PATCH[4] }).box(-26, 22, -15, 52, 10, 30, { c: PATCH[1], topC: PATCH[3] });
    m.box(-22, 14, 14, 44, 1.2, 1, SEAM).box(-0.6, 0, 14, 1.2, 30, 1, SEAM);
    m.box(-12, 28, -10, 24, 8, 20, LINEN2);
  });
  const rose = (e, hot) => mk((m) => {
    m.box(-12, 0, 0, 24, 24, 2, GOLD);
    for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) { const d = Math.hypot(r - 2, c - 2); if (d > 2.4) continue; m.box(-10 + c * 4, 2 + r * 4, 2, 3.6, 3.6, 0.8, { c: hot ? 'fff8f0' : GLASS[(r * 2 + c + (d < 1 ? 2 : 0)) % 5], e }); }
    m.box(-1, 1, 2.6, 2, 22, 0.6, GOLD).box(-11, 11, 2.6, 22, 2, 0.6, GOLD);
  });
  const head = mk((m) => {
    m.box(-16, -4, -14, 32, 34, 26, LINEN).box(-18, 18, -16, 36, 6, 30, LINEN2).box(-15, 30, -12, 30, 6, 22, LINEN);
    m.box(-10, 2, 12, 20, 22, 2, { c: 'f4ece4', topC: 'ffffff' });
    m.box(-7, 14, 14, 5, 4, 0.8, '14101c').box(2, 14, 14, 5, 4, 0.8, '14101c').box(-6, 15, 14.6, 2, 2, 0.5, { c: 'ff6c7c', e: 1 }).box(3, 15, 14.6, 2, 2, 0.5, { c: 'ff6c7c', e: 1 });
    m.box(-3, 6, 14, 6, 1.4, 0.8, SEAM); for (let i = 0; i < 4; i++) m.box(-2.5 + i * 1.6, 5, 14.6, 0.8, 3.4, 0.5, { c: '3c1c24' });
    m.box(4, 20, 14, 1, 6, 0.6, '8c8080').box(5, 18, 14, 1, 3, 0.6, '8c8080');
    m.box(-18, -4, -20, 36, 30, 6, { c: '2c2434', topC: '3c3444' });
  });
  const halo = mk((m) => { for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283, x = Math.cos(a) * 24, y = S(a) * 24 + 26; m.box(x - 1, y - 1, -2, 2, 2, 2, { c: 'ffe8a0', e: 0.8 }); m.box(x * 1.25 - 0.6, y + S(a) * 6 - 4, -2.5, 1.2, 8, 1.2, NEEDLE); } m.box(-1, 2, -2, 2, 2, 2, GOLD); });
  const arm = (skin) => mk((m) => { m.box(-6, -40, -6, 12, 42, 12, { c: PATCH[0], topC: PATCH[3] }).box(-6.5, -22, -6.5, 13, 1.2, 13, SEAM).box(-5, -48, -5, 10, 9, 10, { c: skin, topC: 'f4dcc8' }); });
  const needleHand = mk((m) => { m.box(-5, -10, -5, 10, 10, 10, { c: SKINS[0], topC: 'f4e0d0' }); for (const x of [-4, 2]) m.box(x, -44, -1, 2, 36, 2, NEEDLE).box(x, -46, -1, 2, 2, 2, { c: 'ffffff', e: 0.9 }); m.box(-1, -12, -1, 2, 4, 2, SEAM); });
  const small = (skin) => mk((m) => { m.box(-4, -26, -4, 8, 28, 8, { c: skin, topC: 'f4dcc8' }).box(-4.4, -12, -4.4, 8.8, 1.2, 8.8, SEAM).box(-3, -34, -3, 6, 8, 6, { c: skin }); m.box(-2, -30, 3, 4, 10, 4, { c: 'f4ecd8', topC: 'ffffff' }).box(-1, -20, 4, 2, 3, 2, { c: 'ffd060', e: 1 }); });
  const gurney = mk((m) => { m.box(-14, 8, -26, 28, 4, 52, { c: '8c9098', topC: 'c8ccd4' }).box(-13, 12, -24, 26, 3, 48, LINEN).box(-10, 15, 14, 20, 3, 8, { c: 'fffaf0', topC: 'ffffff' }); for (const [x, z] of [[-13, -24], [11, -24], [-13, 22], [11, 22]]) m.box(x, 0, z, 2, 8, 2, { c: '5c6068' }); m.box(-14, 12, -26, 28, 10, 2, { c: '8c9098' }); m.box(-6, 14, -6, 12, 2, 14, { c: 'a83c48', e: 0.2 }); });
  return { robe, chest, rose: rose(0.85, false), roseDim: rose(0.25, false), roseHot: rose(1, true), head, halo, armA: arm(SKINS[1]), needleHand, smallA: small(SKINS[2]), smallB: small(SKINS[3]), gurney };
}

const slots = {
  robe: { at: [0, 0, 0] }, chest: { at: [0, 64 * Y, -2], parent: 'robe' }, rose: { at: [0, 4 * Y, 14.6 * Z], parent: 'chest' }, head: { at: [0, 34 * Y, 0], parent: 'chest' }, halo: { at: [0, 0, -18 * Z], parent: 'head' },
  armL: { at: [28, 26 * Y, 0], parent: 'chest' }, armR: { at: [-28, 26 * Y, 0], parent: 'chest' }, handL: { at: [0, -46 * Y, 0], parent: 'armL' }, handR: { at: [0, -46 * Y, 0], parent: 'armR' },
  armC: { at: [22, 10 * Y, 8 * Z], parent: 'chest' }, armD: { at: [-22, 10 * Y, 8 * Z], parent: 'chest' },
};

function animate(J, s) {
  const t = s.time, m = s.mt, e = s.e || {}, go = clamp(s.speed / 2, 0, 1) * (s.move ? 0 : 1), b = S(t * 1.2);
  J.robe.y = 10 + S(t * 1.5) * 3; J.robe.rz = b * 0.02 + go * 0.03; J.robe.rx = go * 0.08; J.chest.rx = 0.04; J.chest.ry = 0; J.head.rx = -0.05 + S(t * 0.7) * 0.03; J.head.rz = S(t * 0.5) * 0.06; J.head.ry = clamp(s.look || 0, -1, 1) * 0.3; J.halo.rz = t * 0.4;
  J.armL.rz = 0.35; J.armR.rz = -0.35; J.armL.rx = J.armR.rx = -0.2; J.handL.rx = J.handR.rx = 0; J.armC.rz = 0.9 + S(t * 2) * 0.1; J.armD.rz = -0.9 - S(t * 2 + 1) * 0.1; J.armC.rx = J.armD.rx = -0.7;
  if (s.act === 'intro') { const k = clamp(s.t / 2.6, 0, 1); J.root.y = -220 * (1 - ease(k)); J.armL.rx = J.armR.rx = -2.4 * ease(k); J.armL.rz = 0.8; J.armR.rz = -0.8; J.head.rx = s.t > 2.8 ? -0.3 : 0.2; }
  else if (s.move === 'needles' || s.move === 'needles2') { const k = ease(clamp(m / 0.7, 0, 1)); J.armL.rx = J.armR.rx = -1.6 * k; J.armL.rz = 0.2; J.armR.rz = -0.2; J.handL.rx = J.handR.rx = -0.4 * k; if (m > 0.85) { J.armL.rx = J.armR.rx = -1.1; } }
  else if (s.move === 'stitch' || s.move === 'stitch2') { const q = S(m * 12); J.armL.rx = -1.2 + q * 0.5; J.armR.rx = -1.2 - q * 0.5; J.armL.rz = 0.5; J.armR.rz = -0.5; J.head.rx = 0.25; }
  else if (s.move === 'beam' || s.move === 'beam2') { const k = ease(clamp(m / 0.8, 0, 1)); J.chest.rx = -0.3 * k; J.head.rx = -0.4 * k; J.armL.rz = 1.6 * k; J.armR.rz = -1.6 * k; J.armL.rx = J.armR.rx = 0; J.chest.ry = m > 1.3 ? (e.sweep || 1) * (clamp((m - 1.3) / 2.6, 0, 1) - 0.5) * 1.2 : 0; }
  else if (s.move === 'unstitch') { const k = ease(clamp(m / 0.8, 0, 1)); J.armC.rz = 0.9 + 1.2 * k; J.armD.rz = -0.9 - 1.2 * k; J.armC.rx = J.armD.rx = -1.4 * k; J.head.rx = -0.3 * k; J.chest.rx = -0.15 * k; }
  else if (s.move === 'gurneys') { const k = ease(clamp(m / 0.6, 0, 1)); J.armL.rx = J.armR.rx = -0.8 * k; J.armL.rz = 1.1 * k; J.armR.rz = -1.1 * k; J.handL.rx = J.handR.rx = 0.8 * k; J.head.rx = 0.2; }
  else if (s.move === 'hem') { const q = (m % 0.7) / 0.7; J.armL.rx = -2.6 + 2.2 * ease(q); J.armR.rx = -2.6 + 2.2 * ease(q); J.chest.rx = 0.2 * q; }
  else if (s.act === 'stagger' || s.act === 'dying') { const a = s.act === 'dying' ? 1 : 1 - s.k * 0.6; J.robe.rz = S(t * 27) * 0.04 * a; J.chest.rx = 0.4 * a; J.head.rx = 0.4 * a; J.armL.rz = 1; J.armR.rz = -1; J.armL.rx = S(t * 19) * 0.4; J.armR.rx = -S(t * 19) * 0.4;
    if (s.act === 'dying') { const k = s.k; J.robe.y = 10 - 60 * k * k; J.chest.rx = 0.4 + 0.5 * k; J.head.rx = 0.7 * k; J.head.rz = 0.4 * k; J.halo.rz = t * 0.4 + k * 3; } }
}

export function sutureBody(A) {
  const M = models(); for (const k in M) A.definePart('ss.' + k, M[k]);
  return {
    rig: { slots, animate }, tilt: 0.12, goo: ['4c4054', 'ff5a68'], glow: 'ffc8e0', tell: 'rose', glass: ['ss.roseDim', 'ss.rose', 'ss.roseHot'], borrowed: ['armC', 'armD'],
    parts: { robe: 'ss.robe', chest: 'ss.chest', rose: 'ss.rose', head: 'ss.head', halo: 'ss.halo', armL: 'ss.armA', armR: 'ss.armA', handL: 'ss.needleHand', handR: 'ss.needleHand', armC: 'ss.smallA', armD: 'ss.smallB' },
    breaks: [[], [['halo', null, 'ss.halo']], [['handL', null, 'ss.needleHand']]],
    death: [[0.7, 'armC', 'ss.smallA'], [1.2, 'armD', 'ss.smallB'], [1.9, 'handR', 'ss.needleHand'], [2.6, 'rose', null, 'ss.roseDim'], [3.3, 'armL', 'ss.armA'], [4, 'head', 'ss.head']],
    gone: ['ss.smallA', 'ss.needleHand', 'ss.smallB', 'ss.halo', 'ss.armA'],
  };
}
