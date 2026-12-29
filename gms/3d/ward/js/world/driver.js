// People in the car: they sit in their seats, legs under the dashboard, and the driver's hands go with the wheel.
import * as THREE from 'three';
import { bend } from '../people/move/limb.js';
import { createHands } from '../people/move/hands.js';
import { WHEEL } from './car.js';
const V = THREE.Vector3, Q = THREE.Quaternion, { sin, cos, max, min, exp, PI } = Math, SIDES = [['l', 1], ['r', -1]];
// hip: where the hips go in the car's own space; the soles lie on the floor at `foot`
export function seatPerson(person, car, { hip, foot = [0.10, 0.345, 0.56], drives = false }) {
  const B = person.rig.B, o = person.object, root = B.Root?.parent || o, H = createHands(B), inv = new THREE.Matrix4(), toRoot = new THREE.Matrix4(), rq = new Q(), q = new Q(), p = new Q(), q1 = new Q(), q2 = new Q(), h = new Q(), from = new V(), to = new V(), pole = new V(), a = new V(), b = new V(), c = new V(), m = new THREE.Matrix4(), off = new V(), grips = drives ? SIDES.map(([, g], i) => { const l = Array.from({ length: 19 }, () => new Q()); H.fingers(l, 'fist', g); void i; return l; }) : null, FING = ['index', 'middle', 'ring', 'pinky', 'thumb']; let done = false; const hold = { l: 0.42, r: PI - 0.42 }; void done;
  const turnOf = (bone, out) => { out.identity(); for (let x = bone; x && x !== root; x = x.parent) out.premultiply(x.quaternion); return out; }, placeOf = (bone, out) => { out.set(0, 0, 0); for (let x = bone; x && x !== root; x = x.parent) out.multiply(x.scale).applyQuaternion(x.quaternion).add(x.position); return out; };
  const local = (x, y, z, out) => out.set(x, y, z).applyMatrix4(car.body.matrixWorld).applyMatrix4(toRoot), dir = (x, y, z, out) => out.set(x, y, z).applyQuaternion(q.copy(rq)).normalize();
  function base() { car.body.updateWorldMatrix(true, false); o.quaternion.identity(); o.position.set(0, 0, 0); o.position.copy(off); if (o.parent !== car.body) { o.position.applyMatrix4(car.body.matrixWorld); car.body.getWorldQuaternion(o.quaternion); } o.updateMatrixWorld(true); inv.copy(root.matrixWorld); toRoot.copy(inv).invert(); car.body.getWorldQuaternion(rq); root.getWorldQuaternion(p); rq.premultiply(p.invert()); }
  return { person,
    sit() { person.setPose('sit', { seat: 0.47, depth: 0.43, recline: drives ? 0.13 : 0.22 }, true); person.update(0, 0); off.set(0, 0, 0); base(); const P = placeOf(B.pelvis, new V()).applyMatrix4(root.matrixWorld).applyMatrix4(m.copy(car.body.matrixWorld).invert()); off.set(hip[0] - P.x, hip[1] - P.y, hip[2] - P.z); },
    // after person.update()
    place(turn = 0) {
      base(); for (const [s, g] of SIDES) { const T = B['thigh_' + s], C = B['calf_' + s], F = B['foot_' + s]; if (!T || !C || !F) continue; turnOf(T.parent, p); placeOf(T, from); local(hip[0] + g * foot[0], foot[1] + (drives && s === 'r' ? 0.02 : 0), foot[2], to); dir(g * 0.10, 1, 0.35, pole); bend(p, from, C.position, F.position, to, pole, q1, q2); T.quaternion.copy(p.invert()).multiply(q1); C.quaternion.copy(q1).invert().multiply(q2); h.copy(rq).multiply(q.setFromAxisAngle(a.set(1, 0, 0), -0.55)); F.quaternion.copy(q2).invert().multiply(h); }
      if (!drives) return; const t = WHEEL.tilt, st = sin(t), ct = cos(t), lean = max(-0.75, min(0.75, turn * 0.55));
      SIDES.forEach(([s, g], i) => { const U = B['upperarm_' + s], L = B['lowerarm_' + s], W = B['hand_' + s], want = (g > 0 ? 0.42 : PI - 0.42) - lean, r = WHEEL.r, x = cos(want), y = sin(want); void hold; const col = (X, Y, Z, out) => out.set(X, Y * ct - Z * st, Y * st + Z * ct); 
        // hand: along the column towards the dashboard and a little up along the ring, the palm to the hub
        col(x * -0.10 - y * 0.32 * g, y * -0.10 + x * 0.32 * g, 0.92, a).normalize(); col(-x, -y, -0.12, b).normalize(); b.addScaledVector(a, -b.dot(a)).normalize(); col(x * (r + 0.030), y * (r + 0.030), 0, c); c.addScaledVector(a, -0.088).add(off.clone().set(WHEEL.x, WHEEL.y, WHEEL.z)); local(c.x, c.y, c.z, to); a.applyQuaternion(rq); b.applyQuaternion(rq); h.copy(H.basis(a.clone(), b.clone())).multiply(H.axes[i]);
        turnOf(U.parent, p); placeOf(U, from); dir(g * 0.75, -1, -0.25, pole); bend(p, from, L.position, W.position, to, pole, q1, q2); U.quaternion.copy(p.invert()).multiply(q1); L.quaternion.copy(q1).invert().multiply(q2); W.quaternion.copy(q2).invert().multiply(h); let k = 4; for (const f of FING) for (const j of [1, 2, 3]) { const bone = B[`${f}_0${j}_${s}`]; if (bone && grips[i][k]) bone.quaternion.copy(grips[i][k]); k++; } });
    },
  };
}
void exp;
