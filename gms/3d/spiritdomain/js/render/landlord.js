import { Model, chew } from './model.js';

// The Landlord: a terraced house that walks. Built from the same wall tiles as the street, in screen pixels
// (16 px/m across, 9.6 up, 12.8 deep). Upper storeys and roof are hollow halves, so phases can bite them open.
const S = Math.sin, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (k) => 1 - (1 - k) ** 3;
const hash = (n) => { const v = Math.sin(n * 91.7) * 43758.5453; return v - Math.floor(v); };
const ST = { c: 'd8c4a0', topC: 'f4e6c4' }, STD = { c: 'a08a78', topC: 'd8c4a0' }, BR = { tile: 'w.brick', top: 'cap.brick' };
const mk = (fn, o = {}) => { const m = new Model({ full: true, core: '7a3c3c', ...o }); fn(m); return m; };
const Y = 16 / 9.6, Z = 16 / 12.8;      // px -> sixteenths of a metre, for joint positions

function models() {
  const low = mk((m) => {
    m.box(-48, 0, 17, 28, 32, 6, BR).box(20, 0, 17, 28, 32, 6, BR).box(-20, 29, 17, 40, 3, 6, BR).box(-48, 0, -23, 5, 32, 40, BR).box(43, 0, -23, 5, 32, 40, BR).box(-43, 0, -23, 86, 32, 4, BR);
    m.box(-43, 0, -19, 86, 1, 36, { tile: 'plank', top: 'plank' });
    // the gullet: a hall with red light at the far end
    m.box(-20, 1, -2, 40, 28, 2, { c: '2a0612' }).box(-12, 3, 0, 24, 22, 1, { c: '7c1018', e: 0.25 }).box(-8, 4, 1, 16, 17, 1, { c: 'd83020', e: 0.5 }).box(-4, 5, 2, 8, 11, 1, { c: 'ffb050', e: 0.85 });
    m.box(-21, 1, 0, 2, 28, 18, '3a1420').box(19, 1, 0, 2, 28, 18, '3a1420').box(-20, 27, 0, 40, 2, 17, '2a0c18');
    // door case, fanlight, teeth that used to be banisters
    m.box(-24, 0, 22, 5, 33, 4, ST).box(19, 0, 22, 5, 33, 4, ST).box(-27, 32, 21, 54, 4, 7, ST).box(-20, 36, 22, 40, 2, 4, STD);
    for (let i = 0; i < 8; i++) m.box(-18 + i * 5, 22 - (i % 3), 19, 3, 8 + (i % 3), 3, { c: 'f4ead0', topC: 'ffffff' }); for (let i = 0; i < 7; i++) m.box(-16 + i * 5, 0, 20, 3, 5 + (i * 2) % 4, 3, { c: 'e4d4b8', topC: 'fff8e8' });
    for (const x of [-42, 28]) { m.box(x, 8, 22, 14, 17, 2, { c: '20142c' }); m.box(x + 1, 9, 23, 12, 15, 1.2, { tile: 'glassB' }); m.box(x - 1, 6, 22, 16, 2, 4, ST); m.box(x - 1, 25, 22, 16, 2, 3, ST); m.box(x + 6, 9, 24, 2, 15, 0.8, 'd8c4a0'); }
    m.box(25, 12, 23, 1, 1, 1, '1c1230').box(-27, 14, 23, 2, 6, 1, { c: 'f0b848', e: 0.2 });
    m.box(-48, 0, 23, 24, 4, 1.5, STD).box(24, 0, 23, 24, 4, 1.5, STD); m.box(46, 0, 18, 3, 32, 3, { c: '4c4868', topC: '8c88b0' }).box(-49, 0, 18, 3, 32, 3, { c: '4c4868', topC: '8c88b0' });
  });
  const upper = (s) => mk((m) => {       // s = -1 left half, 1 right half. Eye window in the middle of it.
    const X = (x, w) => (s > 0 ? x : -x - w), B = (x, y, z, w, h, d, o) => m.box(X(x, w), y, z, w, h, d, o);
    B(0, 0, 17, 9, 32, 6, BR); B(35, 0, 17, 13, 32, 6, BR); B(9, 0, 17, 26, 6, 6, BR); B(9, 26, 17, 26, 6, 6, BR); B(43, 0, -23, 5, 32, 40, BR); B(0, 0, -23, 43, 32, 4, { tile: 'p.damask', top: 'cap.brick' }); B(0, 0, -19, 43, 1, 36, { tile: 'plank', top: 'plank' });
    B(0, 0, 23, 48, 3, 1.6, ST); B(0, 29, 23, 48, 3, 2.4, ST); B(7, 4, 22, 30, 3, 4, ST); B(7, 25, 22, 30, 3, 3, ST);
    B(9, 7, 19, 26, 18, 2, { c: 'ffd060', e: 0.72 }); B(9, 21, 20.5, 26, 4, 1, { c: 'ff9a38', e: 0.5 }); B(9, 7, 20.5, 3, 18, 1, 'd8c4a0'); B(32, 7, 20.5, 3, 18, 1, 'd8c4a0');
    B(12, 1, -14, 16, 6, 10, { c: 'b8344c', topC: 'e8dcc8' }); B(32, 1, -16, 8, 16, 6, { c: '885040', topC: 'b87850' });
    B(45, 0, 18, 4, 32, 3, { c: '4c4868', topC: '8c88b0' }); if (s > 0) { B(48, 12, 4, 1, 12, 14, { c: 'e4d4a4' }); }
  }, { core: '9a4a3c' });
  const roof = (s) => mk((m) => { const X = (x, w) => (s > 0 ? x : -x - w); for (let i = 0; i < 12; i++) m.box(X(0, 51 - (i >> 2)), i * 2, -27 + i * 2.15, 51 - (i >> 2), 2.4, 54 - i * 4.3, { tile: 'shB', top: 'shB' }); m.box(X(0, 49), 24, -2, 49, 2, 4, { c: 'b05a48', topC: 'e88a68' }); m.box(X(0, 52), -1, 25, 52, 2, 4, STD); }, { core: '5c4860' });
  const rafters = (s) => mk((m) => { const X = (x, w) => (s > 0 ? x : -x - w); for (const x of [4, 15, 26, 37, 46]) for (let i = 0; i < (x === 26 ? 5 : 9); i++) m.box(X(x, 2), i * 2, -25 + i * 2.4, 2, 2, 4, { c: '6c4034', topC: 'b06c48' }), m.box(X(x, 2), i * 2, 21 - i * 2.4, 2, 2, 4, { c: '8a5440', topC: 'd08c5c' }); m.box(X(0, 48), 8, -14, 48, 1, 2, { c: '8a5440', topC: 'd08c5c' }); });
  const chimney = mk((m) => { m.box(-8, 0, -6, 16, 24, 12, BR).box(-9, 20, -7, 18, 4, 14, STD).box(-6, 24, -3, 5, 8, 5, { c: 'b05a48', topC: '3a1420' }).box(1, 24, -3, 5, 6, 5, { c: 'cd7a58', topC: '3a1420' }); });
  const leaf = (s) => mk((m) => { const x = s < 0 ? 0 : -20; m.box(x, 0, 0, 20, 28, 2.5, { c: '1f6a58', topC: '58bf92' }).box(x + 3, 3, 2.5, 14, 9, 0.8, '2f9274').box(x + 3, 15, 2.5, 14, 10, 0.8, '2f9274').box(x + 5, 17, 3.3, 10, 6, 0.4, '1a4a48').box(s < 0 ? x + 16 : x + 2, 12, 3, 2, 3, 1.4, { c: 'f0b848', e: 0.15 }); if (s < 0) m.box(x + 5, 13, 3.2, 8, 2, 0.8, 'f0b848'); });
  const brow = mk((m) => m.box(-17, 0, 0, 34, 5, 4, { c: '885040', topC: 'c08058' }).box(-17, 0, 4, 34, 1, 0.5, '583440'));
  const pupil = mk((m) => m.box(-4, 0, 0, 8, 11, 1, '14081c').box(-2, 3, 1, 4, 5, 0.6, { c: 'ff3040', e: 0.9 }));
  const arm = mk((m) => { m.box(-4, -34, -4, 8, 36, 8, { c: '4c4868', topC: '8c88b0' }).box(-5, -8, -5, 10, 3, 10, { c: '7c78a0', topC: 'b8b4d0' }).box(-5, -24, -5, 10, 3, 10, { c: '7c78a0', topC: 'b8b4d0' }); m.box(-13, -56, -11, 26, 24, 22, BR).box(-14, -36, -12, 28, 4, 24, STD); for (let i = 0; i < 4; i++) m.box(-13 + i * 7, -57, 9, 5, 11, 5, ST); });
  const leg = mk((m) => m.box(-10, -14, -9, 20, 18, 18, BR).box(-13, -16, -11, 26, 6, 25, ST).box(-13, -12, 13, 26, 1, 1.5, STD));
  const carpet = mk((m) => { for (let i = 0; i < 6; i++) m.box(-8 + (i >> 2), -i * 2, 18 + i * 4, 16 - (i >> 1), 2, 5, { c: i & 1 ? 'a01c38' : 'b8344c', topC: i & 1 ? 'c83850' : 'e45860' }); m.box(-9, -11, 38, 1, 2, 4, 'f0b848'); });
  return { low, upL: upper(-1), upR: upper(1), upLx: chew(upper(-1), 1, 5, 1.05), upRx: chew(upper(1), 2, 9, 1.15), roofL: roof(-1), roofR: roof(1), rafL: rafters(-1), rafR: rafters(1), chimney, leafL: leaf(-1), leafR: leaf(1), brow, pupil, arm, leg, carpet };
}
const F = {
  sofa: mk((m) => m.box(-16, 0, -6, 32, 7, 13, { c: '2f7078', topC: '58b4a8' }).box(-16, 7, -6, 32, 9, 4, { c: '1f4858', topC: '3f9494' }).box(-19, 0, -6, 5, 12, 14, { c: '2f7078', topC: '62c4b8' }).box(14, 0, -6, 5, 12, 14, { c: '1f4858', topC: '62c4b8' }).box(-12, 7, -1, 11, 2, 7, 'f4a0b4').box(1, 7, -1, 11, 2, 7, 'ffc8cc')),
  tub: mk((m) => m.box(-15, 3, -8, 30, 10, 16, { c: 'd8dce8', topC: '6c94a8' }).box(-17, 12, -10, 34, 2, 3, { c: 'f4f6fa', topC: 'ffffff' }).box(-17, 12, 7, 34, 2, 3, { c: 'f4f6fa', topC: 'ffffff' }).box(-17, 12, -8, 3, 2, 16, 'ffffff').box(14, 12, -8, 3, 2, 16, 'ffffff').box(-13, 0, 4, 3, 4, 3, 'f0b848').box(10, 0, 4, 3, 4, 3, 'f0b848').box(10, 14, -2, 2, 5, 2, 'f0b848')),
  drawers: mk((m) => { m.box(-11, 0, -6, 22, 25, 12, { c: '885040', topC: 'c88c5c' }); for (let i = 0; i < 4; i++) m.box(-9, 2 + i * 6, 6, 18, 5, 1, { c: 'a8683c', topC: 'd89860' }).box(-5, 4 + i * 6, 7, 2, 1, 1, 'f0b848').box(3, 4 + i * 6, 7, 2, 1, 1, 'f0b848'); }),
  telly: mk((m) => m.box(-10, 0, -6, 20, 16, 12, { c: '3c3858', topC: '6c6890' }).box(-8, 3, 6, 13, 11, 0.8, { c: '9cf4ff', e: 0.7 }).box(6, 8, 6, 3, 2, 1, 'f0b848').box(-5, 16, -1, 1, 9, 1, '8c88b0').box(4, 16, -1, 1, 7, 1, '8c88b0')),
  bricks: mk((m) => m.box(-9, 0, -6, 18, 13, 12, BR).box(-12, 0, -3, 5, 7, 8, BR).box(5, 11, -4, 7, 5, 7, BR)),
};
export const FURNITURE = Object.keys(F);

const slots = {
  legL: { at: [24, 26, -2] }, legR: { at: [-24, 26, -2] }, low: { at: [0, 24, 0] }, carpet: { at: [0, 3 * Y, 0], parent: 'low' }, leafL: { at: [-19.5, Y, 24 * Z], parent: 'low' }, leafR: { at: [19.5, Y, 24 * Z], parent: 'low' },
  upL: { at: [0, 32 * Y, 0], parent: 'low' }, upR: { at: [0, 32 * Y, 0], parent: 'low' }, pupL: { at: [-22, 10 * Y, 22 * Z], parent: 'upL' }, pupR: { at: [22, 10 * Y, 22 * Z], parent: 'upR' }, browL: { at: [-22, 26 * Y, 23 * Z], parent: 'upL' }, browR: { at: [22, 26 * Y, 23 * Z], parent: 'upR' },
  roofL: { at: [0, 32 * Y, 0], parent: 'upL' }, roofR: { at: [0, 32 * Y, 0], parent: 'upR' }, chimL: { at: [-34, 8 * Y, -6], parent: 'roofL' }, chimR: { at: [32, 8 * Y, -6], parent: 'roofR' },
  armL: { at: [60, 34 * Y, 4], parent: 'low' }, armR: { at: [-60, 34 * Y, 4], parent: 'low' },
};
function animate(J, s) {
  const t = s.time * 3.4, go = clamp(s.speed / 2, 0, 1) * (s.move ? 0 : 1), m = s.mt, j = Math.floor(s.time * 11); let open = 0.15 + 0.12 * S(s.time * 2), lid = 0, jaw = 0;
  J.low.rz = S(t) * 0.05 * go; J.low.y = Math.abs(S(t)) * 4 * go + S(s.time * 1.9) * 0.8; J.legL.y = Math.max(0, S(t)) * 11 * go; J.legR.y = Math.max(0, -S(t)) * 11 * go; J.legL.z = -S(t + 1.57) * 7 * go; J.legR.z = S(t + 1.57) * 7 * go;
  J.armL.rx = -S(t - 0.9) * 0.4 * go - 0.15; J.armR.rx = S(t - 0.9) * 0.4 * go - 0.15; J.armL.rz = 0.16; J.armR.rz = -0.16; J.upL.rz = J.upR.rz = S(t - 0.5) * 0.02 * go; J.roofL.y = J.roofR.y = Math.max(0, S(t * 2 - 0.6)) * 1.6 * go;
  if (hash(Math.floor(s.time * 3)) > 0.9) { J.upL.x = -2; J.upR.x = 2; }
  if (s.act === 'intro') {
    const k = s.t; if (k < 0.9) { J.armL.rz = 1.2; J.armR.rz = -1.2; lid = 1; open = 0; } else { const q = clamp((k - 0.9) / 0.4, 0, 1); J.root.y -= 9 * (1 - ease(q)); lid = k < 1.8 ? 1 : 0; open = k > 2.3 ? 1 : 0; if (k > 2.3 && k < 3.3) { J.low.rx = -0.14; J.armL.rx = J.armR.rx = -1.9; J.armL.rz = 0.7; J.armR.rz = -0.7; J.root.x = (hash(Math.floor(k * 30)) - 0.5) * 2.5; } }
  } else if (s.move === 'stomp' || s.move === 'stomp2') {
    const q = s.move === 'stomp' ? m : m % 1.05, hit = s.move === 'stomp' ? 1.05 : 0.95, up = q < hit ? ease(clamp(q / (hit * 0.8), 0, 1)) : 1 - clamp((q - hit) / 0.1, 0, 1), L = s.foot ? 'legL' : 'legR', d = s.foot ? 1 : -1; J[L].y = 26 * up; J[L].z = 12 * up; J.low.rz = -0.13 * d * up; J.low.x = -5 * d * up; J.armL.rz = 0.16 + 0.6 * up; J.armR.rz = -0.16 - 0.6 * up; open = 0.5 * up; if (q > hit) J.low.y = -5 * (1 - clamp((q - hit) / 0.35, 0, 1));
  } else if (s.move === 'furniture' || s.move === 'furniture2') {
    const n = s.move === 'furniture' ? 0.4 : 0.3, q = ((m - 0.05) % n) / n, i = Math.floor((m - 0.05) / n) & 1, on = m < (s.move === 'furniture' ? 1.75 : 2.3); if (on) { J[i ? 'armL' : 'armR'].rx = -2.6 + 2.2 * ease(q); J[i ? 'armR' : 'armL'].rx = -2.2 * q; J.low.rx = -0.08 + 0.12 * q; } open = 0.35;
  } else if (s.move === 'evict') {
    const k = m < 0.7 ? ease(m / 0.7) : 1 - clamp((m - 0.7) / 0.4, 0, 1); J.low.rx = m < 0.7 ? -0.2 * k : 0.16 * k; J.low.s = 1 + (m < 0.7 ? 0.03 * S(s.time * 40) : 0); J.armL.rz = 0.16 + k; J.armR.rz = -0.16 - k; J.roofL.y = J.roofR.y = 5 * k;
  } else if (s.move === 'door') {
    if (m < 1.75) { const k = ease(clamp(m / 0.35, 0, 1)); open = 1.15 * k; jaw = k; J.low.rx = 0.1 * k + 0.02 * S(s.time * 30); J.low.y = -4 * k; J.armL.rz = 0.8 * k; J.armR.rz = -0.8 * k; J.armL.rx = J.armR.rx = 0.5 * k; } else if (m < 1.95) { open = 0; J.low.rx = 0.24; } else { open = 0.4; J.low.rx = 0.17 + 0.03 * S(s.time * 4); J.low.y = -7; J.armL.rx = J.armR.rx = 0.25; lid = 0.6; J.low.rz = 0.05 * S(s.time * 3); J.legL.x = 4; J.legR.x = -4; }
  } else if (s.move === 'charge') {
    const c = m < 1; J.low.rx = c ? -0.2 * ease(m) : m < 1.7 ? 0.3 : 0.1; J.armL.rx = J.armR.rx = c ? -0.8 * ease(m) : 1.1; J.root.x = c ? (hash(Math.floor(s.time * 26)) - 0.5) * 4 * m : 0; if (m > 0.4 && m < 1.7) { J.legL.z = S(s.time * 26) * 12; J.legR.z = -S(s.time * 26) * 12; J.legL.y = Math.max(0, S(s.time * 26)) * 8; J.legR.y = Math.max(0, -S(s.time * 26)) * 8; } open = 0.7;
  } else if (s.move === 'chimney') {
    const p = S(m * 14.3); J.low.y = -3 + p * 3; J.upL.y = J.upR.y = Math.max(0, p) * 4; J.chimL.s = J.chimR.s = 1 + Math.max(0, p) * 0.22; J.chimL.y = J.chimR.y = Math.max(0, p) * 4; J.low.rx = -0.12; open = 0.2;
  } else if (s.act === 'stagger' || s.act === 'dying') {
    const a = s.act === 'dying' ? 1 + s.k * 1.5 : 1 - s.k * 0.6; J.low.rz = S(s.time * 31) * 0.05 * a; J.low.x = S(s.time * 47) * 2 * a; J.low.rx = -0.14 * a; J.armL.rz = 1.2; J.armR.rz = -1.2; J.armL.rx = S(s.time * 22) * 0.4; J.armR.rx = -S(s.time * 22) * 0.4; open = 0.9; if (s.act === 'dying') { J.low.y = -22 * s.k * s.k; J.legL.x = 8 * s.k; J.legR.x = -8 * s.k; lid = hash(j) > 0.5 ? 1 : 0; J.upL.rz = 0.25 * s.k * s.k; J.upR.rz = -0.2 * s.k * s.k; }
  }
  J.leafL.ry = -2.1 * Math.min(1, open); J.leafR.ry = 2.1 * Math.min(1, open); J.carpet.s = 0.35 + 0.65 * Math.min(1, open) + 0.5 * jaw; J.carpet.z = -14 * (1 - Math.min(1, open)) ;
  const anger = s.phase >= 2 ? 0.42 : s.phase ? 0.32 : 0.2; J.browL.rz = -anger; J.browR.rz = anger; J.browL.y = J.browR.y = -4 - lid * 11; J.pupL.s = J.pupR.s = lid > 0.9 ? 0.01 : 1; const lx = clamp(s.look || 0, -1, 1) * 6; J.pupL.x = J.pupR.x = lx; J.pupL.y = J.pupR.y = (hash(j) > 0.93 ? 2 : 0) - lid * 2;
}

export function landlordBody(A) {
  const M = models(); for (const k in M) A.definePart('ll.' + k, M[k]); for (const k in F) A.definePart('fu.' + k, F[k]);
  return {
    rig: { slots, animate }, tilt: 0.1, scale: 1,
    parts: { legL: 'll.leg', legR: 'll.leg', low: 'll.low', carpet: 'll.carpet', leafL: 'll.leafL', leafR: 'll.leafR', upL: 'll.upL', upR: 'll.upR', pupL: 'll.pupil', pupR: 'll.pupil', browL: 'll.brow', browR: 'll.brow', roofL: 'll.roofL', roofR: 'll.roofR', chimL: 'll.chimney', chimR: 'll.chimney', armL: 'll.arm', armR: 'll.arm' },
    // what breaks off when a phase begins: [slot, replacement part | null, part to fling]
    breaks: [[], [['roofL', 'll.rafL', 'll.roofL'], ['chimL', null, 'll.chimney'], ['upL', 'll.upLx', null]], [['roofR', 'll.rafR', 'll.roofR'], ['chimR', null, 'll.chimney'], ['upR', 'll.upRx', null], ['leafL', null, 'll.leafL']]],
    death: [[1.1, 'armL'], [1.7, 'browL'], [1.9, 'armR'], [2.5, 'leafR'], [2.9, 'roofL'], [3.2, 'roofR'], [3.7, 'upL'], [4.0, 'upR']],
  };
}
