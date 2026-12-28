// Hands that meet the body from outside: how thick thighs and hips are is measured once on the finished mesh, clothes and all; a hand is 27 small balls.
//   frame() once a frame, after the legs | lay(i, at, h, fingers, on, over): how far a palm has to come down (or up) to lie, and the fingers bent until they lie too | clear(): the last word, whatever moved the arm
import * as THREE from 'three';
import { FINGERS, note } from './fingers.js';
import { nearest } from '../lite.js';
const V = THREE.Vector3, Q = THREE.Quaternion, { min, max, abs, sqrt, atan2, floor, ceil, hypot, PI } = Math, clamp = (x, a, b) => x < a ? a : x > b ? b : x, ROWS = 15, COLS = 20, PRESS = 0.0005, N = 27, PALM = 36, HAND = 96, ALL = 108, LEGS = [0, 1, 4, 5];

// Everything measured on the mesh before a hand can lie: eight tables. ahead of attach(), one at a time: await measure(person, turn)
export async function measure(person, turn) { if (person.thick || person.marks?.thick) return; const { list, table } = tables(person), out = []; for (const q of list) { await turn?.(); out.push(table(...q)); } person.thick = out; }
function tables(person) {
  const B = person.rig.B, m = person.meshes[0], g = m.geometry, P = g.attributes.position, I = g.attributes.skinIndex, W = g.attributes.skinWeight, X = nearest(g), PA = P.array, IA = I.array, WA = W.array, FULL = W.normalized ? 255 : 1, len = (x, y, z) => sqrt(x * x + y * y + z * z), bones = m.skeleton.bones, inv = m.skeleton.boneInverses, id = b => bones.indexOf(b), at0 = b => new V().setFromMatrixPosition(inv[id(b)]).negate();
  // ---- a table for each part: distance of the cloth from the middle, by height and by direction ----
  function table(own, bone, a0, a1, also = null) {      // also: only where these have a hand in it too; that cloth hangs half way between the two
    const o = at0(bone), pick = l => { const s = new Uint8Array(256); for (const b of l) s[id(b)] = 1; return s; }, ids = pick(own), too = also && pick(also), n = P.count, has = new Uint8Array(n), R = new Float32Array(ROWS * COLS), lo = new Float32Array(ROWS * 2).fill(9), hi = new Float32Array(ROWS * 2).fill(-9), pts = [];
    for (let i = 0; i < n; i++) { let w = 0; for (let j = i * 4; j < i * 4 + 4; j++) if (ids[IA[j]]) w += WA[j] / FULL; if (too && w > 0.12) { let y = 0; for (let j = i * 4; j < i * 4 + 4; j++) if (too[IA[j]]) y += WA[j] / FULL; w = min(w, y); } has[i] = w > (too ? 0.12 : 0.3) ? 1 : 0; }
    for (let t = 0; t < X.length; t += 3) { const i = X[t], j = X[t + 1], k = X[t + 2]; if (!has[i] || !has[j] || !has[k]) continue; const ax = PA[i * 3], ay = PA[i * 3 + 1], az = PA[i * 3 + 2], ux = PA[j * 3] - ax, uy = PA[j * 3 + 1] - ay, uz = PA[j * 3 + 2] - az, vx = PA[k * 3] - ax, vy = PA[k * 3 + 1] - ay, vz = PA[k * 3 + 2] - az, s = ceil(max(len(ux, uy, uz), len(vx, vy, vz)) / 0.013) || 1;
      for (let p = 0; p <= s; p++) for (let q = 0; q <= s - p; q++) { const x = ax + (ux * p + vx * q) / s - o.x, a = o.y - (ay + (uy * p + vy * q) / s), z = az + (uz * p + vz * q) / s - o.z, r = Math.round((a - a0) / (a1 - a0) * (ROWS - 1)); if (r < 0 || r >= ROWS) continue; pts.push(x, a, z); const l = r * 2; lo[l] = min(lo[l], x); hi[l] = max(hi[l], x); lo[l + 1] = min(lo[l + 1], z); hi[l + 1] = max(hi[l + 1], z); } }
    const c = lo.map((x, i) => x > 8 ? 0 : (x + hi[i]) / 2);
    const mid = (a, k) => { const r = clamp((a - a0) / (a1 - a0) * (ROWS - 1), 0, ROWS - 1.001), i = floor(r), f = r - i; return c[i * 2 + k] * (1 - f) + c[i * 2 + 2 + k] * f; };
    for (let q = 0; q < pts.length; q += 3) { const a = pts[q + 1], x = pts[q] - mid(a, 0), z = pts[q + 2] - mid(a, 1), r = Math.round((a - a0) / (a1 - a0) * (ROWS - 1)), w = (atan2(x, z) / (2 * PI) + 1) % 1 * COLS, i = r * COLS + floor(w) % COLS; R[i] = max(R[i], len(x, 0, z)); }
    for (let r = 0; r < ROWS; r++) for (let turn = 0; turn < COLS; turn++) { let gap = false; for (let w = 0; w < COLS; w++) if (!R[r * COLS + w]) { gap = true; R[r * COLS + w] = max(R[r * COLS + (w + 1) % COLS], R[r * COLS + (w + COLS - 1) % COLS]); } if (!gap) break; }
    return part(R, c, bone, a0, a1, also);
  }
  function part(R, c, bone, a0, a1, also) {
    return { R, c, a0, a1, bone, half: !!also, o: new V(), q: new Q(), m: new Float32Array(9), wide: max(...R) + max(...c.map(abs)) };
  }
  const long = B.calf_l.position.length(), rise = at0(B.neck_01).y - at0(B.spine_02).y, list = [[[B.thigh_l], B.thigh_l, -0.04, long + 0.03], [[B.thigh_r], B.thigh_r, -0.04, long + 0.03], [[B.pelvis, B.spine_01], B.pelvis, -0.14, 0.24], [[B.spine_02, B.spine_03], B.spine_02, 0.02 - rise, 0.04], [[B.thigh_l], B.thigh_l, -0.12, 0.26, [B.pelvis, B.spine_01]], [[B.thigh_r], B.thigh_r, -0.12, 0.26, [B.pelvis, B.spine_01]], [[B.calf_l], B.calf_l, -0.05, 0.25], [[B.calf_r], B.calf_r, -0.05, 0.25]];
  const T = person.marks?.thick; if (T) person.thick = list.map(([, bone, a0, a1, also], i) => part(T[i].R, T[i].c, bone, a0, a1, also));
  return { B, P, IA, WA, id, at0, list, table };
}
export function createTouch(person, axes) {
  const { B, P, IA, WA, id, at0, list, table } = tables(person), knees = person.thick || list.map(q => table(...q)), parts = knees.slice(0, 6), body = parts.slice(); delete person.thick; knees[6].up = B.thigh_l; knees[7].up = B.thigh_r; let live = body;
  // metres from a ball to the cloth of a part, less than nothing inside; the way out goes to `to`
  const v = new V(), w = new V(), u = new V(), c = new V();
  function off(T, x, y, z, rad, to) {
    const o = T.o, m = T.m; x -= o.x; y -= o.y; z -= o.z; const t = (-(m[3] * x + m[4] * y + m[5] * z) - T.a0) / (T.a1 - T.a0) * (ROWS - 1); if (t < 0 || t > ROWS - 1) return 9;
    const i = min(ROWS - 2, floor(t)), f = t - i, px = m[0] * x + m[1] * y + m[2] * z - (T.c[i * 2] * (1 - f) + T.c[i * 2 + 2] * f), pz = m[6] * x + m[7] * y + m[8] * z - (T.c[i * 2 + 1] * (1 - f) + T.c[i * 2 + 3] * f), d = sqrt(px * px + pz * pz); if (d > 0.4) return 9;
    const s = (atan2(px, pz) / (2 * PI) + 1) % 1 * COLS - 0.5 + COLS, j = floor(s), e = s - j, a = j % COLS, b = (j + 1) % COLS, R = T.R, r = (R[i * COLS + a] * (1 - e) + R[i * COLS + b] * e) * (1 - f) + (R[i * COLS + COLS + a] * (1 - e) + R[i * COLS + COLS + b] * e) * f;
    if (r < 0.01) return 9; if (to) to.set(px / (d || 1), 0, pz / (d || 1)).applyQuaternion(T.q); return d - r - rad;
  }

  // ---- the balls of a hand: 0-8 palm, 9-23 three to a finger (thumb last), 24-26 wrist and forearm ----
  const M = person.marks?.hands, hand = ['l', 'r'].map((s, i) => {
    const known = M?.[i];
    const h = B['hand_' + s], back = axes[i].clone().invert(), d = new V(1, 0, 0).applyQuaternion(back), f = new V(0, 1, 0).applyQuaternion(back), ax = new V().crossVectors(d, f).normalize(), balls = [], top = new Map(), n = P.count, o = at0(h);
    if (!known) for (let k = 0; k < n; k++) { let b = 0; for (let j = 1; j < 4; j++) if (WA[k * 4 + j] > WA[k * 4 + b]) b = j; const q = IA[k * 4 + b]; if (!top.has(q)) top.set(q, []); top.get(q).push(k); }
    const near = (b, share) => { const l = (top.get(id(b)) || []).sort((x, y) => x - y); return share(l); }, pct = (l, k) => { l.sort((x, y) => x - y); return l.length ? l[min(l.length - 1, floor(l.length * k))] : 0.01; };
    // the palm is not flat: the point that stands out most in each of nine fields
    if (known) for (const p of known.balls) balls.push({ p: new V().fromArray(p), r: 0.006 }); else near(h, l => { const e = new V().crossVectors(d, f), long = B['middle_01_' + s].position.dot(d), q = l.map(k => { w.fromBufferAttribute(P, k).sub(o); return [w.dot(d), w.dot(e), w.dot(f), w.clone()]; }), lo = min(...q.map(x => x[1])), hi = max(...q.map(x => x[1])); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { let best = null; for (const x of q) if (min(2, max(0, floor(x[0] / long * 3))) === i && min(2, floor((x[1] - lo) / (hi - lo) * 3)) === j && (!best || x[2] > best[2])) best = x; const p = best ? best[3] : d.clone().multiplyScalar((i + 0.5) / 3 * long); balls.push({ p: p.addScaledVector(f, -0.006), r: 0.006 }); } });
    const fingers = FINGERS.map((name, k) => { const b = [1, 2, 3].map(j => B[`${name}_0${j}_${s}`]), dir = b[1].position.clone().normalize(), o1 = at0(b[0]), dist = []; let far = 0; for (const x of b) near(x, l => l.forEach(q => { w.fromBufferAttribute(P, q).sub(o1); const a = w.dot(dir); far = max(far, a); if (a > 0.012) dist.push(w.addScaledVector(dir, -a).length()); })); const r = known ? known.fingers[k][0] : pct(dist, 0.8); if (known) far = known.fingers[k][1]; const l1 = b[1].position.length(), l2 = b[2].position.length(); return { b, r, far, q: [0, 1, 2].map(j => 10 * 0 + 4 + k * 3 + j), tip: dir.clone().multiplyScalar(max(0.004, far - l1 - l2 - r * 0.9)), lever: [l1, l1 + l2, far - r] }; });
    const fore = known ? known.fore : near(B['lowerarm_' + s], l => { const e = h.position.length(), x = h.position.clone().normalize(), o2 = at0(B['lowerarm_' + s]); return pct(l.map(q => { w.fromBufferAttribute(P, q).sub(o2); const a = w.dot(x); return a > e - 0.08 ? w.addScaledVector(x, -a).length() : -1; }).filter(q => q > 0), 0.5); });
    return { s, g: i ? -1 : 1, ax, balls, fingers, fore, col: B['clavicle_' + s], up: B['upperarm_' + s], lo: B['lowerarm_' + s], hand: h, C: new Float32Array(N * 4), at: new V(), h: new Q(), q0: new Q(), q1: new Q(), q2: new Q(), sh: new V(), el: new V(), push: new V(), vel: new V(), quat: fingers.flatMap(x => x.b.map(b => b.quaternion)) };
  });

  if (!M) note(person, 'hands', hand.map(H => ({ balls: H.balls.map(b => b.p.toArray()), fingers: H.fingers.map(F => [F.r, F.far]), fore: H.fore }))); if (!person.marks) note(person, 'thick', knees);

  const qr = new Q(), qp = new Q(), qc = new Q(), q = new Q(), q3 = new Q(), pp = new V(), cp = new V(), p = new V(), a = new V(), b = new V(), n = new V(), side = new V(), spine = [B.spine_01, B.spine_02, B.spine_03];
  const turned = ({ m, q: { x, y, z, w } }) => { m[0] = 1 - 2 * (y * y + z * z); m[1] = 2 * (x * y + z * w); m[2] = 2 * (x * z - y * w); m[3] = 2 * (x * y - z * w); m[4] = 1 - 2 * (x * x + z * z); m[5] = 2 * (y * z + x * w); m[6] = 2 * (x * z + y * w); m[7] = 2 * (y * z - x * w); m[8] = 1 - 2 * (x * x + y * y); };
  function frame(low = false) {
    live = low ? knees : body;
    qr.copy(B.Root.quaternion); pp.copy(B.pelvis.position).applyQuaternion(qr).add(B.Root.position); qp.copy(qr).multiply(B.pelvis.quaternion); for (const T of live) { if (T.up) { const U = knees[T.up === B.thigh_l ? 0 : 1]; T.o.copy(T.bone.position).applyQuaternion(U.q).add(U.o); T.q.copy(U.q).multiply(T.bone.quaternion); } else if (T.bone === B.pelvis) { T.o.copy(pp); T.q.copy(qp); } else if (T.bone === B.spine_02) { T.q.copy(qp).multiply(B.spine_01.quaternion); T.o.copy(B.spine_01.position).applyQuaternion(qp).add(pp).add(p.copy(T.bone.position).applyQuaternion(T.q)); T.q.multiply(T.bone.quaternion); } else { T.o.copy(T.bone.position).applyQuaternion(qp).add(pp); T.q.copy(qp).multiply(T.bone.quaternion); if (T.half) T.q.slerp(qp, 0.42); } turned(T); }
  }
  // the balls of hand i with its wrist at `at` and turned by `h`
  function put(H, at, h, quat, arm) {
    const C = H.C; let k = 0; const set = (x, r) => { C[k] = x.x; C[k + 1] = x.y; C[k + 2] = x.z; C[k + 3] = r; k += 4; }; for (const x of H.balls) set(p.copy(x.p).applyQuaternion(h).add(at), x.r);
    for (let j = 0; j < 5; j++) { const F = H.fingers[j]; p.copy(F.b[0].position).applyQuaternion(h).add(at); q.copy(h).multiply(quat[j * 3]); set(p.add(a.copy(F.b[1].position).applyQuaternion(q)), F.r); q.multiply(quat[j * 3 + 1]); set(p.add(a.copy(F.b[2].position).applyQuaternion(q)), F.r); q.multiply(quat[j * 3 + 2]); set(p.add(a.copy(F.tip).applyQuaternion(q)), F.r); }
    if (arm) { a.copy(H.hand.position).normalize().applyQuaternion(arm); for (const d of [0.005, 0.045, 0.09]) set(p.copy(at).addScaledVector(a, -d), H.fore); } else for (let j = 0; j < 3; j++) { C[k] = C[k + 1] = C[k + 2] = 99; C[k + 3] = 0; k += 4; }
  }
  // no ball of a hand is farther than SPAN from its wrist: parts that far away are left out
  const SPAN = 0.30, clearOf = (T, p) => { const o = T.o, m = T.m, x = p.x - o.x, y = p.y - o.y, z = p.z - o.z, a = -(m[3] * x + m[4] * y + m[5] * z), u = m[0] * x + m[1] * y + m[2] * z, v = m[6] * x + m[7] * y + m[8] * z; return a < T.a0 - SPAN || a > T.a1 + SPAN || u * u + v * v > (T.wide + SPAN) ** 2; }, D = new Float32Array(8 * N);
  const thighs = (C, k, to) => { let best = 9; for (const t of LEGS) { const d = off(parts[t], C[k], C[k + 1], C[k + 2], C[k + 3], to && w); if (d < best) { best = d; if (to) to.copy(w); } } return best; };

  // how far the hand has to go along `D` for its palm just to lie: on the thighs, on a plane (`flat`: its height) or on the other hand. The fingers in `quat` then follow
  function lay(i, at, h, quat, D, flat, over, drop) {
    const H = hand[i], C = H.C, gap = k => flat !== null ? C[k + 1] - C[k + 3] - flat : thighs(C, k), go = x => { for (let k = 0; k < HAND; k += 4) { C[k] += D.x * x; C[k + 1] += D.y * x; C[k + 2] += D.z * x; } }; put(H, at, h, quat); let d = 0;
    for (let turn = 0; turn < 4; turn++) { let m = 9; for (let k = 0; k < PALM; k += 4) { if (flat !== null) { m = min(m, gap(k)); continue; } const e = thighs(C, k, u); if (e > 8) continue; const y = u.dot(D); if (e < 0) m = min(m, e / max(y, 0.4)); else if (y > 0.45) m = min(m, e / y); } if (m > 8) break; const x = max(-m - PRESS, -0.035 - d); d += x; go(x); if (abs(x) < 0.0005) break; }
    if (over) { const O = hand[1 - i].C; let need = -9; for (let k = 0; k < HAND; k += 4) for (let j = 0; j < ALL; j += 4) { const x = C[k] - O[j], z = C[k + 2] - O[j + 2], r = (C[k + 3] + O[j + 3]) * 0.94, e = x * x + z * z; if (e < r * r) need = max(need, O[j + 1] + sqrt(r * r - e) - C[k + 1]); } need *= over; if (need > 0) { d += need; go(need); } }
    const x = d < 0 ? d * drop : d; if (x !== d) go(x - d);
    H.fingers.forEach((F, j) => { let t = 9; for (let k = 0; k < 3; k++) { const e = gap(PALM + (j * 3 + k) * 4); if (e < 8) t = min(t, (e - 0.001) / F.lever[k]); } t = clamp(t, -0.9, over || j === 4 ? 0 : 0.30 * drop); quat[j * 3].premultiply(q.setFromAxisAngle(H.ax, t)); }); put(H, c.copy(at).addScaledVector(D, x), h, quat, H.q2); return x;
  }

  // whatever is still inside comes out the shortest way (hanging hands to the side, and there they stay, not to and fro with every step); elbow and shoulder follow, the hand keeps its turn
  function clear(dt, on = 0) {
    const gap = 0.007 * on;
    cp.copy(pp); qc.copy(qp); for (const x of spine) { cp.add(v.copy(x.position).applyQuaternion(qc)); qc.multiply(x.quaternion); }
    for (const H of hand) {
      H.sh.copy(H.col.position).applyQuaternion(qc).add(cp); H.q0.copy(qc).multiply(H.col.quaternion); H.sh.add(v.copy(H.up.position).applyQuaternion(H.q0)); H.q1.copy(H.q0).multiply(H.up.quaternion); H.el.copy(H.lo.position).applyQuaternion(H.q1).add(H.sh); H.q2.copy(H.q1).multiply(H.lo.quaternion); H.at.copy(H.hand.position).applyQuaternion(H.q2).add(H.el); H.h.copy(H.q2).multiply(H.hand.quaternion);
      put(H, H.at, H.h, H.quat, H.q2); const C = H.C, reach = (H.lo.position.length() + H.hand.position.length()) * 0.999; n.set(0, 0, 0); let gone = 0;
      for (let turn = 0; turn < 7; turn++) { let worst = -PRESS; u.set(0, 0, 0); for (let t = 0; t < live.length; t++) { const T = live[t], e = gap + (T.bone === B.spine_02 ? 0.004 : 0), z = t * N; if (!turn && clearOf(T, H.at)) { D.fill(9, z, z + N); continue; } for (let i = 0, k = 0; i < N; i++, k += 4) { if (turn && D[z + i] - gone > worst) continue; const d = off(T, C[k], C[k + 1], C[k + 2], C[k + 3] + e, w); D[z + i] = min(9, d) + gone; if (d < worst) { worst = d; u.copy(w); } } } if (worst >= -PRESS) break; let x = -worst - PRESS * 0.5; if (on > 0) { side.set(H.g * 2 * on, 0, 0).applyQuaternion(qc).add(u).normalize(); x /= max(0.35, side.dot(u)); u.copy(side); } u.multiplyScalar(x); a.copy(H.at).add(n).add(u).sub(H.sh); const far = a.length(); if (far > reach) u.addScaledVector(a, reach / far - 1); n.add(u); gone += u.length(); for (let k = 0; k < ALL; k += 4) { C[k] += u.x; C[k + 1] += u.y; C[k + 2] += u.z; } }
      { const l = n.length(), most = 0.075 + 0.04 * on; if (l > most) n.multiplyScalar(most / l); }      // more than that is a hand caught between belly and thigh: better in a little than flung out
      n.applyQuaternion(q3.copy(qr).invert()); { const l0 = H.push.lengthSq(), l1 = n.lengthSq(); v.copy(n).sub(H.push).multiplyScalar(1 - Math.exp(-dt * (l1 > l0 ? 30 + 30 * on : 9 - 7.8 * on))); const l = v.length(), most = (0.5 + 0.7 * on) * dt; if (l > most) v.multiplyScalar(most / l); if (dt > 0) { H.vel.lerp(v.divideScalar(dt), 1 - Math.exp(-dt * 40)); H.push.addScaledVector(H.vel, dt); } } if (H.push.lengthSq() < 1e-7) continue;
      // the elbow stays on its side of the line from shoulder to wrist
      a.copy(H.push).applyQuaternion(qr).add(H.at).sub(H.sh); const l1 = H.lo.position.length(), l2 = H.hand.position.length(), L = clamp(a.length(), abs(l1 - l2) + 0.02, (l1 + l2) * 0.9995); a.normalize(); b.copy(H.el).sub(H.sh); b.addScaledVector(a, -b.dot(a)); c.set(0, 0, -0.004).applyQuaternion(qc); b.add(c.addScaledVector(a, -c.dot(a))).normalize(); const k = (l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), e = c.copy(a).multiplyScalar(k * l1).addScaledVector(b, sqrt(max(0, 1 - k * k)) * l1), low = a.multiplyScalar(L).sub(e);
      v.copy(H.el).sub(H.sh).normalize(); w.copy(e).normalize(); q3.setFromUnitVectors(v, w); H.q1.premultiply(q3); H.up.quaternion.copy(H.q0).invert().multiply(H.q1); H.q2.copy(H.q1).multiply(H.lo.quaternion); v.copy(H.hand.position).applyQuaternion(H.q2).normalize(); w.copy(low).normalize(); H.q2.premultiply(q3.setFromUnitVectors(v, w)); H.lo.quaternion.copy(H.q1).invert().multiply(H.q2); H.hand.quaternion.copy(H.q2).invert().multiply(H.h);
    }
  }
  return { frame, lay, clear };
}
