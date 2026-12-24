// Sitting down and getting up on feet that stay where they are: calves to the seat, trunk forward until the weight is over the feet, hips back and down, trunk up again; and the other way round.
// before(dt): the clock and the rig's own pose | after(dt): hips, trunk and legs over it. Between the two the rig is worked out as usual.    seat.k: share of sitting, for arms, head and hands
import * as THREE from 'three';
import { bend } from './limb.js';
const V = THREE.Vector3, Q = THREE.Quaternion, { min, max, abs, sin, cos, asin, atan2, sqrt, PI } = Math, clamp = (x, a, b) => x < a ? a : x > b ? b : x, lerp = (a, b, k) => a + (b - a) * k, wrap = a => atan2(sin(a), cos(a));
const ease = u => { u = clamp(u, 0, 1); return u * u * u * (10 + u * (6 * u - 15)); }, sm = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, X = new V(1, 0, 0), Y = new V(0, 1, 0), Z = new V(0, 0, 1);

export function createSeat(person, { steps, quiet, R, setPose, slow = 1 }) {
  const { rig, object } = person, B = rig.B, S = person.meshes[0].parent.scale.x, spine = [B.spine_01, B.spine_02, B.spine_03], SH = [0.36, 0.38, 0.26];
  const leg = ['l', 'r'].map((s, i) => { const l = steps.leg[i]; return { g: l.g, l, thigh: B['thigh_' + s], calf: B['calf_' + s], foot: B['foot_' + s], ball: B['ball_' + s], up: B['upperarm_' + s], x: 0, z: 0, yaw: 0, lift: 0, ax: 0, az: 0, ay: 0, bx: 0, bz: 0, by: 0, t: 9, d: 0.36, hip: new V(), knee: new V(), at: new V(), kyaw: 0, pole: new V() }; });
  const st = { on: false, phase: '', k: 0, lean: 0, t: 0, low: false }, stand = { hip: new V(), q: new Q() }, sit = { hip: new V(), q: new Q() }, from = { x: 0, z: 0, yaw: 0 }, mid = B.thigh_l.position.clone().add(B.thigh_r.position).multiplyScalar(0.5);
  let D = 1.9, L = 0, flipped = false, wait = 0, next = null;
  const q = new Q(), q1 = new Q(), q2 = new Q(), qp = new Q(), qb = new Q(), v = new V(), w = new V(), hip = new V(), pole = new V(), rel = new V();
  // hips, knees, ankles as the bones have them now, in the space of the body
  function read(to, feet) {
    q.copy(B.Root.quaternion); to.q.copy(q); v.copy(B.pelvis.position).applyQuaternion(q).add(B.Root.position); qp.copy(q).multiply(B.pelvis.quaternion); to.hip.copy(mid).applyQuaternion(qp).add(v);
    if (feet) for (const f of leg) { f.hip.copy(f.thigh.position).applyQuaternion(qp).add(v); q1.copy(qp).multiply(f.thigh.quaternion); f.knee.copy(f.calf.position).applyQuaternion(q1).add(f.hip); q1.multiply(f.calf.quaternion); f.at.copy(f.foot.position).applyQuaternion(q1).add(f.knee); q1.multiply(f.foot.quaternion); w.set(0, 0, 1).applyQuaternion(q1); f.kyaw = atan2(w.x, w.z); if (quiet.woman) f.pole.copy(f.knee).sub(f.hip); else f.pole.set(f.knee.x - f.hip.x, 0.25, 1); }
  }
  const rigAt = (n, o) => { setPose(n, o, true); rig.update(0, 0, null); };
  const local = () => { const c = cos(from.yaw), s = sin(from.yaw); for (const f of leg) { const dx = (f.l.x - from.x) / S, dz = (f.l.z - from.z) / S; f.x = dx * c - dz * s; f.z = dx * s + dz * c; f.yaw = wrap(f.l.yaw - from.yaw); f.lift = 0; f.t = 9; } };
  const here = () => { from.x = object.position.x; from.z = object.position.z; from.yaw = object.rotation.y; };
  const go = (f, x, z, yaw, late = 0) => { f.ax = f.x; f.az = f.z; f.ay = f.yaw; f.bx = x; f.bz = z; f.by = f.yaw + wrap(yaw - f.yaw); f.t = -late; };
  // how far the trunk has to lean for the weight to be over the feet while the hips are still over the edge of the seat
  function need() { const a = (leg[0].x * 0 + leg[0].z + leg[1].z) / 2, h = sit.hip.z * 0.92, k = (leg[0].knee.z + leg[1].knee.z) / 2; return st.low ? 0.66 : asin(clamp(((a + 0.03 - 0.10 * (h + k) - 0.14 * (k + a) / 2) / 0.66 - h) / 0.40, 0.42, 0.74)); }
  const kindOf = o => { st.low = (o?.seat ?? rig.opts.sit.seat * S) < 0.3; return o || rig.opts.sit; };

  function down(o) { kindOf(o); st.on = true; st.phase = 'come'; st.o = o; st.k = 0; next = null; wait = 0; const depth = o?.depth ?? rig.opts.sit.depth * S; steps.back = st.low ? 0 : clamp(depth - 0.28, 0, 0.15); steps.stay = true; }
  function begin() {
    here(); read(stand); local(); const back = rig.st.w; rigAt('sit', st.o); read(sit, true); rigAt('stand'); rig.st.w = back;
    L = need(); st.phase = 'down'; st.t = 0; flipped = false; D = (st.low ? 2.5 : 1.95) * slow; st.hands = false; quiet.begin(st.low ? 'prop' : quiet.arms && R() < 0.75 ? 'arms' : 'thighs');
  }
  function up() {
    if (st.on) { if (st.phase === 'come') leave(); else next = 'up'; return; } kindOf(); st.on = true; st.k = 1; next = null; st.phase = 'wait'; wait = 0; quiet.hold = true; quiet.calm(); }
  function rise() {
    here(); read(sit, true); for (const f of leg) { f.x = f.at.x; f.z = f.at.z; f.yaw = f.kyaw; f.lift = 0; v.copy(f.at).sub(f.hip).normalize(); f.pole.copy(f.knee).sub(f.hip); f.pole.addScaledVector(v, -f.pole.dot(v)).normalize(); }
    const depth = rig.opts.sit.depth * S; steps.back = st.low ? 0 : clamp(depth - 0.28, 0, 0.15); rigAt('stand'); steps.stand(); steps.dt = 0; steps.pose(1); read(stand); rigAt('sit');
    const c = cos(from.yaw), s = sin(from.yaw), first = sit.hip.x > 0 ? 1 : 0; for (const f of leg) { const dx = (f.l.x - from.x) / S, dz = (f.l.z - from.z) / S; go(f, dx * c - dz * s, dx * s + dz * c, wrap(f.l.yaw - from.yaw), f === leg[first] ? 0 : 0.30); }
    L = need(); st.phase = 'up'; st.t = 0; flipped = false; D = (st.low ? 2.6 : 2.05) * slow; quiet.hold = true; quiet.legs = false; quiet.use('sit', st.low ? 'lift' : quiet.arms ? 'arms' : 'push');
  }
  function leave() { st.on = false; st.phase = ''; st.lean = 0; steps.stay = false; quiet.hold = false; quiet.legs = true; }

  function before(dt) {
    if (st.phase === 'wait') { if (quiet.moving && (wait += dt) < 1.2) return; rise(); if (dt) st.k = 1; }      // hands that are on their way arrive first
    if (st.phase === 'come') { wait += dt; if (wait > 0.1 && steps.settled() && abs(wrap(object.rotation.y - steps.yaw)) < 0.30 || wait > 6) begin(); else return; }
    st.t += dt / D; if (!flipped && st.t * D > (st.phase === 'down' ? 0.25 : 0.36) * D) { flipped = true; setPose(st.phase === 'down' ? 'sit' : 'stand'); }
  }
  function after(dt) {
    const t = st.t, dn = st.phase === 'down', low = st.low; let z, y, l, turn, heel = 0, side = 0;
    if (dn) { z = low ? ease((t - 0.20) / 0.52) : ease((t - 0.05) / 0.64); y = low ? ease((t - 0.04) / 0.70) : ease((t - 0.10) / 0.60); l = sm(0, 0.42, t) * (1 - sm(low ? 0.74 : 0.60, 0.98, t)); turn = ease(t / 0.6); st.k = low ? ease((t - 0.20) / 0.35) : ease((t - 0.14) / 0.44); if (low) heel = 0.62 * sm(0.16, 0.44, t) * (1 - sm(0.60, 0.80, t)); if (low) side = sm(0.40, 0.66, t) * (1 - sm(0.80, 1, t)); }
    else { z = 1 - (low ? ease((t - 0.20) / 0.50) : ease((t - 0.26) / 0.54)); y = 1 - (low ? ease((t - 0.30) / 0.66) : ease((t - 0.34) / 0.58)); l = sm(0, 0.36, t) * (1 - sm(0.46, 0.96, t)); turn = 1 - ease((t - 0.35) / 0.6); st.k = 1 - (low ? ease((t - 0.58) / 0.40) : ease((t - 0.44) / 0.40)); if (low) heel = 0.62 * sm(0.18, 0.36, t) * (1 - sm(0.52, 0.80, t)); if (low) side = sm(0.05, 0.28, t) * (1 - sm(0.36, 0.62, t)); }
    if (dn && !low && t > 0.72 && leg[0].t > 8 && leg[1].t > 8) { const a = leg[0].at.z - leg[0].z > leg[1].at.z - leg[1].z ? 0 : 1; go(leg[a], leg[a].at.x, leg[a].at.z, leg[a].kyaw); go(leg[1 - a], leg[1 - a].at.x, leg[1 - a].at.z, leg[1 - a].kyaw, 0.30); }
    if (dn && low && !st.hands && t > 0.84) { st.hands = true; quiet.use('sit', 'knees'); }
    if (dn && low && t > 0.80 && leg[0].t > 8 && leg[1].t > 8) { go(leg[0], leg[0].at.x, leg[0].at.z, leg[0].kyaw); go(leg[1], leg[1].at.x, leg[1].at.z, leg[1].kyaw, 0.28); }
    for (const f of leg) if (f.t < 8) { f.t += dt; const u = clamp(f.t / f.d, 0, 1), k = ease(u); f.x = lerp(f.ax, f.bx, k); f.z = lerp(f.az, f.bz, k); f.yaw = lerp(f.ay, f.by, k); f.lift = 0.026 * sin(PI * u); }
    const lean = st.lean = l * L; hip.set(lerp(stand.hip.x, sit.hip.x, z), lerp(stand.hip.y, sit.hip.y, y), lerp(stand.hip.z, sit.hip.z, z));
    qb.copy(stand.q).slerp(sit.q, turn); qp.copy(B.pelvis.quaternion).multiply(q.setFromAxisAngle(X, lean * 0.52)); B.pelvis.quaternion.copy(qp); qp.premultiply(qb);
    for (let i = 0; i < 3; i++) { spine[i].quaternion.multiply(q.setFromAxisAngle(X, lean * 0.48 * SH[i])); if (side) spine[i].quaternion.multiply(q.setFromAxisAngle(Z, side * 0.13)); } for (const f of leg) f.up.quaternion.premultiply(q.setFromAxisAngle(X, -lean * (1 - st.k)));
    // never higher than the legs are long
    for (const f of leg) { v.copy(f.thigh.position).sub(mid).applyQuaternion(qp); const dx = hip.x + v.x - f.x, dz = hip.z + v.z - f.z, top = f.l.h + sqrt(max(0.01, f.l.max * f.l.max - dx * dx - dz * dz)) - v.y; if (hip.y > top) hip.y = top; }
    // the object may have gone on already: the body stays where it is in the room
    const o = object.rotation.y, c = cos(o), s = sin(o), dx = (from.x - object.position.x) / S, dz = (from.z - object.position.z) / S; rel.set(dx * c - dz * s, 0, dx * s + dz * c); q1.setFromAxisAngle(Y, from.yaw - o);
    for (const f of leg) {
      v.copy(f.thigh.position).sub(mid).applyQuaternion(qp); f.hip.copy(hip).add(v); const p = heel; w.copy(f.l.toe).applyQuaternion(q.setFromAxisAngle(X, p)).negate().add(f.l.toe).applyQuaternion(q2.setFromAxisAngle(Y, f.yaw)); v.set(f.x, f.l.h + f.lift, f.z).add(w); q2.multiply(q); // foot
      const tw = clamp(f.yaw, -1, 1), e = tw * 0.75; pole.set(sin(e), 0, cos(e)).lerp(f.pole, turn); if (low) pole.x += f.g * 0.22 * sin(PI * clamp(y, 0, 1)); q.setFromAxisAngle(Y, tw * 0.7 * (1 - turn)).multiply(qp); solve(f, q, v, q2); q.setFromAxisAngle(X, -p); f.ball.quaternion.copy(q);
    }
    v.copy(mid).applyQuaternion(qp).negate().add(hip); w.copy(B.pelvis.position).applyQuaternion(qb); v.sub(w); B.Root.position.copy(v).applyQuaternion(q1).add(rel); B.Root.quaternion.copy(q1).multiply(qb);
  }
  const k1 = new Q(), k2 = new Q(), kq = new Q();
  function solve(f, base, to, foot) { bend(base, f.hip, f.calf.position, f.foot.position, to, pole, k1, k2); f.thigh.quaternion.copy(kq.copy(qp).invert().multiply(k1)); f.calf.quaternion.copy(kq.copy(k1).invert().multiply(k2)); f.foot.quaternion.copy(kq.copy(k2).invert().multiply(foot)); }
  // over? then the rig, rest.js and step.js carry on from the same place
  function finish() {
    if (!st.on || st.phase === 'come' || st.t < 1 || leg.some(f => f.t < f.d)) return false; const was = st.phase; read(sit); leave();
    if (was === 'up') { const o = object.position, c = cos(object.rotation.y), n = sin(object.rotation.y); at0.x = o.x + (sit.hip.x * c + sit.hip.z * n) * S; at0.z = o.z + (sit.hip.z * c - sit.hip.x * n) * S; st.k = 0; st.left = true; steps.here(); } else { st.k = 1; } return true;
  }
  // the rig shifts its weight all the time: what is left between its hips and these goes away over half a second
  const at0 = { x: 0, z: 0 }, r0 = new V(), rq = new Q();
  function settle(pose) { if (!st.left) { pose(); return; } st.left = false; r0.copy(B.Root.position); rq.copy(B.Root.quaternion); pose(); read(stand); const o = object.position, c = cos(object.rotation.y), n = sin(object.rotation.y), h = stand.hip; B.Root.position.copy(r0); B.Root.quaternion.copy(rq); steps.nudge(at0.x - o.x - (h.x * c + h.z * n) * S, at0.z - o.z - (h.z * c - h.x * n) * S); pose(); }
  return Object.assign(st, { down, settle, up, before, after, finish, take() { const n = next; next = null; return n; }, stop() { leave(); steps.back = 0; next = null; } });
}
