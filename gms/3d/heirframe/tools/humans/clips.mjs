// HEIRFRAME human clips: procedural / hand-keyed, CC0. Run from anywhere:
//   node tools/humans/clips.mjs            -> assets/humans/clips.json
// Each pose is { bone: [x, y, z] degrees } in the character frame at the neutral stance (arms down):
// x = pitch (+ bends the bone forward/down: spine forward, knee flex; arms/thighs - = raise forward),
// y = twist, z = roll (+ abducts a limb). Values are anatomical: _r bones are mirrored at encode time.
// The page composes them FK-style: local = neutral.q * Wn^-1 * Q * Wn (Wn = neutral world orientation).
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import * as THREE from '../../../../lib/three/0.180.0/three.module.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(HERE, '..', '..', 'assets', 'humans', 'clips.json');
const FPS = 30, TOL = 0.35 * Math.PI / 180;
const TAU = Math.PI * 2;
const BONES = ['pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'head',
  ...['clavicle', 'upperarm', 'lowerarm', 'hand', 'thumb_01', 'thumb_02', 'index_01', 'middle_01', 'ring_01', 'pinky_01',
    'thigh', 'calf', 'foot', 'ball'].flatMap(b => [b + '_l', b + '_r'])];

const sn = x => Math.sin(x), cs = x => Math.cos(x);
const clamp01 = x => Math.max(0, Math.min(1, x));
const smooth = x => { x = clamp01(x); return x * x * x * (x * (x * 6 - 15) + 10); };
const pos = x => Math.max(0, x);

// ---------- pose helpers ----------
function add(p, b, v) { const o = p[b] || (p[b] = [0, 0, 0]); o[0] += v[0] || 0; o[1] += v[1] || 0; o[2] += v[2] || 0; return p; }
function sym(p, b, v, vr = v) { add(p, b + '_l', v); add(p, b + '_r', vr); return p; }
function merge(...ps) { const o = {}; for (const p of ps) for (const b in p) add(o, b, p[b]); return o; }
function scale(p, k) { const o = {}; for (const b in p) o[b] = p[b].map(v => v * k); return o; }
// keep the feet where they were when the pelvis turns/tilts/rolls
function counterLegs(p, [x, y, z]) { add(p, 'thigh_l', [-x, -y, -z]); add(p, 'thigh_r', [-x, y, z]); return p; }
function hands(p, curl = 12, side = 'lr', thumb = curl * 0.6) {
  for (const s of side) {
    for (const f of ['index_01', 'middle_01', 'ring_01', 'pinky_01']) add(p, f + '_' + s, [0, 0, -curl * (f === 'index_01' ? 0.8 : f === 'pinky_01' ? 1.15 : 1)]);
    add(p, 'thumb_01_' + s, [0, 0, -thumb * 0.4]);
    add(p, 'thumb_02_' + s, [0, 0, -thumb]);
  }
  return p;
}
function relaxed(p = {}) {
  sym(p, 'lowerarm', [-10, 0, 0]);
  sym(p, 'upperarm', [0, 0, 3]);
  return hands(p, 14);
}
// pose-to-pose: frames [[t, pose], ...] -> pose at t (smootherstep between keys, per-axis lerp)
function seq(frames, t) {
  let i = 0;
  while (i < frames.length - 2 && t > frames[i + 1][0]) i++;
  const [t0, a] = frames[i], [t1, b] = frames[Math.min(i + 1, frames.length - 1)];
  const k = t1 > t0 ? smooth((t - t0) / (t1 - t0)) : 0;
  const o = {};
  for (const n of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const va = a[n] || [0, 0, 0], vb = b[n] || [0, 0, 0];
    o[n] = va.map((v, j) => v + (vb[j] - v) * k);
  }
  return o;
}
function breathe(p, t, amp = 1, rate = 0.25) {
  const br = sn(TAU * rate * t) * amp;
  add(p, 'spine_02', [-0.8 * br, 0, 0]); add(p, 'spine_03', [-1.2 * br, 0, 0]);
  add(p, 'neck_01', [0.8 * br, 0, 0]); add(p, 'head', [0.6 * br, 0, 0]);
  sym(p, 'clavicle', [0, 0, 0.8 * br]);
  return p;
}

// ---------- locomotion ----------
function gait(t, dur, o) {
  const P = {};
  for (const [s, ph] of [['l', 0], ['r', Math.PI]]) {
    const f = TAU * t / dur + ph;
    const hip = o.hip * sn(f) + o.hip0;
    const sw = Math.pow(pos(cs(f + o.kneeLag)), 1.5);
    const stance = pos(sn(f - Math.PI / 2 - 0.2));
    add(P, 'thigh_' + s, [-hip, 0, 0]);
    add(P, 'calf_' + s, [o.knee0 + o.knee * sw + o.load * stance, 0, 0]);
    add(P, 'foot_' + s, [-o.ankle * sn(f) + o.ankle0 - o.knee * sw * 0.35, 0, 0]);
    add(P, 'ball_' + s, [-o.toe * pos(-sn(f)), 0, 0]);
    add(P, 'upperarm_' + s, [o.arm * sn(f) + o.arm0, 0, o.armOut]);
    add(P, 'lowerarm_' + s, [-(o.elbow0 + o.elbow * (1 - sn(f)) / 2), 0, 0]);
  }
  const f = TAU * t / dur;
  const pel = [o.lean * 0.3, -o.twist * sn(f), o.roll * sn(2 * f)];
  add(P, 'pelvis', pel);
  counterLegs(P, [pel[0], 0, pel[2] * 0.6]);
  add(P, 'spine_01', [o.lean * 0.3, o.twist * 0.4 * sn(f), -o.roll * 0.5 * sn(2 * f)]);
  add(P, 'spine_02', [o.lean * 0.3, o.twist * 0.5 * sn(f), 0]);
  add(P, 'spine_03', [o.lean * 0.2 + o.bob * cs(2 * f), o.twist * 0.4 * sn(f), 0]);
  add(P, 'neck_01', [-o.lean * 0.4, 0, 0]);
  add(P, 'head', [-o.lean * 0.3 - o.bob * cs(2 * f), -o.twist * 0.3 * sn(f), 0]);
  hands(P, o.fist);
  return P;
}
const WALK = { hip: 21, hip0: 2, knee: 50, knee0: 6, kneeLag: 0.35, load: 10, ankle: 11, ankle0: 3, toe: 18, arm: 16, arm0: 3,
  armOut: 4, elbow0: 12, elbow: 14, twist: 5, roll: 2.5, lean: 4, bob: 1.2, fist: 18 };
const RUN = { hip: 36, hip0: 12, knee: 88, knee0: 18, kneeLag: 0.15, load: 22, ankle: 16, ankle0: 4, toe: 25, arm: 36, arm0: -4,
  armOut: 9, elbow0: 78, elbow: 14, twist: 8, roll: 3, lean: 22, bob: 2.5, fist: 65 };

// flight phase: the grounding pins the lowest foot to the floor, so the airborne part of each step is an extra
// root lift (metres at a ~0.92 m hip height; the page scales it by leg length). Mid-stance is at u = 0.064.
function runLift(t, dur, H = 0.055, stance = 0.55) {
  const u = ((2 * t / dur) % 1 + 1 - 0.064 + stance / 2) % 1;
  return u < stance ? 0 : H * Math.pow(sn(Math.PI * (u - stance) / (1 - stance)), 1.3);
}

// ---------- gestures ----------
function idle(t) {
  const w = TAU * t / 8;
  const P = relaxed();
  const pel = [0, 2.2 * sn(w), 1.6 * sn(w)];
  add(P, 'pelvis', pel);
  counterLegs(P, pel);
  add(P, 'spine_01', [0, -1 * sn(w), -1.2 * sn(w)]);
  add(P, 'spine_03', [0, 0, -0.6 * sn(w)]);
  add(P, 'neck_01', [0, 3 * sn(w * 3 + 1), 0]);
  add(P, 'head', [1.5 * sn(w * 2), 4 * sn(w * 2 + 1.3), 1.2 * sn(w)]);
  sym(P, 'upperarm', [1.5 * sn(w * 2), 0, 0.8 * sn(w * 4)]);
  sym(P, 'calf', [2 + 1.5 * sn(w), 0, 0], [2 - 1.5 * sn(w), 0, 0]);
  return breathe(P, t, 1, 0.25);
}
function wave(t) {
  const P = relaxed();
  add(P, 'upperarm_r', [-12, 86 + 16 * sn(TAU * t * 1.5), 84]);
  add(P, 'lowerarm_r', [-66, 0, 0]);
  add(P, 'hand_r', [0, 0, 8 * sn(TAU * t * 1.5 - 0.6)]);
  hands(P, -4, 'r', -6);
  add(P, 'spine_02', [0, 3, 2]); add(P, 'spine_03', [-2, 3, 2]);
  add(P, 'head', [-3, 6, -5 + 2 * sn(TAU * t * 0.5)]);
  add(P, 'clavicle_r', [0, 0, 10]);
  return breathe(P, t, 0.8, 0.5);
}
function handsUp(t) {
  const P = {};
  const b = sn(TAU * t);
  sym(P, 'upperarm', [-14, 0, 158 + 6 * b], [-14, 0, 158 - 6 * b]);
  sym(P, 'lowerarm', [-14, 0, 0]);
  sym(P, 'clavicle', [0, 0, 18]);
  hands(P, -6, 'lr', -8);
  add(P, 'spine_02', [-3, 0, 0]); add(P, 'spine_03', [-4, 0, 1.5 * b]);
  add(P, 'head', [-8, 0, 0]);
  return breathe(P, t, 1.2, 0.5);
}
// talk: forearms forward, beats on irregular rhythm
const beat = (t, s) => 0.6 * sn(TAU * t * 1.3 + s) + 0.4 * sn(TAU * t * 2.1 + 2 * s) + 0.25 * sn(TAU * t * 0.7 + 3 * s);
function talkBase(P, side, t, s, lift = 1) {
  const b = beat(t, s);
  add(P, 'upperarm_' + side, [-14 - 8 * b * lift, 0, 14 + 4 * b]);
  add(P, 'lowerarm_' + side, [-58 - 12 * b * lift, 55 + 12 * beat(t, s + 2), 0]);
  add(P, 'hand_' + side, [-10 * beat(t, s + 1), 0, 6]);
  hands(P, 14 + 10 * beat(t, s + 4), side);
}
function talk1(t) {
  const P = {};
  talkBase(P, 'l', t, 0.2); talkBase(P, 'r', t, 2.7);
  add(P, 'spine_03', [2, 4 * sn(TAU * t / 5), 0]);
  add(P, 'head', [3 * beat(t, 5), 6 * sn(TAU * t / 5 + 1), 2 * beat(t, 6)]);
  return breathe(P, t, 1.2, 0.4);
}
function talk2(t) {
  const P = relaxed();
  talkBase(P, 'r', t, 1.1, 1.4);
  hands(P, 50, 'r', 30);
  for (const f of ['index_01_r']) add(P, f, [0, 0, 48]);
  add(P, 'spine_02', [0, -5, 0]); add(P, 'spine_03', [2, -4, 0]);
  add(P, 'head', [2 * beat(t, 3), -4 + 5 * sn(TAU * t / 5), 0]);
  return breathe(P, t, 1.2, 0.4);
}
function talk3(t) {
  // open-armed explaining with a shrug every 5 s
  const P = {};
  const sh = smooth((t % 5) / 0.5) * (1 - smooth(((t % 5) - 1.2) / 0.6));
  for (const [s, ph] of [['l', 0], ['r', 1.7]]) {
    const b = beat(t, ph);
    add(P, 'upperarm_' + s, [-8 - 5 * b, 0, 16 + 8 * sh + 4 * b]);
    add(P, 'lowerarm_' + s, [-52 - 8 * b - 12 * sh, 80 + 10 * sh, 0]);
    add(P, 'hand_' + s, [-20 * sh, 0, 12]);
    hands(P, 8 - 10 * sh, s);
    add(P, 'clavicle_' + s, [0, 0, 10 * sh]);
  }
  add(P, 'head', [-4 * sh + 2 * beat(t, 4), 0, 7 * sh]);
  add(P, 'spine_03', [-2 * sh, 0, 0]);
  return breathe(P, t, 1.2, 0.4);
}

// ---------- sit ----------
const STAND = () => relaxed();
const SEAT = () => {
  const P = relaxed();
  add(P, 'pelvis', [-6, 0, 0]);
  counterLegs(P, [-6, 0, 0]);
  sym(P, 'thigh', [-86, 0, 4]);
  sym(P, 'calf', [84, 0, 0]);
  sym(P, 'foot', [2, 0, 0]);
  add(P, 'spine_01', [8, 0, 0]); add(P, 'spine_02', [4, 0, 0]); add(P, 'spine_03', [2, 0, 0]);
  sym(P, 'upperarm', [-22, 0, 6]);
  sym(P, 'lowerarm', [-48, 30, 0]);
  sym(P, 'hand', [10, 0, 0]);
  return P;
};
const CROUCH = () => {
  const P = relaxed();
  add(P, 'pelvis', [18, 0, 0]);
  counterLegs(P, [18, 0, 0]);
  sym(P, 'thigh', [-62, 0, 4]);
  sym(P, 'calf', [70, 0, 0]);
  sym(P, 'foot', [-10, 0, 0]);
  add(P, 'spine_01', [12, 0, 0]); add(P, 'spine_02', [8, 0, 0]);
  add(P, 'head', [-14, 0, 0]);
  sym(P, 'upperarm', [-30, 0, 8]);
  sym(P, 'lowerarm', [-30, 0, 0]);
  return P;
};
const sitDown = t => seq([[0, STAND()], [0.7, CROUCH()], [1.7, SEAT()]], t);
const standUp = t => seq([[0, SEAT()], [0.8, CROUCH()], [1.7, STAND()]], t);
function sitIdle(t) {
  const P = SEAT();
  const w = TAU * t / 8;
  add(P, 'head', [2 * sn(w * 2), 7 * sn(w + 0.5), 0]);
  add(P, 'spine_03', [0, 2 * sn(w), 0]);
  sym(P, 'foot', [3 * sn(w * 2), 0, 0], [-2 * sn(w * 2), 0, 0]);
  return breathe(P, t, 1, 0.25);
}

// ---------- lie ----------
const SQUAT = () => {
  const P = relaxed();
  add(P, 'pelvis', [30, 0, 0]);
  counterLegs(P, [30, 0, 0]);
  sym(P, 'thigh', [-100, 0, 10]);
  sym(P, 'calf', [125, 0, 0]);
  sym(P, 'foot', [-20, 0, 0]);
  add(P, 'spine_01', [10, 0, 0]); add(P, 'spine_02', [10, 0, 0]);
  add(P, 'head', [-25, 0, 0]);
  sym(P, 'upperarm', [-45, 0, 10]);
  sym(P, 'lowerarm', [-25, 0, 0]);
  return P;
};
const FLOORSIT = () => {
  const P = relaxed();
  add(P, 'pelvis', [-28, 0, 0]);
  sym(P, 'thigh', [-58, 0, 6]);
  sym(P, 'calf', [70, 0, 0]);
  sym(P, 'foot', [10, 0, 0]);
  add(P, 'spine_01', [6, 0, 0]); add(P, 'spine_02', [6, 0, 0]);
  add(P, 'head', [6, 0, 0]);
  sym(P, 'upperarm', [40, 0, 14]);
  sym(P, 'lowerarm', [-8, 0, 0]);
  sym(P, 'hand', [-50, 0, 0]);
  hands(P, -5);
  return P;
};
const LIE = () => {
  const P = relaxed();
  add(P, 'pelvis', [-90, 0, 0]);
  sym(P, 'thigh', [-2, 0, 4]);
  sym(P, 'calf', [4, 0, 0]);
  sym(P, 'foot', [25, 0, 0]);
  add(P, 'spine_02', [-3, 0, 0]);
  add(P, 'neck_01', [10, 0, 0]); add(P, 'head', [6, 0, 0]);
  sym(P, 'upperarm', [0, 0, 3]);
  sym(P, 'lowerarm', [12, 0, 0]);
  sym(P, 'hand', [8, 0, 0]);
  return P;
};
const lieDown = t => seq([[0, STAND()], [1.0, SQUAT()], [2.0, FLOORSIT()], [3.2, LIE()]], t);
const getUp = t => seq([[0, LIE()], [1.2, FLOORSIT()], [2.2, SQUAT()], [3.2, STAND()]], t);
function lieIdle(t) {
  const P = LIE();
  const w = TAU * t / 8;
  add(P, 'head', [0, 10 * sn(w + 0.3), 0]);
  sym(P, 'foot', [4 * sn(w * 2), 0, 0], [4 * sn(w * 2 + 1), 0, 0]);
  return breathe(P, t, 1.6, 0.22);
}

// ---------- dance (120 bpm, beat 0.5 s) ----------
const bounce = t => (1 - cs(TAU * t / 0.5)) / 2;
function softKnees(P, b, k = 1) {
  sym(P, 'thigh', [-(8 + 12 * b) * k, 0, 0]);
  sym(P, 'calf', [(14 + 24 * b) * k, 0, 0]);
  sym(P, 'foot', [-(6 + 12 * b) * k, 0, 0]);
  add(P, 'pelvis', [6 * b * k, 0, 0]);
  counterLegs(P, [6 * b * k, 0, 0]);
  add(P, 'spine_01', [-4 * b * k, 0, 0]);
}
function dance1(t) { // bounce + elbow pumps
  const P = {}, b = bounce(t), s = sn(TAU * t / 1);
  softKnees(P, b);
  const pel = [0, 6 * s, 5 * s];
  add(P, 'pelvis', pel); counterLegs(P, pel);
  add(P, 'spine_02', [0, -5 * s, -3 * s]); add(P, 'spine_03', [0, -4 * s, -2 * s]);
  for (const [sd, ph] of [['l', 0], ['r', Math.PI]]) {
    const a = sn(TAU * t / 1 + ph);
    add(P, 'upperarm_' + sd, [-8 - 16 * a, 0, 26]);
    add(P, 'lowerarm_' + sd, [-82 + 14 * a, 30, 0]);
    hands(P, 70, sd, 40);
  }
  add(P, 'head', [7 * b - 3, 8 * s, 0]);
  return P;
}
function dance2(t) { // disco point: right arm up-diagonal / down-across, left hand on hip
  const P = {}, b = bounce(t), ph = (t % 2) / 2;
  softKnees(P, b, 0.8);
  const up = smooth(ph / 0.15) * (1 - smooth((ph - 0.5) / 0.15));
  add(P, 'upperarm_r', [-30 + 0 * up, 0, -15 + 160 * up]);
  add(P, 'lowerarm_r', [-30 * (1 - up) - 4, 0, 0]);
  hands(P, 70, 'r', 40); add(P, 'index_01_r', [0, 0, 56]);
  add(P, 'upperarm_l', [-6, 0, 38]); add(P, 'lowerarm_l', [-105, 70, 0]); add(P, 'hand_l', [30, 0, 0]);
  hands(P, 30, 'l');
  const pel = [0, 0, 8 * sn(TAU * t / 1)];
  add(P, 'pelvis', pel); counterLegs(P, pel);
  add(P, 'spine_02', [0, 6 * up - 3, -4 * sn(TAU * t / 1)]);
  add(P, 'head', [-8 * up + 3 * b, 10 * up - 5, 0]);
  sym(P, 'calf', [10 * pos(sn(TAU * t / 1)), 0, 0], [10 * pos(-sn(TAU * t / 1)), 0, 0]);
  return P;
}
function dance3(t) { // arms-up sway, hip figure-8
  const P = {}, b = bounce(t), s = sn(TAU * t / 2), c = sn(TAU * t / 1);
  softKnees(P, b, 0.7);
  const pel = [0, 10 * c, 9 * s];
  add(P, 'pelvis', pel); counterLegs(P, pel);
  add(P, 'spine_01', [0, -6 * c, -8 * s]); add(P, 'spine_02', [0, -4 * c, -6 * s]);
  add(P, 'spine_03', [-3, 0, -3 * s]);
  sym(P, 'upperarm', [-10, 0, 140 + 22 * s], [-10, 0, 140 - 22 * s]);
  sym(P, 'lowerarm', [-35 - 15 * c, 0, 0], [-35 + 15 * c, 0, 0]);
  sym(P, 'hand', [0, 0, 15 * s], [0, 0, -15 * s]);
  hands(P, 10);
  add(P, 'head', [-6, 0, 8 * s]);
  return P;
}
function dance4(t) { // shuffle: alternate heel taps, arms swing across
  const P = {}, b = bounce(t), ph = TAU * t / 1;
  softKnees(P, b, 0.6);
  for (const [sd, o] of [['l', 0], ['r', Math.PI]]) {
    const k = pos(sn(ph + o));
    add(P, 'thigh_' + sd, [-28 * k, 0, 10 * k]);
    add(P, 'calf_' + sd, [12 * k, 0, 0]);
    add(P, 'foot_' + sd, [-25 * k, 0, 0]);
    const a = sn(ph + o);
    add(P, 'upperarm_' + sd, [-40 - 20 * a, 30 * a, 10 - 12 * a]);
    add(P, 'lowerarm_' + sd, [-70, 30, 0]);
    hands(P, 60, sd, 30);
  }
  add(P, 'spine_02', [4, 10 * sn(ph), 0]);
  add(P, 'head', [5 * b, -8 * sn(ph), 0]);
  return P;
}

// ---------- clip table ----------
// amp: Lock-in/Liver amplitude scaling allowed; ground: contacts used to find the floor; pin: keep feet XZ;
// prop: chair|mat; next: clip that follows a one-shot.
const CLIPS = {
  idle: { dur: 8, loop: 1, amp: 1, ground: 'feet', f: idle, label: 'Idle' },
  walk: { dur: 1.1, loop: 1, amp: 1, ground: 'feet', f: t => gait(t, 1.1, WALK), label: 'Walk' },
  run: { dur: 0.68, loop: 1, amp: 1, ground: 'feet', f: t => gait(t, 0.68, RUN), lift: t => runLift(t, 0.68), label: 'Run' },
  wave: { dur: 2, loop: 1, amp: 0, ground: 'feet', f: wave, label: 'Wave' },
  hands_up: { dur: 2, loop: 1, amp: 0, ground: 'feet', f: handsUp, label: 'Hands up' },
  talk1: { dur: 10, loop: 1, amp: 1, ground: 'feet', f: talk1, label: 'Talk 1' },
  talk2: { dur: 10, loop: 1, amp: 1, ground: 'feet', f: talk2, label: 'Talk 2' },
  talk3: { dur: 10, loop: 1, amp: 1, ground: 'feet', f: talk3, label: 'Talk 3' },
  sit_down: { dur: 1.7, loop: 0, amp: 0, ground: 'feet', pin: 1, prop: 'chair', posture: 0.6, f: sitDown, next: 'sit_idle', label: 'Sit down' },
  sit_idle: { dur: 8, loop: 1, amp: 0, ground: 'feet', pin: 1, prop: 'chair', posture: 0.6, f: sitIdle, label: 'Seated' },
  stand_up: { dur: 1.7, loop: 0, amp: 0, ground: 'feet', pin: 1, prop: 'chair', posture: 0.6, f: standUp, next: 'idle', label: 'Stand up' },
  dance1: { dur: 2, loop: 1, amp: 1, ground: 'feet', f: dance1, label: 'Dance: bounce' },
  dance2: { dur: 2, loop: 1, amp: 1, ground: 'feet', f: dance2, label: 'Dance: disco' },
  dance3: { dur: 2, loop: 1, amp: 1, ground: 'feet', f: dance3, label: 'Dance: sway' },
  dance4: { dur: 1, loop: 1, amp: 1, ground: 'feet', f: dance4, label: 'Dance: shuffle' },
  lie_down: { posture: 0, dur: 3.2, loop: 0, amp: 0, ground: 'all', prop: 'mat', f: lieDown, next: 'lie_idle', label: 'Lie down' },
  lie_idle: { posture: 0, dur: 8, loop: 1, amp: 0, ground: 'all', prop: 'mat', f: lieIdle, label: 'Lying' },
  get_up: { posture: 0, dur: 3.2, loop: 0, amp: 0, ground: 'all', prop: 'mat', f: getUp, next: 'idle', label: 'Get up' },
};

// ---------- encode ----------
const D2R = Math.PI / 180;
const eul = new THREE.Euler(), q = new THREE.Quaternion();
function quat(b, v) {
  const m = b.endsWith('_r') ? [v[0], -v[1], -v[2]] : v;
  return new THREE.Quaternion().setFromEuler(eul.set(m[0] * D2R, m[1] * D2R, m[2] * D2R, 'ZXY'));
}
function reduce(qs) {
  // greedy: keep a key whenever slerp from the last kept key can't reproduce the frames in between
  const keep = [0];
  let a = 0;
  for (let i = 2; i < qs.length; i++) {
    let ok = true;
    for (let j = a + 1; j < i && ok; j++) {
      const s = new THREE.Quaternion().slerpQuaternions(qs[a], qs[i], (j - a) / (i - a));
      if (s.angleTo(qs[j]) > TOL) ok = false;
    }
    if (!ok) { keep.push(i - 1); a = i - 1; }
  }
  keep.push(qs.length - 1);
  return keep;
}
const out = { v: 1, fps: FPS, note: 'HEIRFRAME CC0 procedural clips; quats are char-frame deltas from the neutral stance', clips: {} };
let nkeys = 0;
for (const [name, c] of Object.entries(CLIPS)) {
  const n = Math.round(c.dur * FPS);
  const frames = [];
  for (let i = 0; i <= n; i++) frames.push(c.f(c.loop ? (i % n) / FPS : i / FPS));
  const tracks = {};
  for (const b of BONES) {
    if (!frames.some(p => p[b] && p[b].some(v => Math.abs(v) > 0.05))) continue;
    const qs = frames.map(p => quat(b, p[b] || [0, 0, 0]));
    for (let i = 1; i < qs.length; i++) if (qs[i].dot(qs[i - 1]) < 0) qs[i].set(-qs[i].x, -qs[i].y, -qs[i].z, -qs[i].w);
    const k = reduce(qs);
    const arr = new Int16Array(1 + k.length * 5);
    arr[0] = k.length;
    k.forEach((fi, j) => {
      arr[1 + j] = fi;
      const Q = qs[fi];
      arr.set([Q.x, Q.y, Q.z, Q.w].map(v => Math.round(v * 32767)), 1 + k.length + j * 4);
    });
    tracks[b] = Buffer.from(arr.buffer).toString('base64');
    nkeys += k.length;
  }
  const lift = c.lift ? { lift: frames.map((_, i) => Math.round(c.lift(c.loop ? (i % n) / FPS : i / FPS) * 1000)) } : {};
  out.clips[name] = { ...lift, dur: c.dur, loop: c.loop, amp: c.amp, ground: c.ground, pin: c.pin || 0, prop: c.prop || '', next: c.next || '', label: c.label, posture: c.posture ?? 1, frames: n, tracks };
}
fs.writeFileSync(OUT, JSON.stringify(out));
console.log('clips', Object.keys(CLIPS).length, 'keys', nkeys, 'bytes', fs.statSync(OUT).size);
