import { Model } from '../model.js';

// Foreman Crucible: a foundry crucible on two stumps with a man rising out of the melt. Hard hat and lamp, a furnace grate
// in his chest (the tell: it roars white on a wind-up), tongs in one fist and a crane hook on a chain in the other.
const S = Math.sin, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (k) => 1 - (1 - k) ** 3;
const Y = 16 / 9.6, Z = 16 / 12.8;
const mk = (fn) => { const m = new Model({ full: true, core: '1c1410' }); fn(m); return m; };
const IRON = { c: '3c3430', topC: '5c524c' }, IRON2 = { c: '4c4038', topC: '6c5c50' }, SOOT = { c: '2c2420', topC: '443830' }, RUST = { c: '7c4428', topC: 'a8603c' };
const MELT = { c: 'ff8a2c', topC: 'ffd070', e: 0.95 }, MELT2 = { c: 'ff5a1c', e: 0.8 }, HAT = { c: 'd8a020', topC: 'ffd040' }, SKIN = { c: '6c4c3c', topC: '8c6450' };

function models() {
  const legs = mk((m) => { for (const x of [-30, 12]) { m.box(x, 0, -10, 18, 26, 20, IRON).box(x - 2, 0, -12, 22, 6, 26, { c: '2c2420', topC: '4c4038' }).box(x + 2, 14, 10, 14, 4, 1, RUST); for (const y of [8, 18]) m.box(x - 1, y, -11, 20, 2, 22, { c: '5c4c40', topC: '8c7860' }); } });
  const pot = mk((m) => {
    m.box(-34, 0, -26, 68, 8, 52, IRON).box(-40, 8, -32, 80, 30, 64, IRON2).box(-43, 36, -35, 86, 6, 70, { c: '5c4c40', topC: '7c6858' });
    for (const y of [14, 26]) m.box(-41, y, -33, 82, 3, 66, RUST);
    for (const [x, y] of [[-30, 18], [-12, 10], [10, 22], [26, 12], [-22, 30], [18, 32]]) m.box(x, y, 31.5, 5, 3, 1, { c: 'ff7a2c', e: 0.7 });
    m.box(-38, 42, -30, 76, 1, 60, { c: '2c1c14', topC: '4c3020' }); for (const [x, z, w, d] of [[-34, 20, 20, 8], [10, 18, 22, 10], [-14, -26, 30, 8], [22, -20, 12, 30], [-34, -10, 8, 24]]) m.box(x, 43, z, w, 1, d, { c: 'ff7a1c', topC: 'ffa040', e: 0.7 });
    // the pouring spout at the front
    m.box(-8, 30, 32, 16, 10, 12, IRON2).box(-5, 36, 40, 10, 3, 6, MELT).box(-4, 26, 44, 8, 6, 3, MELT2);
    for (const x of [-48, 40]) m.box(x, 18, -8, 8, 14, 16, { c: '8c7c6c', topC: 'b0a090' }).box(x + 2, 22, -4, 4, 6, 8, RUST);
    m.box(-43, 42, -35, 86, 3, 3, { c: 'ff8a2c', e: 0.8 }).box(-43, 42, 32, 86, 3, 3, { c: 'ff8a2c', e: 0.8 }).box(-43, 42, -32, 3, 3, 64, { c: 'ff8a2c', e: 0.8 }).box(40, 42, -32, 3, 3, 64, { c: 'ff8a2c', e: 0.8 });
  });
  const chest = mk((m) => {
    m.box(-26, -6, -18, 52, 10, 34, { c: '8c3c1c', topC: 'c05c28', e: 0.35 }).box(-24, 2, -16, 48, 26, 30, SOOT).box(-30, 22, -18, 60, 10, 34, IRON2);
    m.box(-24, 2, 13, 48, 4, 3, { c: 'ff9a3c', e: 0.6 }).box(-30, 30, -16, 14, 6, 30, RUST).box(16, 30, -16, 14, 6, 30, RUST);
    for (const x of [-20, -6, 8]) m.box(x, 6, 14, 3, 18, 2, { c: '1c1410' });
    // smokestacks on his back
    for (const x of [-16, 8]) m.box(x, 20, -26, 8, 30, 8, { c: '2c2420', topC: '4c4038' }).box(x - 1, 48, -27, 10, 3, 10, RUST);
  });
  const grate = (e, c) => mk((m) => { m.box(-14, 0, 0, 28, 16, 2, { c: '1c1410' }).box(-12, 2, 1, 24, 12, 1.5, { c, e }); for (const x of [-10, -4, 2, 8]) m.box(x, 1, 2.6, 2, 14, 1.2, { c: '3c3430', topC: '5c524c' }); m.box(-15, 15, 0, 30, 2, 3, RUST); });
  const head = mk((m) => {
    m.box(-12, 0, -10, 24, 20, 20, SKIN).box(-12, 4, 10, 24, 4, 1, '1c1410').box(-9, 5, 10.5, 6, 2, 1, { c: 'ffb040', e: 1 }).box(3, 5, 10.5, 6, 2, 1, { c: 'ffb040', e: 1 });
    m.box(-8, -2, 9, 16, 6, 3, { c: '3c2c24', topC: '5c4434' }).box(-6, 0, 11, 12, 2, 1, { c: 'ff7a2c', e: 0.5 });
    m.box(-17, 18, -15, 34, 4, 30, HAT).box(-13, 22, -11, 26, 9, 22, HAT).box(-2, 30, -11, 4, 2, 22, { c: 'ffe080', topC: 'fff0b0' });
    m.box(-4, 23, 11, 8, 6, 3, { c: 'fff8e0', e: 1 }).box(-5, 22, 10, 10, 8, 1, { c: '5c4c40' });
  });
  const arm = mk((m) => { m.box(-9, -8, -9, 18, 14, 18, RUST).box(-7, -38, -7, 14, 32, 14, SOOT); for (const y of [-30, -18]) m.box(-8, y, -8, 16, 3, 16, IRON2); m.box(-6, -28, 6, 12, 10, 2, { c: 'ff7a2c', e: 0.55 }); });
  const fist = mk((m) => { m.box(-9, -14, -9, 18, 14, 18, IRON2).box(-10, -16, -10, 20, 4, 20, RUST); });
  const tongs = mk((m) => { m.box(-2, -40, -2, 4, 40, 4, IRON).box(-8, -50, -2, 5, 14, 4, IRON).box(3, -50, -2, 5, 14, 4, IRON).box(-6, -42, -3, 12, 3, 6, RUST).box(-2, -56, -2, 4, 6, 4, { c: 'ffb040', e: 0.9 }); });
  const chain = mk((m) => { for (let i = 0; i < 6; i++) m.box(i % 2 ? -2 : -3, -8 - i * 8, i % 2 ? -3 : -2, i % 2 ? 4 : 6, 8, i % 2 ? 6 : 4, { c: '6c6058', topC: '9c8c80' }); });
  const hook = mk((m) => { m.box(-6, -8, -6, 12, 8, 12, RUST).box(-3, -24, -3, 6, 16, 6, IRON2).box(-3, -28, -3, 16, 5, 6, IRON2).box(9, -28, -3, 5, 12, 6, IRON2).box(9, -18, -3, 3, 3, 6, { c: 'c8b8a8' }); });
  // a crane hook dropped from above: long chain plus hook, for the view
  const crane = mk((m) => { for (let i = 0; i < 14; i++) m.box(i % 2 ? -2 : -3, 40 + i * 9, i % 2 ? -3 : -2, i % 2 ? 4 : 6, 9, i % 2 ? 6 : 4, { c: '6c6058', topC: '9c8c80' }); m.box(-7, 30, -7, 14, 10, 14, RUST).box(-4, 10, -4, 8, 22, 8, IRON2).box(-4, 4, -4, 22, 7, 8, IRON2).box(14, 4, -4, 6, 16, 8, IRON2).box(-8, 0, -8, 16, 4, 16, { c: 'ffb040', e: 0.5 }); });
  const mould = mk((m) => { m.box(-26, 0, -20, 52, 14, 40, { c: '5c544c', topC: '7c7068' }).box(-22, 14, -16, 44, 2, 32, { c: '3c342c' }); m.box(-8, 15, -12, 16, 1.5, 24, MELT).box(-16, 15, -4, 32, 1.5, 8, MELT).box(-4, 15, 10, 8, 1.5, 4, MELT); for (const x of [-27, 23]) m.box(x, 2, -21, 4, 12, 42, RUST); });
  return { legs, pot, chest, grate: grate(0.9, 'ffa040'), grateDim: grate(0.3, '8c3c1c'), grateHot: grate(1, 'fff4d0'), head, arm, fist, tongs, chain, hook, crane, mould };
}

const slots = {
  legs: { at: [0, 0, 0] }, pot: { at: [0, 24 * Y, 0], parent: 'legs' }, chest: { at: [0, 42 * Y, -2], parent: 'pot' }, grate: { at: [0, 6 * Y, 16 * Z], parent: 'chest' }, head: { at: [0, 34 * Y, 0], parent: 'chest' },
  armL: { at: [36, 26 * Y, 0], parent: 'chest' }, armR: { at: [-36, 26 * Y, 0], parent: 'chest' }, handL: { at: [0, -38 * Y, 0], parent: 'armL' }, handR: { at: [0, -38 * Y, 0], parent: 'armR' },
  tongs: { at: [0, -12 * Y, 0], parent: 'handL' }, chain: { at: [0, -12 * Y, 0], parent: 'handR' }, hook: { at: [0, -48 * Y, 0], parent: 'chain' },
};

function animate(J, s) {
  const t = s.time, m = s.mt, e = s.e || {}, go = clamp(s.speed / 2, 0, 1) * (s.move ? 0 : 1), b = S(t * 1.6);
  J.legs.y = 0; J.pot.rx = 0; J.pot.rz = go * S(t * 3.4) * 0.05; J.pot.y = go * Math.abs(S(t * 3.4)) * 3; J.chest.rx = 0.04 + b * 0.02; J.chest.ry = 0; J.chest.y = 0; J.head.rx = -0.05; J.head.ry = clamp(s.look || 0, -1, 1) * 0.3;
  J.armL.rz = 0.3; J.armR.rz = -0.3; J.armL.rx = -0.15 + go * S(t * 3.4) * 0.3; J.armR.rx = -0.15 - go * S(t * 3.4) * 0.3; J.chain.rx = S(t * 1.3) * 0.15; J.chain.rz = S(t * 1.1) * 0.1; J.hook.rx = 0;
  J.pot.s = 1; J.chest.s = 1;
  if (s.act === 'intro') { const k = clamp(s.t / 0.85, 0, 1); J.pot.y = k < 1 ? 0 : -10 * (1 - clamp((s.t - 0.85) / 0.6, 0, 1)); J.armL.rx = J.armR.rx = s.t > 2.6 ? -2.4 : -0.5; J.armL.rz = 0.6; J.armR.rz = -0.6; J.head.rx = s.t > 2.6 ? -0.3 : 0.2; }
  else if (s.move === 'pour' || s.move === 'pour3') { const k = ease(clamp(m / 0.9, 0, 1)) * (m < 2 ? 1 : 1 - clamp((m - 2) / 0.5, 0, 1)); J.pot.rx = 0.45 * k; J.chest.rx = -0.3 * k; J.armL.rx = J.armR.rx = -0.8 * k; J.armL.rz = 0.7; J.armR.rz = -0.7; J.head.rx = 0.2 * k; }
  else if (s.move === 'stamp') { const k = m < 0.85 ? ease(m / 0.85) : 1 - clamp((m - 1) / 0.5, 0, 1), hit = m >= 0.85 && m < 1.1; J.armL.rx = hit ? 0.5 : -2.9 * k; J.armR.rx = hit ? 0.5 : -2.9 * k; J.armL.rz = 0.15; J.armR.rz = -0.15; J.chest.rx = hit ? 0.45 : -0.2 * k; J.pot.y = hit ? -6 : 0; }
  else if (s.move === 'hook' || s.move === 'hook2') { const q = m % 0.75; J.armR.rx = -2.6 + q * 1.2; J.armR.rz = -0.5; J.chain.rx = -1.2 + q * 2; J.head.rx = -0.25; J.chest.ry = -0.25; }
  else if (s.move === 'belts') { const k = ease(clamp(m / 0.4, 0, 1)); J.armL.rz = 1.2 * k; J.armR.rz = -1.2 * k; J.armL.rx = J.armR.rx = -0.4; J.head.rx = -0.2; J.chest.ry = S(t * 4) * 0.1; }
  else if (s.move === 'rain') { J.armL.rx = J.armR.rx = -2.8; J.armL.rz = 0.5; J.armR.rz = -0.5; J.head.rx = -0.35; J.pot.rz = S(t * 18) * 0.04; }
  else if (s.move === 'moulds') { const k = ease(clamp(m / 0.6, 0, 1)), r = m > 6.2 ? ease(clamp((m - 6.2) / 0.5, 0, 1)) : 0; J.chest.y = -60 * k * (1 - r); J.chest.s = 1 - 0.4 * k * (1 - r); J.pot.rx = 0.5 * k * (1 - r); }
  else if (s.act === 'stagger' || s.act === 'dying') { const a = s.act === 'dying' ? 1 : 1 - s.k * 0.6; J.pot.rz = S(t * 25) * 0.05 * a; J.chest.rx = 0.4 * a; J.head.rx = 0.3 * a; J.armL.rz = 1; J.armR.rz = -1; J.armL.rx = S(t * 19) * 0.4; J.armR.rx = -S(t * 19) * 0.4;
    if (s.act === 'dying') { const k = s.k; J.chest.y = -70 * k * k; J.chest.s = 1 - 0.5 * k; J.pot.rx = 0.3 * k; J.legs.y = -20 * k * k; } }
}

export function crucibleBody(A) {
  const M = models(); for (const k in M) A.definePart('fc.' + k, M[k]);
  return {
    rig: { slots, animate }, tilt: 0.12, goo: ['4c4038', 'ff8a2c'], glow: 'ff9a3c', tell: 'grate', glass: ['fc.grateDim', 'fc.grate', 'fc.grateHot'],
    parts: { legs: 'fc.legs', pot: 'fc.pot', chest: 'fc.chest', grate: 'fc.grate', head: 'fc.head', armL: 'fc.arm', armR: 'fc.arm', handL: 'fc.fist', handR: 'fc.fist', tongs: 'fc.tongs', chain: 'fc.chain', hook: 'fc.hook' },
    breaks: [[], [['tongs', null, 'fc.tongs']], [['hook', null, 'fc.hook'], ['handL', null, 'fc.fist']]],
    death: [[0.8, 'chain', 'fc.chain'], [1.5, 'armL', 'fc.arm'], [2.2, 'grate', null, 'fc.grateDim'], [2.9, 'armR', 'fc.arm'], [3.6, 'head', 'fc.head']],
    gone: ['fc.fist', 'fc.hook', 'fc.chain', 'fc.tongs', 'fc.fist'],
  };
}
export const mouldBody = (A) => ({ rig: { slots: { p: { at: [0, 0, 0] } }, animate(J, s) { J.p.ry = 0; J.p.y = s.act === 'spawn' ? -20 * (1 - s.k) : 0; } }, tilt: 0.12, parts: { p: 'fc.mould' }, goo: ['5c544c', 'ff8a2c'] });
