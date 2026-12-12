import { Model } from '../model.js';

// The Gardener: antlered, robed in bark and moss, a bone-white face with lamp eyes (her tell), pruning shears in one hand.
// Each anomaly she grafts on shows as a purple lump on her robe (e.grafts, set in the sim).
const S = Math.sin, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (k) => 1 - (1 - k) ** 3;
const Y = 16 / 9.6, Z = 16 / 12.8;
const mk = (fn, o = {}) => { const m = new Model({ full: true, core: '2c2418', ...o }); fn(m); return m; };
const BARK = { c: '5c4c34', topC: '7c6844' }, MOSS = { c: '5c7c2c', topC: '8cac44' }, BONE = { c: 'e8dcc0', topC: 'fff4dc' }, CAP = { c: 'd8ff6c', e: 0.95 }, CAP2 = { c: 'ffb85c', e: 0.8 };

function models() {
  const roots = mk((m) => { for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.3, x = Math.cos(a), z = S(a); m.box(x * 26 - 5, 0, z * 22 - 4, 10 + Math.abs(x) * 8, 4 - (i % 2), 8, { c: '4c3828', topC: '6c5438' }).box(x * 40 - 3, 0, z * 32 - 3, 7, 2, 6, { c: '3c2c20', topC: '5c4430' }); } m.box(30, 2, 16, 4, 2, 4, CAP).box(-38, 1, -6, 4, 2, 4, CAP2); });
  const robe = mk((m) => {
    m.box(-30, 0, -22, 60, 12, 44, { c: '3c3020', topC: '5c4c30' }).box(-25, 12, -18, 50, 14, 36, { c: '44382a', topC: '64543a' }).box(-20, 26, -15, 40, 16, 30, { c: '4c3e2c', topC: '6c5a3c' });
    m.box(-31, 0, 21, 62, 4, 2, MOSS).box(-26, 11, 17, 52, 3, 2, MOSS).box(-21, 25, 14, 42, 3, 2, MOSS);
    m.box(-12, 6, 18, 24, 32, 1.5, { c: 'a8906c', topC: 'c8b088' }).box(-9, 10, 19.5, 18, 9, 1.5, { c: '8c7458', topC: 'a8906c' }).box(-6, 18, 20.5, 2, 8, 1, 'c8d0d8').box(-2, 17, 20.5, 2, 9, 1, '8c3c28').box(3, 16, 20.5, 3, 10, 1, { c: '6c9c3c' });
    for (const [x, y, z] of [[-19, 30, 13], [21, 8, 19], [-24, 5, 20], [16, 36, 13]]) m.box(x, y, z, 4, 3, 4, CAP);
  });
  const chest = mk((m) => { m.box(-17, 0, -12, 34, 16, 24, BARK).box(-25, 9, -12, 50, 8, 24, MOSS).box(-22, 16, -9, 44, 3, 18, { c: '4c6c24', topC: '7c9c38' }).box(-6, 0, 12, 12, 14, 2, '4c3c28'); for (let i = 0; i < 3; i++) m.box(-14 + i * 10, 3 + i * 3, 12.5, 5, 2, 1, '8cac44'); });
  const head = mk((m) => {
    m.box(-10, 0, -9, 20, 22, 6, { c: '3c5428', topC: '5c7c34' }).box(-12, 4, -6, 4, 16, 14, { c: '3c5428', topC: '5c7c34' }).box(8, 4, -6, 4, 16, 14, { c: '3c5428', topC: '5c7c34' });
    m.box(-10, 0, -6, 20, 24, 15, BONE).box(-8, -4, -3, 16, 5, 11, BONE).box(-9, 20, -7, 18, 3, 15, { c: '4c6c30', topC: '7c9c40' });
    m.box(-7, 12, 9, 5, 5, 0.6, '14100c').box(2, 12, 9, 5, 5, 0.6, '14100c').box(-1, 5, 9, 2, 5, 0.6, 'c8bca0').box(-5, 1, 9, 10, 1, 0.6, '4c3c2c').box(-10, 16, 8, 3, 7, 1, '6c9c3c');
  });
  const eyes = (e) => mk((m) => { m.box(-6, 0, 0, 3, 3, 0.6, { c: e > 0.9 ? 'ffffff' : 'd8ff6c', e }).box(3, 0, 0, 3, 3, 0.6, { c: e > 0.9 ? 'ffffff' : 'd8ff6c', e }); });
  const antler = (s) => mk((m) => { const X = (x, w) => (s > 0 ? x : -x - w), B = (x, y, z, w, h, d, o) => m.box(X(x, w), y, z, w, h, d, o), A = { c: 'd8c8a0', topC: 'f4e8c8' };
    B(0, 0, -2, 4, 14, 4, A); B(3, 11, -2, 11, 3, 4, A); B(11, 13, -2, 3, 14, 4, A); B(5, 14, -2, 3, 10, 4, A); B(13, 25, -2, 9, 3, 4, A); B(20, 27, -2, 3, 8, 4, A); B(2, 22, -2, 6, 3, 4, A);
    B(19, 34, -3, 6, 3, 6, CAP); B(0, 24, -3, 5, 3, 6, CAP); B(9, 26, -3, 5, 3, 6, CAP2); B(14, 15, -2.5, 4, 2, 5, { c: '6c9c3c' }); });
  const arm = mk((m) => { m.box(-4, -40, -4, 8, 42, 8, BARK); for (const y of [-34, -22, -10]) m.box(-5, y, -5, 10, 3, 10, { c: '4c7c2c', topC: '7cac3c' }); m.box(-5, -4, -5, 10, 6, 10, MOSS); });
  const hand = mk((m) => { m.box(-6, -8, -5, 12, 8, 10, { c: '6c5438', topC: '8c7050' }); for (let i = 0; i < 4; i++) m.box(-6 + i * 3.3, -20 + (i % 2) * 2, -1, 2, 13, 3, { c: '5c4430', topC: '7c6040' }); });
  const blade = (s) => mk((m) => { m.box(-2, -2, -2, 4, 10, 4, { c: '8c3c28', topC: 'b05c3c' }).box(-3, 6, -2.5, 6, 3, 5, { c: '6c2c20' }); m.box(s > 0 ? -2 : -0.5, -30, -1, 3, 28, 2, { c: 'b8c0c8', topC: 'f0f4ff' }).box(s > 0 ? -0.6 : -0.5, -30, 1, 1.1, 26, 0.5, { c: 'ffffff', e: 0.35 }); });
  const graft = mk((m) => { m.box(-6, -6, -4, 12, 12, 9, { c: '5c3c8c', topC: '8c5cc0' }).box(-4, -8, -3, 8, 3, 7, '4c2c6c').box(-2, -1, 5, 4, 4, 1, { c: 'ff4fd8', e: 1 }).box(-1, 0, 6, 2, 2, 0.6, '14081c'); });
  return { roots, robe, chest, head, eyes: eyes(0.85), eyesHot: eyes(1), eyesDim: eyes(0.3), antL: antler(1), antR: antler(-1), arm, hand, bladeA: blade(1), bladeB: blade(-1), graft };
}

const slots = {
  roots: { at: [0, 0, 0] }, low: { at: [0, 2 * Y, 0] }, chest: { at: [0, 42 * Y, 0], parent: 'low' }, head: { at: [0, 15 * Y, 2], parent: 'chest' }, eyes: { at: [0.5, 13 * Y, 9.7 * Z], parent: 'head' },
  antL: { at: [7, 20 * Y, 0], parent: 'head' }, antR: { at: [-7, 20 * Y, 0], parent: 'head' },
  armL: { at: [24, 13 * Y, 0], parent: 'chest' }, armR: { at: [-24, 13 * Y, 0], parent: 'chest' }, handL: { at: [0, -40 * Y, 0], parent: 'armL' }, handR: { at: [0, -40 * Y, 0], parent: 'armR' },
  bladeA: { at: [0, -12 * Y, 1], parent: 'handR' }, bladeB: { at: [0, -12 * Y, -1], parent: 'handR' },
  g0: { at: [-13, 30 * Y, 15 * Z], parent: 'low' }, g1: { at: [14, 18 * Y, 17 * Z], parent: 'low' }, g2: { at: [17, 6 * Y, 10 * Z], parent: 'chest' }, g3: { at: [-18, 8 * Y, -6 * Z], parent: 'chest' },
};

function animate(J, s) {
  const t = s.time, m = s.mt, go = clamp(s.speed / 2, 0, 1) * (s.move ? 0 : 1), b = S(t * 1.4);
  J.low.rz = b * 0.025 + go * S(t * 3.2) * 0.04; J.low.rx = go * 0.08; J.chest.rx = 0.05 + b * 0.02; J.head.rx = -0.05; J.head.ry = clamp(s.look || 0, -1, 1) * 0.3; J.antL.rz = S(t * 1.1) * 0.04; J.antR.rz = -S(t * 1.1 + 0.6) * 0.04;
  J.armL.rz = 0.35; J.armR.rz = -0.45; J.armL.rx = -0.1 + go * S(t * 3.2) * 0.25; J.armR.rx = -0.5; J.bladeA.rz = 0.12; J.bladeB.rz = -0.12;
  let snip = 0.12;
  if (s.act === 'intro') { const k = clamp(s.t / 2.6, 0, 1); J.root.y = -200 * (1 - ease(k)); J.low.s = 0.7 + 0.3 * ease(k); J.armL.rx = J.armR.rx = -2.8 * ease(k); J.armL.rz = 0.5; J.armR.rz = -0.5; if (s.t > 2.8) { J.head.rx = -0.3; snip = S(t * 14) > 0 ? 0.5 : 0; } }
  else if (s.move === 'shears' || s.move === 'thicket') { const q = s.move === 'thicket' ? m - 1.3 : m; if (q > 0) { const i = q < 0.55 ? 0 : 1, l = q - i * 0.55, k = l < 0.5 ? ease(clamp(l / 0.45, 0, 1)) : 1; J.armR.rx = -1.6 * (1 - k) - 0.3; J.armR.ry = (i ? -1 : 1) * (0.9 - 1.8 * k); J.chest.ry = (i ? -1 : 1) * (0.3 - 0.6 * k); snip = l < 0.4 ? 0.55 : 0.02; J.low.rx = 0.1; } else { J.armL.rx = J.armR.rx = -0.4; J.low.y = -6; } }
  else if (s.move === 'sow') { const k = ease(clamp(m / 0.35, 0, 1)); J.low.y = -12 * k; J.chest.rx = 0.7 * k; J.head.rx = 0.2 * k; J.armL.rx = J.armR.rx = -0.9 * k; J.armL.rz = 0.15; J.armR.rz = -0.15; J.handL.rx = J.handR.rx = 0.8 * k; J.handL.y = J.handR.y = -6 * k; }
  else if (s.move === 'hedge') { const k = ease(clamp(m / 0.5, 0, 1)), up = m > 1.1; J.armL.rx = J.armR.rx = up ? -2.8 : -0.4 * k; J.armL.rz = up ? 0.7 : 0.6 * k; J.armR.rz = up ? -0.7 : -0.6 * k; J.low.y = up ? 4 : -6 * k; J.head.rx = up ? -0.3 : 0.2; }
  else if (s.move === 'spores') { const q = S(m * 16); J.head.rx = -0.35 + q * 0.08; J.antL.rz = q * 0.15; J.antR.rz = -q * 0.15; J.chest.rx = -0.15; J.armL.rz = 0.9; J.armR.rz = -0.9; }
  else if (s.move === 'graft') { const k = ease(clamp(m / 0.6, 0, 1)), pull = m > 5.2 ? ease(clamp((m - 5.2) / 0.4, 0, 1)) : 0; J.armL.rz = 1.3 * k * (1 - pull) + 0.2; J.armR.rz = -1.3 * k * (1 - pull) - 0.35; J.armL.rx = J.armR.rx = -0.5 * k; J.head.rx = -0.25 * k; J.low.y = S(t * 3) * 2; J.chest.s = 1 + pull * 0.08; }
  else if (s.act === 'stagger' || s.act === 'dying') { const a = s.act === 'dying' ? 1 : 1 - s.k * 0.6; J.low.rz = S(t * 27) * 0.05 * a; J.chest.rx = 0.4 * a; J.head.rx = 0.3 * a; J.armL.rz = 1; J.armR.rz = -1; J.armL.rx = S(t * 19) * 0.4; J.armR.rx = -S(t * 19) * 0.4;
    if (s.act === 'dying') { const k = s.k; J.low.y = -40 * k * k; J.chest.rx = 0.4 + 0.6 * k; J.low.s = 1 - 0.3 * k * k; J.head.rx = 0.6 * k; } }
  J.bladeA.rz = snip; J.bladeB.rz = -snip;
}

export function gardenerBody(A) {
  const M = models(); for (const k in M) A.definePart('gd.' + k, M[k]);
  return {
    rig: { slots, animate }, tilt: 0.12, goo: ['5c4c34', 'd8ff6c'], glow: 'c8ff6c', tell: 'eyes', glass: ['gd.eyesDim', 'gd.eyes', 'gd.eyesHot'], grafts: ['g0', 'g1', 'g2', 'g3'],
    parts: { roots: 'gd.roots', low: 'gd.robe', chest: 'gd.chest', head: 'gd.head', eyes: 'gd.eyes', antL: 'gd.antL', antR: 'gd.antR', armL: 'gd.arm', armR: 'gd.arm', handL: 'gd.hand', handR: 'gd.hand', bladeA: 'gd.bladeA', bladeB: 'gd.bladeB' },
    breaks: [[], [['antL', null, 'gd.antL']], [['antR', null, 'gd.antR'], ['roots', null, null]]],
    death: [[0.8, 'bladeA', 'gd.bladeA'], [1.2, 'bladeB', 'gd.bladeB'], [2, 'armL', 'gd.arm'], [2.7, 'eyes', null, 'gd.eyesDim'], [3.4, 'armR', 'gd.arm'], [4.1, 'head', 'gd.head']],
    gone: ['gd.graft', 'gd.graft', 'gd.hand', 'gd.antL', 'gd.antR'],
  };
}
