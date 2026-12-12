import { Model } from '../model.js';

// The 00:00: a frozen locomotive that stood up on six iron legs. Its face is a departure board stuck at 00:00 (the tell:
// it burns white on a wind-up). It arrives side-on like a train, then unfolds. Two carriages come loose in phases 2 and 3.
const S = Math.sin, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (k) => 1 - (1 - k) ** 3;
const Y = 16 / 9.6, Z = 16 / 12.8;
const mk = (fn) => { const m = new Model({ full: true, core: '141c2c' }); fn(m); return m; };
const IRON = { c: '2c3448', topC: '46546c' }, IRON2 = { c: '3c4860', topC: '5c6c88' }, SNOW = { c: 'c8dcf0', topC: 'f4fbff' }, RED = { c: '8c2c34', topC: 'b04048' }, BRASS = { c: 'a8803c', topC: 'e0c070' }, ICE = { c: 'a8e0ff', e: 0.35 };
const WIN = { c: 'ffc870', e: 0.75 };
const DIG = { 0: ['111', '101', '101', '101', '111'] };

function shell(m, x0, len, h, o = {}) {      // a carriage-shaped hull from z=x0 back len px
  m.box(-25, 0, x0, 50, h, len, IRON).box(-27, 4, x0 + 2, 2, h - 10, len - 4, RED).box(25, 4, x0 + 2, 2, h - 10, len - 4, RED);
  m.box(-23, h, x0 + 1, 46, 4, len - 2, IRON2).box(-18, h + 4, x0 + 3, 36, 3, len - 6, SNOW).box(-12, h + 7, x0 + 6, 24, 2, len - 12, { c: 'e0f0ff', topC: 'ffffff' });
  for (let z = x0 + 6; z < x0 + len - 8; z += 13) { m.box(-27.5, h - 16, z, 1, 8, 9, o.dark ? { c: '1c2438' } : WIN).box(26.5, h - 16, z, 1, 8, 9, o.dark ? { c: '1c2438' } : WIN); }
  for (let z = x0 + 4; z < x0 + len; z += 9) { const a = 5 + Math.abs(z % 7), b = 4 + Math.abs(z % 5); m.box(-27.5, h - a, z, 2, a, 2, ICE).box(25.5, h - b, z, 2, b, 2, ICE); }
  m.box(-26, -3, x0 + 2, 52, 3, len - 4, { c: '1c2030', topC: '2c3448' });
  for (const z of [x0 + 8, x0 + len - 14]) for (const x of [-27, 21]) m.box(x, -9, z, 6, 9, 9, { c: '1c1c28', topC: '3c3c4c' });
}

function models() {
  const body = mk((m) => {
    shell(m, -66, 80, 34);
    // cab front: the departure board is its face
    m.box(-25, 0, 14, 50, 44, 8, IRON).box(-27, 42, 12, 54, 5, 12, IRON2).box(-22, 47, 14, 44, 3, 8, SNOW);
    m.box(-25, 0, 22, 50, 6, 4, RED).box(-22, 6, 22, 3, 36, 2, BRASS).box(19, 6, 22, 3, 36, 2, BRASS);
    // cow-catcher teeth
    for (let i = 0; i < 9; i++) m.box(-22 + i * 5, -10, 22 + (i % 2) * 2, 3, 12, 6 - (i % 2) * 2, { c: '8c9cb0', topC: 'd8e8f8' });
    // headlamps and the funnel
    m.box(-20, 36, 22, 9, 7, 3, { c: 'f4fbff', e: 1 }).box(11, 36, 22, 9, 7, 3, { c: 'f4fbff', e: 1 });
    m.box(-7, 50, 2, 14, 18, 14, { c: '1c2030', topC: '3c4860' }).box(-9, 66, 0, 18, 4, 18, BRASS).box(-5, 70, 4, 10, 2, 10, { c: 'a8e0ff', e: 0.5 });
    m.box(-18, 38, -20, 10, 8, 10, BRASS).box(8, 38, -40, 10, 8, 10, BRASS);
    for (let i = 0; i < 5; i++) m.box(-27, 40 - i * 7, 23, 2, 5, 1, ICE).box(25, 40 - i * 6, 23, 2, 4, 1, ICE);
    m.box(-4, 26, 22, 8, 4, 2, { c: 'ff5a3c', e: 0.6 });
  });
  const face = (e, c) => mk((m) => {
    m.box(-21, 0, 0, 42, 24, 2, { c: '0c0c14' }).box(-22, -1, -1, 44, 1, 3, BRASS).box(-22, 24, -1, 44, 1, 3, BRASS);
    const px = (x, y) => m.box(x, y, 2, 2, 2, 0.8, { c, e });
    [-18, -10, 4, 12].forEach((x0) => DIG[0].forEach((row, r) => [...row].forEach((v, k) => { if (v === '1') px(x0 + k * 2, 18 - r * 2.6); })));
    px(-1, 14); px(-1, 9);
    m.box(-18, 2, 2, 36, 3, 0.8, { c: e > 0.9 ? 'ffe8c0' : '5c3c1c', e: e * 0.6 });
  });
  const car = mk((m) => { shell(m, -72, 70, 30); m.box(-8, 8, -4, 16, 12, 6, { c: '1c2030' }).box(-4, 10, 2, 8, 4, 2, BRASS); });
  const legU = mk((m) => { m.box(-5, -44, -5, 10, 46, 10, IRON2).box(-6, -6, -6, 12, 8, 12, BRASS).box(-3, -40, 3.5, 6, 30, 1, RED).box(-5, -46, -5, 10, 5, 10, IRON); });
  const legL = mk((m) => { m.box(-4, -50, -4, 8, 50, 8, IRON).box(-5, -26, -5, 10, 4, 10, RED).box(-1, -48, 2.5, 2, 40, 1, ICE).box(-5, -58, -5, 10, 10, 10, { c: '8c9cb0', topC: 'd8e8f8' }).box(-2, -64, -2, 4, 7, 4, { c: 'c8d8e8' }); });
  const toss = mk((m) => { shell(m, -28, 56, 28); });
  return { body, face: face(0.85, 'ffa040'), faceDim: face(0.25, 'a0502c'), faceHot: face(1, 'fff0c8'), car, legU, legL, toss };
}

// six legs: three a side, front to back
const LEGZ = [8, -24, -56], slots = { body: { at: [0, 74 * Y, 0] }, face: { at: [0, 14 * Y, 23 * Z], parent: 'body' }, car1: { at: [0, 0, -66 * Z], parent: 'body' }, car2: { at: [0, 0, -72 * Z], parent: 'car1' } };
LEGZ.forEach((z, i) => [1, -1].forEach((s, j) => { const n = i * 2 + j; slots['lg' + n] = { at: [s * 25, 8 * Y, z * Z], parent: 'body' }; slots['ll' + n] = { at: [0, -44 * Y, 0], parent: 'lg' + n }; }));

function animate(J, s) {
  const t = s.time, m = s.mt, e = s.e || {}, go = clamp(s.speed / 2.2, 0, 1) * (s.move ? 0 : 1);
  let fold = 0, low = 0, rear = 0, brace = 0, stab = -1, shake = 0;
  J.body.rz = S(t * 1.1) * 0.02; J.body.rx = 0; J.car1.ry = S(t * 0.8) * 0.06; J.car2.ry = S(t * 0.8 - 1) * 0.08; J.face.rx = 0;
  if (s.act === 'intro') {
    const k = clamp(s.t / 2.2, 0, 1), u = clamp((s.t - 2.3) / 1.2, 0, 1);
    J.root.ry = -1.5708 * (1 - ease(u)); J.root.x = 420 * (1 - ease(k)); fold = 1 - ease(u); low = 1 - ease(u); shake = k < 1 ? 1 : 0;
  } else if (e.lift) { fold = 0.75; low = 0.7; shake = 1; }
  else if (s.move === 'legs' || s.move === 'legs2') { stab = (e.leg || 0) % 2; brace = 0.4; J.body.rx = 0.1; }
  else if (s.move === 'rails' || s.move === 'rails2') { fold = 0.4 * ease(clamp(m / 0.8, 0, 1)); low = 0.3; J.body.rx = 0.06; shake = 0.5; }
  else if (s.move === 'frost') { rear = ease(clamp(m / 0.9, 0, 1)) * (m < 1.6 ? 1 : 1 - clamp((m - 1.6) / 0.6, 0, 1)); }
  else if (s.move === 'board' || s.move === 'board2') { brace = 1; J.face.rx = S(t * 30) * 0.02; }
  else if (s.move === 'uncouple' || s.move === 'uncouple2') { const k = clamp(m / 0.4, 0, 1); J.body.rx = -0.12 * k; J.car1.rx = -0.4 * k * (m < 1 ? 1 : 0); brace = 0.6; }
  else if (s.act === 'stagger') { shake = 2; brace = 0.5; low = 0.2; }
  else if (s.act === 'dying') { const k = s.k; shake = 2 * (1 - k); low = k; fold = -0.6 * k; J.body.rz = 0.25 * k * k; J.body.rx = 0.1 * k; }
  J.body.y = -70 * low + S(t * 2.4) * 1.5 + (shake ? S(t * 41) * 1.6 * shake : 0); J.body.rx += -0.22 * rear;
  for (let n = 0; n < 6; n++) {
    const side = n % 2 ? -1 : 1, pair = n >> 1, ph = t * 5.5 + (n % 2) * 3.14 + pair * 2.1, step = go * S(ph);
    const U = J['lg' + n], L = J['ll' + n];
    U.rz = side * (0.95 + 0.25 * brace - 1.9 * fold); U.rx = step * 0.35 + (pair === 0 ? -0.15 : pair === 2 ? 0.2 : 0);
    L.rz = -side * (1.45 + 0.1 * brace - 1.2 * fold); L.rx = Math.max(0, -step) * 0.4;
    if (pair === 0 && stab === n % 2) { const q = (m % 0.32) / 0.32; U.rx = -1.1 + 0.9 * ease(q); U.rz = side * 0.5; L.rz = -side * 0.4; }
    if (pair === 0 && rear) { U.rx = -0.6 * rear; }
  }
}

export function zerozeroBody(A) {
  const M = models(); for (const k in M) A.definePart('zz.' + k, M[k]); A.definePart('fu.carriage', M.toss);
  const parts = { body: 'zz.body', face: 'zz.face', car1: 'zz.car', car2: 'zz.car' };
  for (let n = 0; n < 6; n++) { parts['lg' + n] = 'zz.legU'; parts['ll' + n] = 'zz.legL'; }
  return {
    rig: { slots, animate }, tilt: 0.1, parts, goo: ['3c4860', 'a8e0ff'], glow: 'ffb060', tell: 'face', glass: ['zz.faceDim', 'zz.face', 'zz.faceHot'],
    breaks: [[], [['car2', null, 'zz.car']], [['car1', null, 'zz.car'], ['ll5', null, 'zz.legL']]],
    death: [[0.7, 'll4', 'zz.legL'], [1.2, 'lg3', 'zz.legU'], [1.8, 'll1', 'zz.legL'], [2.5, 'face', null, 'zz.faceDim'], [3.1, 'lg0', 'zz.legU'], [3.8, 'lg2', 'zz.legU']],
    gone: ['zz.legL', 'zz.legU', 'zz.legL', 'zz.legU', 'zz.car'],
  };
}
