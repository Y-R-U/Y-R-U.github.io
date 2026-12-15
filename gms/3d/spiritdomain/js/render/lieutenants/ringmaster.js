import { Model } from '../model.js';

// Ringmaster Nobody: a ringmaster's costume with nobody in it. Red tailcoat, gold frogging, white gloves and boots that
// float where hands and feet should be, an empty collar with two pin-prick eyes, and a top hat ringed with carnival
// bulbs (the tell: they blaze on a wind-up). His shadows lie on the floor round him (body 'nshadow').
const S = Math.sin, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (k) => 1 - (1 - k) ** 3;
const Y = 16 / 9.6, Z = 16 / 12.8;
const mk = (fn) => { const m = new Model({ full: true, core: '1c0c10' }); fn(m); return m; };
const RED = { c: 'b8243c', topC: 'e04858' }, RED2 = { c: '8c1830', topC: 'b02c40' }, GOLD = { c: 'd8a838', topC: 'ffe080' }, BLACK = { c: '1c1420', topC: '3c3040' };
const WHITE = { c: 'e8e0d8', topC: 'ffffff' }, VOID = { c: '06040a', topC: '0c0810' };

function models() {
  const coat = mk((m) => {
    m.box(-24, 0, -15, 48, 50, 30, RED).box(-26, 40, -16, 52, 12, 32, RED2);
    m.box(-9, 4, 14, 18, 44, 2, WHITE).box(-7, 30, 15.6, 14, 18, 1, { c: 'c8c0b8', topC: 'e8e0d8' });
    for (let i = 0; i < 5; i++) { const y = 8 + i * 8; m.box(-17, y, 15, 7, 2, 1.2, GOLD).box(10, y, 15, 7, 2, 1.2, GOLD).box(-12, y - 1, 15.8, 3, 3, 1, { c: 'ffe080', e: 0.5 }).box(9, y - 1, 15.8, 3, 3, 1, { c: 'ffe080', e: 0.5 }); }
    m.box(-24, 0, -15, 48, 3, 30, GOLD).box(-25, 2, 14, 1, 46, 2, GOLD).box(24, 2, 14, 1, 46, 2, GOLD);
    for (const s of [-1, 1]) { m.box(s > 0 ? 20 : -34, 46, -12, 14, 6, 24, GOLD); for (let k = 0; k < 5; k++) m.box(s > 0 ? 21 + k * 3 : -34 + k * 3, 40, -10 + (k % 2) * 2, 2, 7, 20, { c: 'f0c858', topC: 'ffe8a0' }); }
    m.box(-10, 50, -6, 20, 4, 14, BLACK).box(-6, 50, 9, 12, 5, 2, { c: 'd8243c', topC: 'ff5a68' });
  });
  const tails = mk((m) => { for (const x of [-20, 2]) { m.box(x, -44, -4, 18, 48, 6, RED2).box(x, -46, -4, 18, 3, 6, GOLD); m.box(x + 7, -40, 2, 4, 4, 1, { c: 'ffe080', e: 0.4 }); } });
  const collar = mk((m) => {
    m.box(-15, 0, -12, 30, 14, 24, WHITE).box(-12, 2, -9, 24, 14, 18, VOID).box(-17, 0, -14, 34, 3, 28, GOLD);
    m.box(-6, 8, 6, 3, 2, 1, { c: 'ffd860', e: 1 }).box(3, 8, 6, 3, 2, 1, { c: 'ffd860', e: 1 });
    m.box(-16, 10, 10, 8, 6, 2, WHITE).box(8, 10, 10, 8, 6, 2, WHITE);
  });
  const hat = (e, hot) => mk((m) => {
    m.box(-26, 0, -20, 52, 4, 40, BLACK).box(-18, 4, -14, 36, 42, 28, BLACK).box(-19, 44, -15, 38, 4, 30, { c: '2c2430', topC: '4c4050' });
    m.box(-18.5, 6, -14.5, 37, 8, 29, { c: 'b8243c', topC: 'b8243c' });
    for (let i = 0; i < 9; i++) { const x = -16 + i * 4; m.box(x, 8, 13.6, 2.4, 3.6, 1.4, { c: hot ? 'ffffff' : i % 3 === 1 ? 'ff8c5c' : 'ffe080', e }); }
    for (const x of [-18.6, 17.6]) for (let z = -12; z < 12; z += 5) m.box(x, 8, z, 1, 3.6, 2.4, { c: hot ? 'ffffff' : 'ffe080', e: e * 0.8 });
    m.box(-4, 30, 14, 8, 8, 1, { c: 'd8a838', topC: 'ffe080', e: 0.2 });
  });
  const sleeve = mk((m) => { m.box(-8, -40, -8, 16, 42, 16, RED).box(-9, -42, -9, 18, 6, 18, GOLD).box(-10, -4, -10, 20, 8, 20, RED2); for (const y of [-30, -20]) m.box(-8.5, y, 7.6, 17, 2, 1, GOLD); });
  const glove = mk((m) => { m.box(-7, -14, -7, 14, 12, 14, WHITE).box(-8, -2, -8, 16, 4, 16, { c: 'c8c0b8', topC: 'e8e0d8' }); for (let i = 0; i < 4; i++) m.box(-6 + i * 3.4, -20, -2, 2.6, 7, 5, WHITE); m.box(5, -14, -4, 4, 8, 4, WHITE); });
  const whip = mk((m) => { m.box(-2, -18, -2, 4, 18, 4, { c: '5c3020', topC: '8c4c30' }).box(-2.5, -20, -2.5, 5, 3, 5, GOLD); for (let i = 0; i < 9; i++) m.box(-1 + S(i * 0.9) * 4, -24 - i * 6, -1 + Math.cos(i * 0.9) * 3, 2, 7, 2, { c: '3c2018', topC: '6c3c28' }); m.box(-1, -80, -1, 2, 4, 2, { c: 'ffe080', e: 0.6 }); });
  const cane = mk((m) => { m.box(-1.5, -70, -1.5, 3, 72, 3, BLACK).box(-3, 0, -3, 6, 6, 6, GOLD).box(-2, -72, -2, 4, 4, 4, GOLD); });
  const legs = mk((m) => { for (const x of [-16, 2]) { m.box(x, 0, -8, 14, 32, 14, BLACK); for (let y = 2; y < 32; y += 6) m.box(x + 5, y, 6, 4, 4, 1, { c: 'b8243c' }); } m.box(-18, 30, -10, 36, 4, 18, BLACK); });
  const boot = mk((m) => { m.box(-7, 0, -7, 14, 16, 14, { c: '141018', topC: '2c2430' }).box(-7, 0, 6, 14, 6, 8, { c: '141018', topC: '2c2430' }).box(-7.5, 14, -7.5, 15, 3, 15, GOLD).box(-7, 1, 13.8, 14, 2, 0.6, { c: 'd8a838' }); });
  return { coat, tails, collar, hat: hat(0.85, false), hatDim: hat(0.3, false), hatHot: hat(1, true), sleeve, glove, whip, cane, legs, boot };
}

const slots = {
  legs: { at: [0, 22 * Y, 0] }, bootL: { at: [9, 2 * Y, 2 * Z] }, bootR: { at: [-9, 2 * Y, 2 * Z] },
  coat: { at: [0, 34 * Y, 0], parent: 'legs' }, tails: { at: [0, 6 * Y, -14 * Z], parent: 'coat' }, collar: { at: [0, 52 * Y, 0], parent: 'coat' }, hat: { at: [0, 22 * Y, 0], parent: 'collar' },
  armL: { at: [30, 44 * Y, 0], parent: 'coat' }, armR: { at: [-30, 44 * Y, 0], parent: 'coat' }, handL: { at: [0, -50 * Y, 0], parent: 'armL' }, handR: { at: [0, -50 * Y, 0], parent: 'armR' },
  cane: { at: [0, -14 * Y, 2 * Z], parent: 'handL' }, whip: { at: [0, -14 * Y, 2 * Z], parent: 'handR' },
};

function animate(J, s) {
  const t = s.time, m = s.mt, go = clamp(s.speed / 2, 0, 1) * (s.move ? 0 : 1), bob = S(t * 1.7);
  J.legs.y = 22 * Y + 6 + bob * 3; J.legs.rx = go * 0.1; J.coat.rx = 0.03; J.coat.rz = S(t * 0.9) * 0.03; J.coat.ry = 0; J.collar.rx = 0; J.collar.ry = clamp(s.look || 0, -1, 1) * 0.35; J.hat.y = 22 * Y + 3 + S(t * 2.3) * 2; J.hat.rz = S(t * 1.1) * 0.08; J.hat.rx = 0;
  J.tails.rx = 0.15 + S(t * 2.6) * 0.08 + go * 0.25; J.bootL.y = J.bootR.y = 2 * Y + 2 + S(t * 1.7 + 0.6) * 2; J.bootL.rx = S(t * 4) * 0.3 * go; J.bootR.rx = -S(t * 4) * 0.3 * go;
  J.armL.rz = 0.3; J.armR.rz = -0.3; J.armL.rx = J.armR.rx = -0.15; J.handL.rx = J.handR.rx = 0; J.handL.y = J.handR.y = -50 * Y - 4 + bob * 2; J.whip.rx = 0.3; J.cane.rx = 0;
  if (s.act === 'intro') { const k = clamp(s.t / 2.2, 0, 1); J.root.y = 260 * (1 - ease(k)); J.hat.y = 22 * Y + 40 * (1 - clamp((s.t - 1.6) / 1, 0, 1)); J.armL.rz = 1.4 * ease(k); J.armR.rz = -1.4 * ease(k); if (s.t > 3.2) { const q = clamp((s.t - 3.2) / 0.4, 0, 1); J.armR.rx = -2.6 + 2.4 * q; J.whip.rx = 1.6 * q; } }
  else if (s.move === 'whip' || s.move === 'whip2') { const q = (m % 0.75) / 0.75; J.armR.rx = q < 0.7 ? -2.8 * ease(q / 0.7) : -2.8 + 3.4 * ease((q - 0.7) / 0.3); J.armR.rz = -0.6; J.whip.rx = q < 0.7 ? -0.6 : 1.8; J.coat.ry = -0.25 * S(q * 3.14); }
  else if (s.move === 'hoops' || s.move === 'hoops2') { const k = ease(clamp(m / 0.6, 0, 1)); J.armL.rz = 1.9 * k; J.armR.rz = -1.9 * k; J.armL.rx = J.armR.rx = -0.4 * k; J.hat.rx = -0.3 * k; }
  else if (s.move === 'canopy' || s.move === 'canopy2') { const k = ease(clamp((m % 1) / 0.5, 0, 1)); J.armL.rx = J.armR.rx = -2.9 * k; J.armL.rz = 0.2; J.armR.rz = -0.2; J.hat.y += 18 * k; J.legs.y += 8 * k; }
  else if (s.move === 'clowns') { const k = ease(clamp(m / 0.5, 0, 1)); J.armR.rx = -2.4 * k; J.armR.rz = -0.8; J.hat.y += 26 * k * (m < 1.6 ? 1 : 0); J.hat.rx = -0.9 * k * (m < 1.6 ? 1 : 0); J.coat.rx = 0.2 * k; }
  else if (s.move === 'mirrors') { const k = ease(clamp(m / 0.7, 0, 1)); J.armL.rx = J.armR.rx = -1.5 * k; J.armL.rz = 0.9 * k; J.armR.rz = -0.9 * k; J.coat.ry = S(t * 6) * 0.15 * k; }
  else if (s.move === 'shuffle' || s.move === 'shuffle2') { const q = t * 7; J.armL.rx = -1.2 + S(q) * 0.7; J.armR.rx = -1.2 - S(q) * 0.7; J.armL.rz = 0.6 + Math.cos(q) * 0.3; J.armR.rz = -0.6 - Math.cos(q) * 0.3; J.coat.ry = S(q * 0.5) * 0.3; J.hat.rz = S(q) * 0.2; }
  else if (s.act === 'stagger') { const a = 1 - s.k * 0.6; J.coat.rz = S(t * 27) * 0.06 * a; J.hat.y += 30 * a; J.hat.rz = S(t * 9) * 0.6 * a; J.armL.rz = 1.2; J.armR.rz = -1.2; J.collar.rx = 0.3 * a; }
  else if (s.act === 'dying') { const k = s.k, f = ease(clamp(k * 1.4, 0, 1)); J.legs.y = 22 * Y + 6 - 120 * f; J.coat.rx = 0.9 * f; J.hat.y = 22 * Y + 30 * S(k * 3.14) - 40 * f; J.hat.rz = 1.6 * f; J.armL.rz = 0.3 + 1.2 * f; J.armR.rz = -0.3 - 1.2 * f; J.armL.rx = J.armR.rx = 0.8 * f; J.bootL.y = J.bootR.y = 2 * Y - 6 * f; J.bootL.rz = 1.4 * f; J.bootR.rz = -1.2 * f; }
}

export function ringmasterBody(A) {
  const M = models(); for (const k in M) A.definePart('rn.' + k, M[k]);
  return {
    rig: { slots, animate }, tilt: 0.12, goo: ['b8243c', 'ffe080'], glow: 'ffd880', tell: 'hat', glass: ['rn.hatDim', 'rn.hat', 'rn.hatHot'],
    parts: { legs: 'rn.legs', bootL: 'rn.boot', bootR: 'rn.boot', coat: 'rn.coat', tails: 'rn.tails', collar: 'rn.collar', hat: 'rn.hat', armL: 'rn.sleeve', armR: 'rn.sleeve', handL: 'rn.glove', handR: 'rn.glove', cane: 'rn.cane', whip: 'rn.whip' },
    breaks: [[], [['cane', null, 'rn.cane']], [['tails', null, 'rn.tails']]],
    death: [[0.8, 'handL', 'rn.glove'], [1.4, 'whip', 'rn.whip'], [2.2, 'hat', null, 'rn.hatDim'], [3.4, 'handR', 'rn.glove']],
    gone: ['rn.glove', 'rn.boot', 'rn.glove', 'rn.boot'],
  };
}

// A shadow on the floor: a long flat silhouette of the costume, top hat and tails, rimmed in violet so it reads in the dark.
// 'nshadowLit' is the same shape lit gold for the spotlight.
function shadowModel(rim, e) {
  return mk((m) => {
    const D = { c: '0c0610', topC: '140a1c' }, R = { c: rim, topC: rim, e };
    m.box(-10, 0, -8, 20, 1, 22, D).box(-14, 0, 14, 28, 1, 26, D).box(-18, 0, 40, 36, 1, 4, D).box(-8, 0, 44, 16, 1, 20, D);
    for (const x of [-12, 6]) m.box(x, 0, -30, 6, 1, 22, D).box(x - 1, 0, -34, 8, 1, 5, D);
    for (const x of [-22, 16]) m.box(x, 0, 18, 6, 1, 20, D);
    m.box(-15, 1, 14, 30, 0.6, 1, R).box(-15, 1, 39, 30, 0.6, 1, R).box(-15, 1, 14, 1, 0.6, 26, R).box(14, 1, 14, 1, 0.6, 26, R);
    m.box(-19, 1, 40, 38, 0.6, 1, R).box(-9, 1, 64, 18, 0.6, 1, R).box(-9, 1, 44, 1, 0.6, 20, R).box(8, 1, 44, 1, 0.6, 20, R);
    m.box(-11, 1, -8, 1, 0.6, 22, R).box(10, 1, -8, 1, 0.6, 22, R);
    m.box(-5, 1, 30, 3, 0.8, 2, { c: 'ffd860', e: 1 }).box(2, 1, 30, 3, 0.8, 2, { c: 'ffd860', e: 1 });
    for (const q of m.boxes) q.z -= 16;
  });
}
export function shadowBody(A) {
  A.definePart('rn.shadow', shadowModel('8c3cff', 0.75)); A.definePart('rn.shadowLit', shadowModel('ffe080', 1));
  return { rig: { slots: { p: { at: [0, 0, 0] } }, animate(J, s) { J.p.ry = 0; J.p.y = 0.2; const k = s.e?.wob || 0; J.p.rz = 0; J.p.s = 0.7 + k; } }, tilt: 0, parts: { p: 'rn.shadow' }, goo: ['3c1c5c', 'c890ff'] };
}
