// Skeleton and procedural motion. Rest rotations are identity; the body faces +z, its left side is +x, metres.
import * as THREE from 'three';
const { lerp, clamp } = THREE.MathUtils, X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
const q = (ax, a) => new THREE.Quaternion().setFromAxisAngle(ax, a), ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, mirror = r => new THREE.Quaternion(r.x, -r.y, -r.z, r.w);
export const POSES = ['stand', 'walk', 'sit', 'lie', 'talk'];
const FINGERS = ['index', 'middle', 'ring', 'little'];

export function createRig(meta, rand, room = 0) {
  const bones = [], B = {}, at = {};
  for (const [n, p, x, y, z] of meta.bones) { const b = new THREE.Bone(); b.name = n; B[n] = b; at[n] = new THREE.Vector3(x, y, z).multiplyScalar(0.001); const o = p < 0 ? null : bones[p]; if (o) { o.add(b); b.position.copy(at[n]).sub(at[o.name]); } else b.position.copy(at[n]); bones.push(b); }
  const inv = bones.map(b => new THREE.Matrix4().makeTranslation(-at[b.name].x, -at[b.name].y, -at[b.name].z)), skeleton = new THREE.Skeleton(bones, inv), names = bones.map(b => b.name);
  const ud = at.foreL.clone().sub(at.armL).normalize(), flexAxis = ud.clone().cross(Z).normalize(), fd = at.handL.clone().sub(at.foreL).normalize(), palm = new THREE.Vector3(...meta.wrist.n), curl = new THREE.Vector3(...meta.wrist.d).cross(palm).normalize(), radial = new THREE.Vector3(...meta.wrist.r);
  const down = Math.atan2(ud.x, -ud.y);                 // how far the bind pose holds the arm away from the body
  const L1 = Math.hypot(at.shinL.y - at.thighL.y, at.shinL.z - at.thighL.z), L2 = Math.hypot(at.footL.y - at.shinL.y, at.footL.z - at.shinL.z), ang = (a, b) => Math.atan2(b.z - a.z, a.y - b.y), T0 = ang(at.thighL, at.shinL), S0 = ang(at.shinL, at.footL);
  const natX = at.thighL.x * 0.86, legIn = Math.atan2(at.footL.x - at.thighL.x, at.thighL.y - at.footL.y), ank = at.footL, ball = { y: -ank.y, z: at.toeL.z - ank.z }, heel = { y: -ank.y, z: -0.055 };
  const P0 = { side: rand() < 0.5 ? 1 : -1, t: rand() * 50, rate: 0.93 + rand() * 0.14, swing: 0.9 + rand() * 0.2, slump: rand() * 0.05, toe: 0.03 + rand() * 0.07 };

  // a pose is a root offset, a root rotation and local rotations by bone name
  const blank = () => { const r = {}; for (const n of names) r[n] = new THREE.Quaternion(); return { pos: new THREE.Vector3(), r }; };
  const arm = (o, s, { swing = 0, out = 0.12, twist = 0, bend = 0.2, turn = 0, wrist = 0, dev = 0, grip = 0, shrug = 0, across = 0 }) => {
    const m = s > 0 ? r => r : mirror, S = s > 0 ? 'L' : 'R';
    o.r['clav' + S].copy(m(q(Z, shrug - 0.05))); o.r['arm' + S].copy(m(q(Y, -across).multiply(q(X, -swing)).multiply(q(Z, out + room - down + 0.05)).multiply(q(ud, twist))));
    o.r['fore' + S].copy(m(q(flexAxis, bend).multiply(q(fd, turn)))); o.r['hand' + S].copy(m(q(curl, wrist).multiply(q(palm, dev))));
    FINGERS.forEach((f, i) => { const g = grip * (0.8 + i * 0.12); o.r[f + '1' + S].copy(m(q(curl, g))); o.r[f + '2' + S].copy(m(q(curl, g * 1.1))); }); o.r['thumb1' + S].copy(m(q(radial, grip * 0.25))); o.r['thumb2' + S].copy(m(q(radial, grip * 0.3)));
  };
  const v1 = new THREE.Vector3(), qi = new THREE.Quaternion();
  // two-bone leg onto an ankle position given in body space; pitch > 0 lifts the heel
  function leg(o, s, ax, ay, az, pitch, toeOut = P0.toe, knee = 0) {
    const S = s > 0 ? 'L' : 'R', H = at['thigh' + S]; v1.copy(H).sub(at.hips).applyQuaternion(o.r.hips).add(at.hips).add(o.pos);
    const dx = ax - v1.x, dy = v1.y - ay, dz = az - v1.z, bx = at['foot' + S].x - H.x, Yd = Math.sqrt(Math.max(dx * dx + dy * dy - bx * bx, 1e-6)) * Math.sign(dy || 1), roll = Math.atan2(dx, dy) - Math.atan2(bx, Yd), d = clamp(Math.hypot(Yd, dz), 0.3, L1 + L2 - 5e-4), dir = Math.atan2(dz, Yd);
    const th = dir + Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1)), sh = Math.atan2(Math.sin(dir) * d - Math.sin(th) * L1, Math.cos(dir) * d - Math.cos(th) * L1), wt = -(th - T0), ws = -(sh - S0);
    qi.copy(o.r.hips).invert(); const T = o.r['thigh' + S].copy(q(Z, roll)).multiply(q(Y, s * knee)).multiply(q(X, wt)), F = q(X, ws - wt); o.r['shin' + S].copy(F); F.premultiply(T).invert();
    o.r['foot' + S].copy(F).multiply(q(Y, s * toeOut)).multiply(q(X, pitch)); T.premultiply(qi); o.r['toe' + S].copy(q(X, pitch > 0 ? -pitch * 0.8 : 0));
  }
  const footAt = (p, z, lift) => { const piv = p > 0 ? ball : heel, c = Math.cos(p), s = Math.sin(p); return [-(piv.y * c - piv.z * s) + lift, ank.z + z + piv.z - (piv.y * s + piv.z * c)]; };
  const st = { t: P0.t, phase: 0, v: 0, amp: 0 };

  const make = {
    stand(o) {
      const t = st.t * P0.rate, w = P0.side * (0.75 + 0.25 * Math.sin(t * 0.31)) * ss(-0.35, 0.35, Math.sin(t * 0.11 + 1.2)) , b = Math.sin(t * 1.65); // slow weight shift
      const sh = w * 0.020; o.pos.set(sh, -0.006 - Math.abs(w) * 0.004, 0); o.r.hips.copy(q(Z, -w * 0.030)).multiply(q(Y, w * 0.03)); o.r.spine.copy(q(Z, w * 0.022)).multiply(q(X, 0.01 + P0.slump + b * 0.004)); o.r.chest.copy(q(Z, w * 0.016)).multiply(q(X, 0.012 - b * 0.012)); o.r.neck.copy(q(X, 0.03 + b * 0.004)); o.r.head.copy(q(X, -0.05 - P0.slump * 0.6)).multiply(q(Y, 0.05 * Math.sin(t * 0.37) + 0.03 * Math.sin(t * 0.83))).multiply(q(Z, 0.02 * Math.sin(t * 0.29)));
      for (const s of [1, -1]) { arm(o, s, { swing: 0.02 + 0.015 * Math.sin(t * 0.6 + s), out: 0.075 + s * w * 0.012 + b * 0.004, twist: -0.12, bend: 0.20 + 0.03 * s * P0.side, turn: 0.25, wrist: 0.04, grip: 0.32, shrug: b * 0.008 }); leg(o, s, s * natX * 1.05, ank.y, ank.z + (s * w < 0 ? 0.035 : -0.01), 0, P0.toe + 0.05); }
    },
    walk(o) {
      const v = Math.max(st.v, 0.3), run = clamp((v - 2.1) / 1.2, 0, 1), stance = lerp(0.62, 0.40, clamp((v - 1) / 2.2, 0, 1)), A = 0.80 * (1 - Math.exp(-v / 0.95)), k0 = clamp(v / 1.3, 0.35, 1), c2 = Math.cos((st.phase - 0.06) * Math.PI * 4), sn = Math.sin((st.phase + 0.02) * Math.PI * 2), cs = Math.cos((st.phase - 0.02) * Math.PI * 2);
      const drop = 0.009 * k0 + 0.045 * run + (0.010 * k0 + 0.024 * run) * c2; o.pos.set(-0.018 * sn * (1 - run * 0.6), -drop, 0.012 * run); // left foot lands at phase 0
      o.r.hips.copy(q(Y, -0.09 * k0 * cs)).multiply(q(Z, 0.045 * k0 * Math.sin((st.phase - 0.05) * Math.PI * 2))).multiply(q(X, 0.03 + 0.07 * run)); o.r.spine.copy(q(Y, 0.09 * k0 * cs)).multiply(q(Z, -0.028 * k0 * sn)).multiply(q(X, 0.01 + 0.05 * run)); o.r.chest.copy(q(Y, 0.10 * k0 * cs)).multiply(q(Z, -0.012 * k0 * sn)).multiply(q(X, 0.01)); o.r.neck.copy(q(Y, -0.05 * k0 * cs)).multiply(q(X, 0.02 - 0.03 * run)); o.r.head.copy(q(Y, -0.045 * k0 * cs)).multiply(q(X, -0.05 - 0.08 * run + 0.012 * c2));
      for (const s of [1, -1]) {
        const u = (st.phase + (s > 0 ? 0 : 0.5)) % 1; let z, lift = 0, p; const h0 = -0.30 * (1 - run) * k0, off = lerp(0.62, 0.8, run) * k0;
        if (u < stance) { const k = u / stance; z = A * (0.5 - k); p = k < 0.16 ? h0 * (1 - k / 0.16) : k > 0.52 ? off * ((k - 0.52) / 0.48) ** 1.7 : 0; }
        else { const k = (u - stance) / (1 - stance), e = k * k * (3 - 2 * k); z = A * (e - 0.5); lift = Math.sin(k * Math.PI) * lerp(0.035, 0.15, run) + 0.02 * Math.sin(k * Math.PI) * (1 - k); p = lerp(off, h0, ss(0, 0.8, k)); }
        const [y, zz] = footAt(p, z + 0.02 - 0.01 * run, lift); leg(o, s, s * lerp(natX, 0.055, 0.45 + 0.25 * run), y, zz, p, P0.toe);
        const c = Math.cos((st.phase + (s > 0 ? 0 : 0.5) - 0.04) * Math.PI * 2), sw = -c * lerp(0.12, 0.62, clamp(v / 2.4, 0, 1)) * P0.swing; arm(o, s, { swing: sw + 0.04 - 0.1 * run, out: 0.07 + 0.06 * run, twist: -0.12, bend: 0.24 + 0.14 * k0 * (1 - c) * 0.5 + 1.15 * run + 0.1 * Math.max(0, sw), turn: 0.35 + 0.65 * run, wrist: 0.02, grip: 0.34 + 0.3 * run });
      }
    },
    sit(o) {
      const t = st.t * P0.rate, b = Math.sin(t * 1.5), H = api.seat + 0.085; o.pos.set(0, H - at.thighL.y, 0); o.r.hips.copy(q(X, -0.23)); o.r.spine.copy(q(X, 0.03 + b * 0.005)); o.r.chest.copy(q(X, 0.07 - b * 0.012)).multiply(q(Z, 0.015 * Math.sin(t * 0.21))); o.r.neck.copy(q(X, 0.09)); o.r.head.copy(q(X, -0.02)).multiply(q(Y, 0.08 * Math.sin(t * 0.33)));
      for (const s of [1, -1]) { leg(o, s, s * 0.125, ank.y, 0.40 + (s * P0.side > 0 ? 0.045 : -0.02), 0, 0.12, 0.08); arm(o, s, { swing: 0.36, out: 0.17, twist: 0.25, bend: 0.98, turn: 0.75, wrist: 0.05, dev: 0, grip: 0.12, across: 0.10 }); }
    },
    lie(o) {
      const t = st.t * P0.rate, b = Math.sin(t * 1.25); o.pos.set(0, api.bed + 0.12 - at.hips.y, 0); o.r.hips.copy(q(X, -Math.PI / 2)); const r = api.raise; o.r.spine.copy(q(X, r * 0.5)); o.r.chest.copy(q(X, r * 0.5 - b * 0.012)); o.r.neck.copy(q(X, 0.20)); o.r.head.copy(q(X, 0.02)).multiply(q(Y, 0.10 * Math.sin(t * 0.17)));
      for (const s of [1, -1]) { const S = s > 0 ? 'L' : 'R'; o.r['thigh' + S].copy(q(Z, s * (0.03 - legIn))).multiply(q(X, -0.03)); o.r['shin' + S].copy(q(X, 0.05)); o.r['foot' + S].copy(q(Y, s * 0.30)).multiply(q(X, 0.42)); o.r['toe' + S].identity(); arm(o, s, { swing: 0.02 - r * 0.25, out: 0.24, twist: 0.25, bend: 0.34, turn: 0.9, wrist: 0, grip: 0.14 }); }
    },
    talk(o) {
      make.stand(o); const t = st.t * P0.rate, g = (f, p) => ss(-0.1, 0.9, Math.sin(t * f + p)), s = P0.side, a = 0.55 + 0.45 * g(0.45, 0), beat = Math.sin(t * 3.1) * 0.5 + Math.sin(t * 4.7 + 1) * 0.5;
      arm(o, s, { swing: 0.30 * a + 0.03 * beat, out: 0.16, twist: 0.20, bend: 0.55 + 0.75 * a + 0.10 * beat * a, turn: 0.2 + 1.0 * a, wrist: -0.12 * a + 0.08 * beat * a, grip: 0.10 - 0.05 * a, across: 0.18 * a }); arm(o, -s, { swing: 0.14, out: 0.14, twist: 0.1, bend: 0.42 + 0.22 * g(0.31, 2), turn: 0.4, grip: 0.14 });
      o.r.head.multiply(q(X, 0.045 * Math.sin(t * 2.3) * a)).multiply(q(Z, 0.05 * Math.sin(t * 0.7))).multiply(q(Y, 0.07 * Math.sin(t * 0.9)));
    },
  };
  const cur = blank(), tmp = blank(), w = { stand: 1, walk: 0, sit: 0, lie: 0, talk: 0 }; let want = 'stand', target = null, blinkAt = 1.5 + rand() * 3, blink = 0, speak = 0; const look = { x: 0, y: 0, ex: 0, ey: 0, k: 0 }, sac = { x: 0, y: 0, t: 0 }, m4 = new THREE.Matrix4(), v2 = new THREE.Vector3();
  const api = {
    skeleton, root: bones[0], bones: B, at, seat: 0.45, bed: 0.69, raise: 0.30, weights: w,
    get phase() { return st.phase; }, get pose() { return want; },
    setPose(n, now, o) { for (const k of ['seat', 'bed', 'raise']) if (o?.[k] !== undefined) api[k] = o[k]; if (!make[n]) throw new Error(`unknown pose ${n}`); want = n; if (now) { for (const k in w) w[k] = k === n ? 1 : 0; } },
    look(p) { target = p ? p : null; },
    update(dt, speed) {
      st.t += dt; if (speed > 0.02) st.v += (speed - st.v) * (st.v ? 1 - Math.exp(-dt * 14) : 1); else if (w.walk < 0.004) { st.v = 0; if (want !== 'walk') st.phase = 0; }
      const v = Math.max(st.v, 0.05), stance = lerp(0.62, 0.40, clamp((v - 1) / 2.2, 0, 1)), A = 0.80 * (1 - Math.exp(-v / 0.95)); if (speed > 0.02) st.phase = (st.phase + dt * v * stance / A) % 1;
      const moving = speed > 0.05, goal = moving ? 'walk' : want === 'walk' ? 'stand' : want, rate = goal === 'walk' || w.walk > 0.01 ? 10 : 3.2; let sum = 0;
      for (const k in w) { const g = k === goal ? 1 : 0; w[k] += (g - w[k]) * (1 - Math.exp(-dt * rate)); if (Math.abs(g - w[k]) < 0.003) w[k] = g; sum += w[k]; }
      let acc = 0; for (const k in w) { if (w[k] <= 0) continue; make[k](tmp); const f = w[k] / sum; acc += f; const a = f / acc; if (a > 0.999) { cur.pos.copy(tmp.pos); for (const n of names) cur.r[n].copy(tmp.r[n]); } else { cur.pos.lerp(tmp.pos, a); for (const n of names) cur.r[n].slerp(tmp.r[n], a); } }
      // gaze: eyes lead, then the head, then the neck
      sac.t -= dt; if (sac.t < 0) { sac.t = 0.5 + rand() * 2.4; sac.x = (rand() - 0.5) * 0.10; sac.y = (rand() - 0.5) * 0.05; }
      let yaw = 0, pitch = 0; if (target && w.lie < 0.5) { bones[0].updateWorldMatrix(true, true); m4.copy(B.chest.matrixWorld).invert(); v2.copy(target).applyMatrix4(m4); v2.sub(v1.copy(at.eyeL).setX(0).sub(at.chest)); yaw = Math.atan2(v2.x, v2.z); pitch = Math.atan2(-v2.y, Math.hypot(v2.x, v2.z)); if (Math.abs(yaw) > 2.2) yaw = 0, pitch = 0; }
      const e = 1 - Math.exp(-dt * 5), hy = clamp(yaw * 0.72, -1.05, 1.05), hp = clamp(pitch * 0.6, -0.45, 0.5); look.x += (hy - look.x) * e; look.y += (hp - look.y) * e; const f = 1 - Math.exp(-dt * 22); look.ex += (clamp(yaw - look.x, -0.5, 0.5) + sac.x * (target ? 0.3 : 1) - look.ex) * f; look.ey += (clamp(pitch - look.y, -0.35, 0.35) + sac.y * (target ? 0.3 : 1) - look.ey) * f;
      if (target) { cur.r.head.slerp(qi.identity(), 0.7); } cur.r.neck.multiply(q(Y, look.x * 0.4)).multiply(q(X, look.y * 0.35)); cur.r.head.multiply(q(Y, look.x * 0.6)).multiply(q(X, look.y * 0.65));
      blinkAt -= dt; if (blinkAt < 0) { blink = 1e-4; blinkAt = rand() < 0.15 ? 0.3 : 2.2 + rand() * 4; } let lid = 0; if (blink) { blink += dt / 0.24; lid = blink < 0.4 ? ss(0, 0.4, blink) : 1 - ss(0.45, 1, blink); if (blink >= 1) blink = 0; }
      const open = api.lidRest + look.ey * 0.55 + (w.lie > 0.5 ? 0.06 : 0), L = lerp(open, api.lidShut, lid); for (const s of ['L', 'R']) { cur.r['eye' + s].setFromEuler(new THREE.Euler(look.ey, look.ex, 0, 'YXZ')); cur.r['lid' + s].copy(q(X, L)); }
      const t = st.t, on = w.talk * ss(-0.75, -0.35, Math.sin(t * 0.9) + 0.4 * Math.sin(t * 2.3)); speak += ((0.5 + 0.5 * Math.sin(t * 17) * Math.sin(t * 11.3 + 1)) * (0.6 + 0.4 * Math.sin(t * 5.3)) * on - speak) * (1 - Math.exp(-dt * 26)); cur.r.jaw.copy(q(X, 0.004 + speak * 0.13));
      bones[0].position.copy(at.hips).add(cur.pos); for (const n of names) B[n].quaternion.copy(cur.r[n]);
    }, lidRest: 0, lidShut: 0.70,
  };
  return api;
}
