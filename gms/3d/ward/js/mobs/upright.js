// Creatures on two legs: feet first, then hips, a chain up to the face, two arms that reach.
import { Bones, Feet, wrap } from './rig.js';
import { CH, clamp, lerp, ss, restPole } from './quad.js';
const { sin, cos, PI, min, max, exp, hypot } = Math, TAU = PI * 2;
export const BIPED = { walk: { offsets: [0, 0.5], duty: 0.60, stride: 0.62, lift: 0.11 }, run: { offsets: [0, 0.5], duty: 0.42, stride: 1.05, lift: 0.17 } };
export class Upright {
  constructor(body, o) {
    this.o = o; const b = this.b = new Bones(body), n = this.n = b.name; this.body = body; const N = k => n[k];
    const leg = s => ({ hip: N(o.legs[0] + s), knee: N(o.legs[1] + s), foot: N(o.legs[2] + s), toe: o.toe, pole: o.kneePole.map((v, i) => i ? v : s === 'L' ? v : -v), restPole: restPole(b, N(o.legs[0] + s), N(o.legs[1] + s), N(o.legs[2] + s)), air: 0.05 });
    this.feet = new Feet(b, [leg('L'), leg('R')]); this.arms = ['L', 'R'].map((s, i) => ({ a: N(o.arms[0] + s), f: N(o.arms[1] + s), h: N(o.arms[2] + s), s: i ? -1 : 1, rest: restPole(b, N(o.arms[0] + s), N(o.arms[1] + s), N(o.arms[2] + s)), at: null, v: [0, 0, 0] }));
    this.c = Object.fromEntries(CH.map(k => [k, 0])); this.v = { ...this.c }; this.t = 0; this.run = 0; this.pace = 0; this.last = { yaw: null, y: 0 }; this.soft = {};
  }
  begin(m) { this.t = m.t; for (const k in this.c) { this.c[k] = 0; this.v[k] = 0; } this.last.yaw = null; for (const k in this.soft) this.soft[k].fill(0); }
  // a loose part: lags behind, wobbles, comes to rest. Returns its angle
  spring(k, want, dt, s = 120, d = 9, kick = 0) { const q = this.soft[k] ||= [0, 0]; dt = min(dt, 0.033); q[1] += (s * (want - q[0]) - d * q[1]) * dt + kick; q[0] += q[1] * dt; return q[0]; }
  settle(dt, want, quick) { const { c, v } = this; for (const k of CH) { const w = 13 * quick * (k === 'lid' ? 2.2 : 1), t = want[k] || 0, x = c[k] - t, e = exp(-w * dt), y = (v[k] + w * x) * dt; v[k] = (v[k] - w * y) * e; c[k] = t + (x + y) * e; } }
  walk(dt, root, { vx, vz, spin }) {
    const o = this.o, sp = hypot(vx, vz) / root.scale, r = ss(o.runAt * 0.8, o.runAt * 1.2, sp); this.run += (r - this.run) * (1 - exp(-dt * 7)); this.pace += (min(1, sp / 0.35) - this.pace) * (1 - exp(-dt * 9)); const g = r > 0.5 ? BIPED.run : BIPED.walk, k = o.stride || 1; this.feet.update(dt, root, { ...g, stride: g.stride * k * (0.75 + 0.3 * min(1.6, sp / o.runAt)), lift: g.lift * (o.lift || 1) }, vx, vz, spin); return this.feet.phase * TAU;
  }
  // dangling: 0..1 the legs hang in the air instead of standing
  update(dt, root, want, { vx = 0, vz = 0, spin = 0, quick = 1 } = {}) {
    this.t += dt; this.settle(dt, want, quick); const { c, b, n, o } = this, ph = this.walk(dt, root, { vx, vz, spin }), W = this.pace, R = this.run, L = o.leg; b.reset();
    const waddle = o.waddle ?? 1, bob = W * (-cos(ph * 2 + 0.8) * (0.018 + 0.03 * R)), sway = W * sin(ph + 0.4) * 0.05 * waddle, rollW = -W * sin(ph + 0.4) * 0.14 * waddle * (1 - 0.4 * R), tw = W * cos(ph) * 0.16, breath = sin(this.t * 1.9);
    b.turn(n[o.spine[0]], c.pitch + R * 0.18, c.yaw + tw, c.roll + rollW); b.move(n[o.spine[0]], c.side + sway, c.up + bob - c.squash * 0.35 * L + max(0, c.lift), c.fwd);
    b.turn(n[o.spine[1]], c.arch * 0.5 + breath * 0.012, c.bend * 0.5 - tw * 0.8, -rollW * 0.5); b.turn(n[o.spine[2]], c.arch * 0.5 + c.chest + breath * 0.018, c.bend * 0.5 - tw * 0.8, -rollW * 0.7);
    if (o.spine[3]) b.turn(n[o.spine[3]], c.neck - (c.pitch + c.arch) * 0.4, c.look * 0.4, c.tilt * 0.3);
    b.turn(n.head, c.nod - (c.pitch + c.arch + R * 0.18) * (o.spine[3] ? 0.45 : 0.7), c.look * (o.spine[3] ? 0.6 : 1), c.tilt * 0.7 - rollW * 0.2); if (n.jaw) b.turn(n.jaw, c.jaw * o.jawOpen);
    const dyaw = this.last.yaw === null ? 0 : wrap(root.yaw - this.last.yaw) / max(dt, 0.001); this.last.yaw = root.yaw; this.loose?.(dt, { c, b, n, ph, W, R, dyaw, bob, root });
    b.solve();
    const C = n[o.spine[2]] * 3, P = b.P;
    for (const q of this.arms) {
      const l = q.s > 0, k = clamp(l ? c.hl : c.hr), g = o.hang, sw = sin(ph + (l ? PI : 0)) * W * (0.13 + 0.10 * R), i = q.a * 3;
      const x = lerp(P[i] + q.s * g[0], P[C] + (l ? c.hlx : c.hrx), k), y = lerp(P[i + 1] + g[1] + 0.012 * sin(this.t * 1.9 + q.s) + max(0, sw) * 0.3, P[C + 1] + (l ? c.hly : c.hry), k), z = lerp(P[i + 2] + g[2] + sw, P[C + 2] + (l ? c.hlz : c.hrz), k);
      b.reach(q.a, q.f, q.h, x, y, z, [q.s * o.elbow[0], o.elbow[1], o.elbow[2]], q.rest); b.follow(q.h, q.f, (l ? c.wl : c.wr) * k, 0, 0);
    }
    this.carry?.(b, n);
    this.feet.apply(root, max(0, c.lift)); b.write();
  }
}
