// The filing mimic: a tower of drawers that hops, bites with whatever is open and posts what it cannot swallow. Import this file once and js/mobs knows the kind.
import * as THREE from 'three';
import { KINDS, LOOKS } from '../data.js';
import { ACTORS } from '../actors.js';
import { Bones } from '../rig.js';
const { sin, cos, PI, abs, max, min, exp } = Math, clamp = (x, a = 0, b = 1) => max(a, min(b, x)), ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, bell = u => sin(clamp(u) * PI);
KINDS.mimic = {
  name: 'Filing Mimic', body: '../station/mimic', twins: ['filing'],
  hp: 125, radius: 0.34, height: 1.25, walk: 0.8, run: 2.5, turn: 5, accel: 9, keep: 2.1, sight: 7, hearing: 3, cone: 1.4, leash: 8, poise: 0.38, flinch: 0.4, stagger: 1.7, notice: 1.4, defeat: 2.4, bolt: 0,
  attacks: {
    bite: { wind: 0.66, strike: 0.20, recover: 0.8, range: [0, 1.4], reach: 1.4, arc: 0.95, dmg: 10, push: 0.6, cool: 0.9, weight: 3 },
    post: { wind: 0.90, strike: 0.30, recover: 0.8, range: [1.4, 6.0], reach: 0.3, arc: 0.4, dmg: 4, push: 0.12, shots: { n: 3, kind: 'thorn', speed: 8.0, spread: 0.34, up: 0.6, r: 0.10 }, cool: 3.4, weight: 2.2 },
    slam: { wind: 0.85, strike: 0.40, recover: 1.0, range: [0.6, 2.6], reach: 1.2, arc: 3.2, sweep: true, dmg: 12, push: 1.0, lunge: 1.5, hop: 0.6, cool: 6, weight: 1.4, from: 4 },
  },
  scraps: 'fluff',
};
LOOKS.mimic = { zones: ['wood', 'stone', 'brass', 'tongue'], eye: ['#ffd05a', '#ff7a12'], pupil: [1.4, 1.2, 0.36], variants: [
  { name: 'Overdue', pal: ['#8a5236', '#8e90a6', '#d19a38', '#c9483a'], parts: ['bills'] }, { name: 'Pending', pal: ['#41558f', '#8e90a6', '#d19a38', '#c9483a'], parts: [] },
  { name: 'Misfiled', pal: ['#7c3a48', '#9a94a0', '#d19a38', '#5b7fd0'], parts: ['bills', 'ribbon'] }, { name: 'Final Notice', pal: ['#a8322a', '#7a7c92', '#e0b04a', '#7a3a80'], parts: ['ribbon'] } ] };

const idles = { mutter: { dur: 3.4 }, rummage: { dur: 3.0 }, peek: { dur: 2.8 } };
const L = new THREE.Vector3(), Q = new THREE.Quaternion();
// channels: open (four drawers), up, squash, lean (pitch), roll, yaw, tongue, lid, anger, lift
const CHAN = ['o0', 'o1', 'o2', 'o3', 'up', 'squash', 'pitch', 'roll', 'yaw', 'tongue', 'top', 'lid', 'anger'];
function want(b, u, t, self) {
  const o = { o0: 0.015, o1: 0.02 + 0.035 * max(0, sin(t * 7.3) * sin(t * 1.9)), o2: 0.01, o3: 0.01, lid: 0.12, anger: 0.5, tongue: 0.0 }, a = b.act, wind = b.phase === 'wind', st = b.phase === 'strike';
  if (a === 'idle') { if (b.sub === 'rummage') { const k = bell(u); for (let i = 0; i < 4; i++) o['o' + i] = 0.02 + 0.16 * k * max(0, sin(t * 6 + i * 1.7)); o.roll = 0.05 * sin(t * 9) * k; } else if (b.sub === 'peek') { const k = bell(u); o.o0 = 0.10 * k; o.yaw = 0.5 * sin(u * PI * 2); o.top = 0.25 * k; o.lid = 0.0; } else { o.o1 = 0.03 + 0.07 * max(0, sin(t * 8.1) * sin(t * 2.3 + 1)); o.roll = 0.02 * sin(t * 2); } }
  else if (a === 'notice') { const k = ss(0.1, 0.35, u) * ss(1, 0.85, u); o.up = 0.10 * bell(u * 3); for (let i = 0; i < 4; i++) o['o' + i] = 0.20 * k * (i % 2 ? 1 : 0.7); o.top = 0.6 * k; o.lid = -0.1; o.anger = k; }
  else if (a === 'bite') { if (wind) { const k = ss(0, 0.7, u); Object.assign(o, { o1: 0.10 * k, pitch: -0.30 * k, squash: 0.35 * k, top: 0.3 * k, anger: 1.1, roll: 0.012 * sin(t * 60) * k }); } else if (st) { const k = ss(0, 0.45, u); Object.assign(o, { o1: 0.10 + 0.34 * k, o2: 0.10 * k, pitch: -0.30 + 0.75 * k, tongue: k, anger: 1.2 }); } else { const k = 1 - ss(0, 0.6, u); Object.assign(o, { o1: 0.34 * k, pitch: 0.4 * k, tongue: 0.6 * k, lid: 0.25 }); } }
  else if (a === 'post') { if (wind) { const k = ss(0, 0.6, u); Object.assign(o, { squash: 0.6 * k, o2: -0.02, o3: -0.02, top: 0.15 * k * abs(sin(t * 30)), roll: 0.03 * sin(t * 40) * k, anger: 0.9 }); } else if (st) Object.assign(o, { o2: 0.24, o3: 0.18, o0: 0.05, pitch: -0.18, squash: -0.2, top: 0.7 }); else { const k = 1 - ss(0, 0.7, u); Object.assign(o, { o2: 0.24 * k, o3: 0.18 * k, top: 0.3 * k, lid: 0.3 }); } }
  else if (a === 'slam') { if (wind) Object.assign(o, { squash: ss(0, 0.6, u), pitch: 0.1, anger: 1.2 }); else if (st) Object.assign(o, { squash: -0.35, o0: 0.06, o1: 0.16, o2: 0.12, o3: 0.10, top: 0.5, anger: 1.2 }); else { const k = 1 - ss(0, 0.7, u); Object.assign(o, { squash: 0.8 * k, o1: 0.12 * k, o3: 0.2 * k, lid: 0.3 }); } }
  else if (a === 'hit') { const k = (1 - u) ** 1.4; Object.assign(o, { roll: -0.30 * k * (b.hitS || 0), pitch: 0.28 * k * (b.hitB || 0), o1: 0.12 * k, o2: 0.10 * k, top: 0.3 * k, lid: 0.45 }); }
  else if (a === 'stagger') { const k = ss(0, 0.08, u) * ss(1, 0.9, u); Object.assign(o, { roll: 0.20 * sin(t * 4.2) * k, pitch: 0.10 * cos(t * 4.2) * k, o0: 0.06, o1: 0.22 * k, o2: 0.16 * k, o3: 0.24 * k, tongue: k, lid: 0.5, anger: 0 }); }
  else if (a === 'taunt') Object.assign(o, { o0: 0.10 * max(0, sin(t * 11)), o1: 0.12 * max(0, -sin(t * 11)), o2: 0.10 * max(0, sin(t * 11)), o3: 0.12 * max(0, -sin(t * 11)), roll: 0.10 * sin(t * 5.5) });
  // files itself: every drawer out, one last wobble, then all of it at once
  else if (a === 'defeat') { const k = ss(0, 0.15, u), f = ss(0.72, 0.92, u); Object.assign(o, { roll: (0.20 * sin(t * 7) * (1 - f) + 0.2 * f) * k, o0: 0.20 * k, o1: 0.30 * k, o2: 0.26 * k, o3: 0.32 * k, top: 0.9 * k, squash: 0.9 * f, tongue: k, lid: 0.35 + 0.6 * f, anger: -0.3 }); }
  else if (a === 'arrive') Object.assign(o, { squash: 0.8 * (1 - ss(0, 0.4, u)), top: 0.5 * bell(u), o1: 0.12 * bell(u * 1.4), up: 0.08 * bell(u * 2) });
  else { o.anger = 0.8; o.o1 = 0.05 + 0.05 * abs(sin(t * 8)); }
  if (self.air > 0) o.anger = max(o.anger, 0.7); return o;
}
class Mimic {
  constructor(body, def) { const b = this.b = new Bones(body); this.n = b.name; this.def = def; this.idles = idles; this.c = { lift: 0, lid: 0, anger: 0, swell: 0 }; for (const k of CHAN) this.c[k] = 0; this.v = Object.fromEntries(CHAN.map(k => [k, 0])); this.t = 0; this.hop = 0; this.air = 0; }
  begin(m) { this.t = m.t; for (const k of CHAN) this.c[k] = this.v[k] = 0; this.c.lift = 0; this.hop = 0; }
  update(dt, root, brain, m) {
    this.t += dt; const { b, n, c, v } = this, o = want(brain, brain.u, this.t, this), sp = (brain.speed || 0) / root.scale, quick = brain.phase === 'strike' ? 34 : brain.act === 'hit' ? 26 : 14, h = min(dt, 0.033);
    for (const k of CHAN) { const w = k === 'lid' ? 26 : quick, d = (o[k] || 0) - c[k]; v[k] += (d * w * w - v[k] * w * 1.45) * h; c[k] += v[k] * h; }
    // gets about in hops: one every 0.42 seconds, feet together, drawers rattling
    const go = clamp(sp / 0.5); this.hop = go > 0.05 || this.hop % 1 > 0.05 && this.hop % 1 < 0.95 ? this.hop + dt * (1.6 + 0.45 * min(3, sp)) : 0; const p = this.hop % 1, y = go > 0.02 || p > 0.05 ? bell(p) : 0; this.air = y; c.lift = max(brain.air || 0, y * (0.07 + 0.05 * min(2.5, sp)));
    const sq = c.squash + (go > 0.05 ? 0.35 * (1 - bell(p)) - 0.15 : 0), rattle = 0.05 * go * max(0, cos(p * PI * 2)); b.reset(); b.move(n.root, 0, c.lift, 0); b.turn(n.body, c.pitch + 0.10 * go * cos(p * PI * 2), c.yaw, c.roll); b.move(n.body, 0, c.up - 0.10 * clamp(sq, -0.5, 1), 0);
    const close = 0.075 * clamp(sq, -0.3, 1); for (let i = 0; i < 4; i++) b.move(n['dr' + i], 0, -close * (3 - i) * 0.28, max(-0.02, c['o' + i] + rattle * (i % 2 ? 1 : 0.6))); b.move(n.head, 0, -close + 0.05 * c.top, 0); b.turn(n.head, -0.55 * c.top, 0, 0.10 * c.top * sin(this.t * 3)); b.move(n.tongue, 0, 0, -0.30 + 0.34 * clamp(c.tongue, 0, 1.2)); b.turn(n.tongue, 0.15 * sin(this.t * 9) * c.tongue, 0.2 * sin(this.t * 6) * c.tongue, 0);
    for (const [k, s] of [['toeFL', 1], ['toeFR', -1], ['toeBL', 1], ['toeBR', -1]]) b.turn(n[k], 0.7 * y, 0, s * 0.10 * sq); b.solve(); b.write();
    const q = brain.player; if (q) { const u = m.mat.uniforms.mbLook.value, i = n.dr0 * 3, k = n.dr0 * 4, dx = q.x - root.x, dz = q.z - root.z, s = sin(root.yaw), w = cos(root.yaw); L.set(dx * w - dz * s, q.y ?? 1.5, dx * s + dz * w).divideScalar(root.scale); L.x -= b.P[i]; L.y -= b.P[i + 1]; L.z -= b.P[i + 2]; L.applyQuaternion(Q.set(-b.Q[k], -b.Q[k + 1], -b.Q[k + 2], b.Q[k + 3])).normalize(); if (L.z < 0.45) { L.z = 0.45; L.normalize(); } u.lerp(L, 1 - exp(-dt * 10)).normalize(); }
  }
  shadows(m, put) { put(0, 0, 0.62, 0.74); put(0, 0, 0.44, 0.52, 0.7); }
}
ACTORS.mimic = Mimic;
