// What every spell looks like in the magical world; surfaces and colours: look.js. Each phase may have start(fx, c), update(fx, c, dt) and end(fx, c).
// c: o caster hand, feet, d forward, r right, t target, pos current point, n surface normal, p power 0..1, v blended power values, u phase progress 0..1
import * as THREE from 'three';
import { preset as P, rnd } from '../fx/index.js';
const { sin, cos, PI, max, min, floor, sqrt } = Math, TAU = PI * 2;
const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), D = new THREE.Vector3(), E = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), Q = new THREE.Quaternion();
const mix = (a, b, k) => a + (b - a) * k, ss = (a, b, x) => { x = min(1, max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, out3 = x => 1 - (1 - x) ** 3;
const i2 = s => s.dirn < 0;
const every = (c, k, s) => { const a = floor((c.age - c.dt) / s), b = floor(c.age / s); return b > a; };

// ---------------------------------------------------------------- recipes
const R = {
  // fire
  zap: P({ cell: 'soft', pal: 'cyan', life: 0.07, size: [0.10, 0.17], glow: 1, hold: 0.5 }),
  zapGlint: P({ cell: 'soft', pal: 'cyan', life: 0.14, size: 0.17, grow: 1.3, glow: 0.9, hold: 0.3 }),
  zapHit: P({ cell: 'soft', pal: 'cyan', life: [0.12, 0.16], size: 0.4, grow: 1.2, glow: 0.8, hold: 0.2, pri: 1 }),
  needle: P({ cell: 'needle', pal: ['flame', 'ember'], life: [0.22, 0.6], size: [0.016, 0.034], grow: 0.5, speed: [2.0, 5.5], up: [0.4, 1.6], grav: 8, drag: 1.8, stretch: 0.9, glow: 0.4, hold: 0.55 }),
  emberIn: P({ cell: ['needle', 'chip'], pal: ['ember', 'flame'], life: [0.22, 0.4], size: [0.008, 0.018], disc: [0.18, 0.38], grow: 0.4, speed: [0, 0.4], pull: 1, swirl: [3, 6], glow: 0.7, hold: 0.7 }),
  tail: P({ cell: ['puff0', 'puff1', 'puff2'], pal: 'ember', life: [0.22, 0.38], size: [0.85, 1.25], grow: 0.5, jit: 0.25, speed: [0.2, 0.7], up: [0.1, 0.5], glow: 0.55, hold: 0.05 }),
  tailSmoke: P({ cell: ['puff0', 'puff2'], pal: 'smoke', life: [0.6, 1.1], size: [0.6, 1.0], grow: 1.9, jit: 0.3, speed: [0.05, 0.3], up: [0.2, 0.5], spin: [0, 0.6], glow: 0, op: 0.42, hold: 0.05, delay: [0.05, 0.12] }),
  drip: P({ cell: 'chip', pal: ['ember', 'flame'], life: [0.35, 0.9], size: [0.008, 0.017], grow: 0.5, speed: [0.4, 1.4], grav: 5, drag: 0.6, spin: [2, 9], glow: 0.7, hold: 0.6 }),
  boomFlash: P({ cell: 'soft', pal: 'flame', life: 0.18, size: 0.8, grow: 1.1, glow: 1, hold: 0.15, pri: 1 }),
  boom: P({ spread: 0.85, cell: ['puff0', 'puff1', 'puff2'], pal: ['ember', 'ember', 'flame'], life: [0.38, 0.72], size: [0.24, 0.42], grow: 1.7, speed: [1.6, 3.6], up: [0.2, 0.8], drag: 4.5, spin: [0, 1], glow: 0.45, hold: 0.12, pri: 1 }),
  boomSmoke: P({ spread: 0.9, cell: ['puff0', 'puff2', 'puff1'], pal: 'smoke', life: [0.9, 1.7], size: [0.12, 0.22], grow: 1.8, speed: [1.6, 3.4], up: [0.6, 1.4], drag: 3.4, spin: [0, 0.6], glow: 0, op: 0.6, hold: 0.05, delay: [0.12, 0.30] }),
  tongue: P({ cell: ['flame0', 'flame1', 'flame2'], pal: ['ember', 'flame'], life: [0.35, 0.6], size: [0.16, 0.3], grow: 0.75, up: [0.1, 0.35], rot: [-0.12, 0.12], anchor: 0.82, flip: 0, glow: 0.5, hold: 0.2 }),
  wave: P({ cell: ['flame0', 'flame1', 'flame2'], pal: ['ember', 'ember', 'flame'], life: [0.26, 0.42], size: [0.4, 0.62], grow: 0.9, up: [0.3, 0.7], rot: [-0.2, 0.2], anchor: 0.8, glow: 0.4, hold: 0.12 }),
  scorch: P({ cell: 'scorch', pal: 'ember', life: [2.4, 3], size: 1, cut: 0.15, glow: 0.12, op: 0.8, hold: 0.35, reveal: 0.12 }),
  soot: P({ cell: 'scorch', pal: 'smoke', life: [1.1, 1.7], size: 1, glow: 0, hold: 0.2, op: 0.8 }),
  ringFire: P({ cell: 'ring', pal: 'ember', life: 0.36, size: 0.25, grow: 2.9, glow: 0.2, op: 0.22, hold: 0.1 }),
  // ice
  moteIn: P({ cell: 'chip', pal: ['frost', 'snow'], life: [0.2, 0.36], size: [0.006, 0.014], disc: [0.14, 0.34], grow: 0.5, pull: 1, swirl: [2, 5], glow: 0.5, hold: 0.7, spin: [1, 5] }),
  flake: P({ cell: ['chip', 'shard'], pal: ['frost', 'snow'], life: [0.6, 1.3], size: [0.006, 0.015], grow: 0.8, speed: [0.4, 1.7], up: [0.0, 0.6], drag: 2.4, grav: 1.1, spin: [1, 4], glow: 0.4, hold: 0.6, flip: [0, 4] }),
  frostPuff: P({ spread: 0.3, cell: ['puff0', 'puff2'], pal: 'goo', life: [0.5, 1.1], size: [0.12, 0.24], grow: 2.3, speed: [0.4, 1.4], up: [-0.15, 0.15], drag: 3.2, spin: [0, 0.5], glow: 0, op: 0.3, hold: 0.05 }),
  frostHit: P({ cell: 'soft', pal: 'frost', life: 0.16, size: 0.5, grow: 1.2, glow: 0.6, op: 0.6, hold: 0.2, pri: 1 }),
  glass: P({ cell: 'shard', pal: ['frost', 'snow'], life: [0.35, 0.9], size: [0.014, 0.042], grow: 0.8, speed: [1.6, 4], up: [0.6, 2], grav: 9, drag: 0.8, spin: [4, 14], glow: 0.2, hold: 0.7, flip: [4, 12] }),
  fern: P({ cell: 'fern', pal: 'snow', life: 2.4, size: 1, glow: 0.1, op: 0.6, hold: 0.55, reveal: 0.4 }),
  ringIce: P({ cell: 'ring', pal: 'snow', life: 0.5, size: 0.3, grow: 3.3, glow: 0.1, op: 0.2, hold: 0.2 }),
  // striking
  glint: P({ cell: 'soft', pal: 'strike', life: 0.14, size: 0.16, grow: 1.3, glow: 0.9, hold: 0.3 }),
  cut: P({ cell: 'needle', pal: ['strike', 'flame'], life: [0.14, 0.32], size: [0.016, 0.034], grow: 0.4, speed: [2.5, 6.5], drag: 5, stretch: 0.9, glow: 0.4, hold: 0.4 }),
  smack: P({ cell: 'soft', pal: 'strike', life: 0.18, size: 0.5, grow: 1.2, glow: 0.9, op: 0.8, hold: 0.2, pri: 1 }),
  crack: P({ cell: 'crack', pal: 'smoke', life: 2.5, size: 1, glow: 0, hold: 0.45, reveal: 0.22 }),
  ringHit: P({ cell: 'ring', pal: 'dust', life: 0.6, size: 0.3, grow: 3.4, glow: 0, op: 0.4, hold: 0.1 }),
  ringHit2: P({ cell: 'ring', pal: 'strike', life: 0.3, size: 0.3, grow: 2.6, glow: 0.2, op: 0.2, hold: 0.15 }),
  dust: P({ cell: ['puff0', 'puff1', 'puff2'], pal: 'dust', life: [0.7, 1.5], size: [0.16, 0.30], grow: 2.1, speed: 1, spread: 0.06, up: [0.15, 0.6], drag: 3.4, spin: [0, 0.7], glow: 0, op: 0.5, hold: 0.08, rot: [-0.5, 0.5] }),
  grit: P({ cell: 'chip', pal: ['dust', 'rock'], life: [0.4, 0.9], size: [0.010, 0.028], speed: [1.2, 3.2], up: [1.2, 3], grav: 9, spin: [3, 12], glow: 0, hold: 0.8 }),
  // warding
  rune: P({ cell: ['soft', 'chip'], pal: 'ward', life: [0.7, 1.3], size: [0.008, 0.020], up: [0.25, 0.8], glow: 0.9, hold: 0.5, swirl: [0.3, 0.9] }),
  ringWard: P({ cell: 'ring', pal: 'ward', life: 0.55, size: 0.5, grow: 2.2, glow: 0.1, op: 0.13, hold: 0.2 }),
  popFilm: P({ cell: ['shard', 'chip'], pal: ['ward', 'snow'], life: [0.3, 0.7], size: [0.010, 0.032], speed: [0.6, 1.8], drag: 1.5, grav: 2.5, spin: [1, 5], glow: 0.4, hold: 0.5 }),
  ping: P({ cell: 'soft', pal: 'ward', life: 0.18, size: 0.30, grow: 1.3, glow: 1, hold: 0.25 }),
  // plants
  leaf: P({ cell: 'leaf', pal: ['thorn', 'bark'], life: [0.7, 1.5], size: [0.02, 0.045], speed: [0.5, 1.8], up: [0.6, 1.8], grav: 2.6, drag: 1.7, spin: [1, 5], glow: 0, hold: 0.75, flip: [2, 7] }),
  leafFall: P({ cell: 'leaf', pal: ['thorn', 'bark'], life: [0.8, 1.5], size: [0.018, 0.04], speed: [0.1, 0.5], grav: 1.1, drag: 1.6, spin: [1, 3], glow: 0, hold: 0.8, flip: [2, 6], jit: 0.2 }),
  soil: P({ cell: 'chip', pal: 'bark', life: [0.35, 0.8], size: [0.010, 0.030], speed: [0.6, 1.7], up: [0.9, 2.2], grav: 8, spin: [3, 9], glow: 0, hold: 0.8 }),
  bloom: P({ cell: 'leaf', pal: 'thorn', life: 1, size: [0.03, 0.055], glow: 0, hold: 0.85, pri: 1 }),
  bloomPop: P({ cell: 'leaf', pal: 'bark', life: [0.5, 1.1], size: [0.014, 0.028], speed: [0.4, 1.1], up: [0.1, 0.6], grav: 1.2, drag: 1.4, spin: [1, 5], glow: 0, hold: 0.7, flip: [2, 6] }),
  // mending
  healUp: P({ cell: ['soft', 'soft', 'chip'], pal: ['heal', 'heal', 'ember'], life: [0.8, 1.5], size: [0.010, 0.026], up: [0.5, 1.3], swirl: [0.8, 2.0], glow: 1, hold: 0.5 }),
  healNear: P({ cell: ['soft', 'chip'], pal: ['heal', 'heal', 'ember'], life: [0.7, 1.3], size: [0.006, 0.016], up: [0.35, 0.8], glow: 1, hold: 0.5 }),
  heart: P({ cell: 'soft', pal: 'heal', life: [0.8, 1.2], size: [0.07, 0.13], grow: 1.4, up: [0.25, 0.5], glow: 0.45, hold: 0.3, drag: 0.8 }),
  circle: P({ cell: 'ring', pal: 'heal', life: 1.7, size: 1, spin: 0.12, glow: 0.2, op: 0.13, hold: 0.45, reveal: 0.3 }),
  twinkle: P({ cell: 'soft', pal: ['gold', 'heal'], life: [0.25, 0.55], size: [0.010, 0.026], speed: [0, 0.4], up: [0.1, 0.5], glow: 1, hold: 0.4 }),
  goldIn: P({ cell: ['chip', 'shard'], pal: ['dust', 'dust', 'gold'], life: [0.6, 0.85], size: [0.02, 0.05], pull: 1, swirl: [0.8, 2.2], spin: [2, 7], glow: 0.15, hold: 0.86, flip: [0, 5], jit: 1, flat: 0.35 }),
  ting: P({ cell: 'soft', pal: 'gold', life: 0.36, size: 0.30, grow: 1.3, glow: 0.8, hold: 0.25, pri: 1 }),
  tingHeal: P({ cell: 'soft', pal: 'heal', life: 0.5, size: 0.36, grow: 1.4, glow: 0.55, hold: 0.2, pri: 1 }),
  circleGreen: P({ cell: 'ring', pal: 'heal', life: 0.75, size: 0.5, grow: 1.35, speed: 0.9, glow: 0.12, op: 0.16, hold: 0.25 }),
  boomFlashGold: P({ cell: 'soft', pal: 'gold', life: 0.22, size: 0.6, grow: 1.2, glow: 0.8, hold: 0.2, pri: 1 }),
  popGold: P({ cell: ['chip', 'needle'], pal: ['gold', 'ember'], life: [0.35, 0.7], size: [0.010, 0.022], speed: [1.2, 2.6], up: [0.2, 1], grav: 5, drag: 2, spin: [3, 9], glow: 0.4, hold: 0.6 }),
  circleGold: P({ cell: 'ring', pal: 'gold', life: 0.5, size: 0.35, grow: 2.2, glow: 0.12, op: 0.18, hold: 0.2 }),
  // will
  fold: P({ cell: 'swirl', pal: 'will', life: 0.34, size: 0.95, grow: 0.12, rot: 0, spin: 13, glow: 0.2, op: 0.3, hold: 0.7, pri: 1 }),
  unfold: P({ cell: 'swirl', pal: 'will', life: 0.46, size: 0.15, grow: 6, spin: 9, glow: 0.2, op: 0.28, hold: 0.15, pri: 1 }),
  scrap: P({ cell: ['shard', 'chip'], pal: ['will', 'smoke'], life: [0.35, 0.8], size: [0.012, 0.035], speed: [0.8, 2.6], drag: 3, spin: [2, 7], glow: 0.4, hold: 0.5 }),
  scrapIn: P({ cell: ['shard', 'chip'], pal: ['will', 'smoke'], life: [0.2, 0.36], size: [0.012, 0.03], disc: [0.3, 0.75], jit: 0.5, pull: 1, swirl: [4, 8], glow: 0.4, hold: 0.8 }),
  ringWill: P({ cell: 'ring', pal: 'will', life: 0.4, size: 0.3, grow: 2.8, glow: 0.15, op: 0.22, hold: 0.15 }),
};

// ---------------------------------------------------------------- helpers
const scat = (v, base, r, ry = r) => v.set(base.x + (rnd() * 2 - 1) * r, base.y + (rnd() * 2 - 1) * ry, base.z + (rnd() * 2 - 1) * r);
const ground = (v, p, fx) => v.set(p.x, fx.floor, p.z);
function zigzag(rib, a, b, amp, n = 10) {
  rib.n = 0; let ox = 0, oy = 0, oz = 0; for (let i = 0; i < n; i++) { const k = i / (n - 1), w = amp * sin(k * PI) ** 0.5; if (i % 3 === 0) { ox = rnd() * 2 - 1; oy = rnd() * 2 - 1; oz = rnd() * 2 - 1; } const f = i % 3 === 1 ? 0.75 : i % 3 === 2 ? 0.35 : 1, g = 0.45 * w; rib.set(i, a.x + (b.x - a.x) * k + ox * w * f + (rnd() - 0.5) * g, a.y + (b.y - a.y) * k + oy * w * f + (rnd() - 0.5) * g, a.z + (b.z - a.z) * k + oz * w * f + (rnd() - 0.5) * g); }
}
function arcTo(fx, a, b, pal, width, life, amp) { const r = fx.ribbon('bolt', pal, width, life, { glow: 0.9, hold: 0.35 }); zigzag(r, a, b, amp, 14); return r; }
// a flat side vector plus a surface normal: any two directions lying in the surface
function basis(n, u, v) { u.set(n.y, n.z, n.x).cross(n).normalize(); v.crossVectors(n, u); }

export const ART = {
  spark_bolt: {
    cast: { start(fx, c) { fx.one(R.zapGlint, c.o, null, c.v.size * c.near); fx.emit(R.needle, 4 + 6 * c.p, c.o, c.d, 0.7 * c.near); fx.light('cyan', c.o.x, c.o.y, c.o.z, 2.2, 0.9, 0.2); for (let i = 0; i < 2; i++) { scat(B, c.o, 0.16 * c.near).addScaledVector(c.d, 0.12); arcTo(fx, c.o, B, 'cyan', 0.010 * c.v.size, 0.1, 0.05 * c.near); } } },
    travel: {
      start(fx, c) { c.a = c.keep(fx.ribbon('bolt', 'cyan', 0.026 * c.v.size, 1, { glow: 0.8 })); c.a.manual = true; c.b = c.keep(fx.ribbon('bolt', 'cyan', 0.015 * c.v.size, 1, { glow: 0.5 })); c.b.manual = true; c.l = c.keep(fx.light('cyan', c.o.x, c.o.y, c.o.z, 2.8 + c.p, 0.9 + 0.4 * c.p, 1, 0, true)); c.l.flick = 0.6; },
      update(fx, c) {
        const len = min(c.far, 1.5 + 1.1 * c.p); A.copy(c.pos).addScaledVector(c.d, -len);
        if (every(c, 0, 0.034) || c.a.n < 2) { zigzag(c.a, c.pos, A, 0.10 * c.v.size, 22); A.addScaledVector(c.d, len * (0.2 + 0.4 * rnd())); scat(B, A, 0.3 * c.v.size).addScaledVector(c.d, -0.2); zigzag(c.b, A.copy(c.pos).addScaledVector(c.d, -len * 0.25), B, 0.09 * c.v.size, 14); }
        fx.one(R.zap, c.pos, null, c.v.size); if (every(c, 0, 0.03)) fx.emit(R.needle, 1, c.pos, null, 0.8, null, 0, 0.3); c.l.x = c.pos.x; c.l.y = c.pos.y; c.l.z = c.pos.z;
      },
      end(fx, c) { c.give(c.a); c.give(c.b); c.give(c.l); },
    },
    impact: { start(fx, c) {
      const k = c.v.size; A.copy(c.pos).addScaledVector(c.n, 0.05); fx.one(R.zapHit, A, null, k); fx.emit(R.needle, 12 + 16 * c.p, A, c.n, 1 + 0.4 * c.p); fx.emit(R.drip, 5 + 8 * c.p, A, c.n, 1.2);
      fx.decal(R.soot, c.pos, c.n, 0.2 * k, 0.03); fx.light('cyan', A.x, A.y, A.z, 2.8 + 1.6 * c.p, 1.5 + 0.6 * c.p, 0.3); fx.jolt(0.1 + 0.16 * c.p);
      for (let i = 0; i < 3 + Math.round(c.v.forks); i++) { scat(B, A, 0.45 + 0.3 * c.p, 0.5).addScaledVector(c.n, 0.12); B.y = max(B.y, fx.floor + 0.03); arcTo(fx, A, B, 'cyan', 0.014 * k, 0.12 + rnd() * 0.16, 0.09); }
      fx.emit(R.tailSmoke, 2 + 2 * c.p, A, c.n, 0.14 * k, null, 0.12, 4);
    } },
  },

  fireball: {
    cast: {
      start(fx, c) { c.a = c.keep(fx.blobs.get('ember')).scale(0.01); c.l = c.keep(fx.light('ember', c.o.x, c.o.y, c.o.z, 2.6 + c.p, 0.9, 1, 0, true)); c.l.flick = 0.35; },
      update(fx, c) { const s = c.near * c.v.size * (0.15 + 0.75 * out3(c.u)) * (1 + 0.08 * sin(c.age * 50)); c.a.at(c.o.x, c.o.y, c.o.z).scale(s).aim(c.d); fx.emit(R.emberIn, 60 * c.dt * (0.7 + c.p), c.o, null, (0.8 + 0.7 * c.p) * (c.eyes ? 0.6 : 1), c.o); c.l.x = c.o.x; c.l.y = c.o.y; c.l.z = c.o.z; if (every(c, 0, 0.08)) fx.emit(R.tongue, 1, c.o, null, c.v.size * 3.2 * c.near); },
    },
    travel: {
      start(fx, c) { c.b = c.keep(fx.ribbon('flame', 'ember', c.v.size * 1.05, 0.26, { trail: true, gap: 0.12, glow: 0.8 })); fx.jolt(0.08 + 0.1 * c.p, 0, -0.5); fx.decal(R.ringFire, A.copy(c.o).addScaledVector(c.d, c.eyes ? 0.8 : 0), c.d, (0.8 + 0.8 * c.p) * c.near); },
      update(fx, c, dt) {
        const s = c.v.size * mix(c.near, 1, min(1, c.far / 1.6)); c.b.width = s * 1.05; c.a.at(c.pos.x, c.pos.y, c.pos.z).scale(s * (1 + 0.06 * sin(c.age * 40))).aim(c.d, c.age * 5); A.copy(c.pos).addScaledVector(c.d, -s * 0.5); c.b.push(A.x, A.y, A.z);
        A.addScaledVector(c.d, -s * 0.7); fx.emit(R.tail, dt * (34 + 24 * c.p), A, null, s); fx.emit(R.tailSmoke, dt * (12 + 14 * c.p), A, null, s); fx.emit(R.drip, dt * (20 + 40 * c.p), c.pos, null, 0.8 + c.p);
        c.l.x = c.pos.x; c.l.y = c.pos.y; c.l.z = c.pos.z;
      },
      end(fx, c) { c.give(c.a); c.give(c.b); c.give(c.l); },
    },
    impact: { start(fx, c) {
      const r = c.v.radius, k = r / 1.2; A.copy(c.pos).addScaledVector(c.n, 0.12 * k);
      fx.one(R.boomFlash, A, null, k); fx.emit(R.boom, 8 + 11 * c.p, A, c.n, k, null, 0, 0.75 + 0.45 * c.p); fx.emit(R.boomSmoke, 4 + 7 * c.p, A, c.n, k, null, 0, 0.7 + 0.5 * c.p);
      fx.emit(R.needle, 10 + 22 * c.p, A, c.n, 1.2 + 0.7 * c.p, null, 0, 1 + 0.5 * c.p); fx.emit(R.drip, 8 + 18 * c.p, A, c.n, 1.2, null, 0, 1.8);
      fx.decal(R.ringFire, c.pos, c.n, k * 1.1); if (c.p > 0.55) fx.decal(R.ringFire, c.pos, c.n, k * 1.45, 0.09);
      ground(B, c.pos, fx); const low = c.pos.y - fx.floor < r; fx.decal(R.scorch, low ? B : c.pos, low ? UP : c.n, 0.55 * r, 0.04); c.low = low;
      fx.light('ember', A.x, A.y, A.z, 3 + 2.6 * c.p, 1.5 + 0.9 * c.p, 0.75, 0.06); fx.jolt(0.35 + 0.5 * c.p);
    } },
    linger: { update(fx, c) { if (!c.low || c.u > 0.75) return; fx.emit(R.tongue, c.dt * (5 + 11 * c.v.burn) * (1 - c.u), scat(A, c.pos, c.v.radius * 0.38, 0).setY(fx.floor), null, 0.6 + 0.5 * c.p); if (every(c, 0, 0.22)) { fx.emit(R.drip, 1, A, UP, 0.8); fx.light('ember', c.pos.x, fx.floor + 0.3, c.pos.z, 1.6 + c.p, 0.5 * (1 - c.u), 0.4, 0.4); } } },
  },

  flame_wave: {
    cast: {
      start(fx, c) { fx.light('ember', c.o.x, 0.6, c.o.z, 2.4, 0.9, 0.5); },
      update(fx, c) { const w = c.v.width * 0.35; for (let i = 0; i < 2; i++) { const s = (rnd() * 2 - 1) * w * c.u; A.copy(c.o).addScaledVector(c.r, s).addScaledVector(c.d, 0.35); if (every(c, 0, 0.05)) fx.emit(R.tongue, 1, A, null, 0.6 + 0.8 * c.u); } },
    },
    travel: {
      start(fx, c) { c.a = c.keep(fx.ribbon('silk', 'flame', 0.1 + 0.1 * c.p, 1, { glow: 0.5 })); c.a.manual = true; c.b = c.keep(fx.ribbon('silk', 'ember', 0.14 + 0.16 * c.p, 1, { glow: 0.4 })); c.b.manual = true; c.l = c.keep(fx.light('ember', c.o.x, 0.6, c.o.z, 3 + 2 * c.p, 1.2 + 0.5 * c.p, 1, 0, true)); c.l.flick = 0.3; c.q = 0; fx.jolt(0.12 + 0.15 * c.p); },
      update(fx, c, dt) {
        const grow = ss(0, 0.3, c.u) * (1 - 0.35 * ss(0.8, 1, c.u)), w = c.v.width * (0.45 + 0.55 * ss(0, 0.6, c.u)) * 0.5, h = c.v.size * (0.5 + 0.5 * grow);
        c.q += dt * (60 + 70 * c.p); while (c.q > 1) { c.q--; const s = rnd() * 2 - 1; A.copy(c.pos).addScaledVector(c.r, s * w).addScaledVector(c.d, -s * s * w * 0.45 - rnd() * 0.2).setY(fx.floor); fx.emit(R.wave, 1, A, c.d, h * (1.15 - 0.45 * s * s), null, 0, 1); if (rnd() < 0.35) fx.emit(R.drip, 1, A.setY(fx.floor + h * 0.5), UP, 1); }
        for (let i = 0; i < 16; i++) { const s = i / 15 * 2 - 1, y = h * (0.72 - 0.42 * s * s) + 0.07 * sin(i * 1.7 + c.age * 21) * h; A.copy(c.pos).addScaledVector(c.r, s * w * 1.05).addScaledVector(c.d, 0.12 - s * s * w * 0.45); c.a.set(i, A.x, fx.floor + y, A.z); c.b.set(i, A.x, fx.floor + 0.1 + 0.05 * sin(i * 2.1 - c.age * 17), A.z); }
        if (every(c, 0, 0.09)) { const s = (rnd() * 2 - 1) * w * 0.8; A.copy(c.pos).addScaledVector(c.r, s).setY(fx.floor); fx.decal(R.soot, A, UP, 0.34 + 0.3 * c.p, 0, 1.1); fx.emit(R.boomSmoke, 1, A.setY(fx.floor + h), UP, 0.8 + 0.4 * c.p); }
        c.l.x = c.pos.x; c.l.y = fx.floor + 0.55; c.l.z = c.pos.z;
      },
      end(fx, c) { c.give(c.a); c.give(c.b); c.give(c.l); },
    },
    impact: { start(fx, c) { const w = c.v.width * 0.5; for (let i = 0; i < 6 + 6 * c.p; i++) { A.copy(c.pos).addScaledVector(c.r, (rnd() * 2 - 1) * w).setY(fx.floor); fx.emit(R.tongue, 1, A, null, 1.6 + c.p); fx.emit(R.boomSmoke, 1, A.setY(0.4), UP, 0.8); fx.emit(R.drip, 2, A, UP, 1.2); } } },
    linger: { update(fx, c) { if (every(c, 0, 0.1) && c.u < 0.7) { A.copy(c.feet).lerp(c.pos, 0.25 + 0.75 * rnd()).addScaledVector(c.r, (rnd() - 0.5) * c.v.width * 0.7).setY(fx.floor); fx.emit(R.tongue, 1, A, null, 0.6 + 0.4 * c.p); } } },
  },

  lantern_light: {
    cast: { update(fx, c) { fx.emit(R.emberIn, 50 * c.dt, c.o, null, 0.8, c.o); } },
    impact: {
      start(fx, c) {
        c.a = c.keep(fx.blobs.get('gold')); c.a.style = 1; c.hb = 0; c.rays = 0; c.q = c.h.length;
        for (let i = 0; i < c.rays; i++) c.keep(fx.crystals.get('gold', i));
        c.b = c.keep(fx.ribbon('silk', 'gold', 0.012 + 0.012 * c.p, 0.5, { trail: true, gap: 0.03, glow: 0.8 }));
        c.l = c.keep(fx.light('gold', c.o.x, c.o.y, c.o.z, c.v.radius, 0.75 + 0.35 * c.p, 1, 0, true)); c.l.flick = 0.05; c.to.copy(c.o); fx.one(R.ting, c.eyes ? c.to.addScaledVector(c.d, 0.8) : c.o, null, (0.8 + 0.5 * c.p) * (c.eyes ? 0.6 : 1));
      },
      update(fx, c, dt) { sun(fx, c, dt, out3(c.u) * (1 + 0.35 * sin(c.u * PI))); },
    },
    linger: { update(fx, c, dt) { sun(fx, c, dt, min(1, (c.T.linger - c.age) / 0.35)); if (every(c, 0, 0.3)) fx.emit(R.twinkle, 1 + 5 * c.p, scat(A, c.to, 0.2), null, 0.7); } },
    end(fx, c) { fx.emit(R.twinkle, 10 + 26 * c.p, c.to, null, 1); fx.emit(R.drip, 5, c.to, null, 0.7); },
  },

  ice_shard: {
    cast: {
      start(fx, c) { c.cnt = Math.round(c.v.count); for (let i = 0; i < c.cnt; i++) c.keep(fx.crystals.get('frost')); },
      update(fx, c) { spears(fx, c, c.eyes ? E.copy(c.o).addScaledVector(c.d, 0.45) : c.o, out3(c.u), c.eyes ? 0.42 : 0.75); fx.emit(R.moteIn, c.dt * (40 + 40 * c.p), c.o, null, 1 + 0.5 * c.p, c.o); },
    },
    travel: {
      start(fx, c) { c.a = c.keep(fx.ribbon('silk', 'snow', 0.02 + 0.02 * c.p, 0.16, { trail: true, gap: 0.12, glow: 0.2 })); if (!c.eyes) fx.emit(R.frostPuff, 2, c.o, c.d, 0.5); fx.decal(R.ringIce, A.copy(c.o).addScaledVector(c.d, c.eyes ? 0.9 : 0), c.d, (0.25 + 0.2 * c.p) * (c.eyes ? 0.55 : 1)); },
      update(fx, c, dt) { spears(fx, c, c.pos, 1, c.eyes ? min(1, 0.42 + c.far * 0.3) : 1); A.copy(c.pos).addScaledVector(c.d, -c.v.size * 0.5); if (!c.eyes || c.far > 1) c.a.push(A.x, A.y, A.z); fx.emit(R.flake, dt * (24 + 34 * c.p), A, null, 0.8, null, 0, 0.4); fx.emit(R.frostPuff, dt * (8 + 12 * c.p), A, null, 0.38 + 0.25 * c.p, null, 0, 0.3); },
      end(fx, c) { c.drop(); },
    },
    impact: { start(fx, c) {
      const k = 0.75 + 0.65 * c.p; A.copy(c.pos).addScaledVector(c.n, 0.06); fx.one(R.frostHit, A, null, k); fx.emit(R.glass, 9 + 16 * c.p, A, c.n, 1 + 0.4 * c.p); fx.emit(R.flake, 5 + 9 * c.p, A, c.n, 1); fx.emit(R.frostPuff, 4 + 6 * c.p, A, c.n, 1 + 0.5 * c.p);
      fx.decal(R.fern, c.pos, c.n, 0.22 + 0.34 * c.p, 0.02, 0.8); basis(c.n, B, C); const m = 4 + Math.round(6 * c.p);
      for (let i = 0; i < m; i++) { const a = i / m * TAU + rnd() * 0.5, s = (0.13 + 0.17 * rnd()) * k; D.copy(c.n).multiplyScalar(0.55 + rnd() * 0.4).addScaledVector(B, cos(a) * 0.75).addScaledVector(C, sin(a) * 0.75); fx.crystals.get(i % 3 ? 'frost' : 'snow').at(c.pos.x + B.x * cos(a) * 0.04, c.pos.y + B.y * cos(a) * 0.04 + C.y * sin(a) * 0.04, c.pos.z + B.z * cos(a) * 0.04 + C.z * sin(a) * 0.04).scale(s * 1.1, s, s * 1.1).aim(D, a).timed(0.09, 0.7 + rnd() * 0.5, 0.25); }
      for (let i = 0; i < 3 + 5 * c.p; i++) { D.copy(c.n).multiplyScalar(1 + rnd()).add(scat(E, D.set(0, 0, 0), 1.6)); const s = 0.07 + rnd() * 0.08; fx.crystals.get('frost').at(A.x, A.y, A.z).scale(s * 1.5, s * 1.5, s * 1.5).timed(0.01, 0.6 + rnd() * 0.4, 0.2).fling(c.n.x * 2 + E.x, 1.4 + rnd() * 1.6, c.n.z * 2 + E.z, 12); }
      fx.light('frost', A.x, A.y, A.z, 2 + 1.5 * c.p, 0.9 + 0.4 * c.p, 0.4); fx.jolt(0.14 + 0.22 * c.p);
    } },
    linger: { update(fx, c) { if (every(c, 0, 0.2) && c.u < 0.7) fx.emit(R.flake, 1, scat(A, c.pos, 0.15), null, 0.7, null, 0, 0.2); } },
  },

  frost_ring: {
    cast: { start(fx, c) { fx.decal(R.ringIce, c.feet, UP, 0.35, 0.12); }, update(fx, c) { A.copy(c.feet).setY(fx.floor + 0.15 + 0.7 * c.u); fx.emit(R.moteIn, c.dt * 80, A, null, 1.9, A); if (c.eyes) { B.copy(c.feet).addScaledVector(c.d, 1.15).setY(fx.floor + 0.55 + 0.35 * c.u); fx.emit(R.moteIn, c.dt * 70, B, null, 2.2, B); } } },
    impact: {
      start(fx, c) {
        const r = c.v.radius, rings = c.p > 0.66 ? 3 : c.p > 0.3 ? 2 : 1; fx.decal(R.fern, c.feet, UP, r * 1.08); fx.decal(R.ringIce, c.feet, UP, r / 1.25, 0); if (c.p > 0.5) fx.decal(R.ringIce, c.feet, UP, r / 1.05, 0.12);
        for (let k = 0; k < rings; k++) { const rr = r * (1 - k * 0.27), m = Math.round(c.v.count * (1 - k * 0.25)); for (let i = 0; i < m; i++) { const a = i / m * TAU + k * 0.4 + rnd() * 0.2, q = rr * (0.92 + rnd() * 0.14), s = c.v.size * (0.55 + rnd() * 0.65) * (1 - k * 0.28), lean = 0.35 + rnd() * 0.4;
          fx.crystals.get(rnd() < 0.3 ? 'snow' : 'frost').at(c.feet.x + cos(a) * q, fx.floor - 0.03, c.feet.z + sin(a) * q).scale(s * (0.9 + 0.5 * rnd()), s, s * (0.9 + 0.5 * rnd())).aim(D.set(cos(a) * lean, 1, sin(a) * lean), a).timed(0.13, 1.35 + rnd() * 0.6, 0.35, 0.05 + 0.26 * q / 3 + rnd() * 0.03); } }
        for (let i = 0; i < 14 + 14 * c.p; i++) { const a = rnd() * TAU; A.set(cos(a), 0.05, sin(a)); B.copy(c.feet).addScaledVector(A, 0.3).setY(fx.floor + 0.1); fx.emit(R.frostPuff, 1, B, A.multiplyScalar(r * 3.6), 1 + 0.4 * c.p, null, 0, 1.1); }
        if (c.eyes) {   // a low fan of ice in front of the feet, where the caster is really looking
          const m = 7 + Math.round(6 * c.p); for (let i = 0; i < m; i++) { const a = (i / (m - 1) * 2 - 1) * 1.05, q = 1.3 + 0.75 * r * 0.33 + rnd() * 0.25, s = c.v.size * (0.75 + 0.35 * rnd()) * (0.75 + 0.25 * Math.abs(a)); D.copy(c.d).multiplyScalar(cos(a)).addScaledVector(c.r, sin(a)); fx.crystals.get(i % 3 ? 'frost' : 'snow').at(c.feet.x + D.x * q, fx.floor - 0.03, c.feet.z + D.z * q).scale(s * 1.15, s, s * 1.15).aim(E.set(D.x * 0.45, 1, D.z * 0.45), a * 4).timed(0.13, 1.3 + rnd() * 0.6, 0.35, 0.06 + 0.09 * Math.abs(a)); }
          for (let i = 0; i < 8 + 5 * c.p; i++) { const a = (rnd() * 2 - 1) * 1.2; A.copy(c.d).multiplyScalar(cos(a)).addScaledVector(c.r, sin(a)); B.copy(c.feet).addScaledVector(A, 1.0).setY(fx.floor + 0.35); A.y = 0.2; fx.emit(R.frostPuff, 1, B, A.multiplyScalar(r * 2.2), 1.3 + 0.4 * c.p); } fx.emit(R.flake, 10 + 12 * c.p, B.copy(c.feet).addScaledVector(c.d, 1.3).setY(fx.floor + 1.0), null, 1.2);
          fx.decal(R.ringIce, B.copy(c.feet).addScaledVector(c.d, 1.5).setY(fx.floor + 1.15), c.d, 0.55 + 0.2 * c.p, 0.02);
        }
        fx.light('frost', c.feet.x, 0.5, c.feet.z, r * 1.7, 1.1 + 0.4 * c.p, 0.8, 0.2); fx.jolt(0.25 + 0.3 * c.p);
      },
      update(fx, c) { const r = c.v.radius * out3(c.u), a = rnd() * TAU; A.set(c.feet.x + cos(a) * r, fx.floor + 0.2, c.feet.z + sin(a) * r); fx.emit(R.glass, c.dt * (30 + 60 * c.p), A, UP, 0.8 + 0.4 * c.p, null, 0, 0.6); A.y += rnd() * 1.4; fx.emit(R.flake, c.dt * (40 + 60 * c.p), A, null, 1.1, null, 0, 0.4); },
    },
    linger: { update(fx, c) { const a = rnd() * TAU, r = c.v.radius * (0.4 + rnd() * 0.6); A.set(c.pos.x + cos(a) * r, fx.floor + 0.1 + rnd() * 0.5, c.pos.z + sin(a) * r); if (every(c, 0, 0.12)) fx.emit(R.flake, 1, A, null, 0.8, null, 0, 0.2); if (c.u > 0.8) fx.emit(R.glass, c.dt * 60, A, UP, 0.7, null, 0, 0.3); } },
  },

  freeze: {
    cast: { update(fx, c) { ground(B, c.t, fx); B.y += c.v.size * 0.5 * c.u; fx.emit(R.moteIn, c.dt * (90 + 60 * c.p), B, null, 2.1 + c.p, B); if (every(c, 0, 0.1)) fx.one(R.frostPuff, ground(A, c.t, fx), null, 1); } },
    impact: { start(fx, c) {
      ground(c.pos, c.t, fx); const m = Math.round(c.v.count), h = c.v.size, r = c.v.radius; fx.decal(R.fern, c.pos, UP, r * 1.9, 0, 1.6);
      for (let i = 0; i < m; i++) { const tall = i % 2 === 0, a = i / m * TAU + rnd() * 0.3, q = r * (tall ? 0.62 : 1.02), s = h * (tall ? 0.82 + 0.24 * rnd() : 0.34 + 0.26 * rnd()), lean = tall ? -0.16 : 0.42;
        const x = c.keep(fx.crystals.get(i % 5 === 3 ? 'snow' : 'frost')); x.at(c.pos.x + cos(a) * q, fx.floor - 0.03, c.pos.z + sin(a) * q).scale(tall ? 0.95 : 0.8, s, tall ? 0.95 : 0.8).aim(D.set(cos(a) * lean, 1, sin(a) * lean), a * 2).timed(0.1, 1e6, 0, (tall ? 0.05 : 0) + rnd() * 0.05); x.flash = 1; }
      A.copy(c.pos).setY(fx.floor + h * 0.5); fx.one(R.frostHit, A, null, 1.6 + c.p); fx.emit(R.frostPuff, 8 + 8 * c.p, ground(B, c.pos, fx).setY(0.1), null, 1.5, null, 0, 1.2); fx.emit(R.flake, 8 + 8 * c.p, A, null, 1.2); fx.light('frost', A.x, A.y, A.z, 2.4 + c.p, 1.2, 0.5); fx.jolt(0.2 + 0.2 * c.p);
    } },
    linger: { update(fx, c) {
      if (every(c, 0, 0.16)) { scat(A, c.pos, c.v.radius, 0).setY(fx.floor + rnd() * c.v.size); fx.emit(R.flake, 1, A, null, 0.7, null, 0, 0.15); if (rnd() < 0.4) fx.one(R.twinkle, A, null, 0.9); }
      if (c.u > 0.86) { const s = 0.018 * (c.u - 0.86) / 0.14; for (const x of c.h) x.x += sin(c.age * 90 + x.seed) * s; }
    } },
    end(fx, c) {
      for (const x of c.h) { const s = x.sy; for (let i = 0; i < 2; i++) fx.crystals.get(x.seed > 5 ? 'snow' : 'frost').at(x.x, fx.floor + s * (0.3 + 0.4 * i), x.z).scale(0.55, s * 0.32, 0.55).timed(0.01, 0.6 + rnd() * 0.4, 0.25).fling((x.x - c.pos.x) * 5 + rnd() - 0.5, 1.5 + rnd() * 2, (x.z - c.pos.z) * 5 + rnd() - 0.5, 10); }
      A.copy(c.pos).setY(fx.floor + c.v.size * 0.55); fx.one(R.frostHit, A, null, 2 + c.p); fx.emit(R.glass, 18 + 20 * c.p, A, null, 1.4); fx.emit(R.frostPuff, 8, A, null, 1.6); fx.jolt(0.3 + 0.15 * c.p); fx.light('snow', A.x, A.y, A.z, 2.5, 1, 0.35);
    },
  },

  arc_slash: {
    cast: { start(fx, c) { A.copy(c.o).addScaledVector(c.r, 0.25); fx.one(R.glint, A.addScaledVector(c.d, c.eyes ? 0.5 : 0), null, (1 + c.p) * c.near); } },
    impact: {
      start(fx, c) {
        c.cnt = Math.round(c.v.count); c.start.copy(c.o);
        for (let i = 0; i < c.cnt; i++) { const s = c.keep(fx.ribbon('slash', 'strike', c.v.size * (i === 1 ? 0.4 : 0.6), 1, { glow: 0.25 })); s.manual = true; s.n = 0; s.tilt = [0.42, -0.55, 1.35][i]; s.at0 = i * 0.07; s.dirn = i % 2 ? -1 : 1; }
        fx.light('strike', c.pos.x, c.pos.y, c.pos.z, 2 + c.p, 0.8, 0.3); fx.jolt(0.1 + 0.2 * c.p, c.r.x > 0 ? 0.6 : -0.6);
      },
      update(fx, c) {
        for (const s of c.h) { const t = (c.age - s.at0) / 0.11, k = out3(min(1, max(0, t))); if (t <= 0) continue; const n = 26, span = 2.7 * k, ct = cos(s.tilt), st = sin(s.tilt), rad = c.v.radius * (c.eyes ? 1.15 : 1), lift = c.eyes ? (i2(s) ? -0.75 : 0.75) : 0.3, flat = c.eyes ? 0.5 : 0.95, fwd = (0.25 + 0.75 * c.p) * out3(c.u) * 0.6; s.n = 0;
          for (let i = 0; i < n; i++) { const a = s.dirn * (-1.35 + span - i / (n - 1) * span), x = sin(a), z = cos(a); A.copy(c.r).multiplyScalar(x * ct).addScaledVector(UP, -x * st).addScaledVector(c.d, z * (0.82 + 0.1 * c.p)); s.set(i, c.start.x + A.x * rad + c.d.x * fwd, c.start.y - 0.12 + A.y * rad, c.start.z + A.z * rad + c.d.z * fwd, A.x * flat, A.y * flat + lift, A.z * flat); if (i === 0 && t < 1) { B.set(s.p[0], s.p[1], s.p[2]); C.copy(c.r).multiplyScalar(cos(a) * ct * s.dirn).addScaledVector(UP, -cos(a) * st * s.dirn).addScaledVector(c.d, -x * s.dirn); fx.emit(R.cut, c.dt * (90 + 110 * c.p), B, C, 0.9 + 0.5 * c.p); } }
          s.fade = ss(0.34, 1, (c.age - s.at0) / (c.T.impact - 0.05 - s.at0 * 0.4)); }
      },
      end(fx, c) { for (const s of c.h) s.on = false; c.h.length = 0; },
    },
    struck(fx, c) { fx.one(R.smack, c.pos, null, 0.7 + 0.6 * c.p); fx.emit(R.cut, 8 + 14 * c.p, c.pos, c.d, 1.2); },
  },

  ground_slam: {
    cast: { start(fx, c) { fx.decal(R.ringHit2, c.feet, UP, 0.4, 0.12); }, update(fx, c) { const a = rnd() * TAU, r = c.v.radius * 0.6; A.set(c.feet.x + cos(a) * r, fx.floor + 0.05, c.feet.z + sin(a) * r); fx.emit(R.grit, c.dt * 50, A, UP, 0.7, null, 0, 0.3); if (every(c, 0, 0.09)) fx.emit(R.cut, 2, B.copy(c.o).setY(c.o.y + 0.4), D.set(0, 1, 0), 0.8, null, 0, 0.5); } },
    impact: { start(fx, c) {
      const r = c.v.radius; fx.decal(R.crack, c.feet, UP, r); fx.decal(R.ringHit, c.feet, UP, r / 1.05); fx.decal(R.ringHit2, c.feet, UP, r / 1.15, 0.05); if (c.p > 0.5) fx.decal(R.ringHit, c.feet, UP, r / 0.85, 0.13);
      const m = Math.round(c.v.count); for (let i = 0; i < m; i++) { const a = i / m * TAU + rnd() * 0.4, q = r * (0.25 + rnd() * 0.5), s = c.v.size * (0.45 + rnd() * 0.8), sp = 1 + 1.6 * rnd() * (0.6 + c.p); fx.rocks.get('rock').at(c.feet.x + cos(a) * q, fx.floor + 0.05, c.feet.z + sin(a) * q).scale(s, s * (0.7 + rnd() * 0.5), s).timed(0.05, 1.2 + rnd() * 0.6, 0.3).fling(cos(a) * sp, 2 + rnd() * (1.6 + 1.8 * c.p), sin(a) * sp, 9, 0.3); }
      const slabs = 6 + Math.round(7 * c.p); for (let i = 0; i < slabs; i++) { const a = i / slabs * TAU + rnd() * 0.25, s = c.v.size * (1.5 + rnd()); fx.crystals.get('rock').at(c.feet.x + cos(a) * r * 0.86, fx.floor - 0.04, c.feet.z + sin(a) * r * 0.86).scale(s * 1.9, s * 1.35, s * 1.4).aim(D.set(cos(a) * 0.75, 1, sin(a) * 0.75), a).timed(0.1, 1.1 + rnd() * 0.5, 0.35, 0.05 + rnd() * 0.05); }
      for (let i = 0; i < 12 + 14 * c.p; i++) { const a = i / 12 * TAU + rnd() * 0.4; A.set(cos(a), 0.06, sin(a)).multiplyScalar(r * (2 + rnd())); B.set(c.feet.x + cos(a) * r * 0.3, fx.floor + 0.12, c.feet.z + sin(a) * r * 0.3); fx.emit(R.dust, 1, B, A, 1 + 0.6 * c.p); }
      A.copy(c.feet).setY(fx.floor + 0.15); fx.one(R.smack, A, null, 1 + 1.1 * c.p); fx.emit(R.grit, 14 + 26 * c.p, A, UP, 1.1); fx.emit(R.cut, 8 + 10 * c.p, A, UP, 1.4); fx.light('strike', A.x, 0.4, A.z, r * 1.6, 1.2, 0.4); fx.jolt(0.6 + 0.4 * c.p, 0, -1);
      if (c.eyes) {   // the blow itself, rubble and dust thrown up between the caster and what they hit
        B.copy(c.feet).addScaledVector(c.d, 0.75).setY(fx.floor + 0.35); fx.one(R.smack, B, null, 1.5 + 1.1 * c.p); fx.decal(R.crack, D.copy(c.feet).addScaledVector(c.d, 0.9).setY(fx.floor), UP, r * 0.8, 0.02); fx.emit(R.cut, 10 + 10 * c.p, B, UP, 1.7);
        const m = 5 + Math.round(6 * c.p); for (let i = 0; i < m; i++) { const a = (i / (m - 1) * 2 - 1) * 1.0, s = c.v.size * (0.6 + rnd() * 0.7); D.copy(c.d).multiplyScalar(cos(a)).addScaledVector(c.r, sin(a)); fx.rocks.get('rock').at(c.feet.x + D.x * 0.7, fx.floor + 0.1, c.feet.z + D.z * 0.7).scale(s, s * 0.9, s).timed(0.05, 1.2 + rnd() * 0.5, 0.3).fling(D.x * (0.6 + rnd()), 3.4 + rnd() * (1 + 1.2 * c.p), D.z * (0.6 + rnd()), 9, 0.3); fx.emit(R.dust, 1, A.copy(c.feet).addScaledVector(D, 0.8).setY(fx.floor + 0.3), E.copy(D).multiplyScalar(1.3).setY(0.9), 1.1 + 0.4 * c.p); }
      }
    } },
    linger: { update(fx, c) { if (every(c, 0, 0.18) && c.u < 0.4) { fx.emit(R.dust, 1, scat(A, c.pos, c.v.radius * 0.5, 0).setY(fx.floor + 0.1), null, 0.9, null, 0, 0.2); } } },
  },

  bubble_shield: {
    cast: { start(fx, c) { fx.decal(R.ringWard, c.feet, UP, 0.8 * c.v.radius); fx.emit(R.rune, 6, c.feet, UP, 1, c.feet); } },
    impact: {
      start(fx, c) { c.a = c.keep(fx.bubbles.get('ward')); c.a.k = c.v.strength; c.a.hit(0, -1, 0); fx.light('ward', c.feet.x, 1, c.feet.z, 2.6, 0.9, 0.6, 0.3); fx.jolt(0.06); for (let i = 0; i < 6 + 8 * c.p; i++) { const a = rnd() * TAU; A.set(c.feet.x + cos(a) * c.v.radius * 0.9, fx.floor + 0.1, c.feet.z + sin(a) * c.v.radius * 0.9); fx.emit(R.rune, 1, A, UP, 1 + 0.3 * c.p, c.feet); } },
      update(fx, c) { bubble(c, fx); c.a.open = out3(c.u); c.a.r = c.v.radius * (0.82 + 0.18 * out3(c.u) + 0.07 * sin(c.u * PI)); },
    },
    linger: { update(fx, c) { bubble(c, fx); c.a.open = 1; c.a.r = c.v.radius; if (every(c, 0, 0.35)) { const a = rnd() * TAU; A.set(c.feet.x + cos(a) * c.v.radius, fx.floor + 0.05, c.feet.z + sin(a) * c.v.radius); fx.emit(R.rune, 1, A, UP, 0.8 + 0.3 * c.p, c.feet); } if (c.age > c.T.linger - 0.16) { const k = (c.age - c.T.linger + 0.16) / 0.16; c.a.pop = k * k; } } },
    strike(fx, c, x, y, z) { c.a.hit(x, y, z); A.set(c.a.hx, c.a.hy, c.a.hz).multiplyScalar(c.v.radius).add(B.set(c.a.x, c.a.y, c.a.z)); fx.one(R.ping, A, null, 1); fx.emit(R.popFilm, 6, A, C.set(x, y, z), 0.8); fx.jolt(0.12); fx.light('ward', A.x, A.y, A.z, 1.8, 0.9, 0.3); },
    end(fx, c) { for (let i = 0; i < 26 + 14 * c.p; i++) { D.set(rnd() * 2 - 1, rnd() * 1.6 - 0.4, rnd() * 2 - 1).normalize(); A.copy(D).multiplyScalar(c.v.radius * 1.1).add(B.set(c.feet.x, c.a.y, c.feet.z)); if (A.y > fx.floor) fx.emit(R.popFilm, 1, A, D, 1); } fx.decal(R.ringWard, c.feet, UP, c.v.radius); },
  },

  thorn_wall: {
    cast: { start(fx, c) { ground(c.pos, c.t, fx); }, update(fx, c) { A.copy(c.pos).addScaledVector(c.r, (rnd() * 2 - 1) * c.v.width * 0.5).setY(fx.floor + 0.03); fx.emit(R.soil, c.dt * (70 + 60 * c.p), A, UP, 1); if (every(c, 0, 0.09)) fx.emit(R.dust, 1, A, null, 0.7, null, 0, 0.2); } },
    impact: {
      start(fx, c) {
        ground(c.pos, c.t, fx); c.cnt = Math.round(c.v.count); const w = c.v.width, h = c.v.size;
        for (let i = 0; i < c.cnt; i++) {
          const v = c.keep(fx.vines.get(i % 4 === 3 ? 'bark' : 'thorn', (0.034 + 0.03 * c.p) * (0.8 + rnd() * 0.5), 1)), k = c.cnt > 1 ? i / (c.cnt - 1) * 2 - 1 : 0, s = i % 2 ? 1 : -1, z = (rnd() - 0.5) * 0.2;
          const at = (o, x, y, q) => o.copy(c.pos).addScaledVector(c.r, x).addScaledVector(c.d, q).setY(fx.floor + y); const low = i % 3 === 2, reach = w * (low ? 0.62 : 0.36) * s, top = h * (low ? 0.62 : 1) * (0.85 + rnd() * 0.4) * (1 - 0.25 * k * k);
          at(A, k * w * 0.48, -0.08, z); at(B, k * w * 0.48 - reach * 0.35, top * 1.15, z + 0.16); at(C, k * w * 0.48 + reach * 0.75, top * 1.45, z - 0.18); at(D, k * w * 0.48 + reach * 0.95, top * (low ? 0.05 : 0.5), z + (rnd() - 0.5) * 0.3); v.curve(A, B, C, D); v.at0 = rnd() * 0.25 + Math.abs(k) * 0.12; v.top = 1; v.done = false;
        }
        fx.jolt(0.2 + 0.2 * c.p); fx.light('thorn', c.pos.x, 0.5, c.pos.z, 2.4, 0.6, 0.6);
      },
      update(fx, c) { grown(fx, c, c.age, true); },
    },
    linger: { update(fx, c) {
      const left = c.T.linger - c.age; if (left < 0.45) { for (const v of c.h) v.grow = max(0, left / 0.45) ** 0.7; if (every(c, 0, 0.03)) fx.emit(R.leafFall, 2, scat(A, c.pos, c.v.width * 0.4, 0).setY(fx.floor + rnd() * c.v.size), null, 1); return; }
      grown(fx, c, c.age + c.T.impact, false); if (every(c, 0, 0.4)) fx.emit(R.leafFall, 1, scat(A, c.pos, c.v.width * 0.4, 0).setY(fx.floor + c.v.size * 0.8), null, 0.8);
    } },
    end(fx, c) { fx.emit(R.leafFall, 12, A.copy(c.pos).setY(fx.floor + 0.3), null, 1, null, 0, 2); },
  },

  heal_swirl: {
    cast: { start(fx, c) { ground(c.pos, c.feet, fx); fx.decal(R.circle, c.pos, UP, c.v.radius * 1.35); } },
    impact: {
      start(fx, c) { c.cnt = Math.round(c.v.count); for (let i = 0; i < c.cnt; i++) c.keep(fx.ribbon('silk', i % 2 ? 'gold' : 'heal', 0.022 + 0.014 * c.p, 0.5, { trail: true, gap: 0.05, glow: 0.12 })); c.l = fx.light('heal', c.pos.x, 0.9, c.pos.z, 2.3 + c.p, 0.75 + 0.3 * c.p, 1.4, 0.3); fx.emit(R.heart, 2 + 4 * c.p, scat(A, c.pos, 0.2, 0).setY(1.1), UP, 1, null, 0.4); },
      update(fx, c, dt) {
        if (c.eyes) {   // leaves and light rise past the eyes on both sides, leaving the middle clear
          const s = rnd() < 0.5 ? -1 : 1; A.copy(c.feet).addScaledVector(c.d, 0.75 + rnd() * 0.5).addScaledVector(c.r, s * (0.22 + 0.4 * rnd())).setY(fx.floor + 0.95 + 0.35 * rnd()); fx.emit(R.healNear, dt * (30 + 34 * c.p), A, UP, 1, null, 0, 0.3); if (every(c, 0, 0.07)) fx.one(R.twinkle, A, null, 0.8);
          if (every(c, 0, 0.24) && c.u < 0.8) fx.decal(R.circleGreen, B.copy(c.feet).addScaledVector(c.d, 1.35).setY(fx.floor + 0.5 + 0.5 * c.u), UP, 0.8 + 0.3 * c.p);
        }
        c.pos.copy(c.feet); const k = c.u * c.u * (3 - 2 * c.u); for (let i = 0; i < c.h.length; i++) { const a = i / c.cnt * TAU + k * (7.5 + 3 * c.p), r = c.v.radius * (1.15 - 0.6 * k + 0.12 * sin(k * 9)) + (c.eyes ? 0.75 : 0); c.h[i].push(c.pos.x + cos(a) * r, fx.floor + 0.05 + k * c.v.size, c.pos.z + sin(a) * r); if (every(c, 0, 0.05)) fx.one(R.twinkle, B.set(c.pos.x + cos(a) * r, fx.floor + 0.05 + k * c.v.size, c.pos.z + sin(a) * r), null, 1); }
        const a = rnd() * TAU; A.set(c.pos.x + cos(a) * c.v.radius, fx.floor + 0.05 + rnd() * 0.3, c.pos.z + sin(a) * c.v.radius); fx.emit(R.healUp, dt * (18 + 34 * c.p), A, UP, 1 + 0.25 * c.p, c.pos); if (c.eyes) { A.copy(c.pos).addScaledVector(c.d, 0.8 + rnd() * 0.7).addScaledVector(c.r, (rnd() * 2 - 1) * 0.9).setY(fx.floor + 0.6 + rnd() * 0.7); fx.emit(R.healUp, dt * (14 + 22 * c.p), A, UP, 0.8, c.pos, 0, 0.4); }
      },
      end(fx, c) { A.copy(c.pos).setY(fx.floor + (c.eyes ? 1.55 : c.v.size)).addScaledVector(c.d, c.eyes ? 1.5 : 0); c.h.length && c.drop(); fx.emit(R.bloomPop, 6 + 12 * c.p, A, null, 1); fx.emit(R.twinkle, 6 + 10 * c.p, A, null, 1.4, null, 0, 2); fx.one(R.tingHeal, A, null, 0.5 + 0.35 * c.p); },
    },
  },

  mend_object: {
    cast: { update(fx, c) { fx.emit(R.twinkle, c.dt * 30, scat(A, c.t, c.v.radius), null, 1); } },
    impact: {
      start(fx, c) {
        const r = c.v.radius; fx.emit(R.goldIn, c.v.bits, c.pos, null, r * 1.9 / 1, c.pos); c.cnt = Math.round(c.v.count);
        for (let i = 0; i < c.cnt; i++) { const s = c.keep(fx.ribbon('silk', i % 2 ? 'dust' : 'gold', 0.008 + 0.007 * c.p, 0.42, { trail: true, gap: 0.02, glow: 0.4 })); s.ph = i / c.cnt * TAU; }
        fx.light('gold', c.pos.x, c.pos.y, c.pos.z, 1.8 + c.p, 0.6, 1.3, 0.7); c.bits = [];
        const m = 7 + Math.round(9 * c.p); for (let i = 0; i < m; i++) { const x = c.keep((i % 3 ? fx.crystals : fx.rocks).get('dust')), a = i * 2.39996, q = r * (1.7 + rnd()); x.b = [cos(a) * q, 0.15 + rnd() * 0.3 - (c.pos.y - fx.floor), sin(a) * q, (rnd() - 0.5) * r * 0.7, (rnd() - 0.5) * r * 0.9, rnd() * 0.22, a]; x.big = (i % 3 ? 0.17 : 0.11) * (0.7 + rnd() * 0.7) * (0.8 + r); c.bits.push(x); }
      },
      update(fx, c) {
        const r = c.v.radius, k = min(1, c.u / 0.74);
        for (const x of c.bits) { const b = x.b, u = ss(b[5], 1, k), w = u * u * u, lift = sin(min(1, u * 1.15) * PI) * r * 0.9, turn = u * 2.6, X = b[0] * cos(turn) - b[2] * sin(turn), Z = b[0] * sin(turn) + b[2] * cos(turn), s = c.struck ? 0 : x.big * ss(0, 0.12, k) * (1 - 0.35 * w); x.grow = s > 0 ? 1 : 0; x.at(c.pos.x + mix(X, b[3], w), max(fx.floor + 0.04, c.pos.y + mix(b[1], b[4], w) + lift), c.pos.z + mix(Z, 0.1, w)).scale(s * (1.15), s, s * 1.2).aim(D.set(sin(b[6] + c.age * 7), 1.2, cos(b[6] + c.age * 6)), c.age * 6 + b[6]); }
        for (const s of c.h) { if (!s.push) continue; const a = s.ph + k * 9, q = r * (1.05 - 0.55 * k * k), y = sin(k * 15 + s.ph * 2) * r * 0.75 * (1 - 0.6 * k); if (c.u < 0.76) s.push(c.pos.x + cos(a) * q, c.pos.y + y, c.pos.z + sin(a) * q); if (every(c, 0, 0.06) && k < 1) fx.one(R.twinkle, A.set(c.pos.x + cos(a) * q, c.pos.y + y, c.pos.z + sin(a) * q), null, 0.7); }
      },
    },
    struck(fx, c) { const r = c.v.radius; for (const x of c.bits) x.grow = 0; fx.one(R.boomFlashGold, c.pos, null, 0.8 + r); fx.decal(R.circleGold, c.pos, A.copy(c.d).negate(), r * 1.5, 0.03); fx.emit(R.popGold, 9 + 12 * c.p, c.pos, null, 1 + r); fx.jolt(0.1 + 0.1 * c.p); fx.one(R.ting, A.copy(c.pos).setY(c.pos.y + r * 0.35), null, 1 + 0.9 * c.p); fx.emit(R.twinkle, 12 + 16 * c.p, c.pos, null, 1.3, null, 0, 3); fx.decal(R.circleGold, ground(B, c.pos, fx), UP, r); fx.light('gold', c.pos.x, c.pos.y, c.pos.z, 2.2 + c.p, 1.2, 0.5); },
    linger: { update(fx, c) { if (every(c, 0, 0.12)) fx.emit(R.twinkle, 1, scat(A, c.pos, c.v.radius * 0.8), null, 0.9); } },
  },

  vine_pull: {
    cast: { start(fx, c) { fx.emit(R.leaf, 3 + 3 * c.p, c.o, c.d, 0.8); } },
    travel: {
      start(fx, c) { c.cnt = Math.round(c.v.count); for (let i = 0; i < c.cnt; i++) { const v = c.keep(fx.vines.get(i % 3 === 2 ? 'bark' : 'thorn', c.v.size * (i ? 0.75 : 1), 0.7)); v.ph = i * 2.1; } },
      update(fx, c, dt) { lash(fx, c, c.pos, 0.3 * (1 - c.u * 0.6)); fx.emit(R.leaf, dt * (16 + 20 * c.p), c.pos, null, 0.8, null, 0, 0.5); },
    },
    impact: {
      start(fx, c) { c.to.copy(c.t); c.a = c.keep(fx.vines.get('thorn', c.v.size * 0.9, 0.7)); c.coil = c.p > 0.4 ? c.keep(fx.vines.get('thorn', c.v.size * 0.75, 0.7)) : null; fx.emit(R.leaf, 8 + 12 * c.p, c.pos, null, 1.1); fx.emit(R.bloomPop, 4 + 6 * c.p, c.pos, null, 1); fx.jolt(0.15 + 0.15 * c.p, 0, 0.4); fx.light('thorn', c.pos.x, c.pos.y, c.pos.z, 1.8, 0.6, 0.4); },
      update(fx, c) { lash(fx, c, c.pos, 0.05 + 0.12 * sin(c.u * 9) * (1 - c.u)); coil(c.a, c.pos, c.v.radius, 0, min(1, c.age / 0.14)); if (c.coil) coil(c.coil, c.pos, c.v.radius, 2.4, min(1, c.age / 0.18)); },
    },
    linger: { update(fx, c) { for (const v of c.h) v.grow = max(0, 1 - c.u) * (v === c.a || v === c.coil ? 1 : 1); if (every(c, 0, 0.05)) fx.emit(R.leafFall, 1, A.copy(c.o).lerp(c.pos, rnd()), null, 0.9); } },
  },

  blink_step: {
    cast: { start(fx, c) { A.copy(c.feet).setY(fx.floor + (c.eyes ? 1.5 : 0.95)).addScaledVector(c.d, c.eyes ? 1.3 : 0); fx.one(R.fold, A, null, 1 + 0.35 * c.p); if (c.p > 0.5) fx.one(R.fold, A, null, 0.7, null, 0.06); fx.emit(R.scrapIn, 12 + 14 * c.p, A, null, 1.1, A); fx.decal(R.ringWill, c.feet, UP, 0.5, 0.05); fx.light('will', A.x, A.y, A.z, 2.2, 0.8, 0.35); } },
    travel: {
      start(fx, c) { c.t.y = c.start.y; c.to.copy(c.start); for (let i = 0; i < Math.round(c.v.count); i++) { const s = c.keep(fx.ribbon('silk', i % 2 ? 'smoke' : 'will', (0.03 + 0.06 * rnd()) * (0.8 + 0.6 * c.p), 0.3, { trail: true, gap: 0.1, glow: 0.7 })); s.ox = (rnd() - 0.5) * 0.5; s.oy = (rnd() - 0.55) * 1.3; s.ph = rnd() * 6; } },
      update(fx, c, dt) { for (const s of c.h) { const w = sin(c.u * PI) * 0.22; s.push(c.pos.x + c.r.x * (s.ox + w * sin(s.ph + c.u * 7)), max(fx.floor + 0.08, c.pos.y - 0.25 + s.oy * (0.5 + 0.5 * sin(c.u * PI))), c.pos.z + c.r.z * (s.ox + w * sin(s.ph + c.u * 7))); } fx.emit(R.scrap, dt * (60 + 80 * c.p), scat(A, c.pos, 0.2, 0.6), null, 0.8, null, 0, 0.3); },
      end(fx, c) { c.drop(); },
    },
    impact: { start(fx, c) { ground(c.feet, c.t, fx); ground(c.pos, c.t, fx); A.copy(c.feet).setY(fx.floor + (c.eyes ? 1.5 : 0.95)); if (c.eyes) A.addScaledVector(c.look, 1.5); fx.one(R.unfold, A, null, 1 + 0.4 * c.p); fx.emit(R.scrap, 14 + 16 * c.p, A, null, 1.1); fx.decal(R.ringWill, c.feet, UP, 0.6 + 0.4 * c.p); if (c.p > 0.6) fx.decal(R.ringWill, c.feet, UP, 1.3, 0.08); fx.light('will', A.x, A.y, A.z, 2.6 + c.p, 1, 0.45); fx.jolt(0.16 + 0.12 * c.p); } },
  },
};

// ---------------------------------------------------------------- shared pieces
function sun(fx, c, dt, k) {
  A.copy(c.o).addScaledVector(c.r, c.eyes ? -1.15 : 0.34).addScaledVector(c.d, c.eyes ? 1.05 : 0); A.y = max(A.y + (c.eyes ? 0.62 : 0.42), fx.floor + 1.2) + 0.05 * sin(c.age * 2.1); c.to.lerp(A, 1 - Math.exp(-dt * 5)); const s = c.v.size * k, t = fx.time; c.a.at(c.to.x, c.to.y, c.to.z).scale(s);
  for (let i = 0; i < c.rays; i++) { const x = c.h[c.q + i], a = i / c.rays * TAU + t * 0.8, long = i % 2 ? 0.8 : 1.15, ph = i % 3 ? 0 : 0.3 * sin(t * 3 + i); D.copy(c.r).multiplyScalar(cos(a)).addScaledVector(UP, sin(a)).addScaledVector(c.d, 0.25 * sin(a * 2 + t)).normalize(); x.at(c.to.x + D.x * s * 1.22, c.to.y + D.y * s * 1.22, c.to.z + D.z * s * 1.22).scale(s * 2.3, s * (long + ph), s * 2.3).aim(D, a); }
  c.b.push(c.to.x + cos(t * 4.2) * s * 2.9, c.to.y + sin(t * 2.7) * s * 1.2, c.to.z + sin(t * 4.2) * s * 2.9); c.l.x = c.to.x; c.l.y = c.to.y; c.l.z = c.to.z; c.l.k = (0.75 + 0.35 * c.p) * k;
}
function spears(fx, c, at, grow, k) {
  const L = c.v.size * k; for (let i = 0; i < c.cnt; i++) { const x = c.h[i], lane = (i % 2 ? 1 : -1) * Math.ceil(i / 2), s = L * (1 - 0.13 * Math.abs(lane)); A.copy(at).addScaledVector(c.r, lane * 0.13 * (0.7 + k * 0.4)).addScaledVector(c.d, -Math.abs(lane) * 0.12 - s * 0.55); A.y += Math.abs(lane) * 0.035; D.copy(c.d).addScaledVector(c.r, lane * 0.03); x.at(A.x, A.y, A.z).scale(s * 0.95, s * grow, s * 0.95).aim(D, c.age * 9 + i); x.grow = grow; }
}
function bubble(c, fx) { c.a.x = c.feet.x; c.a.y = fx.floor + 0.92; c.a.z = c.feet.z; }
function grown(fx, c, age, burst) {
  for (let i = 0; i < c.h.length; i++) { const v = c.h[i], u = (age - v.at0) / 0.42; v.grow = u <= 0 ? 0 : min(1, 1 + 1.6 * (u - 1) ** 3 + 0.6 * (u - 1) ** 2); if (u >= 1) v.grow = 1;
    if (burst && u > 0 && u < 1) { const g = v.grow, m = 1 - g, p = v.p; A.set(0, 0, 0); for (let a = 0; a < 3; a++) A.setComponent(a, p[a] * m * m * m + 3 * p[3 + a] * g * m * m + 3 * p[6 + a] * g * g * m + p[9 + a] * g * g * g); fx.emit(R.leaf, c.dt * 14, A, null, 1, null, 0, 0.5); }
    if (u >= 1 && !v.done) { v.done = true; const p = v.p; for (let q = 0; q < 1 + 1.6 * c.p; q++) { const g = 0.35 + 0.3 * q + rnd() * 0.1, m = 1 - g; for (let a = 0; a < 3; a++) A.setComponent(a, p[a] * m * m * m + 3 * p[3 + a] * g * m * m + 3 * p[6 + a] * g * g * m + p[9 + a] * g * g * g); const L = R.bloom.life; L[0] = L[1] = c.T.linger - 0.5; fx.one(R.bloom, A, null, 1 + 0.4 * c.p); fx.emit(R.bloomPop, 2, A, null, 1); } }
  }
}
function lash(fx, c, end, sag) {
  for (let i = 0; i < c.cnt; i++) { const v = c.h[i], w = sin(v.ph + c.age * 14) * sag, w2 = cos(v.ph * 1.7 + c.age * 11) * sag; v.grow = 1; A.copy(c.o).addScaledVector(c.r, i ? 0.05 * (i % 2 ? 1 : -1) : 0); B.copy(A).lerp(end, 0.33).addScaledVector(c.r, w * 1.4); B.y += w2 + sag * 0.6; C.copy(A).lerp(end, 0.7).addScaledVector(c.r, -w * 1.2); C.y -= w2 * 0.8 - sag * 0.3; v.curve(A, B, C, end); }
}
function coil(v, p, r, ph, g) { const y = ph ? 0.12 : -0.1; A.set(p.x + cos(ph) * r, p.y + y, p.z + sin(ph) * r); B.set(p.x + cos(ph + 1.9) * r * 2.6, p.y + y + 0.05, p.z + sin(ph + 1.9) * r * 2.6); C.set(p.x + cos(ph + 4.1) * r * 2.6, p.y + y + 0.14, p.z + sin(ph + 4.1) * r * 2.6); D.set(p.x + cos(ph + 6.6) * r * 0.9, p.y + y + 0.2, p.z + sin(ph + 6.6) * r * 0.9); v.curve(A, B, C, D); v.grow = g; }
