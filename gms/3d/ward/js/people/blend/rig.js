// Skeleton with world-aligned rest axes, so every rotation reads as: +x bend forward (limbs: backward), +y turn left, +z roll to the person's left arm outward.
import * as THREE from 'three';
const { lerp, clamp } = THREE.MathUtils, V3 = THREE.Vector3, Q = THREE.Quaternion, PI = Math.PI;
const PARENT = { pelvis: 'Root', spine_01: 'pelvis', spine_02: 'spine_01', spine_03: 'spine_02', neck_01: 'spine_03', head: 'neck_01', jaw: 'head', eye_l: 'head', eye_r: 'head', lid_l: 'head', lid_r: 'head' };
for (const s of ['_l', '_r']) Object.assign(PARENT, { ['clavicle' + s]: 'spine_03', ['upperarm' + s]: 'clavicle' + s, ['lowerarm' + s]: 'upperarm' + s, ['hand' + s]: 'lowerarm' + s, ['thigh' + s]: 'pelvis', ['calf' + s]: 'thigh' + s, ['foot' + s]: 'calf' + s, ['ball' + s]: 'foot' + s });
for (const f of ['thumb', 'index', 'middle', 'ring', 'pinky']) for (const s of ['_l', '_r']) PARENT[f + '_01' + s] = 'hand' + s;
const E = new THREE.Euler(), sm = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
export const quat = (x, y, z) => new Q().setFromEuler(E.set(x, y, z, 'YXZ'));
export const POSES = ['stand', 'walk', 'sit', 'lie', 'talk'];

export function createRig(names, J, info, rnd) {
  const bones = names.map(n => { const b = new THREE.Bone(); b.name = n; return b; }), B = Object.fromEntries(bones.map(b => [b.name, b])), at = Object.fromEntries(names.map(n => [n, new V3(...(J[n] || [0, 0, 0]))]));
  for (const n of names) { const p = PARENT[n]; if (p) { B[p].add(B[n]); B[n].position.subVectors(at[n], at[p]); } }
  const order = []; B.Root.traverse(b => order.push(b.name));
  const off = Object.fromEntries(names.map(n => [n, B[n].position.clone()]));

  // ---- a pose is computed in world rotations and joint positions, then stored as local quaternions ----
  const W = {}, Pw = {};
  class Pose {
    constructor() { this.q = Object.fromEntries(names.map(n => [n, new Q()])); this.root = new V3(); }
    begin(root, pelvis) { this.root.copy(root); W.Root = new Q(); Pw.Root = root.clone(); this.set('pelvis', pelvis); }
    place(n) { const p = PARENT[n]; Pw[n] = off[n].clone().applyQuaternion(W[p]).add(Pw[p]); }
    set(n, q) { const p = PARENT[n]; this.place(n); this.q[n].copy(q); W[n] = W[p].clone().multiply(q); }
    world(n, q) { const p = PARENT[n]; this.place(n); this.q[n].copy(W[p]).invert().multiply(q); W[n] = q.clone(); }
  }
  const aim = (a, b) => new Q().setFromUnitVectors(a.clone().normalize(), b.clone().normalize());
  // two bones from `a` to a world target; the middle joint leans toward `pole`
  function limb(P, a, b, c, target, pole) {
    P.place(a); const p = Pw[a], r1 = off[b], r2 = off[c], l1 = r1.length(), l2 = r2.length(), d = target.clone().sub(p), L = clamp(d.length(), Math.abs(l1 - l2) + 0.02, (l1 + l2) * 0.9995); d.normalize();
    const n = new V3().crossVectors(d, pole).normalize(), side = new V3().crossVectors(n, d).normalize(), k = (l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), h = Math.sqrt(Math.max(0, 1 - k * k)), mid = d.clone().multiplyScalar(k * l1).addScaledVector(side, h * l1);
    const e2 = d.clone().multiplyScalar(L).sub(mid);
    // keep the twist of the parent instead of the shortest arc from rest
    const base = W[PARENT[a]], u1 = r1.clone().applyQuaternion(base), qa = aim(u1, mid).multiply(base); P.world(a, qa); P.world(b, aim(r2.clone().applyQuaternion(qa), e2).multiply(qa));
  }
  const FWD = new V3(0, 0, 1), foot0 = { l: at.foot_l, r: at.foot_r };
  // planted foot: sole pitch > 0 lifts the heel around the ball of the foot, < 0 lifts the toes around the heel
  function leg(P, s, x, z, lift, pitch, turn, knee = 0) {
    const f = foot0[s], b = at['ball_' + s], q = quat(pitch, turn, 0), piv = pitch > 0 ? new V3(0, info.sole - f.y, b.z - f.z) : new V3(0, info.sole - f.y, -0.055), a = piv.clone().sub(piv.clone().applyQuaternion(q)).add(new V3(x, f.y + lift, z));
    const kd = new V3(Math.sin(turn) * 0.8 + knee, 0, 1); limb(P, 'thigh_' + s, 'calf_' + s, 'foot_' + s, a, kd); P.world('foot_' + s, q); P.set('ball_' + s, quat(pitch > 0 ? -pitch * 0.85 : 0, 0, 0));
  }
  const curl = (P, s, k, th = 0) => { ['index', 'middle', 'ring', 'pinky'].forEach((f, i) => { const g = s === 'l' ? 1 : -1; P.set(`${f}_01_${s}`, quat(0, 0, -g * k * (0.8 + i * 0.12))); }); P.set('thumb_01_' + s, quat(0, (s === 'l' ? -1 : 1) * th, 0)); };
  const legLen = at.thigh_l.y - at.foot_l.y, footX = Math.abs(at.foot_l.x), pel = at.pelvis, hipY = at.thigh_l.y - pel.y;
  const seedP = rnd() * 9, side0 = rnd() < 0.5 ? 1 : -1;

  // ---- standing, walking, talking ----
  const loco = new Pose(), st = { phase: 0, amp: 0, v: 0, t: rnd() * 40, talk: 0 };
  function locomotion(dt, speed, talkOn) {
    const s = st; s.t += dt; if (speed > 0.02) s.v = speed; s.amp += ((speed > 0.05 ? 1 : 0) - s.amp) * (1 - Math.exp(-dt * 11)); s.talk += ((talkOn ? 1 : 0) - s.talk) * (1 - Math.exp(-dt * 4));
    if (s.amp < 0.004) { s.amp = 0; s.phase = 0; }
    const v = s.v, k = legLen / 0.80, run = sm(2.1, 3.0, v), stance = lerp(0.62, 0.42, sm(1.0, 3.0, v)) - run * (0.06 + 0.06 * sm(3.1, 4.1, v) + 0.04 * sm(4.1, 5.0, v)), A = 0.74 * k * (1 - Math.exp(-v / 0.95)), T = A / (Math.max(v, 0.05) * stance);
    if (speed > 0.02) s.phase = (s.phase + dt / T) % 1;
    const a = s.amp, i = 1 - a, t = s.t, ph = s.phase * 2 * PI, breath = Math.sin(t * 1.55), sh = side0 * lerp(0.35, 1, 0.5 + 0.5 * Math.tanh(2.5 * Math.sin(t * 0.21 + seedP))) , w = i * sh * (Math.sin(t * 0.13 + seedP * 2) > -0.55 ? 1 : -1 * 1);
    s.w = (s.w ?? w) + (w - (s.w ?? w)) * (1 - Math.exp(-dt * 1.6)); const ws = s.w * i;
    const swayX = a * -0.016 * (1 - run * 0.4) * Math.sin(ph + 0.9) * -1 + ws * 0.032 + i * 0.003 * Math.sin(t * 0.8), drop = a * (0.022 + 0.020 * run + (0.015 + 0.016 * run) * Math.cos(ph * 2 - 0.55 - 0.85 * run)) + i * 0.008;
    const tw = a * lerp(0.10, 0.17, run) * Math.cos(ph), roll = ws * 0.045 + a * 0.03 * Math.sin(ph + 0.9);
    const P = loco, lean = a * (0.02 + 0.21 * run);
    P.begin(new V3(swayX, -drop, 0), quat(lean * 0.5, -tw, roll));
    ['l', 'r'].forEach((n, idx) => {
      const g = n === 'l' ? 1 : -1, u = (s.phase + idx * 0.5) % 1; let z, lift = 0, p;
      if (u < stance) { const q = u / stance; z = A * (0.5 - q); p = q < 0.16 ? -0.26 * (1 - q / 0.16) * (1 - run) : q > 0.52 ? 0.78 * ((q - 0.52) / 0.48) ** 1.7 : 0; }
      else {
        const q = (u - stance) / (1 - stance), arc = Math.sin(q * PI);
        // Follow through after toe-off, then bring the foot back under the moving hip before contact.
        const sweep = q * q * (3 - 2 * q) - run * q * (1 - q) * (1 - 2 * q) * (1 - stance) / stance;
        z = A * (sweep - 0.5);
        lift = arc * lerp(0.035, 0.235 + 0.11 * Math.cos(q * PI), run) + arc * arc * 0.012;
        p = lerp(0.78, -0.26 * (1 - run), Math.min(1, q * 1.2)) + run * arc * (1 - q) * 0.55;
      }
      // Shift the whole running stride back without changing planted foot speed.
      z -= run * k * 0.095;
      const free = i * clamp(-g * ws, 0, 1);            // the unloaded leg: foot a little forward and out, knee soft
      leg(P, n, lerp(g * footX * 0.98, g * footX * 0.62, a) + g * free * 0.022, foot0[n].z + z * a + free * 0.045 - i * 0.012, lift * a, p * a * clamp(v / 1.2, 0.35, 1), g * lerp(0.05 + 0.10 * free, 0.03, a), g * free * 0.10);
    });
    const b = 0.010 * breath * (1 - 0.5 * a), tk = s.talk, g1 = tk * Math.sin(t * 1.9 + seedP) * 0.5 + tk * Math.sin(t * 3.1) * 0.25;
    P.set('spine_01', quat(lean * 0.3 - 0.01, tw * 0.6, -roll * 0.75)); P.set('spine_02', quat(lean * 0.2 - b * 0.5, tw * 0.6, -roll * 0.45)); P.set('spine_03', quat(0.012 - b, tw * 0.55 + g1 * 0.03, -roll * 0.1 - ws * 0.008));
    P.set('neck_01', quat(-lean * 0.35 + b * 0.6, -tw * 0.35, ws * 0.012)); P.set('head', quat(-lean * 0.45 + b * 0.4 + tk * 0.03 * Math.sin(t * 2.7), -tw * 0.3, i * 0.012 * Math.sin(t * 0.37 + seedP)));
    for (const [n, g] of [['l', 1], ['r', -1]]) {
      const sw = a * g * Math.cos(ph - 0.12) * lerp(0.30, 0.62, run) * clamp(v / 1.2, 0.3, 1), fl = a * (0.10 + 1.05 * run) + a * Math.max(0, -sw) * 0.55, act = g === side0 ? 1 : 0.55, ge = tk * act;
      P.set('clavicle_' + n, quat(0, -g * 0.02 * a, g * (0.010 * breath * i + 0.05 * run * a)));
      P.set('upperarm_' + n, quat(sw + 0.33 * run * a - i * 0.015 + 0.02 * Math.sin(t * 0.7 + g) * i - ge * (0.22 + 0.10 * Math.sin(t * 1.3 + g)), -g * ge * 0.10, -g * (0.165 - 0.05 * run * a - (g * ws > 0 ? 0 : 0.02))));
      P.set('lowerarm_' + n, quat(-fl - ge * (0.95 + 0.28 * Math.sin(t * 1.7 + g * 0.8 + seedP)) , -g * (0.24 - 0.2 * ge + 0.10 * run * a + ge * (0.25 + 0.18 * Math.sin(t * 2.3 + g))), g * 0.02));
      P.set('hand_' + n, quat(-0.03 + ge * 0.12 * Math.sin(t * 2.9 + g), g * ge * 0.5, g * (0.03 + ge * 0.10 * Math.sin(t * 2.1)))); curl(P, n, 0.06 + 0.30 * run * a - 0.22 * ge + 0.03 * Math.sin(t * 0.5 + g), 0.05);
    }
    return P;
  }

  // ---- sitting: the hips go back from the feet onto a seat ----
  const sit = new Pose();
  function sitting(t, o) {
    const br = Math.sin(t * 1.5), P = sit, hy = o.seat + info.butt - 0.012, hz = -o.depth, rec = o.recline;
    const pq = quat(-rec * 0.9, 0, 0); P.begin(new V3(0, hy, hz).sub(new V3(0, hipY, at.thigh_l.z - pel.z).applyQuaternion(pq)).sub(new V3(0, pel.y, pel.z)), pq);
    leg(P, 'l', footX * 1.12, foot0.l.z - 0.015, 0, 0, 0.10, 0.10); leg(P, 'r', -footX * 1.18, foot0.r.z + 0.055, 0, 0, -0.14, -0.13);
    P.set('spine_01', quat(rec * 0.15 + 0.03, 0, 0)); P.set('spine_02', quat(rec * 0.10 + 0.05 - 0.006 * br, 0.02, 0)); P.set('spine_03', quat(0.05 - 0.010 * br, 0.02, 0)); P.set('neck_01', quat(rec * 0.35 + 0.0, 0, 0)); P.set('head', quat(rec * 0.25 - 0.03 + 0.01 * br, 0.03 * Math.sin(t * 0.3), 0.01));
    for (const [n, g] of [['l', 1], ['r', -1]]) {
      P.set('clavicle_' + n, quat(0, -g * 0.05, g * 0.008 * br)); const kn = Pw['calf_' + n], hp = Pw['thigh_' + n], top = info.thigh + 0.030, tg = hp.clone().lerp(kn, n === 'l' ? 0.66 : 0.58); tg.y += top; tg.x += -g * 0.012; tg.z -= 0.045;
      limb(P, 'upperarm_' + n, 'lowerarm_' + n, 'hand_' + n, tg, new V3(g * 0.75, -0.55, -0.6)); palm(P, n, new V3(-g * 0.22, -0.20, 0.95), new V3(g * 0.12, -1, -0.1)); curl(P, n, 0.10, -0.05);
    }
    return P;
  }
  // turn a hand so that the fingers point along `dir` and the palm faces `face`
  const handAxes = {}; for (const [n, g] of [['l', 1], ['r', -1]]) { const d = at['middle_01_' + n].clone().sub(at['hand_' + n]).normalize(), ac = at['index_01_' + n].clone().sub(at['pinky_01_' + n]), f = new V3().crossVectors(d, ac).multiplyScalar(g).normalize(); f.sub(d.clone().multiplyScalar(f.dot(d))).normalize(); if (f.x * g > 0) f.negate(); handAxes[n] = basis(d, f); }
  function basis(d, f) { const c = new V3().crossVectors(d, f); return new Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(d, f, c)); }
  function palm(P, n, dir, face) {
    dir.normalize(); face.sub(dir.clone().multiplyScalar(face.dot(dir))).normalize(); const q = basis(dir, face).multiply(handAxes[n].clone().invert());
    // share half of the forearm's twist so the wrist does not candy-wrap
    const la = 'lowerarm_' + n, ax = off['hand_' + n].clone().normalize(), rel = W[la].clone().invert().multiply(q), dt = ax.x * rel.x + ax.y * rel.y + ax.z * rel.z, an = 2 * Math.atan2(dt, rel.w), half = Math.atan2(Math.sin(an), Math.cos(an)) * 0.55; P.world(la, W[la].clone().multiply(new Q().setFromAxisAngle(ax, half))); P.world('hand_' + n, q);
  }

  // ---- lying on the back; the object stands at the bed's origin, feet toward +z ----
  const lie = new Pose();
  function lying(t, o) {
    const P = lie, br = Math.sin(t * 1.25), up = o.back, hip = new V3(0, o.surface + info.back - 0.036, o.hinge + 0.02), pq = quat(-PI / 2 + up * 0.22, 0, 0);
    const lh = new V3(0, hipY, at.thigh_l.z - pel.z).applyQuaternion(pq), root = hip.clone().sub(lh).sub(new V3(0, pel.y, pel.z)); P.begin(root, pq);
    for (const [n, g] of [['l', 1], ['r', -1]]) {
      const y = o.surface + info.heel + 0.004, bent = n === 'r' ? 1 : 0, f = Pw.pelvis.clone(); f.set(g * (0.105 + 0.02 * bent), y, hip.z + legLen * (0.996 - 0.012 * bent)); limb(P, 'thigh_' + n, 'calf_' + n, 'foot_' + n, f, new V3(g * 0.35, 1, 0)); P.world('foot_' + n, quat(-PI / 2 + 0.50, 0, 0).premultiply(new Q().setFromAxisAngle(FWD, -g * 0.38))); P.set('ball_' + n, quat(0.10, 0, 0));
    }
    const ch = up * 0.78, c = 0.004 * br; P.set('spine_01', quat(ch * 0.55, 0, 0)); P.set('spine_02', quat(ch * 0.35 - c, 0, 0)); P.set('spine_03', quat(ch * 0.10 - c, 0, 0)); P.set('neck_01', quat(o.pillow * 0.55, 0, 0)); P.set('head', quat(o.pillow * 0.45 - 0.05, 0.05, 0.02));
    for (const [n, g] of [['l', 1], ['r', -1]]) {
      P.set('clavicle_' + n, quat(0, 0, 0)); const s = Pw['clavicle_' + n]; let tg, dir, face;
      if (n === 'l') { tg = new V3(g * (info.hipw + 0.085), o.surface + 0.052, hip.z + 0.03); dir = new V3(g * 0.10, -0.10, 1); face = new V3(-g * 0.25, -1, 0); }
      else { const z = hip.z - 0.20, on = o.surface + info.belly + Math.sin(up) * 0.10 + 0.042 + 0.006 * br; tg = new V3(g * 0.085, on, z); dir = new V3(-g * 0.93, -0.06, 0.32); face = new V3(0, -1, 0.05); }
      limb(P, 'upperarm_' + n, 'lowerarm_' + n, 'hand_' + n, tg, new V3(g * 1.0, -0.42, 0)); palm(P, n, dir, face); curl(P, n, n === 'l' ? 0.02 : 0.0, 0);
    }
    return P;
  }

  // ---- face ----
  const face = { blink: 0, next: 1 + rnd() * 3, gaze: new THREE.Vector2(), want: new THREE.Vector2(), sacc: 0, head: new THREE.Vector2(), jaw: 0, lx: 0, ly: 0 }, tmp = new V3(), tq = new Q(), inv = new Q();
  function faceUpdate(dt, t, talk, target, asleep) {
    const f = face; f.next -= dt; if (f.next < 0) { f.blink = 1e-3; f.next = rnd() < 0.15 ? 0.25 : 2.2 + rnd() * 3.6; }
    let lid = 0; if (f.blink > 0) { f.blink += dt / 0.24; lid = f.blink < 0.35 ? sm(0, 0.35, f.blink) : 1 - sm(0.42, 1, f.blink); if (f.blink >= 1) f.blink = 0; }
    f.sacc -= dt; if (f.sacc < 0) { f.sacc = 0.5 + rnd() * 2.2; const r = target ? 0.02 : 0.12; f.want.set((rnd() - 0.5) * 2 * r, (rnd() - 0.55) * r); }
    let ty = 0, tp = 0, hy = 0, hp = 0;
    if (target) {
      B.head.updateWorldMatrix(true, false); B.neck_01.parent.getWorldQuaternion(inv).invert(); tmp.copy(target).sub(B.head.getWorldPosition(new V3()).add(new V3(0, 0.07, 0))).applyQuaternion(inv);
      const y = Math.atan2(tmp.x, tmp.z), p = Math.atan2(-tmp.y, Math.hypot(tmp.x, tmp.z)); if (Math.abs(y) < 1.9) { hy = clamp(y * 0.72, -0.95, 0.95); hp = clamp(p * 0.6, -0.45, 0.5); hp *= 1 - wt.lie; hy *= 1 - 0.35 * wt.lie;  ty = clamp(y - hy, -0.42, 0.42); tp = clamp(p - hp, -0.30, 0.34); }
    }
    const kh = 1 - Math.exp(-dt * 5), ke = 1 - Math.exp(-dt * 28); f.head.x += (hy - f.head.x) * kh; f.head.y += (hp - f.head.y) * kh; f.lx += (ty - f.lx) * kh; f.ly += (tp - f.ly) * kh; f.gaze.x += (f.want.x - f.gaze.x) * ke; f.gaze.y += (f.want.y - f.gaze.y) * ke;
    B.neck_01.quaternion.premultiply(quat(f.head.y * 0.4, f.head.x * 0.4, 0)); B.head.quaternion.premultiply(quat(f.head.y * 0.6, f.head.x * 0.6, 0));
    const gy = f.gaze.x + f.lx, gp = f.gaze.y + f.ly + info.gaze; B.eye_l.quaternion.copy(quat(gp, gy - 0.015, 0)); B.eye_r.quaternion.copy(quat(gp, gy + 0.015, 0));
    const open = info.lid + clamp(gp - info.gaze, -0.25, 0.4) * 0.5, la = info.lidAngle * lerp(clamp(open, -0.22, 0.8), 1.04, Math.max(lid, asleep ? 1 : 0)); B.lid_l.quaternion.copy(quat(la, 0, 0)); B.lid_r.quaternion.copy(quat(la, 0, 0));
    const j = talk * clamp(0.30 + 0.34 * Math.sin(t * 13.1) * Math.sin(t * 4.3 + 1) + 0.24 * Math.sin(t * 21.7), 0, 1) * (Math.sin(t * 0.9) > -0.75 ? 1 : 0); f.jaw += (j - f.jaw) * (1 - Math.exp(-dt * 26)); B.jaw.quaternion.copy(quat(info.jawAngle * 0.42 * f.jaw, 0, 0));
  }

  // ---- blending ----
  const wt = { loco: 1, sit: 0, lie: 0 }, opts = { sit: { seat: 0.475, depth: 0.43, recline: 0.17 }, lie: { surface: 0.675, back: 0.14, hinge: -0.075, pillow: 0.42 } };
  let pose = 'stand', time = 0, hold = false;
  return {
    bones, B, opts, st, info, get pose() { return pose; }, get time() { return time; },
    setPose(n, o, snap) { pose = n; if (o && opts[n]) Object.assign(opts[n], o); if (snap) for (const k in wt) wt[k] = (n === k || (k === 'loco' && !(n in wt))) ? 1 : 0; },
    update(dt, speed, target, o = {}) {
      time += dt; const main = pose === 'sit' || pose === 'lie' ? pose : 'loco', r = dt / 0.75; let sum = 0;
      for (const k in wt) { wt[k] = clamp(wt[k] + (k === main ? r : -r), 0, 1); sum += wt[k]; }
      const L = [[locomotion(dt, main === 'loco' ? speed : 0, pose === 'talk'), wt.loco]]; if (wt.sit > 0) L.push([sitting(time, opts.sit), wt.sit]); if (wt.lie > 0) L.push([lying(time, opts.lie), wt.lie]);
      let acc = 0; B.Root.position.set(0, 0, 0);
      for (const [P, w0] of L) { const w = sm(0, 1, w0); if (w <= 0) continue; acc += w; const k = w / acc; B.Root.position.lerp(P.root, k); for (const n of names) if (k >= 1) B[n].quaternion.copy(P.q[n]); else B[n].quaternion.slerp(P.q[n], k); }
      faceUpdate(dt, time, st.talk, target, o.asleep);
    },
  };
}
