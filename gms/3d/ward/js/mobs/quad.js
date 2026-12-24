// How the four-legged ones move: feet first, body on top, and the rest (tail, ears) trailing behind.
import { Bones, Feet, wrap } from './rig.js';
const { sin, cos, PI, min, max, abs, exp } = Math, TAU = PI * 2;
export const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), lerp = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const bell = (u, a, b) => u <= a || u >= b ? 0 : sin((u - a) / (b - a) * PI), out = u => 1 - (1 - u) ** 3, back = u => 1 + 2.4 * (u - 1) ** 3 + 1.4 * (u - 1) ** 2;
export const wob = (t, s) => sin(t * 1.0 + s) * 0.5 + sin(t * 2.17 + s * 3.1) * 0.3 + sin(t * 0.43 + s * 1.7) * 0.4;

// Everything a pose can say. Missing = 0. Each settles at its own pace, so one pose always flows into the next.
export const CH = ['up', 'fwd', 'side', 'pitch', 'yaw', 'roll', 'arch', 'bend', 'chest', 'neck', 'nod', 'look', 'tilt', 'jaw', 'ears', 'flare', 'tail', 'curl', 'sway', 'lid', 'anger', 'rear', 'hl', 'hlx', 'hly', 'hlz', 'hr', 'hrx', 'hry', 'hrz', 'wl', 'wr', 'squash', 'lift', 'spin', 'tuck', 'swell', 'puff', 'hat', 'seat', 'wings', 'glid', 'gup', 'gpitch', 'groll', 'gside', 'gback', 'gheat', 'gsplay', 'paw'];
const zero = () => Object.fromEntries(CH.map(c => [c, 0]));

export const GAITS = {
  walk: { offsets: [0.25, 0.75, 0.0, 0.5], duty: 0.64, stride: 0.72, lift: 0.075 },
  trot: { offsets: [0.5, 0.0, 0.0, 0.5], duty: 0.52, stride: 1.05, lift: 0.10 },
  run: { offsets: [0.56, 0.66, 0.0, 0.10], duty: 0.36, stride: 1.75, lift: 0.14 },
};
export class Quad {
  constructor(body, o) {
    this.o = o; const b = this.b = new Bones(body), n = b.name; this.n = n; this.body = body;
    const leg = (a, k, f, toe, pole, air) => ({ hip: n[a], knee: n[k], foot: n[f], toe, pole, restPole: restPole(b, n[a], n[k], n[f]), air });
    this.feet = new Feet(b, [leg('armL', 'foreL', 'handL', 0.07, [0.25, -0.1, -1], 0.22), leg('armR', 'foreR', 'handR', 0.07, [-0.25, -0.1, -1], 0.22), leg('thighL', 'shinL', 'footL', o.toe ?? 0.2, [0.35, 0.1, 1], -0.28), leg('thighR', 'shinR', 'footR', o.toe ?? 0.2, [-0.35, 0.1, 1], -0.28)]);
    this.feet.legs[0].poleHand = [0.75, -0.8, -0.35]; this.feet.legs[1].poleHand = [-0.75, -0.8, -0.35]; this.c = zero(); this.v = zero(); this.tailN = Object.keys(n).filter(k => /^tail\d/.test(k)).length; this.tailA = new Float32Array(this.tailN * 2); this.tailV = new Float32Array(this.tailN * 2); this.ear = [0, 0]; this.earV = [0, 0]; this.last = { yaw: 0, vx: 0, vz: 0 }; this.t = o.seed || 0; this.run = 0; this.lean = 0; this.pace = 0;
  }
  // root { x, z, yaw, scale }; want: channel targets; quick: how fast poses follow (1 = normal)
  update(dt, root, want, { vx = 0, vz = 0, spin = 0, quick = 1, head = null } = {}) {
    const { c, v, b, n, o } = this, sp = Math.hypot(vx, vz) / root.scale; this.t += dt;
    for (const k of CH) { const w = 13 * quick * (k === 'lid' ? 2.2 : k === 'swell' ? 1.6 : 1), x = c[k] - (want[k] || 0), e = exp(-w * dt), y = (v[k] + w * x) * dt; v[k] = (v[k] - w * y) * e; c[k] = (want[k] || 0) + (x + y) * e; }     // critically damped
    const runT = ss(o.runAt * 0.75, o.runAt * 1.2, sp), trotT = ss(o.trotAt * 0.8, o.trotAt * 1.2, sp); this.run += (runT - this.run) * (1 - exp(-dt * 7)); this.pace += (min(1, sp / 0.5) - this.pace) * (1 - exp(-dt * 9));
    const g = runT > 0.5 ? GAITS.run : trotT > 0.5 ? GAITS.trot : GAITS.walk, k = o.stride || 1; this.gait = { ...g, stride: g.stride * k * (g === GAITS.run ? 1 + 0.10 * (sp - o.runAt) : 0.8 + 0.2 * min(1.5, sp / o.trotAt * 1.4)), lift: g.lift * (o.lift || 1) };
    const F = this.feet.legs; F[0].free = clamp(max(c.hl, c.rear * 1.6)); F[1].free = clamp(max(c.hr, c.rear * 1.6)); F[2].free = F[3].free = 0;
    this.feet.update(dt, root, this.gait, vx, vz, spin);
    const ph = this.feet.phase * TAU, R = this.run, W = this.pace * (1 - R), L = o.leg, air = c.lift;
    // body rides on the feet: two small bobs a stride when walking, one long flex when running
    const hv = o.heavy || 1, bobY = W * hv * (sin(ph * 2 + 0.6) * 0.014) + R * (sin(ph + 2.4) * 0.055), rollW = W * hv * sin(ph + 0.5) * 0.055, yawW = W * hv * sin(ph) * 0.05, flex = R * sin(ph + 0.9);
    const acc = ((vx - this.last.vx) * sin(root.yaw) + (vz - this.last.vz) * cos(root.yaw)) / max(dt, 0.001); this.last.vx = vx; this.last.vz = vz; this.lean += (clamp(acc * 0.02, -0.16, 0.16) - this.lean) * (1 - exp(-dt * 8)); const turn = clamp(spin * 0.16, -0.5, 0.5);
    b.reset();
    const rear = c.rear, breath = sin(this.t * (1.7 + 2.2 * R)) * (1 - 0.5 * W), sq = c.squash;
    const pitch = c.pitch - rear * o.rearPitch + flex * 0.13 - this.lean * 0.6; b.turn(n.hips, pitch, c.yaw + yawW, c.roll + rollW - turn * 0.25 * R);
    b.move(n.hips, c.side, c.up + bobY - rear * o.rearDrop - sq * 0.16 * L + air, c.fwd + rear * o.rearFwd);
    b.turn(n.spine, c.arch * 0.5 - flex * 0.24 + breath * 0.008 - rear * 0.10, c.bend * 0.5 + turn * 0.35 - yawW, -rollW * 0.6); b.turn(n.chest, c.arch * 0.5 + c.chest - flex * 0.20 + breath * 0.014 + rear * 0.06, c.bend * 0.5 + turn * 0.4 - yawW * 0.6, -rollW * 0.5);
    const hold = -(pitch + c.arch + c.chest - rear * 0.04 - flex * 0.44); b.turn(n.neck, c.neck + hold * 0.45, c.look * 0.45 + turn * 0.3, c.tilt * 0.3); b.turn(n.head, c.nod + hold * 0.5 + breath * 0.012 - bobY * 1.2, c.look * 0.55, c.tilt * 0.7); if (n.jaw) b.turn(n.jaw, c.jaw * 0.62);
    // trailing parts
    const dy = wrap(root.yaw - this.last.yaw) / max(dt, 0.001); this.last.yaw = root.yaw; const N = this.tailN, A = this.tailA, B = this.tailV;
    for (let i = 0; i < N; i++) {
      const u = i / (N - 1), wantY = c.sway * sin(this.t * 1.3 - u * 2.6) * 0.30 + c.curl * 0.5 + W * sin(ph - u * 2.4) * 0.12 - clamp(dy, -7, 7) * 0.075 * (1 - 0.3 * u) - c.bend * 0.4, wantX = c.tail * (o.tailUp || 0.3) * (1 - u * 0.5) + (u > 0.4 ? c.tail * 0.12 : 0) + R * (0.13 + 0.12 * sin(ph - u * 3)) + 0.03 * sin(this.t * 0.9 + u * 3) + (i === 0 ? -pitch * 0.85 - rear * 0.05 : 0) + (o.tailRest?.[i] || 0);
      for (const [j, w] of [[i * 2, wantY], [i * 2 + 1, wantX]]) { const s = 90 - 34 * u, d = 13 - 4 * u; B[j] += (s * (w - A[j]) - d * B[j]) * min(dt, 0.033); A[j] += B[j] * min(dt, 0.033); }
      b.turn(n['tail' + i], A[i * 2 + 1], A[i * 2], 0);
    }
    for (const s of [0, 1]) { const e = s ? n.earR : n.earL; if (e === undefined) break; const q = s ? -1 : 1, tw = (sin(this.t * 0.7 + s * 2.1) > 0.985 ? 0.5 : 0), w = -c.ears * 0.95 - R * 0.35 + tw * 0.5 + bobY * 3; this.earV[s] += (170 * (w - this.ear[s]) - 15 * this.earV[s]) * min(dt, 0.033); this.ear[s] += this.earV[s] * min(dt, 0.033); b.turn(e, this.ear[s], q * c.flare * 0.45, -q * (c.ears * 0.35 - c.flare * 0.15)); }
    this.extra?.(b, n, c, root);
    b.solve();
    // hands, when they are not standing on them: metres from the middle of the chest, in the creature's own space
    if (F[0].free > 0 || F[1].free > 0) {
      const C = n.chest, p = b.P, y = p[C * 3 + 1], z = p[C * 3 + 2], x = p[C * 3];
      for (const s of [0, 1]) { const l = F[s], q = s ? -1 : 1, h = s ? c.hr : c.hl, k = clamp(h); l.hand[0] = x + lerp(q * o.paw[0], s ? c.hrx : c.hlx, k); l.hand[1] = y + lerp(o.paw[1] + 0.012 * sin(this.t * 2.3 + s), s ? c.hry : c.hly, k); l.hand[2] = z + (o.pawZ || 0) + lerp(o.paw[2], s ? c.hrz : c.hlz, k); l.wrist = [lerp(0.9, s ? c.wr : c.wl, k), 0, 0]; }
    }
    this.feet.apply(root, max(0, air)); b.write();
    if (head) { this.b.point(n.head, this.body.marks.mouth.p, head); }
  }
}
export function restPole(b, a, k, f) { const R = b.rest, d = [0, 1, 2].map(i => R[f * 3 + i] - R[a * 3 + i]), l = Math.hypot(...d), e = d.map(v => v / l), m = [0, 1, 2].map(i => R[k * 3 + i] - R[a * 3 + i]), t = m[0] * e[0] + m[1] * e[1] + m[2] * e[2], p = m.map((v, i) => v - e[i] * t), q = Math.hypot(...p) || 1; return p.map(v => v / q); }
void abs;
