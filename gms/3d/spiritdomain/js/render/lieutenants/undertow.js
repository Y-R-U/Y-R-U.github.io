import { Model } from '../model.js';

// Mother Undertow: a drowned bell-diver. Canvas dress gone green, a brass helmet with one lit porthole (her tell: it
// burns white when she winds up), and seven hoses that never stop moving. Authored in screen pixels like the Landlord.
const S = Math.sin, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (k) => 1 - (1 - k) ** 3;
const Y = 16 / 9.6, Z = 16 / 12.8;
const mk = (fn, o = {}) => { const m = new Model({ full: true, core: '1c3c38', ...o }); fn(m); return m; };
const BRASS = { c: 'b08038', topC: 'e8c060' }, BRASS2 = { c: '8c6430', topC: 'c89848' }, CAN = ['3c5c54', '46685e', '507468', '5c8070'];
const HOSES = [-2.5, -1.75, -1, 0, 1, 1.75, 2.5];

function models() {
  const skirt = mk((m) => {
    CAN.forEach((c, i) => m.box(-36 + i * 3, i * 10, -28 + i * 2, 72 - i * 6, 10, 56 - i * 4, { c, topC: '5c7c6c' }));
    for (const y of [8, 18]) m.box(-37 + y / 6, y, -29 + y / 8, 74 - y / 3, 2, 58 - y / 4, { c: 'b8b090', topC: 'e0d8b8' });
    for (const [x, y] of [[-28, 3], [-14, 13], [20, 5], [8, 24], [-22, 26], [26, 16]]) m.box(x, y, 28 - y / 5, 4, 3, 2, { c: 'd8d0b8', topC: 'fffae8' });
    for (const [x, l] of [[-30, 18], [-8, 26], [16, 14], [30, 22]]) m.box(x, 34 - l, 27 - (34 - l) / 6, 2, l, 1, { c: '4c8c3c', e: 0.15 });
    m.box(-40, 0, -32, 80, 1, 64, { c: '1c4c50', topC: '3c8c88', e: 0.2 });
  });
  const torso = mk((m) => {
    m.box(-24, 0, -18, 48, 16, 36, BRASS).box(-28, 14, -21, 56, 4, 42, { c: 'd8a848', topC: 'ffe098' });
    m.box(-17, 2, 18, 11, 10, 3, { c: '3c3848', topC: '5c5870' }).box(6, 2, 18, 11, 10, 3, { c: '3c3848', topC: '5c5870' });
    for (let i = 0; i < 6; i++) m.box(-22 + i * 8.6, 15, 21, 2, 2, 1, 'fff0b0');
    m.box(-4, 0, 18, 8, 14, 2, BRASS2);
  });
  const helm = mk((m) => {
    m.box(-20, 0, -20, 40, 6, 40, BRASS).box(-23, 6, -22, 46, 16, 44, BRASS).box(-21, 22, -20, 42, 6, 40, BRASS).box(-16, 28, -15, 32, 5, 30, BRASS).box(-9, 33, -9, 18, 3, 18, { c: 'd8a848', topC: 'ffe8a8' });
    m.box(-16, 4, 22, 32, 25, 3, { c: 'd8a848', topC: 'ffe098' });
    for (const s of [-1, 1]) { m.box(s > 0 ? 23 : -25, 10, -7, 2, 11, 14, { c: '6cd8c8', e: 0.55 }); m.box(s > 0 ? 22 : -26, 9, -9, 4, 13, 2, BRASS2).box(s > 0 ? 22 : -26, 9, 7, 4, 13, 2, BRASS2); }
    for (let i = 0; i < 8; i++) { const a = i * 0.785; m.box(Math.cos(a) * 15 - 1, 15 + S(a) * 10, 25, 2, 2, 1, 'fff0b0'); }
    for (const a of HOSES) m.box(S(a) * 17 - 4, 26, -Math.cos(a) * 15 - 4, 8, 6, 8, BRASS2);
    m.box(-25, 14, -3, 3, 3, 6, '5c4c3c').box(22, 14, -3, 3, 3, 6, '5c4c3c');
  });
  // the porthole is its own part so it can open, flare and go dark
  const glass = (e, c) => mk((m) => {
    m.box(-1, -1, -0.5, 28, 23, 1.5, { c: 'c89848', topC: 'f0d080' }).box(0, 0, 0, 26, 21, 1.5, { c, e });
    m.box(7, 3, 1.5, 12, 13, 0.6, { c: '14302c', e: e * 0.2 }).box(8, 10, 2.1, 4, 2, 0.5, { c: 'ffffff', e: 1 }).box(14, 10, 2.1, 4, 2, 0.5, { c: 'ffffff', e: 1 }).box(10, 4, 2.1, 6, 3, 0.5, { c: '0c1c1c' });
    for (const x of [5, 12.3, 19.6]) m.box(x, 0, 1.6, 1.4, 21, 1, BRASS2);
  });
  const arm = mk((m) => { m.box(-6, -24, -6, 12, 26, 12, { c: '46685e', topC: '5c8070' }).box(-7, -26, -7, 14, 4, 14, BRASS).box(-7, -2, -7, 14, 4, 14, BRASS2); m.box(-6.5, -14, 5, 13, 2, 2, { c: 'b8b090' }); });
  const hand = mk((m) => { m.box(-10, -14, -9, 20, 14, 18, { c: '28383a', topC: '3c5454' }); for (let i = 0; i < 4; i++) m.box(-10 + i * 5.2, -24, -1, 4, 11, 6, { c: '203034', topC: '34484c' }); m.box(8, -18, -6, 5, 8, 6, '203034'); m.box(-6, -26, 3, 2, 3, 1, { c: '8cfff0', e: 0.7 }); });
  const hose = mk((m) => { m.box(-3, -26, -3, 6, 26, 6, { c: '8c3428', topC: 'c05840' }); for (const y of [-7, -16, -25]) m.box(-4, y, -4, 8, 2, 8, { c: 'c89848', topC: 'f0c870' }); });
  const nozzle = mk((m) => { m.box(-3, -18, -3, 6, 18, 6, { c: '8c3428', topC: 'c05840' }).box(-4, -24, -4, 8, 6, 8, BRASS).box(-2, -27, -2, 4, 3, 4, { c: '8cfff0', e: 0.9 }); });
  return { skirt, torso, helm, glass: glass(0.85, 'b8fff0'), glassDim: glass(0.3, '4c9c90'), glassHot: glass(1, 'ffffff'), arm, hand, hose, nozzle };
}

const slots = {
  low: { at: [0, 0, 0] }, torso: { at: [0, 40 * Y, 0], parent: 'low' }, head: { at: [0, 18 * Y, 0], parent: 'torso' }, face: { at: [-13, 5 * Y, 25 * Z], parent: 'head' },
  armL: { at: [32, 12 * Y, 0], parent: 'torso' }, armR: { at: [-32, 12 * Y, 0], parent: 'torso' }, handL: { at: [0, -26 * Y, 0], parent: 'armL' }, handR: { at: [0, -26 * Y, 0], parent: 'armR' },
};
HOSES.forEach((a, i) => { slots['h' + i] = { at: [S(a) * 17, 30 * Y, -Math.cos(a) * 15 * Z], parent: 'head' }; slots['h' + i + 'b'] = { at: [0, -26 * Y, 0], parent: 'h' + i }; slots['h' + i + 'c'] = { at: [0, -26 * Y, 0], parent: 'h' + i + 'b' }; });

function animate(J, s) {
  const t = s.time, m = s.mt, e = s.e || {}, go = clamp(s.speed / 2, 0, 1) * (s.move ? 0 : 1), sway = S(t * 1.3);
  J.low.rz = sway * 0.03 + go * S(t * 3) * 0.03; J.low.y = S(t * 1.7) * 2; J.torso.rz = -sway * 0.03; J.head.rz = S(t * 0.9) * 0.05; J.head.ry = clamp(s.look || 0, -1, 1) * 0.25;
  J.armL.rz = 0.25 + sway * 0.05; J.armR.rz = -0.25 + sway * 0.05; J.armL.rx = J.armR.rx = -0.15 + go * S(t * 3) * 0.2;
  let lash = 0, spread = 0, lift = 0, spin = 0, limp = 0;
  if (s.act === 'intro') { const k = clamp(s.t / 2.6, 0, 1); J.root.y = -190 * (1 - ease(k)); J.armL.rz = J.armR.rz = 0; J.armL.rx = J.armR.rx = -2.6 * ease(k); J.armR.rz = -0.2; J.armL.rz = 0.2; spread = 1 - k * 0.5; if (s.t > 2.8) { lift = 1; J.head.rx = -0.25; } }
  else if (s.move === 'lash' || s.move === 'lash2') { const q = m % 0.85, w = q < 0.75 ? ease(q / 0.75) : 1 - clamp((q - 0.75) / 0.3, 0, 1); lash = q < 0.75 ? -0.6 * w : 1.9 * (1 - clamp((q - 0.9) / 0.6, 0, 1)); J.torso.rx = 0.12 * w; J.armL.rz = 0.9; J.armR.rz = -0.9; }
  else if (s.move === 'hands' || s.move === 'hands2') { const k = ease(clamp(m / 0.3, 0, 1)); J.armL.rx = J.armR.rx = -1.5 * k + S(t * 9) * 0.15; J.handL.rx = J.handR.rx = 1.2 * k; J.torso.rx = 0.2 * k; J.head.rx = 0.3 * k; spread = 0.5; }
  else if (s.move === 'bell') { if (m < 0.25) { J.low.y = -10 * ease(m / 0.25); J.armL.rx = J.armR.rx = 0.6; } else if (m < 1.3) { J.armL.rx = J.armR.rx = -2.4; J.armL.rz = 0.5; J.armR.rz = -0.5; spread = 1; J.low.rx = 0.15; } else { const k = clamp((m - 1.3) / 0.6, 0, 1); J.low.y = -12 * (1 - k); J.armL.rz = 1.1 * (1 - k) + 0.25; J.armR.rz = -1.1 * (1 - k) - 0.25; limp = 1 - k; } }
  else if (s.move === 'tide' || s.move === 'tide2') { const k = ease(clamp(m / 0.8, 0, 1)); J.armL.rx = J.armR.rx = -2.9 * k; J.armL.rz = 0.45 * k + 0.2; J.armR.rz = -0.45 * k - 0.2; J.head.rx = -0.4 * k; spread = k; lift = 1; J.low.y += S(t * 6) * 2 * k; }
  else if (s.move === 'current') { const k = ease(clamp(m / 0.35, 0, 1)), shut = m > 2.1; J.torso.rx = shut ? 0.35 : -0.3 * k; J.head.rx = shut ? 0.3 : -0.25 * k + S(t * 30) * 0.02; J.armL.rx = J.armR.rx = shut ? 0.8 : -1.2 * k; J.armL.rz = 1.2 * k; J.armR.rz = -1.2 * k; J.face.ry = shut ? 0 : -1.9 * k; spread = -0.4 * k; }
  else if (s.move === 'spray') { spin = m * 3; spread = 1.3; lift = 1; J.armL.rz = 1.4; J.armR.rz = -1.4; }
  else if (s.act === 'stagger' || s.act === 'dying') { const a = s.act === 'dying' ? 1 : 1 - s.k * 0.6; J.low.rz = S(t * 29) * 0.05 * a; J.head.rx = 0.3 * a; J.armL.rz = 1.1; J.armR.rz = -1.1; J.armL.rx = S(t * 21) * 0.4; J.armR.rx = -S(t * 21) * 0.4; limp = 0.7;
    if (s.act === 'dying') { const k = s.k; J.root.y = -200 * k * k; J.low.rz = 0.18 * k; J.head.rx = 0.5 * k; limp = 1; J.armL.rx = J.armR.rx = -2.6 * k; } }
  HOSES.forEach((a, i) => {
    const w = t * (1.6 + i * 0.13) + i * 1.7, A = J['h' + i], B = J['h' + i + 'b'], C = J['h' + i + 'c'], lim = 1 - limp;
    A.ry = a * (0.85 + 0.25 * spread) + spin; A.rx = 2.1 - 0.5 * spread + S(w) * 0.18 * lim - lash * (1 - Math.abs(a) * 0.15) + lift * 0.2;
    B.rx = (-0.9 + S(w - 0.8) * 0.35 * lim) * (1 - spread * 0.6) + lash * 0.35 - limp * 0.6; C.rx = (-0.7 + S(w - 1.6) * 0.4 * lim) * (1 - spread * 0.7) + lash * 0.25 - limp * 0.5; B.rz = S(w * 0.7) * 0.2 * lim; C.rz = S(w * 0.7 - 1) * 0.25 * lim;
  });
  void e;
}

export function undertowBody(A) {
  const M = models(); for (const k in M) A.definePart('ut.' + k, M[k]);
  const parts = { low: 'ut.skirt', torso: 'ut.torso', head: 'ut.helm', face: 'ut.glass', armL: 'ut.arm', armR: 'ut.arm', handL: 'ut.hand', handR: 'ut.hand' };
  HOSES.forEach((a, i) => { parts['h' + i] = 'ut.hose'; parts['h' + i + 'b'] = 'ut.hose'; parts['h' + i + 'c'] = 'ut.nozzle'; });
  return {
    rig: { slots, animate }, tilt: 0.12, parts, goo: ['3c6c64', '8cfff0'], glow: '6cffe0', tell: 'face', glass: ['ut.glassDim', 'ut.glass', 'ut.glassHot'],
    // phase breaks: hoses tear loose and her porthole cracks dark
    breaks: [[], [['h0c', 'ut.hose', 'ut.nozzle'], ['h6c', null, 'ut.nozzle']], [['h2b', null, 'ut.hose'], ['h4b', null, 'ut.hose'], ['h3c', null, 'ut.nozzle']]],
    death: [[0.8, 'h1', 'ut.hose'], [1.4, 'h5', 'ut.hose'], [2, 'handR', 'ut.hand'], [2.6, 'face', 'ut.glassDim'], [3.3, 'armL', 'ut.arm'], [3.9, 'head', 'ut.helm']],
    gone: ['ut.hose', 'ut.nozzle', 'ut.hose', 'ut.nozzle', 'ut.hand'],
  };
}
