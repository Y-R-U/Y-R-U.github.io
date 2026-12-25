// Sitting and lying: hands that lie on something and stay there while the chest breathes, a small shift of weight now and then, feet that stand.
// pose(dt, sit, lie) after the rig, before the head; sit and lie are the shares of those two poses, 0..1.
import * as THREE from 'three';
import { bend } from './limb.js';
import { SEATED, LYING } from './poses.js';
const V = THREE.Vector3, Q = THREE.Quaternion, { min, max, abs, sin, atan2, exp, PI } = Math, clamp = (x, a, b) => x < a ? a : x > b ? b : x, E = new THREE.Euler(), eq = (q, x, y, z) => q.setFromEuler(E.set(x, y, z, 'YXZ'));
const ease = u => { u = clamp(u, 0, 1); return u * u * u * (10 + u * (6 * u - 15)); }, X = new V(1, 0, 0), Y = new V(0, 1, 0);

export function createRest(person, { R, axes, shapes, touch, woman = false, seats = woman ? (person.info.seed % 3 ? ['even'] : ['even', 'even', 'apart']) : ['thighs', 'lap', 'wrist', 'apart'], beds = ['belly', 'both', 'sides', 'low'] }) {
  const { rig } = person, B = rig.B, info = rig.info, S = person.meshes[0].parent.scale.x;
  const arm = ['l', 'r'].map((s, i) => ({ s, g: i ? -1 : 1, col: B['clavicle_' + s], up: B['upperarm_' + s], lo: B['lowerarm_' + s], hand: B['hand_' + s], thigh: B['thigh_' + s], calf: B['calf_' + s], foot: B['foot_' + s], ball: B['ball_' + s], tips: ['index', 'middle', 'ring', 'pinky', 'thumb'].flatMap(f => [1, 2, 3].map(k => B[`${f}_0${k}_${s}`])),
    hip: new V(), knee: new V(), heel: new V(), qf: new Q(), a: null, b: null, t: 9, d: 1, wait: 0, off: new V(), lies: false, step: { x: 0, z: 0, ax: 0, az: 0, bx: 0, bz: 0, t: 9 } }));
  const sway = [0, 1, 2, 3].map(() => ({ a: 0, b: 0, x: 0, t: 9, d: 1 })), to = (o, x, d) => { o.a = o.x; o.b = x; o.t = 0; o.d = d; };       // sideways, forward, turn, shoulders
  const st = { name: '', kind: '', next: 6 + R() * 8, hold: false, legs: true, get moving() { return sway.some(s => s.b !== s.x) || arm.some(a => a.t < a.d * 0.8 && a.a !== a.b); }, get arms() { return !!rig.opts.sit.arms; } }, low = () => rig.opts.sit.seat * S < 0.3, places = kind => kind === 'lie' ? beds : low() ? grounds : st.arms && !woman ? chairs : seats, grounds = ['knees', 'clasp'], chairs = [...seats, 'arms', 'arm'];
  function use(kind, name, now) {
    const set = kind === 'sit' ? SEATED : LYING; if (!set[name]) return; st.kind = kind; st.name = name;
    arm.forEach((a, i) => { const p = set[name][a.s]; a.then = null; if (p === a.b) return; if (!now && a.a !== a.b && a.wait <= 0 && a.t < a.d) { a.then = p; return; }      // a hand on its way gets there first
      a.a = now ? p : a.wait > 0 && a.a || a.b || p; a.b = p; a.t = 0; a.d = name === 'push' ? 0.6 : name === 'lift' ? 1.0 : kind === 'lie' ? 2.6 + R() * 1.2 : 1.15 + R() * 0.35 + (p.on === 'ground' || a.a.on === 'ground' ? 0.3 : 0); a.wait = now ? 0 : i * (kind === 'lie' ? 0.5 + R() * 0.8 : 0.18 + R() * 0.2); });
  }
  const clean = () => { for (const s of sway) s.a = s.b = s.x = 0; for (const a of arm) Object.assign(a.step, { x: 0, z: 0, ax: 0, az: 0, bx: 0, bz: 0, t: 9 }); };
  // seat.js brings somebody down: arms first, the legs are its own until they are there
  function begin(name) { clean(); st.kind = 'sit'; st.name = ''; for (const a of arm) a.b = null; use('sit', name, true); st.hold = true; st.legs = false; st.next = 5 + R() * 8; }
  const calm = () => { for (const s of sway) to(s, 0, 0.32); };
  function shift(kind) {
    const k = kind === 'sit' ? 1 : 0.6, d = 1.1 + R() * 0.7; to(sway[0], (R() < 0.5 ? -1 : 1) * (0.35 + R() * 0.65) * k, d); to(sway[1], (R() - 0.5) * 2 * k, d * 1.1); to(sway[2], (R() - 0.5) * 2 * k, d); to(sway[3], (R() - 0.5) * 2 * k, d * 1.25);
    if (kind === 'sit' && R() < 0.6) { const f = arm[R() < 0.5 ? 0 : 1].step; f.ax = f.x; f.az = f.z; f.bx = (R() - 0.3) * 0.03; f.bz = (R() - 0.6) * 0.09; f.t = 0; }
    if (R() < (kind === 'sit' ? 0.55 : 0.8)) { const l = places(kind), n = l[Math.floor(R() * l.length)]; if (n !== st.name) use(kind, n); }
  }
  // ---- places in the space of the body group ----
  const qr = new Q(), qp = new Q(), qc = new Q(), qa = new Q(), qb = new Q(), q1 = new Q(), q2 = new Q(), h = new Q(), pp = new V(), cp = new V(), v = new V(), w = new V(), at = new V(), dir = new V(), face = new V(), pole = new V(), t0 = new V(), M = new THREE.Matrix4(), c = new V(), sh = new V(), out = new V(), tips = Array.from({ length: 15 }, () => new Q());
  const turn = (b, q, k) => { if (k >= 1) b.quaternion.copy(q); else b.quaternion.slerp(q, k); };
  function hips() { qr.copy(B.Root.quaternion); pp.copy(B.pelvis.position).applyQuaternion(qr).add(B.Root.position); qp.copy(qr).multiply(B.pelvis.quaternion); }
  function chest() { hips(); cp.copy(pp); qc.copy(qp); for (const b of spine) { cp.add(v.copy(b.position).applyQuaternion(qc)); qc.multiply(b.quaternion); } }
  const spine = [B.spine_01, B.spine_02, B.spine_03];
  function spot(p, a, breath, o, out) {      // where a hand of arm `a` lies in the rest `p`
    if (p.on === 'belly' || p.on === 'bed') { const z = o.hinge + 0.02, y = p.on === 'bed' ? o.surface + 0.052 : o.surface + info.belly + sin(o.back) * 0.10 + 0.042 + 0.010 * breath; return out.set(a.g * (p.on === 'bed' ? info.hipw + 0.085 : 0) + a.g * p.at[0], y + p.at[1], z + p.at[2]); }
    if (p.on === 'arms') { const r = rig.opts.sit.arms; return out.set(a.g * r[0] / S + a.g * p.at[0], r[1] / S + 0.034 + p.at[1], r[2] / S + p.at[2]); }      // arms: [out, up, forward] of the arm rest from where the person sits down
    if (p.on === 'ground') return out.set(a.g * p.at[0], p.at[1], p.at[2]);
    if (p.on === 'knee') return out.copy(a.knee).add(w.set(a.g * p.at[0], p.at[1], p.at[2]));
    const l = arm[p.on === 'l' ? 0 : 1]; const n = up(l); return out.copy(l.hip).lerp(l.knee, p.t).addScaledVector(n, info.thigh + 0.030 + p.at[1]).add(w.set(a.g * p.at[0], -n.z * p.at[2], n.y * p.at[2]));
  }
  // straight away from the top of a thigh, whether it is level already or still on its way
  const nn = new V(), up = l => { const y = l.knee.y - l.hip.y, z = l.knee.z - l.hip.z, d = Math.hypot(y, z) || 1; return nn.set(0, max(0.05, z) / d, max(0, -y) / d).normalize(); };
  const mix = (p, q, k, g, key, out) => { const x = p[key], y = q[key]; return out.set((x[0] + (y[0] - x[0]) * k) * g, x[1] + (y[1] - x[1]) * k, x[2] + (y[2] - x[2]) * k); };

  // the arm as it hangs now: from there the hand travels to its place in one line, and not each joint for itself
  const w0 = new V(), h0 = new Q(), e0 = new V();
  function from(a) { qb.copy(qc).multiply(a.col.quaternion); sh.copy(a.col.position).applyQuaternion(qc).add(cp).add(v.copy(a.up.position).applyQuaternion(qb)); qb.multiply(a.up.quaternion); w0.copy(a.lo.position).applyQuaternion(qb); e0.copy(w0); qb.multiply(a.lo.quaternion); w0.add(v.copy(a.hand.position).applyQuaternion(qb)); h0.copy(qb).multiply(a.hand.quaternion); v.copy(w0).normalize(); e0.addScaledVector(v, -e0.dot(v)); e0.z -= 0.01; e0.normalize(); w0.add(sh); }

  function pose(dt, sit, lie) {
    const kind = lie > sit ? 'lie' : 'sit', K = max(sit, lie); if (K <= 0.001) { for (const a of arm) a.lies = false; if (!st.hold) st.kind = ''; return; } const o = rig.opts[kind], breath = sin(rig.time * (kind === 'sit' ? 1.5 : 1.25));
    if (st.kind !== kind) { use(kind, places(kind)[0], true); clean(); }
    if (!st.hold && K > 0.99 && (st.next -= dt) < 0) { st.next = 11 + R() * 16; shift(kind); }
    for (const s of sway) { s.t += dt; s.x = s.a + (s.b - s.a) * ease(s.t / s.d); }
    if (sit > 0) { hips(); for (const a of arm) { a.hip.copy(a.thigh.position).applyQuaternion(qp).add(pp); q1.copy(qp).multiply(a.thigh.quaternion); a.knee.copy(a.calf.position).applyQuaternion(q1).add(a.hip); q1.multiply(a.calf.quaternion); a.heel.copy(a.foot.position).applyQuaternion(q1).add(a.knee); a.qf.copy(q1).multiply(a.foot.quaternion); } }
    // trunk: weight on one side, the shoulders stay about level
    const [x, f, y, r] = sway; const seated = kind === 'sit';
    B.Root.position.x += x.x * (seated ? 0.014 : 0.010) * K; if (seated) B.Root.position.y += abs(x.x) * 0.008 * K; B.pelvis.quaternion.multiply(eq(qa, 0, (seated ? 0.03 : 0.0) * y.x * K, (seated ? -0.034 : -0.012) * x.x * K));
    spine[0].quaternion.multiply(eq(qa, (seated ? 0.020 * f.x : 0) * K, y.x * 0.012 * K, (seated ? 0.030 : 0.010) * x.x * K)); spine[1].quaternion.multiply(eq(qa, (seated ? 0.026 * f.x + 0.012 - 0.006 * breath : 0) * K, y.x * 0.014 * K, (seated ? 0.014 * x.x + 0.016 * r.x : 0.012 * r.x) * K)); spine[2].quaternion.multiply(eq(qa, (seated ? -0.012 * breath : 0) * K, 0, (seated ? 0.020 : 0.014) * r.x * K));
    chest();
    if (sit > 0 && st.legs) for (const a of arm) {
      const s = a.step; s.t += dt; { const k = ease(s.t / 0.7); s.x = s.ax + (s.bx - s.ax) * k; s.z = s.az + (s.bz - s.az) * k; } a.hip.copy(a.thigh.position).applyQuaternion(qp).add(pp); at.copy(a.heel); at.x += a.g * s.x; at.z += s.z; at.y += s.t < 0.7 ? 0.018 * sin(PI * s.t / 0.7) : 0;
      pole.copy(a.knee).sub(a.hip); bend(qp, a.hip, a.calf.position, a.foot.position, at, woman ? pole : pole.set(pole.x, 0.25, 1), q1, q2); a.knee.copy(a.calf.position).applyQuaternion(q1).add(a.hip); qa.copy(qp).invert().multiply(q1); turn(a.thigh, qa, sit); qa.copy(q1).invert().multiply(q2); turn(a.calf, qa, sit); qa.copy(q2).invert().multiply(a.qf); turn(a.foot, qa, sit);
    }
    // arms: the hand is where it lies, shoulder and elbow follow from that
    for (const a of arm) {
      const g = a.g; let u; if (a.wait > 0) { a.wait -= dt; u = 0; } else { a.t += dt; u = a.t / a.d; if (u >= 1 && a.then) { a.a = a.b; a.b = a.then; a.then = null; a.t = u = 0; } } const k = ease(u), going = u < 1 && a.a !== a.b;
      spot(a.b, a, breath, o, at); const free = K < 1 && seated; if (free) from(a); if (going) { spot(a.a, a, breath, o, t0); at.lerpVectors(t0, at, k); at.y += 0.075 * sin(PI * k); at.z += 0.02 * sin(PI * k); if (a.a.on === 'ground' || a.b.on === 'ground') { const w = sin(PI * k ** (a.a.on === 'ground' ? 1.9 : 0.53)); at.x += g * 0.24 * w; at.y += 0.18 * w; at.z += 0.14 * w; }; } if (free) at.sub(w0).multiplyScalar(K).add(w0).addScaledVector(up(a), 0.05 * sin(PI * K)).setX(at.x + (a.b.on === 'ground' ? g * 0.30 * sin(PI * K) : 0)); else if (K < 1) at.y += 0.05 * sin(PI * K); mix(a.a, a.b, k, g, 'dir', dir).normalize(); mix(a.a, a.b, k, g, 'face', face); mix(a.a, a.b, k, g, 'pole', pole);
      face.addScaledVector(dir, -face.dot(dir)).normalize(); h.setFromRotationMatrix(M.makeBasis(dir, face, c.crossVectors(dir, face))).multiply(axes[g > 0 ? 0 : 1]); if (free) { h.slerp(h0, 1 - K); pole.normalize().lerp(e0, 1 - K); }
      const A = shapes[a.a.hand][g > 0 ? 0 : 1], C = shapes[a.b.hand][g > 0 ? 0 : 1]; for (let j = 0; j < 15; j++) { tips[j].copy(A[4 + j]); if (k > 0) tips[j].slerp(C[4 + j], k); }
      const on = a.b.on; out.set(0, 0, 0); if (on === 'l' || on === 'r' || on === 'arms') { const n = on === 'arms' ? Y : up(arm[on === 'r' ? 1 : 0]), d = touch.lay(g > 0 ? 0 : 1, at, h, tips, n, on === 'arms' ? rig.opts.sit.arms[1] / S : null, (a.a.over ? 1 - k : 0) + (a.b.over ? k : 0), (going ? 1 - sin(PI * k) : 1) * max(0, K * 4 - 3)); out.copy(n).multiplyScalar(K < 0.4 ? d * K * 2.5 : d); }
      // what lifts the hand off the cloth changes with the place it goes to: never from one picture to the next
      if (a.lies && K > 0) a.off.lerp(out, 1 - exp(-dt * 16)); else a.off.copy(out); a.lies = true; at.add(a.off);
      eq(qa, 0, -g * 0.03, g * ((seated ? 0.012 : 0.020) * breath + 0.010)); turn(a.col, qa, K); sh.copy(a.col.position).applyQuaternion(qc).add(cp); qb.copy(qc).multiply(a.col.quaternion); sh.add(v.copy(a.up.position).applyQuaternion(qb));
      // the ground is out of reach while the trunk is up: the arm grows long bit by bit and does not stop dead
      if (seated && (a.a.on === 'ground' || a.b.on === 'ground')) { const L = a.lo.position.length() + a.hand.position.length(), m = 0.80 * L, x = c.copy(at).sub(sh).length(); if (x > m) at.copy(sh).addScaledVector(c, (m + 0.185 * L * (1 - exp((m - x) / (0.185 * L)))) / x); }
      bend(qb, sh, a.lo.position, a.hand.position, at, pole, q1, q2, 0.992);
      // the elbow is a hinge: see solve() in index.js
      { v.copy(a.lo.position).normalize(); c.set(-1, 0, 0).addScaledVector(v, v.x).normalize().applyQuaternion(q1); v.applyQuaternion(q1); w.copy(a.hand.position).applyQuaternion(q2); out.crossVectors(v, w).normalize(); const cx = c.dot(out), cy = c.cross(out).dot(v), an = clamp(atan2(cy, cx), -1.2, 1.2) * 0.45; q1.premultiply(qa.setFromAxisAngle(v, an)); v.copy(a.hand.position).applyQuaternion(q1).normalize(); w.normalize(); q2.setFromUnitVectors(v, w).multiply(q1); }
      { v.copy(a.hand.position).normalize(); qa.copy(q2).invert().multiply(h); const an = 2 * atan2(v.x * qa.x + v.y * qa.y + v.z * qa.z, qa.w); q2.multiply(qa.setFromAxisAngle(v, atan2(sin(an), Math.cos(an)) * 0.6)); }
      qa.copy(qb).invert().multiply(q1); turn(a.up, qa, free ? ease(K * 2.5) : K); qa.copy(q1).invert().multiply(q2); turn(a.lo, qa, free ? ease(K * 2.5) : K); qa.copy(q2).invert().multiply(h); turn(a.hand, qa, free ? ease(K * 2.5) : K);
      for (let j = 0; j < 15; j++) turn(a.tips[j], tips[j], K);
    }
  }
  return Object.assign(st, { woman, pose, use, shift, begin, calm, arm, S });
}
