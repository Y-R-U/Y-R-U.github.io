import { Model } from '../model.js';

// DJ Flatline: a speaker stack in a ribcage. The heart monitor behind his ribs is his tell, and everything about him
// moves on the beat: the cones pump, the stack dips, the decks spin. s.e.bt / s.e.def.beat give the beat phase.
const S = Math.sin, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (k) => 1 - (1 - k) ** 3;
const Y = 16 / 9.6, Z = 16 / 12.8;
const mk = (fn, o = {}) => { const m = new Model({ full: true, core: '1c1824', ...o }); fn(m); return m; };
const CASE = { c: '1c1824', topC: '34303c' }, BONE = { c: 'e8e0d0', topC: 'fffaf0' }, PINK = { c: 'ff4fd8', e: 0.9 }, CYAN = { c: 'a8f8ff', e: 0.85 };

function models() {
  const foot = mk((m) => { m.box(-12, 0, -10, 24, 10, 20, { c: '2c2834', topC: '4c4858' }); for (const x of [-13, 10]) for (const z of [-11, 9]) m.box(x, 0, z, 3, 10, 2, { c: '9c9cb0', topC: 'd8d8e8' }); m.box(-12, 4, 10, 24, 1, 0.6, CYAN); });
  const sub = mk((m) => {
    m.box(-34, 0, -22, 68, 30, 44, CASE).box(-31, 2, 22, 62, 26, 0.6, '28242e');
    m.box(-35, 0, 21, 2, 30, 2, PINK).box(33, 0, 21, 2, 30, 2, CYAN).box(-34, 29, 21, 68, 2, 2, PINK).box(-34, 0, 21, 68, 2, 2, CYAN);
    m.box(-26, 22, 23, 16, 3, 0.6, { c: 'f4f0e8', e: 0.3 }).box(18, 24, 23, 8, 2, 0.6, { c: 'ff4fd8', e: 0.6 });
  });
  const cone = (big) => mk((m) => { const r = big ? 12 : 7; m.box(-r, -r, 0, r * 2, r * 2, 1, '3c3848').box(-r + 2, -r + 2, 1, r * 2 - 4, r * 2 - 4, 1, '4c4858').box(-r + 5, -r + 5, 2, r * 2 - 10, r * 2 - 10, 1, '24202c').box(-2.5, -2.5, 3, 5, 5, 1.5, big ? PINK : CYAN); });
  const mid = mk((m) => {
    m.box(-28, 0, -18, 56, 26, 36, CASE).box(-29, 0, 17, 2, 26, 2, CYAN).box(27, 0, 17, 2, 26, 2, PINK);
    m.box(-14, 3, 17.5, 28, 19, 1, { c: '0a1810' }).box(-15, 2, 17, 30, 21, 0.6, '34303c');
  });
  // the heart monitor; one bright copy for the beat, one flat for the end
  const screen = (mode) => mk((m) => {
    const g = mode === 2 ? { c: 'ff3040', e: 0.8 } : { c: '6cff8c', e: mode ? 1 : 0.55 };
    if (mode === 2) { m.box(-11, 0, 0, 22, 1, 0.6, g).box(-13, -7, -0.2, 26, 16, 0.3, { c: '200a10' }); return; }
    m.box(-11, 0, 0, 7, 1, 0.6, g).box(-4, 1, 0, 1, 3, 0.6, g).box(-3, -6, 0, 1, 10, 0.6, g).box(-2, 4, 0, 1, 6, 0.6, g).box(-1, -2, 0, 1, 6, 0.6, g).box(0, 0, 0, 11, 1, 0.6, g);
    m.box(-13, -7, -0.2, 26, 16, 0.3, { c: mode === 1 ? '2c8c4c' : '143020', e: mode === 1 ? 0.6 : 0.25 });
  });
  const ribs = mk((m) => {
    for (let i = 0; i < 5; i++) { const y = 2 + i * 5, w = 22 - Math.abs(i - 2) * 2; m.box(-32, y, -14, 4, 3, 34, BONE).box(28, y, -14, 4, 3, 34, BONE).box(-30, y, 18, w, 3, 4, BONE).box(30 - w, y, 18, w, 3, 4, BONE); }
    m.box(-3, 0, 19, 6, 27, 4, BONE).box(-4, 26, 18, 8, 3, 5, BONE);
  });
  const head = mk((m) => {
    m.box(-30, 0, -14, 60, 6, 28, { c: '2c2834', topC: '3c3848' }).box(-30, 5, 13, 60, 1, 1, PINK);
    for (let i = 0; i < 4; i++) m.box(-4 + i * 2.5, 6, 6, 1.4, 1, 1.4, { c: i & 1 ? 'a8f8ff' : 'ff4fd8', topC: i & 1 ? 'a8f8ff' : 'ff4fd8', e: 0.9 });
    m.box(-10, 6, -8, 20, 18, 16, BONE).box(-11, 13, -9, 22, 9, 18, BONE).box(-8, 5, 6, 16, 4, 3, { c: 'd8d0c0', topC: 'f0e8d8' });
    for (let i = 0; i < 5; i++) m.box(-7 + i * 3, 7, 8.8, 2, 2, 0.4, 'fffaf0');
    m.box(-7, 14, 8, 5, 4, 1, { c: 'ff4fd8', e: 1 }).box(2, 14, 8, 5, 4, 1, { c: 'ff4fd8', e: 1 }).box(-1, 11, 8, 2, 2, 1, '1c1824');
    m.box(-14, 10, -4, 4, 11, 9, { c: '34303c', topC: '4c4858' }).box(10, 10, -4, 4, 11, 9, { c: '34303c', topC: '4c4858' }).box(-12, 24, -2, 24, 3, 4, { c: '34303c', topC: '58546c' }).box(-14.5, 13, 0, 1, 5, 1, CYAN).box(13.5, 13, 0, 1, 5, 1, CYAN);
  });
  const vinyl = mk((m) => { m.box(-10, 0, -8, 20, 1.5, 16, { c: '14101c', topC: '1c1828' }).box(-8, 1.5, -6.4, 16, 0.3, 12.8, { c: '14101c', topC: '2c2838' }).box(-3, 1.8, -2.5, 6, 0.6, 5, { c: 'ff4fd8', topC: 'ff4fd8', e: 0.6 }).box(6, 1.8, -1, 3, 0.6, 1, { c: 'fffaf0', topC: 'fffaf0' }); });
  const arm = mk((m) => { m.box(-4, -30, -4, 8, 30, 8, { c: '3c3848', topC: '5c5870' }).box(-4.5, -30, 3.5, 1, 30, 1, { c: 'a8f8ff', e: 0.3 }); for (const y of [-10, -20]) m.box(-4, y, -4, 8, 2, 8, { c: '4c4858', topC: '6c6880' }); });
  const hand = mk((m) => { m.box(-5, -6, -5, 10, 6, 10, BONE); for (let i = 0; i < 4; i++) m.box(-5 + i * 2.7, -12, -1, 2, 7, 3, BONE); });
  return { foot, sub, cone: cone(true), coneS: cone(false), mid, screen: screen(0), screenHot: screen(1), screenFlat: screen(2), ribs, head, vinyl, arm, hand };
}

const slots = {
  legL: { at: [20, 0, 0] }, legR: { at: [-20, 0, 0] }, low: { at: [0, 10 * Y, 0] },
  coneL: { at: [-15, 15 * Y, 23 * Z], parent: 'low' }, coneR: { at: [15, 15 * Y, 23 * Z], parent: 'low' },
  mid: { at: [0, 30 * Y, 0], parent: 'low' }, screen: { at: [0, 12 * Y, 18.6 * Z], parent: 'mid' }, ribs: { at: [0, 0, 0], parent: 'mid' },
  tw0: { at: [-20, 18 * Y, 18 * Z], parent: 'mid' }, tw1: { at: [20, 18 * Y, 18 * Z], parent: 'mid' },
  head: { at: [0, 26 * Y, 0], parent: 'mid' }, vinylL: { at: [-19, 6 * Y, 0], parent: 'head' }, vinylR: { at: [19, 6 * Y, 0], parent: 'head' },
  armL: { at: [34, 22 * Y, 0], parent: 'mid' }, armR: { at: [-34, 22 * Y, 0], parent: 'mid' }, foreL: { at: [0, -30 * Y, 0], parent: 'armL' }, foreR: { at: [0, -30 * Y, 0], parent: 'armR' },
  handL: { at: [0, -30 * Y, 0], parent: 'foreL' }, handR: { at: [0, -30 * Y, 0], parent: 'foreR' },
};

function animate(J, s) {
  const t = s.time, m = s.mt, e = s.e || {}, L = e.def?.beat ? e.def.beat(e) : 0.5, ph = ((e.bt || t) % L) / L, hit = Math.max(0, 1 - ph * 3.2), go = clamp(s.speed / 2, 0, 1) * (s.move ? 0 : 1), bm = s.move ? m / (e.sc || L) : 0;
  J.root.y = -3 * hit; J.low.ry = S(t * 1.1) * 0.04; J.mid.rz = S(t * 2) * 0.02 - go * S(t * 5) * 0.03; J.head.rx = -0.08 + hit * 0.1; J.head.ry = clamp(s.look || 0, -1, 1) * 0.35;
  J.coneL.s = J.coneR.s = 1 + hit * 0.16; J.tw0.s = J.tw1.s = 1 + hit * 0.25; J.vinylL.ry = t * 3.4; J.vinylR.ry = -t * 3.4; J.legL.y = Math.max(0, S(t * 5)) * 4 * go; J.legR.y = Math.max(0, -S(t * 5)) * 4 * go;
  J.armL.rz = 0.35; J.armR.rz = -0.35; J.foreL.rx = J.foreR.rx = -0.5; J.armL.rx = J.armR.rx = -0.2 + hit * 0.15; J.handL.rx = J.handR.rx = -0.4;
  if (s.act === 'intro') { const k = s.t; J.armL.rz = J.armR.rz = 0; if (k > 0.9 && k < 1.4) J.root.y -= 14 * (1 - (k - 0.9) / 0.5); if (k > 1.6) { const q = clamp((k - 1.6) / 0.6, 0, 1); J.armL.rx = J.armR.rx = -2.7 * ease(q); J.armL.rz = 0.4; J.armR.rz = -0.4; J.foreL.rx = J.foreR.rx = -0.3; J.head.rx = -0.3 * q; } }
  else if (s.move === 'kicks' || s.move === 'kicks2') { const f = Math.floor(bm) & 1, L2 = f ? 'legL' : 'legR'; J[L2].y = 12 * (1 - hit); J[L2].z = 6 * (1 - hit); J.low.rz = (f ? -0.05 : 0.05) * (1 - hit); J.armL.rx = J.armR.rx = -1.2; J.foreL.rx = J.foreR.rx = -1.2 + hit * 0.6; }
  else if (s.move === 'sub') { J.coneL.s = J.coneR.s = 1 + hit * 0.45; J.low.s = 1 + hit * 0.04; J.armL.rz = 1 + hit * 0.4; J.armR.rz = -1 - hit * 0.4; J.root.y = -7 * hit; }
  else if (s.move === 'scratch') { const q = S(m * 18); J.armR.rx = -0.9; J.armR.rz = -0.1; J.foreR.rx = -1.6; J.vinylR.ry = q * 1.4; J.armL.rx = -2.6; J.armL.rz = 0.6; J.head.rx = 0.15 + hit * 0.15; J.mid.ry = q * 0.06; }
  else if (s.move === 'strobe') { J.armL.rx = J.armR.rx = -2.9; J.armL.rz = 0.2; J.armR.rz = -0.2; J.foreL.rx = J.foreR.rx = 0; J.head.ry = t * 6; }
  else if (s.move === 'drop') { const k = clamp(bm / 8, 0, 1), fell = bm >= 8; if (!fell) { J.root.y = 34 * ease(k) + S(t * 60) * 2 * k; J.armL.rx = J.armR.rx = -3 * k; J.armL.rz = 0.3; J.armR.rz = -0.3; J.coneL.s = J.coneR.s = 1 + k * 0.3 + hit * 0.1; J.head.rx = -0.4 * k; } else { const q = clamp((bm - 8) / 1.2, 0, 1); J.root.y = -10 * (1 - q); J.low.s = 1 + 0.08 * (1 - q); J.armL.rz = 1.4 * (1 - q) + 0.35; J.armR.rz = -1.4 * (1 - q) - 0.35; J.coneL.s = J.coneR.s = 1.5 - 0.5 * q; } }
  else if (s.move === 'lasers') { J.armL.rx = -2.8 + S(t * 8) * 0.3; J.armR.rx = -2.8 - S(t * 8) * 0.3; J.foreL.rx = J.foreR.rx = 0; J.head.ry = S(bm * 1.571) * 0.8; }
  else if (s.move === 'crowd') { J.armL.rz = 1.2 + hit * 0.3; J.armR.rz = -1.2 - hit * 0.3; J.foreL.rx = J.foreR.rx = -0.2; J.root.y = -6 * hit; }
  else if (s.act === 'stagger' || s.act === 'dying') { const a = s.act === 'dying' ? 1 : 1 - s.k * 0.6; J.mid.rz = S(t * 33) * 0.05 * a; J.head.rx = 0.4 * a; J.armL.rz = 1.3; J.armR.rz = -1.3; J.foreL.rx = J.foreR.rx = S(t * 20) * 0.6; J.vinylL.ry = J.vinylR.ry = 0; J.coneL.s = J.coneR.s = 1;
    if (s.act === 'dying') { const k = s.k; J.mid.rz = 0.32 * k * k; J.head.rz = 0.4 * k * k; J.mid.x = 10 * k * k; J.low.rz = -0.06 * k; J.root.y = -12 * k; } }
}

export function flatlineBody(A) {
  const M = models(); for (const k in M) A.definePart('fl.' + k, M[k]);
  return {
    rig: { slots, animate }, tilt: 0.12, goo: ['2c2834', 'ff4fd8'], glow: 'ff4fd8', tell: 'screen', glass: ['fl.screen', 'fl.screen', 'fl.screenHot'], beat: true,
    parts: { legL: 'fl.foot', legR: 'fl.foot', low: 'fl.sub', coneL: 'fl.cone', coneR: 'fl.cone', mid: 'fl.mid', screen: 'fl.screen', ribs: 'fl.ribs', tw0: 'fl.coneS', tw1: 'fl.coneS', head: 'fl.head', vinylL: 'fl.vinyl', vinylR: 'fl.vinyl', armL: 'fl.arm', armR: 'fl.arm', foreL: 'fl.arm', foreR: 'fl.arm', handL: 'fl.hand', handR: 'fl.hand' },
    breaks: [[], [['tw0', null, 'fl.coneS'], ['vinylL', null, 'fl.vinyl']], [['coneL', null, 'fl.cone'], ['tw1', null, 'fl.coneS'], ['foreR', null, 'fl.arm']]],
    death: [[0.4, 'screen', null, 'fl.screenFlat'], [1, 'coneR', 'fl.cone'], [1.6, 'vinylR', 'fl.vinyl'], [2.2, 'armL', 'fl.arm'], [2.9, 'ribs', 'fl.ribs'], [3.6, 'head', 'fl.head']],
    gone: ['fl.coneS', 'fl.vinyl', 'fl.hand', 'fl.coneS', 'fl.foot'],
  };
}
