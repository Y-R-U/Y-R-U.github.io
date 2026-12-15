import { Model } from '../model.js';

// The Auditor: a long pinstripe frock coat floating off the ground, shoes hanging. His head is an adding machine with a
// banker's green visor (the tell: it burns white-green on a wind-up) and a tally roll spooling out of the top. Above him
// hangs a little upside-down office tower. An open ledger in one hand, a rubber stamp the size of a door in the other.
const S = Math.sin, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (k) => 1 - (1 - k) ** 3;
const Y = 16 / 9.6, Z = 16 / 12.8;
const mk = (fn) => { const m = new Model({ full: true, core: '14181c' }); fn(m); return m; };
const SUIT = { c: '2c3034', topC: '464c50' }, SUIT2 = { c: '383e42', topC: '545a5e' }, STRIPE = { c: '7c8488', topC: '9ca4a8' }, SHIRT = { c: 'e8e4d8', topC: 'fffcf0' };
const STEEL = { c: '6c7470', topC: '9ca49c' }, DARK = { c: '1c2024', topC: '2c3034' }, PAPER = { c: 'ece4cc', topC: 'fffaea' }, GREEN = (e) => ({ c: '6cff8c', e }), BRASS = { c: 'b8943c', topC: 'e8c868' };

function models() {
  const coat = mk((m) => {
    m.box(-26, 0, -16, 52, 66, 32, SUIT).box(-28, 54, -17, 56, 14, 34, SUIT2);
    for (let x = -24; x < 26; x += 6) m.box(x, 2, 15.6, 1, 62, 1, STRIPE);
    m.box(-9, 26, 15.8, 18, 40, 1.4, SHIRT).box(-3, 30, 16.8, 6, 34, 1.4, { c: '9c1c2c', topC: 'c83040' }).box(-4, 58, 16.8, 8, 6, 1.6, { c: '7c1424' });
    for (const s of [-1, 1]) m.box(s > 0 ? 9 : -19, 36, 16, 10, 32, 2, SUIT2);
    m.box(10, 30, 17, 14, 1.4, 1, BRASS).box(22, 26, 16.6, 5, 5, 1.6, { c: 'e8c868', e: 0.4 });
    m.box(-27, 0, -17, 54, 3, 34, DARK); for (let x = -22; x < 24; x += 11) m.box(x, -10, -14, 9, 12, 28, SUIT);
    m.box(-34, 58, -14, 12, 10, 28, SUIT2).box(22, 58, -14, 12, 10, 28, SUIT2);
  });
  const legs = mk((m) => { for (const x of [-12, 3]) { m.box(x, -36, -5, 9, 38, 10, DARK); for (let y = -34; y < 0; y += 6) m.box(x + 4, y, 4.6, 1, 4, 1, STRIPE); m.box(x - 1, -44, -5, 11, 8, 16, { c: '0c0c10', topC: '2c2c34' }).box(x - 1, -45, 10, 11, 2, 1, { c: 'c8c0b0' }); } });
  const head = (e, hot) => mk((m) => {
    m.box(-20, 0, -16, 40, 30, 32, STEEL).box(-22, 0, -18, 44, 4, 36, DARK).box(-20, 28, -16, 40, 4, 32, { c: '8c948c', topC: 'b8c0b8' });
    for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) m.box(-16 + c * 6.6, 3 + r * 5, 16, 5, 4, 2.5, { c: r === 0 && c === 4 ? 'c83040' : 'e8e4d8', topC: 'ffffff' });
    m.box(-21, 19, 15, 42, 8, 3, { c: hot ? 'f0fff0' : '1c6c3c', e: e * 0.4 }).box(-17, 21, 17.6, 12, 4, 1, { c: hot ? 'ffffff' : '9cffb0', e }).box(5, 21, 17.6, 12, 4, 1, { c: hot ? 'ffffff' : '9cffb0', e });
    m.box(-23, 26, -4, 46, 3, 24, { c: '2c8c4c', topC: '5cc87c', e: e * 0.35 });
    m.box(4, 18, 19, 14, 10, 0.6, { c: 'd8d0b0' }).box(6, 20, 19.4, 10, 6, 0.6, { c: 'c8ffd8', e: e * 0.6 });
    m.box(-8, 30, -4, 16, 6, 10, DARK).box(-6, 32, -2, 12, 30, 1.4, PAPER); for (let y = 36; y < 60; y += 4) m.box(-4, y, -0.4, 6 + (y % 3), 1, 0.8, { c: '3c3c34' });
  });
  const tower = mk((m) => {
    m.box(-8, -4, -6, 16, 6, 12, DARK).box(-4, -10, -4, 8, 8, 8, STEEL);
    for (let i = 0; i < 6; i++) { const w = 18 + i * 6, d = 12 + i * 4, y = 2 + i * 7; m.box(-w / 2, y, -d / 2, w, 7, d, i % 2 ? SUIT2 : SUIT); for (let x = -w / 2 + 2; x < w / 2 - 2; x += 4) m.box(x, y + 2, d / 2, 2, 3, 0.8, (x * 7 + i * 3) % 5 > 1 ? { c: 'ffe8a0', e: 0.7 } : { c: '1c2024' }); }
    m.box(-26, 44, -18, 52, 3, 36, { c: '5c6460', topC: '7c8480' }); for (const x of [-20, -6, 8, 18]) m.box(x, 47, -2, 2, 6 + (x & 3), 2, { c: '8c6c4c' });
  });
  const sleeve = mk((m) => { m.box(-8, -42, -8, 16, 44, 16, SUIT).box(-9, -44, -9, 18, 5, 18, SHIRT).box(-10, -4, -10, 20, 8, 20, SUIT2); for (let y = -40; y < -4; y += 6) m.box(-1, y, 7.6, 1, 4, 1, STRIPE); });
  const hand = mk((m) => { m.box(-6, -12, -6, 12, 12, 12, { c: 'c8c0b0', topC: 'e8e0d0' }); for (let i = 0; i < 4; i++) m.box(-5 + i * 3, -17, -2, 2, 6, 4, { c: 'c8c0b0' }); });
  const ledger = mk((m) => {
    m.box(-34, -6, -4, 68, 4, 46, { c: '4c1c1c', topC: '6c2c28' });
    for (const s of [-1, 1]) { const x0 = s > 0 ? 1 : -33; m.box(x0, -2, -2, 32, 3, 42, PAPER); for (let z = 2; z < 38; z += 4) m.box(x0 + 3, 1.2, z, 26, 0.4, 0.8, { c: z % 12 === 2 ? 'c83040' : '6c8878' }); for (let z = 4; z < 38; z += 8) m.box(x0 + 22, 1.4, z, 4, 0.5, 2, { c: (z / 8 | 0) % 2 ? 'ff4a5c' : '5cff8c', e: 0.5 }); }
    m.box(-1, -2, -2, 2, 4, 42, { c: '2c0c0c' });
  });
  const stamp = mk((m) => {
    m.box(-4, -30, -4, 8, 30, 8, { c: '6c4428', topC: '9c6c40' }).box(-10, -6, -10, 20, 8, 20, { c: '8c5c34', topC: 'b07c48' });
    m.box(-22, -44, -18, 44, 14, 36, { c: '5c3c24', topC: '8c5c34' }).box(-24, -52, -20, 48, 8, 40, { c: 'b01c2c', topC: 'd83040' });
    m.box(-18, -52.6, 20, 36, 7, 0.6, { c: 'ff5a68', e: 0.4 });
  });
  const sheet = mk((m) => { m.box(-6, 0, -4, 12, 1, 9, PAPER); for (let z = -3; z < 4; z += 2) m.box(-4, 1, z, 7 + (z & 1), 0.3, 0.6, { c: '6c6c60' }); });
  return { coat, legs, head: head(0.85, false), headDim: head(0.3, false), headHot: head(1, true), tower, sleeve, hand, ledger, stamp, sheet };
}

const slots = {
  coat: { at: [0, 38 * Y, 0] }, legs: { at: [0, 0, 0], parent: 'coat' }, head: { at: [0, 68 * Y, 0], parent: 'coat' }, tower: { at: [0, 66 * Y, -4 * Z], parent: 'head' },
  armL: { at: [32, 60 * Y, 0], parent: 'coat' }, armR: { at: [-32, 60 * Y, 0], parent: 'coat' }, handL: { at: [0, -46 * Y, 0], parent: 'armL' }, handR: { at: [0, -46 * Y, 0], parent: 'armR' },
  ledger: { at: [0, -14 * Y, 10 * Z], parent: 'handL' }, stamp: { at: [0, -8 * Y, 0], parent: 'handR' },
  s0: { at: [0, 40 * Y, 0], parent: 'coat' }, s1: { at: [0, 40 * Y, 0], parent: 'coat' }, s2: { at: [0, 40 * Y, 0], parent: 'coat' }, s3: { at: [0, 40 * Y, 0], parent: 'coat' },
};

function animate(J, s) {
  const t = s.time, m = s.mt, go = clamp(s.speed / 2, 0, 1) * (s.move ? 0 : 1), bob = S(t * 1.3);
  J.coat.y = 38 * Y + 8 + bob * 4; J.coat.rx = 0.05 + go * 0.12; J.coat.rz = S(t * 0.7) * 0.03; J.coat.ry = 0; J.legs.rx = 0.15 + S(t * 1.1) * 0.08; J.legs.rz = S(t * 0.9) * 0.05;
  J.head.rx = 0.08; J.head.rz = S(t * 0.6) * 0.04; J.head.ry = clamp(s.look || 0, -1, 1) * 0.3; J.tower.ry = t * 0.25; J.tower.rz = S(t * 0.8) * 0.06;
  J.armL.rz = 0.5; J.armL.rx = -0.9; J.handL.rx = 0.6; J.ledger.rx = 0; J.armR.rz = -0.35; J.armR.rx = -0.2; J.handR.rx = 0; J.stamp.rx = 0;
  for (let i = 0; i < 4; i++) { const a = t * (0.9 + i * 0.13) + i * 1.57, r = 44 + i * 6; const q = J['s' + i]; q.x = Math.cos(a) * r; q.z = S(a) * r * 0.7; q.y = 40 * Y + S(t * 1.7 + i) * 20; q.ry = a * 2; q.rx = S(t * 3 + i) * 0.6; }
  if (s.act === 'intro') { const k = clamp(s.t / 2.6, 0, 1); J.root.y = -200 * (1 - ease(k)); J.root.rz = Math.PI * (1 - ease(clamp(s.t / 3.2, 0, 1))); if (s.t > 2.8) { const q = clamp((s.t - 2.8) / 0.6, 0, 1); J.armL.rx = -1.5 * q; J.ledger.rx = -0.4 * q; } }
  else if (s.move === 'stamp' || s.move === 'stamp2') { const q = (m % 0.55) / 0.55; J.armR.rx = q < 0.6 ? -2.9 * ease(q / 0.6) : -2.9 + 3.3 * ease((q - 0.6) / 0.4); J.armR.rz = -0.2; J.coat.rx = 0.2 * S(q * 3.14); }
  else if (s.move === 'paper' || s.move === 'paper2') { const k = ease(clamp(m / 0.6, 0, 1)); J.armL.rx = -1.8 * k; J.armL.rz = 0.2; J.ledger.rx = -1.2 * k; J.handL.rx = 0.2; }
  else if (s.move === 'columns' || s.move === 'columns2') { const k = ease(clamp(m / 0.5, 0, 1)); J.armL.rx = -1.5 * k; J.armR.rx = -2.8 * k; J.armR.rz = -0.6; J.head.rx = -0.35 * k; J.tower.ry = t * 2; }
  else if (s.move === 'fine') { const k = ease(clamp(m / 0.6, 0, 1)); J.armR.rx = -1.6 * k; J.armR.rz = -1; J.stamp.rx = -1.2 * k; J.head.rx = 0.3 * k; }
  else if (s.move === 'shredder' || s.move === 'shredder2') { const k = ease(clamp(m / 0.5, 0, 1)); J.armL.rz = 1.6 * k; J.armR.rz = -1.6 * k; J.armL.rx = J.armR.rx = -0.3; J.coat.rx = -0.12 * k; }
  else if (s.move === 'adjust' || s.move === 'adjust2') { J.coat.rz = S(t * 3) * 0.1; J.head.rz = S(t * 5) * 0.4; J.armL.rx = -1.4; J.armR.rx = -1.4 + S(t * 8) * 0.4; J.tower.rz = Math.PI * clamp(m / 2.1, 0, 1); }
  else if (s.move === 'clerks') { const k = ease(clamp(m / 0.6, 0, 1)); J.armR.rx = -2.2 * k; J.armR.rz = -1.1; J.head.rx = -0.3 * k; }
  else if (s.act === 'stagger') { const a = 1 - s.k * 0.6; J.coat.rz = S(t * 27) * 0.05 * a; J.head.rx = 0.5 * a; J.armL.rz = 1.1; J.armR.rz = -1.1; J.tower.rz = S(t * 11) * 0.5 * a; }
  else if (s.act === 'dying') { const k = s.k, f = ease(clamp(k * 1.3, 0, 1)); J.coat.y = 38 * Y + 8 - 90 * f; J.coat.rx = 0.4 * f; J.head.rx = 0.9 * f; J.tower.rz = 2.6 * f; J.armL.rz = 0.5 + f; J.armR.rz = -0.35 - f; J.ledger.rx = 1.4 * f; }
}

export function auditorBody(A) {
  const M = models(); for (const k in M) A.definePart('au.' + k, M[k]);
  return {
    rig: { slots, animate }, tilt: 0.12, goo: ['383e42', '9cffb0'], glow: 'b8ffc8', tell: 'head', glass: ['au.headDim', 'au.head', 'au.headHot'],
    parts: { coat: 'au.coat', legs: 'au.legs', head: 'au.head', tower: 'au.tower', armL: 'au.sleeve', armR: 'au.sleeve', handL: 'au.hand', handR: 'au.hand', ledger: 'au.ledger', stamp: 'au.stamp', s0: 'au.sheet', s1: 'au.sheet', s2: 'au.sheet', s3: 'au.sheet' },
    breaks: [[], [['s3', null, 'au.sheet'], ['s2', null, 'au.sheet']], [['tower', null, 'au.tower']]],
    death: [[0.6, 'stamp', 'au.stamp'], [1.3, 's1', 'au.sheet'], [2, 'ledger', 'au.ledger'], [2.8, 'head', null, 'au.headDim'], [3.6, 'armR', 'au.sleeve']],
    gone: ['au.sheet', 'au.sheet', 'au.sheet', 'au.ledger', 'au.sheet'],
  };
}
