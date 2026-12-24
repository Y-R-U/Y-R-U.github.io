// The same spells as they would look if they truly happened. Same phases and fields as art.js; here `fx` is the realistic kit (fx.real).
import * as THREE from 'three';
import { look as P } from '../fx/real/index.js';
import { rnd } from '../fx/rand.js';
const { sin, cos, PI, max, min, floor, round } = Math, TAU = PI * 2;
const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), D = new THREE.Vector3(), E = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
const mix = (a, b, k) => a + (b - a) * k, ss = (a, b, x) => { x = min(1, max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, out3 = x => 1 - (1 - x) ** 3;
const every = (c, s) => floor(c.age / s) > floor((c.age - c.dt) / s);
const scat = (v, b, r, ry = r) => v.set(b.x + (rnd() * 2 - 1) * r, b.y + (rnd() * 2 - 1) * ry, b.z + (rnd() * 2 - 1) * r), low = (v, p, fx, y = 0) => v.set(p.x, fx.floor + y, p.z);
const basis = (n, u, v) => { u.set(n.y, n.z, n.x).cross(n).normalize(); v.crossVectors(n, u); };

const SOOT = [[0.10, 0.095, 0.09], [0.22, 0.21, 0.20]], GREY = [[0.36, 0.35, 0.34], [0.52, 0.51, 0.50]], DUST = [[0.50, 0.46, 0.40], [0.66, 0.62, 0.56]], MIST = [[0.86, 0.91, 0.96], [0.98, 1.0, 1.02]];
const R = {
  // fire
  lick: P({ kind: 'flame', life: [0.22, 0.38], size: [0.16, 0.26], up: [0, 0.2], grow: 1.15, heat: [0.85, 1.1], op: 0.9 }),
  burn: P({ kind: 'flame', life: [0.7, 1.25], size: [0.32, 0.56], grow: 1.1, heat: [0.8, 1.05], op: 0.9 }),
  wall: P({ kind: 'flame', life: [0.42, 0.68], size: [0.85, 1.2], up: [0.0, 0.3], grow: 1.05, heat: [0.85, 1.1], op: 1, speed: 1, spread: 0.12 }),
  core: P({ kind: 'boom', life: [0.26, 0.32], size: [1.0, 1.25], grow: 0.95, heat: [1.25, 1.5], op: 0.15, rot: [-3, 3], spin: [1, 4], speed: 1, spread: 0, pri: 1, tint: SOOT }),
  tail: P({ kind: 'boom', life: [0.34, 0.60], size: [0.85, 1.15], grow: 0.9, heat: [0.8, 1.15], op: [0.25, 0.5], rot: [-3, 3], jit: 0.16, speed: [0.2, 0.7], up: [0.2, 0.7], tint: SOOT }),
  blast: P({ kind: 'boom', life: [0.85, 1.25], size: [0.85, 1.15], grow: 1.5, heat: [1.0, 1.35], op: [0.5, 0.85], rot: [-0.5, 0.5], speed: [0.4, 1.3], up: [0.25, 0.7], drag: 2.6, tint: SOOT, pri: 1 }),
  spark: P({ kind: 'spark', life: [0.35, 1.0], size: [0.0045, 0.009], speed: [1.6, 5.5], up: [0.3, 1.8], grav: 6.5, drag: 1.3, stretch: 2.6, heat: [0.62, 0.9], spread: 0.75 }),
  ember: P({ kind: 'spark', life: [0.9, 2.2], size: [0.004, 0.008], speed: [0.2, 0.9], up: [0.4, 1.5], grav: 1.5, drag: 1.4, stretch: 0.5, heat: [0.6, 0.9], swirl: [0.5, 2] }),
  draw: P({ kind: 'spark', life: [0.25, 0.42], size: [0.003, 0.006], disc: [0.16, 0.34], jit: 0.1, stretch: 0.6, pull: 1, swirl: [3, 7], heat: [0.6, 0.9] }),
  soot: P({ kind: 'puff', life: [1.4, 2.6], size: [0.34, 0.6], grow: 1.9, speed: [0.1, 0.5], up: [0.5, 1.0], drag: 0.7, rot: [-0.5, 0.5], spin: [0, 0.25], op: [0.2, 0.42], tint: SOOT, delay: [0.2, 0.5] }),
  wisp: P({ kind: 'puff', life: [0.8, 1.6], size: [0.12, 0.22], grow: 2.4, speed: [0, 0.15], up: [0.35, 0.7], drag: 0.6, rot: [-1, 1], spin: [0, 0.4], op: [0.12, 0.28], tint: GREY }),
  // cold
  mist: P({ kind: 'puff', life: [1.2, 2.3], size: [0.30, 0.5], grow: 2.0, speed: 1, spread: 0.12, drag: 2.3, rot: [-0.4, 0.4], spin: [0, 0.2], op: [0.28, 0.5], tint: MIST, flat: 0.9 }),
  breath: P({ kind: 'puff', life: [0.5, 1.0], size: [0.10, 0.18], grow: 2.4, speed: [0.05, 0.3], up: [-0.35, -0.1], drag: 1.5, rot: [-2, 2], op: [0.16, 0.34], tint: MIST }),
  rime: P({ kind: 'mote', life: [0.7, 1.7], size: [0.0025, 0.006], speed: [0.2, 1.1], up: [-0.1, 0.5], drag: 2.4, grav: 0.45, op: [0.6, 1], tint: [[0.9, 0.97, 1.05], [1.2, 1.25, 1.3]] }),
  rimeIn: P({ kind: 'mote', life: [0.2, 0.36], size: [0.003, 0.006], disc: [0.12, 0.3], jit: 0.08, pull: 1, swirl: [2, 5], op: 1, tint: [[0.9, 0.97, 1.05], [1.2, 1.25, 1.3]] }),
  grains: P({ kind: 'mote', life: [0.35, 0.9], size: [0.003, 0.009], speed: [1.2, 3.8], up: [0.4, 1.8], grav: 9, drag: 0.7, op: [0.8, 1], tint: [[0.75, 0.85, 0.92], [1.1, 1.15, 1.2]] }),
  // stone and earth
  dust: P({ kind: 'puff', life: [1.0, 2.2], size: [0.30, 0.55], grow: 2.1, speed: 1, spread: 0.08, up: [0.1, 0.45], drag: 3.0, rot: [-0.6, 0.6], spin: [0, 0.25], op: [0.4, 0.68], tint: DUST }),
  haze: P({ kind: 'puff', life: [1.6, 2.8], size: [0.5, 0.85], grow: 1.7, speed: [0.05, 0.25], up: [0.05, 0.25], drag: 1, rot: [-1, 1], op: [0.10, 0.2], tint: DUST }),
  grit: P({ kind: 'mote', life: [0.5, 1.2], size: [0.004, 0.012], speed: [1.0, 3.6], up: [1.2, 3.4], grav: 9.5, drag: 0.4, op: 1, tint: [[0.16, 0.15, 0.13], [0.5, 0.47, 0.42]] }),
  crumb: P({ kind: 'mote', life: [0.45, 1.0], size: [0.004, 0.012], speed: [0.5, 1.8], up: [0.8, 2.2], grav: 9, op: 1, tint: [[0.04, 0.028, 0.018], [0.13, 0.09, 0.055]] }),
  // warm light
  mote: P({ kind: 'mote', life: [1.0, 2.4], size: [0.004, 0.009], speed: [0.02, 0.12], up: [0.06, 0.28], drag: 0.5, swirl: [0.2, 0.8], op: [0.8, 1], heat: [1.0, 2.2], tint: [[1.2, 0.62, 0.16], [1.3, 0.95, 0.45]] }),
  gild: P({ kind: 'mote', life: [0.55, 0.95], size: [0.003, 0.007], disc: [0.5, 1.1], jit: 0.5, pull: 1, swirl: [1, 2.6], op: [0.7, 1], heat: [0.2, 0.6], tint: [[0.7, 0.62, 0.5], [1.0, 0.85, 0.6]] }),
  halo: P({ kind: 'glow', life: 0.12, size: 1, heat: 0.5, op: 1 }),
  flash: P({ kind: 'glow', life: 0.13, size: 1, heat: 3, op: 1 }),
  // air
  lint: P({ kind: 'mote', life: [0.6, 1.3], size: [0.002, 0.005], speed: [0.6, 2.2], drag: 3, up: [0, 0.3], op: [0.5, 0.9], tint: [[0.6, 0.58, 0.55], [1, 0.98, 0.95]] }),
  gust: P({ kind: 'puff', life: [0.5, 0.95], size: [0.2, 0.36], grow: 2.2, speed: 1, spread: 0.2, drag: 3.6, rot: [-1, 1], op: [0.08, 0.18], tint: DUST }),
};

function zig(rib, a, b, amp, n) { rib.n = 0; let x = 0, y = 0, z = 0; for (let i = 0; i < n; i++) { const k = i / (n - 1), e = min(1, k * 5, (1 - k) * 5); x = x * 0.55 + (rnd() - 0.5) * amp; y = y * 0.55 + (rnd() - 0.5) * amp; z = z * 0.55 + (rnd() - 0.5) * amp; rib.set(i, a.x + (b.x - a.x) * k + x * e, a.y + (b.y - a.y) * k + y * e, a.z + (b.z - a.z) * k + z * e); } }
function arc(fx, a, b, w, life, amp) { const r = fx.stream('bolt', 0, w, life, { hold: 0.3 }); zig(r, a, b, amp, 14); return r; }
const follow = (l, p) => { l.x = p.x; l.y = p.y; l.z = p.z; };

export const ART = {
  spark_bolt: {
    cast: { start(fx, c) { fx.light('arc', c.o.x, c.o.y, c.o.z, 2.4, 0.45, 0.16); }, update(fx, c) { if (every(c, 0.03)) { scat(B, c.o, 0.09 + 0.05 * c.p); arc(fx, c.o, B, c.eyes ? 0.003 : 0.006, 0.06, 0.05); } } },
    travel: {
      start(fx, c) { c.a = c.keep(fx.stream('bolt', 0, 0.018 * (0.7 + 0.4 * c.v.size), 1)); c.a.manual = true; c.b = c.keep(fx.stream('bolt', 0, 0.007 * c.v.size, 1)); c.b.manual = true; c.l = c.keep(fx.light('arc', c.o.x, c.o.y, c.o.z, 3 + c.p, 0.5 + 0.4 * c.p, 1, 0, true, 0.8)); },
      update(fx, c) {
        const len = min(c.far, 1.0 + 0.9 * c.p); A.copy(c.pos).addScaledVector(c.d, -len); zig(c.a, c.pos, A, 0.10 * c.v.size, 20); B.copy(A).lerp(c.pos, 0.3 + 0.4 * rnd()); scat(C, B, 0.16 * c.v.size); zig(c.b, B, C, 0.06, 9);
        fx.one(R.halo, c.pos, null, 0.09 * c.v.size); if (every(c, 0.03)) fx.emit(R.spark, 1, c.pos, null, 0.7, null, 0, 0.25); follow(c.l, c.pos);
      },
      end(fx, c) { c.give(c.a); c.give(c.b); c.give(c.l); },
    },
    impact: { start(fx, c) {
      const k = c.v.size; A.copy(c.pos).addScaledVector(c.n, 0.03); fx.one(R.flash, A, null, 0.22 * k); fx.emit(R.spark, 12 + 26 * c.p, A, c.n, 1, null, 0, 0.8 + 0.3 * c.p); fx.emit(R.wisp, 2 + 2 * c.p, A, c.n, 0.6 * k); fx.mark('char', c.pos.x, c.pos.y, c.pos.z, 0.10 + 0.10 * c.p, { grow: 0.05, hold: 0.7, fade: 0.8, heat: 0.7 });
      for (let i = 0; i < 2 + round(c.v.forks); i++) { scat(B, A, 0.4 + 0.3 * c.p, 0.4).addScaledVector(c.n, 0.12); B.y = max(B.y, fx.floor + 0.02); arc(fx, A, B, 0.006 + 0.003 * k, 0.07 + rnd() * 0.12, 0.10); }
      fx.light('arc', A.x, A.y, A.z, 3.2 + 1.6 * c.p, 1.2 + 0.8 * c.p, 0.24, 0.02, false, 0.7); fx.jolt(0.1 + 0.14 * c.p);
    }, update(fx, c) { if (c.age < 0.16 + 0.15 * c.p && every(c, 0.045)) { scat(B, c.pos, 0.35, 0.3).addScaledVector(c.n, 0.1); B.y = max(B.y, fx.floor + 0.02); arc(fx, c.pos, B, 0.006, 0.06, 0.09); } } },
  },

  fireball: {
    cast: {
      start(fx, c) { c.l = c.keep(fx.light('fire', c.o.x, c.o.y, c.o.z, 3 + c.p, 0.35, 1, 0, true, 0.7)); },
      update(fx, c) { const s = c.v.size * (c.eyes ? 0.6 : 1) * (0.35 + 0.65 * c.u); fx.emit(R.lick, c.dt * 26, A.copy(c.o).setY(c.o.y - s * 0.35), null, s * 4.2); if (every(c, 0.045)) fx.one(R.core, c.o, c.d, s * 1.15, null, 0); fx.emit(R.draw, 70 * c.dt * (0.6 + c.p), c.o, null, 1, c.o); follow(c.l, c.o); c.l.k = (0.3 + 0.5 * c.p) * (0.3 + 0.7 * c.u); },
    },
    travel: {
      start(fx, c) { c.acc = 0; fx.jolt(0.06 + 0.1 * c.p, 0, -0.5); c.z = c.keep(fx.lens('heat', c.o.x, c.o.y, c.o.z, 0.5 + 0.4 * c.p, 0.9)); },
      update(fx, c, dt) {
        const s = c.v.size * (c.eyes ? mix(0.62, 1, min(1, c.far / 2)) : 1), v = c.def.travel.speed; if (every(c, 0.028)) fx.one(R.core, c.pos, D.copy(c.d).multiplyScalar(v), s * 1.35);
        const gap = s * 0.42; c.acc += v * dt; while (c.acc > gap) { c.acc -= gap; A.copy(c.pos).addScaledVector(c.d, -s * 0.35 - c.acc); fx.emit(R.tail, 1, A, null, s * 1.15); } fx.emit(R.wisp, dt * (10 + 14 * c.p), A, null, 1 + c.p); fx.emit(R.ember, dt * (16 + 40 * c.p), c.pos, null, 1); follow(c.l, c.pos); c.l.k = 0.55 + 0.55 * c.p; follow(c.z, c.pos); c.z.y += 0.25;
      },
      end(fx, c) { c.give(c.l); c.give(c.z); },
    },
    impact: { start(fx, c) {
      const r = c.v.radius, k = r / 1.5; A.copy(c.pos).addScaledVector(c.n, 0.16 * k); fx.one(R.flash, A, null, 0.9 * k); fx.emit(R.blast, 1, A, null, 1.35 * k, null, 0, 0.1); fx.emit(R.blast, 2 + 2.4 * c.p, A, c.n, 0.95 * k, null, 0, 0.7 + 0.5 * k); fx.emit(R.soot, 3 + 2 * c.p, A, c.n, 0.9 * k + 0.2);
      fx.emit(R.spark, 22 + 50 * c.p, A, c.n, 1.1, null, 0, 0.9 + 0.5 * c.p); fx.emit(R.ember, 12 + 26 * c.p, A, c.n, 1.1, null, 0.05, 1.8);
      c.low = c.pos.y - fx.floor < r; if (c.low) fx.mark('char', c.pos.x, fx.floor, c.pos.z, 0.55 * r, { grow: 0.12, hold: 1.5, fade: 1.6, heat: 1 }); if (Math.abs(c.n.y) < 0.7 || !c.low) fx.mark('char', c.pos.x, c.pos.y, c.pos.z, 0.42 * r, { grow: 0.1, hold: 1.2, fade: 1.4, heat: 0.9 });
      fx.lens('ring', A.x, A.y, A.z, r * 1.5, 0.7 + 0.4 * c.p, { life: 0.34 }); fx.lens('heat', A.x, A.y + 0.7 * k, A.z, 0.8 * k + 0.2, 1, { life: 2.0, tall: 1.4 });
      fx.light('fire', A.x, A.y + 0.1, A.z, 5 + 3 * c.p, 2.2 + 2.2 * c.p, 0.95, 0.05, false, 0.5); fx.jolt(0.3 + 0.5 * c.p);
    } },
    linger: { start(fx, c) { if (c.low) c.l = c.keep(fx.light('fire', c.pos.x, fx.floor + 0.35, c.pos.z, 3.2, 0.5, 1, 0, true, 0.9)); }, update(fx, c) {
      if (!c.low) return; const left = 1 - c.u; if (c.u < 0.72) fx.emit(R.burn, c.dt * (4 + 3.2 * c.v.burn) * (0.4 + left), scat(A, c.pos, c.v.radius * 0.34, 0).setY(fx.floor), null, (0.55 + 0.55 * c.p) * (0.5 + 0.6 * left)); c.l.k = (0.35 + 0.35 * c.p) * left ** 1.3;
      if (every(c, 0.16)) fx.emit(R.wisp, 1, scat(A, c.pos, c.v.radius * 0.3, 0).setY(fx.floor + 0.25), null, 1.3 + c.p); if (every(c, 0.12) && c.u < 0.8) fx.emit(R.ember, 1, A, null, 1, null, 0, 0.5);
    } },
  },

  flame_wave: {
    cast: { start(fx, c) { c.l = c.keep(fx.light('fire', c.o.x + c.d.x * 0.4, fx.floor + 0.3, c.o.z + c.d.z * 0.4, 2.6, 0.5, 1, 0, true, 0.8)); }, update(fx, c) { const w = c.v.width * 0.35; fx.emit(R.burn, c.dt * 34, A.copy(c.o).addScaledVector(c.r, (rnd() * 2 - 1) * w * c.u).addScaledVector(c.d, 0.35).setY(fx.floor), null, 0.5 + 0.5 * c.u); } },
    travel: {
      start(fx, c) { c.q = 0; c.q2 = 0; c.l.k = 1; fx.jolt(0.1 + 0.12 * c.p); c.z = c.keep(fx.lens('heat', c.o.x, 1.2, c.o.z, 0.5 + c.v.width * 0.3, 1.1)); },
      update(fx, c, dt) {
        const w = c.v.width * (0.45 + 0.55 * ss(0, 0.6, c.u)) * 0.5, h = c.v.size * (0.55 + 0.45 * ss(0, 0.3, c.u)) * (1 - 0.3 * ss(0.8, 1, c.u)); c.q += dt * (30 + 34 * c.p);
        while (c.q > 1) { c.q--; const s = rnd() * 2 - 1; A.copy(c.pos).addScaledVector(c.r, s * w).addScaledVector(c.d, -s * s * w * 0.4 + rnd() * 0.12).setY(fx.floor - 0.02); fx.emit(R.wall, 1, A, D.copy(c.d).multiplyScalar(1.5 + rnd() * 2.4), h * (0.98 - 0.4 * s * s)); if (rnd() < 0.4) fx.emit(R.ember, 1, A.setY(fx.floor + h * 0.6), UP, 1.1, null, 0, 1.2); }
        if (every(c, 0.10)) { A.copy(c.pos).addScaledVector(c.r, (rnd() * 2 - 1) * w * 0.8).setY(fx.floor + h * 1.1); fx.emit(R.soot, 1, A, UP, 0.55 + 0.4 * c.p); } c.q2 += dt * c.def.travel.speed; if (c.q2 > w * 0.75) { c.q2 = 0; fx.mark('char', c.pos.x, fx.floor, c.pos.z, w * 1.15, { grow: 0.15, hold: 0.9, fade: 1.2, heat: 0.75, amount: 0.5 }); }
        c.l.x = c.pos.x; c.l.y = fx.floor + 0.75; c.l.z = c.pos.z; c.l.r = 5 + 2.5 * c.p; c.l.k = 1.3 + 1.1 * c.p; follow(c.z, c.pos); c.z.y = fx.floor + h * 1.35;
      },
      end(fx, c) { c.give(c.l); c.give(c.z); },
    },
    impact: { start(fx, c) { const w = c.v.width * 0.5; for (let i = 0; i < 5 + 6 * c.p; i++) { A.copy(c.pos).addScaledVector(c.r, (rnd() * 2 - 1) * w).addScaledVector(c.d, (rnd() - 0.6) * 0.5).setY(fx.floor); fx.emit(R.burn, 1, A, null, 1.3 + 0.9 * c.p); fx.emit(R.soot, 0.6, A.setY(c.v.size), UP, 0.7); fx.emit(R.ember, 3, A, UP, 1.1); } fx.light('fire', c.pos.x, 0.5, c.pos.z, 4, 1.2 + 0.6 * c.p, 0.7, 0.05, false, 0.7); } },
    linger: { start(fx, c) { c.l = c.keep(fx.light('fire', mix(c.feet.x, c.pos.x, 0.65), 0.3, mix(c.feet.z, c.pos.z, 0.65), 3.5, 0.5, 1, 0, true, 0.9)); }, update(fx, c) { c.l.k = 0.45 * (1 - c.u); if (every(c, 0.07) && c.u < 0.6) { A.copy(c.feet).lerp(c.pos, 0.3 + 0.7 * rnd()).addScaledVector(c.r, (rnd() - 0.5) * c.v.width * 0.7).setY(fx.floor); fx.emit(R.burn, 1, A, null, (0.5 + 0.35 * c.p) * (1 - c.u * 0.6)); if (rnd() < 0.5) fx.emit(R.wisp, 1, A.setY(0.3), null, 1.5); } } },
  },

  lantern_light: {
    cast: { update(fx, c) { fx.emit(R.gild, 60 * c.dt, c.o, null, 0.22, c.o); fx.one(R.halo, c.o, null, 0.10 * c.u); } },
    impact: { start(fx, c) { c.to.copy(c.o); c.l = c.keep(fx.light('warm', c.o.x, c.o.y, c.o.z, c.v.radius * 1.7, 0.3, 1, 0, true, 0.10)); }, update(fx, c, dt) { sun(fx, c, dt, out3(c.u)); } },
    linger: { update(fx, c, dt) { sun(fx, c, dt, min(1, (c.T.linger - c.age) / 0.35)); } },
    end(fx, c) { fx.emit(R.ember, 8, c.to, null, 1, null, 0, 0.6); fx.emit(R.wisp, 2, c.to, null, 0.6); },
  },

  ice_shard: {
    cast: {
      start(fx, c) { c.cnt = round(c.v.count); for (let i = 0; i < c.cnt; i++) c.keep(fx.ice.get(0)); fx.mark('frost', c.o.x, c.o.y, c.o.z, 0.2, { grow: 0.3, hold: 0.2, fade: 0.6 }); },
      update(fx, c) { spears(fx, c, c.eyes ? E.copy(c.o).addScaledVector(c.d, 0.42) : c.o, out3(c.u), c.eyes ? 0.42 : 0.75); fx.emit(R.rimeIn, c.dt * (50 + 40 * c.p), c.o, null, 1, c.o); fx.emit(R.breath, c.dt * 16, c.o, null, c.eyes ? 0.55 : 0.8); },
    },
    travel: {
      start(fx, c) { c.a = c.keep(fx.stream('silk', 1, 0.05 + 0.04 * c.p, 0.34, { trail: true, gap: 0.12, glow: 0.8 })); },
      update(fx, c, dt) { spears(fx, c, c.pos, 1, c.eyes ? min(1, 0.42 + c.far * 0.3) : 1); A.copy(c.pos).addScaledVector(c.d, -c.v.size * 0.7); if (!c.eyes || c.far > 1) c.a.push(A.x, A.y, A.z); fx.emit(R.breath, dt * (26 + 26 * c.p), A, null, 0.75 + 0.4 * c.p); fx.emit(R.rime, dt * (40 + 50 * c.p), A, null, 1, null, 0, 0.3); },
      end(fx, c) { c.drop(); },
    },
    impact: { start(fx, c) {
      const k = 0.75 + 0.65 * c.p; A.copy(c.pos).addScaledVector(c.n, 0.05); fx.emit(R.grains, 26 + 40 * c.p, A, c.n, 1.1); fx.emit(R.rime, 16 + 20 * c.p, A, c.n, 1.1); D.copy(c.n).multiplyScalar(1.4); fx.emit(R.mist, 3 + 3 * c.p, A, D, 0.5 + 0.3 * c.p, null, 0, 1); fx.mark('frost', c.pos.x, c.pos.y, c.pos.z, 0.22 + 0.24 * c.p, { grow: 0.55, hold: 0.7, fade: 0.9 });
      basis(c.n, B, C); const m = 4 + round(5 * c.p); for (let i = 0; i < m; i++) { const a = i / m * TAU + rnd() * 0.8, s = (0.08 + 0.17 * rnd()) * k; D.copy(c.n).multiplyScalar(0.5 + rnd() * 0.7).addScaledVector(B, cos(a) * 0.8).addScaledVector(C, sin(a) * 0.8); const x = fx.ice.get(0); x.style = rnd() * 0.5; x.at(c.pos.x + (B.x * cos(a) + C.x * sin(a)) * 0.03, c.pos.y + (B.y * cos(a) + C.y * sin(a)) * 0.03, c.pos.z + (B.z * cos(a) + C.z * sin(a)) * 0.03).scale(s * 1.3, s, s * 1.1).aim(D, a).timed(0.06, 0.8 + rnd() * 0.5, 0.35); }
      for (let i = 0; i < 6 + 9 * c.p; i++) { const s = 0.05 + rnd() * 0.10 * k; scat(E, D.set(0, 0, 0), 1.8); fx.ice.get(0).at(A.x, A.y, A.z).scale(s * 1.6, s, s * 1.2).aim(E, i).timed(0.01, 0.7 + rnd() * 0.5, 0.3).fling(c.n.x * 1.8 + E.x, 0.8 + rnd() * 1.8, c.n.z * 1.8 + E.z, 14, 0.25); }
      fx.light('cold', A.x, A.y, A.z, 2.4, 0.25 + 0.2 * c.p, 0.4); fx.jolt(0.14 + 0.2 * c.p);
    } },
    linger: { update(fx, c) { if (every(c, 0.11) && c.u < 0.7) { fx.emit(R.breath, 1, scat(A, c.pos, 0.12), null, 0.9); fx.emit(R.rime, 1, A, null, 1, null, 0, 0.2); } } },
  },

  frost_ring: {
    cast: { start(fx, c) { fx.mark('frost', c.feet.x, fx.floor, c.feet.z, 0.6, { grow: 0.3, hold: 0.2, fade: 0.5, flat: true }); }, update(fx, c) { low(A, c.feet, fx, 0.1); fx.emit(R.breath, c.dt * 30, scat(B, A, 0.35, 0.05), null, 1.4); fx.emit(R.rimeIn, c.dt * 90, A.setY(fx.floor + 0.1 + 0.8 * c.u), null, 2.4, A); if (c.eyes) { B.copy(c.feet).addScaledVector(c.d, 0.75).setY(fx.floor + 1.0); fx.emit(R.breath, c.dt * 12, scat(A, B, 0.4, 0.2), null, 1); } } },
    impact: {
      start(fx, c) {
        const r = c.v.radius; fx.mark('frost', c.feet.x, fx.floor, c.feet.z, r * 1.2, { grow: 0.55, hold: 1.0, fade: 1.3, flat: true });
        const m = round(c.v.count * 1.7); for (let i = 0; i < m; i++) { const a = i * 2.39996 + rnd() * 0.5, q = r * (0.62 + 0.42 * rnd() ** 0.6), big = i % 5 === 0 ? 1.25 : 0.7, s = c.v.size * (0.30 + rnd() * 0.5) * big, lean = 0.25 + rnd() * 0.75; if (c.eyes && cos(a) * c.d.x + sin(a) * c.d.z < -0.3) continue;
          const x = fx.ice.get(0); x.style = rnd() * 0.45; x.at(c.feet.x + cos(a) * q, fx.floor - 0.02, c.feet.z + sin(a) * q).scale(s * (0.9 + 0.7 * rnd()), s, s * (0.8 + 0.6 * rnd())).aim(D.set(cos(a) * lean + rnd() * 0.5 - 0.25, 1, sin(a) * lean + rnd() * 0.5 - 0.25), a).timed(0.16, 1.2 + rnd() * 0.7, 0.45, 0.04 + 0.30 * q / 3 + rnd() * 0.05); }
        const n = 12 + 9 * c.p; for (let i = 0; i < n; i++) { const a = i / n * TAU + rnd() * 0.4; A.set(cos(a), 0.02, sin(a)); B.copy(c.feet).addScaledVector(A, 0.35).setY(fx.floor + 0.14); fx.emit(R.mist, 1, B, A.multiplyScalar(r * (1.5 + rnd() * 1.0)), 0.75 + 0.4 * c.p); }
        fx.lens('ring', c.feet.x, fx.floor + 0.05, c.feet.z, r * 1.5, 0.8, { life: 0.45, n: UP }); fx.light('cold', c.feet.x, 0.6, c.feet.z, r * 2.2, 0.35 + 0.15 * c.p, 0.8, 0.2); fx.jolt(0.2 + 0.25 * c.p);
      },
      update(fx, c) { const r = c.v.radius * out3(c.u); for (let i = 0; i < 2; i++) { const a = rnd() * TAU; A.set(c.feet.x + cos(a) * r, fx.floor + 0.1, c.feet.z + sin(a) * r); fx.emit(R.grains, c.dt * (50 + 60 * c.p), A, UP, 1, null, 0, 0.5); fx.emit(R.rime, c.dt * (60 + 60 * c.p), A.setY(A.y + rnd() * 1.3), null, 1, null, 0, 0.4); } },
    },
    linger: { update(fx, c) { if (every(c, 0.09) && c.u < 0.75) { const a = rnd() * TAU, r = c.v.radius * (0.35 + rnd() * 0.65); A.set(c.pos.x + cos(a) * r, fx.floor + 0.12, c.pos.z + sin(a) * r); if (rnd() < 0.55) fx.emit(R.mist, 1, A, D.set(cos(a) * 0.25, 0, sin(a) * 0.25), 0.8); fx.emit(R.rime, 2, A.setY(fx.floor + rnd()), null, 1, null, 0, 0.2); } } },
  },

  freeze: {
    cast: { start(fx, c) { low(A, c.t, fx); fx.mark('frost', A.x, fx.floor, A.z, c.v.radius * 1.4, { grow: 0.5, hold: 0, fade: 0.4, flat: true }); }, update(fx, c) { low(B, c.t, fx, c.v.size * 0.55); fx.emit(R.rimeIn, c.dt * (120 + 80 * c.p), B, null, 2.8 + c.p, B); fx.emit(R.breath, c.dt * 40, scat(A, B, 0.35, 0.6), null, 1.6); } },
    impact: { start(fx, c) {
      const m = round(c.v.count * 1.5), h = c.v.size, r = c.v.radius; fx.mark('frost', c.pos.x, fx.floor + h * 0.5, c.pos.z, h * 0.95, { grow: 0.22, hold: c.T.linger, fade: 0.6 }); fx.mark('frost', c.pos.x, fx.floor, c.pos.z, r * 3, { grow: 0.8, hold: c.T.linger, fade: 1, flat: true });
      for (let i = 0; i < m; i++) { const tall = i % 3 === 0, a = i * 2.39996 + rnd() * 0.4, q = r * (tall ? 0.45 + 0.25 * rnd() : 0.7 + 0.5 * rnd()), s = h * (tall ? 0.5 + 0.38 * rnd() : 0.13 + 0.22 * rnd()), lean = tall ? -0.05 - 0.12 * rnd() : 0.3 + rnd() * 0.5, x = c.keep(fx.ice.get(0)); x.style = rnd() * 0.4; x.at(c.pos.x + cos(a) * q, fx.floor - 0.03, c.pos.z + sin(a) * q).scale(tall ? 0.95 : 0.7 + 0.4 * rnd(), s, tall ? 0.8 : 0.6 + 0.4 * rnd()).aim(D.set(cos(a) * lean, 1, sin(a) * lean), a * 2).timed(0.16, 1e6, 0, rnd() * 0.12); }
      for (let i = 0; i < 7 + 5 * c.p; i++) { const a = rnd() * TAU; D.set(cos(a) * 1.1, 0, sin(a) * 1.1); fx.emit(R.mist, 1, low(B, c.pos, fx, 0.15), D, 0.9 + 0.3 * c.p); } A.copy(c.pos).setY(fx.floor + h * 0.5); fx.emit(R.rime, 30 + 30 * c.p, A, null, 1.2, null, 0, 1.3); fx.emit(R.grains, 14 + 16 * c.p, A, null, 1); fx.light('cold', A.x, A.y, A.z, 3, 0.45, 0.5); fx.jolt(0.18 + 0.2 * c.p);
    } },
    linger: { update(fx, c) {
      if (every(c, 0.10)) { const a = rnd() * TAU, y = fx.floor + 0.2 + rnd() * c.v.size * 0.8; A.set(c.pos.x + cos(a) * c.v.radius * 0.8, y, c.pos.z + sin(a) * c.v.radius * 0.8); fx.emit(R.breath, 1, A, null, 1.5); fx.emit(R.rime, 1, A, null, 1, null, 0, 0.12); if (rnd() < 0.4) fx.emit(R.mist, 1, A.setY(fx.floor + 0.12), D.set(cos(a) * 0.35, 0, sin(a) * 0.35), 0.7); }
      if (c.u > 0.86) { const s = 0.012 * (c.u - 0.86) / 0.14; for (const x of c.h) x.x += sin(c.age * 90 + x.seed * 9) * s; if (every(c, 0.04)) fx.emit(R.grains, 3, scat(A, c.pos, 0.3, 0).setY(fx.floor + rnd() * c.v.size), null, 0.8, null, 0, 0.3); }
    } },
    end(fx, c) {
      for (const x of c.h) for (let i = 0; i < 2; i++) { const s = x.sy * (0.18 + 0.2 * rnd()); fx.ice.get(0).at(x.x, fx.floor + x.sy * (0.25 + 0.4 * i), x.z).scale(0.45 + 0.4 * rnd(), s, 0.4 + 0.3 * rnd()).aim(scat(D, UP, 0.8), i).timed(0.01, 0.8 + rnd() * 0.6, 0.35).fling((x.x - c.pos.x) * 4 + rnd() - 0.5, 0.6 + rnd() * 1.7, (x.z - c.pos.z) * 4 + rnd() - 0.5, 9, 0.2); }
      A.copy(c.pos).setY(fx.floor + c.v.size * 0.5); fx.emit(R.grains, 40 + 40 * c.p, A, null, 1.3); fx.emit(R.mist, 5, A, null, 1, null, 0, 0.6); fx.emit(R.rime, 20, A, null, 1.2); fx.jolt(0.25 + 0.15 * c.p);
    },
  },

  arc_slash: {
    cast: { start(fx, c) { fx.emit(R.lint, 8, c.o, c.d, 1, null, 0, 0.3); } },
    impact: {
      start(fx, c) { c.cnt = round(c.v.count); c.start.copy(c.o); for (let i = 0; i < c.cnt; i++) { const s = c.keep(fx.stream('slash', 1, c.v.size * (i === 1 ? 0.6 : 0.85), 1)); s.manual = true; s.n = 0; s.tilt = [0.42, -0.55, 1.35][i]; s.at0 = i * 0.07; s.dirn = i % 2 ? -1 : 1; } fx.jolt(0.1 + 0.2 * c.p, c.r.x > 0 ? 0.6 : -0.6); },
      update(fx, c) {
        for (const s of c.h) { const t = (c.age - s.at0) / 0.11, k = out3(min(1, max(0, t))); if (t <= 0) continue; const n = 26, span = 2.7 * k, ct = cos(s.tilt), st = sin(s.tilt), rad = c.v.radius * (c.eyes ? 1.15 : 1), lift = c.eyes ? (s.dirn < 0 ? -0.75 : 0.75) : 0.3, flat = c.eyes ? 0.5 : 0.95, fwd = (0.25 + 0.75 * c.p) * out3(c.u) * 0.9; s.n = 0;
          for (let i = 0; i < n; i++) { const a = s.dirn * (-1.35 + span - i / (n - 1) * span), x = sin(a), z = cos(a); A.copy(c.r).multiplyScalar(x * ct).addScaledVector(UP, -x * st).addScaledVector(c.d, z * (0.82 + 0.1 * c.p)); s.set(i, c.start.x + A.x * rad + c.d.x * fwd, c.start.y - 0.12 + A.y * rad, c.start.z + A.z * rad + c.d.z * fwd, A.x * flat, A.y * flat + lift, A.z * flat); if (i === 0 && t < 1) { B.set(s.p[0], s.p[1], s.p[2]); fx.emit(R.lint, c.dt * 160, B, A, 1, null, 0, 1.1); fx.emit(R.gust, c.dt * (14 + 20 * c.p), B, C.copy(A).multiplyScalar(1.6), 0.8); } }
          s.fade = ss(0.30, 1, (c.age - s.at0) / (c.T.impact - 0.05 - s.at0 * 0.4)); }
      },
      end(fx, c) { for (const s of c.h) s.on = false; c.h.length = 0; },
    },
    struck(fx, c) { fx.emit(R.lint, 14 + 16 * c.p, c.pos, c.d, 1.2); fx.emit(R.gust, 3 + 4 * c.p, c.pos, D.copy(c.d).multiplyScalar(1.6), 0.9); fx.lens('ring', c.pos.x, c.pos.y, c.pos.z, 0.5 + 0.5 * c.p, 0.6, { life: 0.26 }); low(A, c.pos, fx, 0.06); for (let i = 0; i < 3 + 4 * c.p; i++) { const a = (rnd() - 0.5) * 2.2; D.copy(c.d).multiplyScalar(cos(a) * 1.8).addScaledVector(c.r, sin(a) * 1.8); fx.emit(R.gust, 1, A, D, 1.1); } },
  },

  ground_slam: {
    cast: { update(fx, c) { const a = rnd() * TAU, r = c.v.radius * 0.6 * rnd(); A.set(c.feet.x + cos(a) * r, fx.floor + 0.01, c.feet.z + sin(a) * r); fx.emit(R.grit, c.dt * 60 * c.u, A, UP, 0.7, null, 0, 0.22); if (every(c, 0.1)) fx.emit(R.gust, 1, A.setY(0.05), D.set(-cos(a), 0, -sin(a)), 0.8); } },
    impact: { start(fx, c) {
      const r = c.v.radius; fx.mark('crack', c.feet.x, fx.floor, c.feet.z, r * 1.12, { grow: 0.14, hold: 1.3, fade: 1.2 }); const m = round(c.v.count * 1.5);
      for (let i = 0; i < m; i++) { const a = i / m * TAU + rnd() * 0.5, q = r * (0.12 + rnd() * 0.45), s = c.v.size * (0.22 + rnd() ** 2 * 0.95), sp = 0.6 + 1.7 * rnd() * (0.6 + c.p); fx.stones.get(1).at(c.feet.x + cos(a) * q, fx.floor + 0.03, c.feet.z + sin(a) * q).scale(s * (0.8 + rnd() * 0.6), s * (0.45 + rnd() * 0.4), s).timed(0.01, 1.3 + rnd() * 0.8, 0.4).fling(cos(a) * sp, 1.3 + rnd() * (1.5 + 2.0 * c.p), sin(a) * sp, 8, 0.22); }
      const slabs = 5 + round(5 * c.p); for (let i = 0; i < slabs; i++) { const a = i / slabs * TAU + rnd() * 0.5, q = r * (0.26 + 0.2 * rnd()), s = r * (0.09 + 0.08 * rnd()); fx.stones.get(1).at(c.feet.x + cos(a) * q, fx.floor + s * 0.12, c.feet.z + sin(a) * q).scale(s * 1.25, s * 0.5, s * 1.15).aim(D.set(-cos(a) * (0.35 + rnd() * 0.3), 1, -sin(a) * (0.35 + rnd() * 0.3)), a).timed(0.05, 1.4 + rnd() * 0.5, 0.5, 0.02); }
      const n = 10 + 7 * c.p; for (let i = 0; i < n; i++) { const a = i / n * TAU + rnd() * 0.4; if (c.eyes && cos(a) * c.d.x + sin(a) * c.d.z < -0.35) continue; A.set(cos(a), 0.05, sin(a)).multiplyScalar(r * (1.3 + rnd() * 1.4)); B.set(c.feet.x + cos(a) * r * 0.25, fx.floor + 0.16, c.feet.z + sin(a) * r * 0.25); fx.emit(R.dust, 1, B, A, 0.75 + 0.45 * c.p); }
      low(A, c.feet, fx, 0.1); fx.emit(R.haze, 2 + 2 * c.p, A, UP, 0.9 + 0.3 * c.p, null, 0.15); fx.emit(R.grit, 40 + 60 * c.p, A, UP, 1.2, null, 0, 0.8 + 0.4 * c.p); fx.lens('ring', c.feet.x, fx.floor + 0.12, c.feet.z, r * 1.7, 1.2, { life: 0.36, n: UP }); fx.jolt(0.6 + 0.4 * c.p, 0, -1);
      if (c.eyes) { B.copy(c.feet).addScaledVector(c.d, 0.55).setY(fx.floor + 0.9); fx.emit(R.haze, 2, B, null, 0.8, null, 0.22); fx.emit(R.grit, 12 + 20 * c.p, A, D.set(0, 1, 0), 0.9, null, 0.02, 1.4); }
    } },
    linger: { update(fx, c) { if (every(c, 0.16) && c.u < 0.4) { fx.emit(R.haze, 1, scat(A, c.pos, c.v.radius * 0.5, 0).setY(fx.floor + 0.15), null, 0.8); fx.emit(R.crumb, 2, A, UP, 0.8, null, 0, 0.3); } } },
  },

  bubble_shield: {
    cast: { start(fx, c) { fx.emit(R.lint, 14, low(A, c.feet, fx, 0.1), UP, 1, null, 0, 0.6); } },
    impact: {
      start(fx, c) { c.a = c.keep(fx.dome.get()); c.a.k = c.v.strength; c.a.hit(0, -1, 0); for (let i = 0; i < 9 + 5 * c.p; i++) { const a = i / 10 * TAU; low(A, c.feet, fx, 0.06); D.set(cos(a) * 2.2, 0, sin(a) * 2.2); fx.emit(R.gust, 1, A, D, 1); fx.emit(R.lint, 3, A, D.multiplyScalar(0.5), 1); } fx.jolt(0.06); },
      update(fx, c) { dome(c, fx); c.a.open = min(0.998, out3(c.u)); c.a.r = c.v.radius * (0.86 + 0.14 * out3(c.u) + 0.03 * sin(c.u * PI)); },
    },
    linger: { update(fx, c) { dome(c, fx); c.a.open = 1; c.a.r = c.v.radius; if (every(c, 0.12)) { const a = rnd() * TAU, y = rnd() * 1.6, q = c.v.radius * Math.sqrt(max(0.05, 1 - ((y - 0.92) / (c.v.radius * 1.08)) ** 2)); fx.emit(R.lint, 1, A.set(c.feet.x + cos(a) * q, fx.floor + y, c.feet.z + sin(a) * q), null, 0.9, null, 0, 0.12); } if (c.age > c.T.linger - 0.3) { const k = (c.age - c.T.linger + 0.3) / 0.3; c.a.pop = k * k; } } },
    strike(fx, c, x, y, z) { c.a.hit(x, y, z); A.set(c.a.hx, c.a.hy, c.a.hz).multiplyScalar(c.v.radius).add(B.set(c.a.x, c.a.y, c.a.z)); fx.emit(R.lint, 12, A, D.set(x, y, z), 1); fx.emit(R.gust, 2, A, D.normalize(), 0.7); fx.jolt(0.12); },
    end(fx, c) { fx.lens('ring', c.feet.x, c.a.y, c.feet.z, c.v.radius * 1.5, 0.6, { life: 0.35 }); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; low(A, c.feet, fx, 0.08); A.x += cos(a) * c.v.radius; A.z += sin(a) * c.v.radius; fx.emit(R.gust, 1, A, D.set(cos(a), 0, sin(a)), 1); } },
  },

  thorn_wall: {
    cast: { start(fx, c) { low(c.pos, c.t, fx); }, update(fx, c) { A.copy(c.pos).addScaledVector(c.r, (rnd() * 2 - 1) * c.v.width * 0.5).setY(fx.floor + 0.01); fx.emit(R.crumb, c.dt * (90 + 80 * c.p), A, UP, 1, null, 0, 0.8); if (every(c, 0.07)) fx.emit(R.haze, 1, A, null, 0.35); } },
    impact: {
      start(fx, c) {
        c.cnt = round(c.v.count); const w = c.v.width, h = c.v.size, life = c.T.impact + c.T.linger; c.lf = []; fx.mark('crack', c.pos.x, fx.floor, c.pos.z, w * 0.5, { grow: 0.3, hold: c.T.linger, fade: 0.8, amount: 0.8 });
        for (let i = 0; i < c.cnt; i++) {
          const v = c.keep(fx.stems.get(i % 4 === 3 ? 0.8 : 0, (0.015 + 0.009 * c.p) * (0.75 + rnd() * 0.6), 1)), k = c.cnt > 1 ? i / (c.cnt - 1) * 2 - 1 : 0, s = i % 2 ? 1 : -1, z = (rnd() - 0.5) * 0.26, at = (o, x, y, q) => o.copy(c.pos).addScaledVector(c.r, x).addScaledVector(c.d, q).setY(fx.floor + y), lo = i % 3 === 2, reach = w * (lo ? 0.62 : 0.36) * s, top = h * (lo ? 0.62 : 1) * (0.85 + rnd() * 0.4) * (1 - 0.25 * k * k);
          at(A, k * w * 0.48, -0.06, z); at(B, k * w * 0.48 - reach * 0.35, top * 1.15, z + 0.16); at(C, k * w * 0.48 + reach * 0.75, top * 1.45, z - 0.18); at(D, k * w * 0.48 + reach * 0.95, top * (lo ? 0.05 : 0.5), z + (rnd() - 0.5) * 0.34); v.curve(A, B, C, D); v.at0 = rnd() * 0.22 + Math.abs(k) * 0.12; v.done = false;
          const n = round((12 + 6 * c.p)); for (let q = 0; q < n; q++) { const u = 0.10 + 0.88 * (q + rnd() * 0.6) / n; onCurve(v.p, u, E); scat(D, C.set(0, 0.25, 0), 1).normalize(); const petal = q % 7 === 3 && rnd() < 0.6, born = v.at0 + grownAt(u) + rnd() * 0.12; E.addScaledVector(D, v.r * 0.8); if (petal) for (let f = 0; f < 4; f++) { const a = f * PI / 2; B.set(cos(a) + D.x * 0.7, D.y * 0.8 + 0.4, sin(a) + D.z * 0.7); c.lf.push(fx.leaves.sprout(E, B, 0.014 + 0.006 * c.p, life - born - 0.2, { kind: 'petal', tint: 'petal', delay: born + 0.25 })); } else c.lf.push(fx.leaves.sprout(E, D, (0.042 + 0.036 * rnd()) * (0.8 + 0.4 * c.p), life - born - rnd() * 0.3, { kind: 'leaf', tint: rnd() < 0.06 ? 'dry' : 'leaf', delay: born })); }
        }
        fx.jolt(0.16 + 0.2 * c.p); for (let i = 0; i < 4 + 3 * c.p; i++) fx.emit(R.haze, 1, A.copy(c.pos).addScaledVector(c.r, (rnd() - 0.5) * w).setY(0.12), null, 0.6);
      },
      update(fx, c) { climb(fx, c, c.age); if (c.u < 0.7) fx.emit(R.crumb, c.dt * 60, A.copy(c.pos).addScaledVector(c.r, (rnd() - 0.5) * c.v.width).setY(fx.floor + 0.02), UP, 0.9, null, 0, 0.7); },
    },
    linger: { update(fx, c) { const left = c.T.linger - c.age; if (left < 0.45) { for (const v of c.h) v.grow = max(0, left / 0.45) ** 0.7; if (every(c, 0.03)) fx.leaves.scatter(2, scat(A, c.pos, c.v.width * 0.4, 0).setY(fx.floor + rnd() * c.v.size), null, 0.5, 0.034, { tint: rnd() < 0.5 ? 'dry' : 'leaf', kind: rnd() < 0.4 ? 'dry' : 'leaf' }); return; } climb(fx, c, c.age + c.T.impact); if (every(c, 0.7)) fx.leaves.scatter(1, scat(A, c.pos, c.v.width * 0.4, 0).setY(fx.floor + c.v.size * 0.8), null, 0.2, 0.03, { life: 2.4 }); } },
    end(fx, c) { if (c.lf) fx.leaves.wilt(c.lf, 0.3); c.lf = null; fx.leaves.scatter(14, low(A, c.pos, fx, 0.35), null, 1.2, 0.034, { jit: c.v.width * 0.35, tint: 'dry', kind: 'dry' }); },
  },

  heal_swirl: {
    cast: { start(fx, c) { c.l = c.keep(fx.light('warm', c.feet.x, fx.floor + 1.0, c.feet.z, 3.4 + c.p, 0.1, 1, 0, true, 0.06)); }, update(fx, c) { low(A, c.feet, fx, 0.3); fx.emit(R.gild, c.dt * 60, A.setY(fx.floor + 0.9), null, 0.8, A); c.l.k = 0.2 * c.u; } },
    impact: {
      start(fx, c) { fx.mark('skin', c.feet.x, fx.floor, c.feet.z, 0.55, { grow: c.T.impact, hold: 0, fade: 0.4, amount: 0.9 + 0.5 * c.p }); },
      update(fx, c, dt) {
        const w = sin(min(1, c.u * 1.15) * PI) ** 0.7; c.l.x = c.feet.x + (c.eyes ? c.d.x * 0.35 : 0); c.l.y = fx.floor + 0.5 + c.u * 1.2; c.l.z = c.feet.z + (c.eyes ? c.d.z * 0.35 : 0); c.l.k = (1.2 + 0.8 * c.p) * w; if (every(c, 0.09)) { const s = rnd() < 0.5 ? -1 : 1; B.copy(c.feet).addScaledVector(c.d, c.eyes ? 0.8 : 0).addScaledVector(c.r, s * (0.25 + 0.35 * rnd()) * (c.eyes ? 1.5 : 1)).setY(fx.floor + 0.7 + c.u * 0.8 + 0.3 * rnd()); fx.one(L.shaft, B, null, 0.7 + 0.5 * c.p); } if (every(c, 0.1)) fx.one(L.bloom, A.set(c.feet.x + (c.eyes ? c.d.x * 0.7 : 0), fx.floor + 0.35 + c.u * 0.95, c.feet.z + (c.eyes ? c.d.z * 0.7 : 0)), null, (c.eyes ? 1.0 : 0.8) * (0.7 + 0.3 * c.p)); const a = rnd() * TAU, r = c.v.radius * (0.5 + 0.9 * rnd());
        A.set(c.feet.x + cos(a) * r, fx.floor + 0.1 + rnd() * c.v.size * 0.9, c.feet.z + sin(a) * r); fx.emit(R.mote, dt * (70 + 90 * c.p), A, UP, 1, c.feet, 0, 1); if (c.eyes) { A.copy(c.feet).addScaledVector(c.d, 0.55 + rnd() * 1.1).addScaledVector(c.r, (rnd() * 2 - 1) * 0.8).setY(fx.floor + 0.9 + rnd() * 1.0); fx.emit(R.mote, dt * (60 + 70 * c.p), A, UP, 0.8, c.feet, 0, 0.8); }
      },
      end(fx, c) { c.give(c.l); },
    },
    linger: { update(fx, c) { if (every(c, 0.05)) { A.copy(c.pos).addScaledVector(c.d, c.eyes ? 0.9 : 0); fx.emit(R.mote, 1, scat(B, A, 0.5, 0).setY(fx.floor + 0.8 + rnd() * 1.1), UP, 1); } } },
  },

  mend_object: {
    cast: { start(fx, c) { fx.mark('seam', c.t.x, c.t.y, c.t.z, c.v.radius * 1.15, { grow: 0.28, hold: 1.0, fade: 0.3, heat: 0.12 }); }, update(fx, c) { fx.emit(R.lint, c.dt * 40, scat(A, c.t, c.v.radius * 0.8), null, 1, null, 0, 0.2); } },
    impact: {
      start(fx, c) {
        const r = c.v.radius; c.bits = []; const n = round(c.v.bits * 1.3); for (let i = 0; i < n; i++) { const a = i * 2.39996, q = r * (0.9 + rnd() * 0.9), s = 0.018 + rnd() ** 2 * 0.055, x = c.keep(fx.stones.get(rnd() < 0.7 ? 3 : 0)); x.scale(s * (0.8 + rnd()), s * (0.35 + rnd() * 0.5), s * (0.8 + rnd() * 0.8)); x.fx = c.pos.x + cos(a) * q; x.fy = fx.floor + 0.02 + (i % 3 ? 0 : rnd() * 0.5); x.fz = c.pos.z + sin(a) * q; x.tx = (rnd() * 2 - 1) * r * 0.4; x.ty = (rnd() * 2 - 1) * r * 0.7; x.t0 = 0.05 + rnd() * 0.4; x.ar = a; x.y = x.fy; x.x = x.fx; x.z = x.fz; c.bits.push(x); }
        fx.emit(R.gild, 30 + 50 * c.p, c.pos, null, r * 1.4, c.pos); c.l = c.keep(fx.light('warm', c.pos.x, c.pos.y, c.pos.z + 0.2, 1.8 + c.p, 0.1, 1, 0, true, 0.1)); fx.mark('seam', c.pos.x, c.pos.y, c.pos.z, r * 1.15, { grow: 0.05, hold: 0.8, fade: 0.35, heat: 0.7 });
      },
      update(fx, c) {
        const T = c.def.impact.hitAfter; for (const x of c.bits) { const u = ss(0, 1, (c.age - x.t0) / (T - x.t0)), k = u * u, lift = sin(u * PI) * (0.25 + 0.2 * rnd() * 0), a = x.ar + u * 2.2, q = 1 - k; x.at(c.pos.x + x.tx * k + (x.fx - c.pos.x) * q * cos(u * 1.1) - (x.fz - c.pos.z) * q * sin(u * 1.1), mix(x.fy, c.pos.y + x.ty, k) + lift, c.pos.z + (x.fz - c.pos.z) * q * cos(u * 1.1) + (x.fx - c.pos.x) * q * sin(u * 1.1) + 0.12 * k); D.set(sin(a * 3 + c.age * 4 * q), 1, cos(a * 2 + c.age * 3 * q)); x.aim(D, a + u * 5); x.grow = c.age > T ? max(0, 1 - (c.age - T) / 0.08) : 1; }
        if (every(c, 0.06) && c.age < T) fx.emit(R.gust, 1, scat(A, c.pos, c.v.radius, 0.3), D.copy(c.pos).sub(A).multiplyScalar(1.4), 0.55); c.l.k = 0.45 * ss(0.1, 0.8, c.age / T) * (1 - ss(1, 1.3, c.age / T));
      },
      end(fx, c) { c.bits = null; c.drop(); },
    },
    struck(fx, c) { const r = c.v.radius; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; fx.emit(R.gust, 1, c.pos, D.set(cos(a) * 1.3, sin(a) * 1.3, 0.3), 0.7); } fx.emit(R.lint, 22 + 16 * c.p, c.pos, null, 1.2, null, 0, 0.6); fx.emit(R.mote, 14 + 14 * c.p, scat(A, c.pos, r * 0.3), null, 1); fx.lens('ring', c.pos.x, c.pos.y, c.pos.z, r * 1.7, 0.7, { life: 0.3 }); fx.jolt(0.08 + 0.08 * c.p); },
    linger: { update(fx, c) { if (every(c, 0.09)) fx.emit(R.mote, 1, scat(A, c.pos, c.v.radius * 0.7), null, 1); } },
  },

  vine_pull: {
    cast: { start(fx, c) { fx.leaves.scatter(2 + 3 * c.p, c.o, c.d, 1.2, 0.022, { kind: 'slim' }); } },
    travel: {
      start(fx, c) { c.cnt = round(c.v.count); for (let i = 0; i < c.cnt; i++) { const v = c.keep(fx.stems.get(i % 3 === 2 ? 0.7 : 0, c.v.size * (i ? 0.36 : 0.5), 0.6)); v.ph = i * 2.1; } },
      update(fx, c, dt) { lash(fx, c, c.pos, 0.3 * (1 - c.u * 0.6)); if (every(c, 0.045)) fx.leaves.scatter(1, c.pos, null, 0.9, 0.024, { kind: rnd() < 0.6 ? 'slim' : 'leaf' }); },
    },
    impact: {
      start(fx, c) { c.a = c.keep(fx.stems.get(0, c.v.size * 0.45, 0.6)); c.coil = c.keep(fx.stems.get(0.3, c.v.size * 0.38, 0.6)); c.c3 = c.p > 0.5 ? c.keep(fx.stems.get(0, c.v.size * 0.34, 0.6)) : null; fx.leaves.scatter(8 + 12 * c.p, c.pos, null, 1.6, 0.026, { kind: 'slim' }); fx.emit(R.crumb, 8 + 10 * c.p, c.pos, null, 0.8, null, 0, 0.5); fx.emit(R.gust, 3, c.pos, null, 0.8); fx.jolt(0.15 + 0.15 * c.p, 0, 0.4); },
      update(fx, c) { lash(fx, c, c.pos, 0.04 + 0.10 * sin(c.u * 9) * (1 - c.u)); coil(c.a, c.pos, c.v.radius, 0, min(1, c.age / 0.14)); coil(c.coil, c.pos, c.v.radius, 2.4, min(1, c.age / 0.18)); if (c.c3) coil(c.c3, D.copy(c.pos).setY(c.pos.y - 0.2), c.v.radius, 4.1, min(1, c.age / 0.22)); if (every(c, 0.08)) fx.leaves.scatter(1, A.copy(c.o).lerp(c.pos, rnd()), null, 0.5, 0.022, { kind: 'slim' }); },
    },
    linger: { update(fx, c) { for (const v of c.h) v.grow = max(0, 1 - c.u); if (every(c, 0.05)) fx.leaves.scatter(1, A.copy(c.o).lerp(c.pos, rnd()), null, 0.4, 0.024, { kind: rnd() < 0.5 ? 'dry' : 'slim', tint: rnd() < 0.5 ? 'dry' : 'leaf' }); } },
  },

  blink_step: {
    cast: { start(fx, c) { A.copy(c.feet).setY(fx.floor + (c.eyes ? 1.5 : 0.95)).addScaledVector(c.d, c.eyes ? 0.9 : 0); c.z = c.keep(fx.lens('orb', A.x, A.y, A.z, 0.75 + 0.25 * c.p, 0.2, { tall: c.eyes ? 1 : 1.25 })); fx.emit(R.gust, 6 + 4 * c.p, A, null, 0.9, A, 0, 1); }, update(fx, c) { c.z.k = 0.3 + 1.5 * c.u; low(B, c.feet, fx, 0.06); for (let i = 0; i < 2; i++) { const a = rnd() * TAU; A.set(B.x + cos(a) * 0.8, B.y + rnd() * 1.5, B.z + sin(a) * 0.8); D.copy(B).sub(A).setY(0).multiplyScalar(3); fx.emit(R.lint, c.dt * 120, A, D, 1, null, 0, 0.6); } } },
    travel: {
      start(fx, c) { c.give(c.z); fx.lens('ring', c.feet.x, fx.floor + 1, c.feet.z, 1.1 + 0.4 * c.p, 1.3, { life: 0.35 }); c.to.copy(c.start); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; fx.emit(R.gust, 1, low(A, c.feet, fx, 0.08), D.set(cos(a) * 1.8, 0, sin(a) * 1.8), 1); } for (let i = 0; i < round(c.v.count); i++) { const s = c.keep(fx.stream('silk', 1, 0.05 + 0.07 * rnd(), 0.45, { trail: true, gap: 0.1, glow: 0.55 })); s.ox = (rnd() - 0.5) * 0.5; s.oy = (rnd() - 0.55) * 1.3; s.ph = rnd() * 6; } c.y = c.keep(fx.lens('orb', c.pos.x, c.pos.y, c.pos.z, 0.6, 1.3, { tall: 1.4 })); },
      update(fx, c, dt) { for (const s of c.h) if (s.push) { const w = sin(c.u * PI) * 0.22; s.push(c.pos.x + c.r.x * (s.ox + w * sin(s.ph + c.u * 7)), max(fx.floor + 0.08, c.pos.y - 0.25 + s.oy * (0.5 + 0.5 * sin(c.u * PI))), c.pos.z + c.r.z * (s.ox + w * sin(s.ph + c.u * 7))); } follow(c.y, c.pos); fx.emit(R.lint, dt * 160, scat(A, c.pos, 0.2, 0.6), null, 1, null, 0, 0.5); low(B, c.pos, fx, 0.06); fx.emit(R.gust, dt * 40, B, D.copy(c.d).setY(0), 0.9); },
      end(fx, c) { c.drop(); },
    },
    impact: { start(fx, c) { A.copy(c.feet).setY(fx.floor + (c.eyes ? 1.5 : 0.95)); if (c.eyes) A.addScaledVector(c.look, 1.1); fx.lens('ring', A.x, A.y, A.z, 1.3 + 0.5 * c.p, 1.5, { life: 0.42 }); fx.lens('orb', A.x, A.y, A.z, 0.8, 1.6, { life: 0.3, tall: c.eyes ? 1 : 1.25 }); for (let i = 0; i < 10 + 5 * c.p; i++) { const a = i / 12 * TAU; fx.emit(R.gust, 1, low(B, c.feet, fx, 0.08), D.set(cos(a) * 2.4, 0.1, sin(a) * 2.4), 1.3); } fx.emit(R.lint, 24 + 20 * c.p, A, null, 1.2, null, 0, 1.2); fx.jolt(0.18 + 0.14 * c.p); } },
  },
};

// ---------------------------------------------------------------- shared pieces
function sun(fx, c, dt, k) {
  A.copy(c.o).addScaledVector(c.r, c.eyes ? -1.15 : 0.34).addScaledVector(c.d, c.eyes ? 1.05 : 0); A.y = max(A.y + (c.eyes ? 0.62 : 0.42), fx.floor + 1.2) + 0.03 * sin(c.age * 1.6); c.to.lerp(A, 1 - Math.exp(-dt * 5)); const s = c.v.size * k; follow(c.l, c.to); c.l.k = (0.55 + 0.45 * c.p) * k;
  if (every(c, 0.04)) { fx.one(L.hot, c.to, null, s * 1.5); fx.one(L.lick, B.copy(c.to).setY(c.to.y - s * 0.25), null, s * 1.5); } if (every(c, 0.1)) fx.one(L.aura, c.to, null, s * 4); if (every(c, 0.12)) fx.emit(R.mote, 1, scat(B, c.to, 0.55, 0.4), null, 0.8); fx.emit(R.mote, dt * 14 * c.p, scat(B, c.to, 0.3 + 0.5 * c.p, 0.4), null, 0.9); if (every(c, 0.35)) fx.emit(R.ember, 1, c.to, null, 0.7, null, 0, 0.3);
}
const L = { hot: P({ kind: 'glow', life: 0.13, size: 1, heat: 14, op: 1, pri: 1 }), lick: P({ kind: 'flame', life: [0.22, 0.34], size: [0.7, 0.9], heat: [1.1, 1.4], op: 0, jit: 0.12, up: [0.05, 0.2] }), kindle: P({ kind: 'boom', life: 0.42, size: [2.4, 2.8], grow: 0.85, heat: [2.0, 2.5], op: 0, rot: [-3, 3], spin: [0.5, 1.5], up: [0.02, 0.1], tint: SOOT }), bloom: P({ kind: 'glow', life: 0.24, size: 1, heat: 0.5, op: 0.55 }), shaft: P({ kind: 'glow', life: [0.7, 1.0], size: [0.35, 0.6], heat: [0.4, 0.7], op: 0.3, up: [0.1, 0.3] }), aura: P({ kind: 'glow', life: 0.22, size: 1, heat: 0.4, op: 0.5 }) };
function spears(fx, c, at, grow, k) { const S = c.v.size * k; for (let i = 0; i < c.cnt; i++) { const x = c.h[i], lane = (i % 2 ? 1 : -1) * Math.ceil(i / 2), s = S * (1 - 0.13 * Math.abs(lane)); A.copy(at).addScaledVector(c.r, lane * 0.12 * (0.7 + k * 0.4)).addScaledVector(c.d, -Math.abs(lane) * 0.12 - s * 0.55); A.y += Math.abs(lane) * 0.035; D.copy(c.d).addScaledVector(c.r, lane * 0.03); x.at(A.x, A.y, A.z).scale(s * 0.62, s * grow, s * 0.62).aim(D, c.age * 5 + i); x.grow = grow; } }
function dome(c, fx) { c.a.x = c.feet.x; c.a.y = fx.floor + 0.92; c.a.z = c.feet.z; }
const G = u => u <= 0 ? 0 : u >= 1 ? 1 : 1 - (1 - u) ** 2.4, grownAt = g => 0.5 * (1 - (1 - g) ** (1 / 2.4));
function climb(fx, c, age) { for (const v of c.h) if (v.p && v.at0 !== undefined) v.grow = G((age - v.at0) / 0.5); }
function onCurve(p, g, o) { const m = 1 - g; for (let a = 0; a < 3; a++) o.setComponent(a, p[a] * m * m * m + 3 * p[3 + a] * g * m * m + 3 * p[6 + a] * g * g * m + p[9 + a] * g * g * g); return o; }
function lash(fx, c, end, sag) { for (let i = 0; i < c.cnt; i++) { const v = c.h[i], w = sin(v.ph + c.age * 14) * sag, w2 = cos(v.ph * 1.7 + c.age * 11) * sag; v.grow = 1; A.copy(c.o).addScaledVector(c.r, i ? 0.04 * (i % 2 ? 1 : -1) : 0); B.copy(A).lerp(end, 0.33).addScaledVector(c.r, w * 1.4); B.y += w2 + sag * 0.6; C.copy(A).lerp(end, 0.7).addScaledVector(c.r, -w * 1.2); C.y -= w2 * 0.8 - sag * 0.3; v.curve(A, B, C, end); } }
function coil(v, p, r, ph, g) { const y = ph ? 0.1 : -0.08; A.set(p.x + cos(ph) * r, p.y + y, p.z + sin(ph) * r); B.set(p.x + cos(ph + 1.9) * r * 2.6, p.y + y + 0.05, p.z + sin(ph + 1.9) * r * 2.6); C.set(p.x + cos(ph + 4.1) * r * 2.6, p.y + y + 0.12, p.z + sin(ph + 4.1) * r * 2.6); E.set(p.x + cos(ph + 6.6) * r * 0.9, p.y + y + 0.18, p.z + sin(ph + 6.6) * r * 0.9); v.curve(A, B, C, E); v.grow = g; }
