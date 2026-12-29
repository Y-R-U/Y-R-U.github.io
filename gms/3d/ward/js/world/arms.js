// One hand that does something: holds a hose, lies on a lid, reaches into a letterbox. After person.update(), over whatever the arms were doing.
import * as THREE from 'three';
import { bend } from '../people/move/limb.js';
import { createHands } from '../people/move/hands.js';
import { moreFingers } from '../people/move/fingers.js';
const V = THREE.Vector3, Q = THREE.Quaternion, FING = ['index', 'middle', 'ring', 'pinky', 'thumb'];
export function createArm(person, side = 'r', shape = 'fist') {
  moreFingers(person); const g = side === 'l' ? 1 : -1, B = person.rig.B, o = person.object, root = B.Root?.parent || o, H = createHands(B), i = g > 0 ? 0 : 1, U = B['upperarm_' + side], L = B['lowerarm_' + side], W = B['hand_' + side], grip = Array.from({ length: 19 }, () => new Q()), toRoot = new THREE.Matrix4(), rq = new Q(), oq = new Q(), p = new Q(), q1 = new Q(), q2 = new Q(), h = new Q(), from = new V(), to = new V(), pole = new V(), a = new V(), b = new V(), was = [U, L, W].map(() => new Q()); H.fingers(grip, shape, g);
  const up = (bone, out) => { out.identity(); for (let x = bone; x && x !== root; x = x.parent) out.premultiply(x.quaternion); return out; }, at = (bone, out) => { out.set(0, 0, 0); for (let x = bone; x && x !== root; x = x.parent) out.multiply(x.scale).applyQuaternion(x.quaternion).add(x.position); return out; };
  // x to his left, y up from the feet, z ahead, in metres; dir: where the fingers point, palm: where the palm looks; k: how much of it
  return { hand: W, put(x, y, z, dir, palm, k = 1) { if (k <= 0.01) return; [U, L, W].forEach((n, j) => was[j].copy(n.quaternion)); o.updateMatrixWorld(true); toRoot.copy(root.matrixWorld).invert(); root.getWorldQuaternion(rq).invert(); o.getWorldQuaternion(oq); rq.multiply(oq); to.set(x, y, z).applyMatrix4(o.matrixWorld).applyMatrix4(toRoot); a.set(...dir).normalize(); b.set(...palm).addScaledVector(a, -a.dot(b.set(...palm))).normalize(); a.applyQuaternion(rq); b.applyQuaternion(rq); h.copy(H.basis(a.clone(), b.clone())).multiply(H.axes[i]);
    up(U.parent, p); at(U, from); pole.set(g * 0.6, -1, -0.35).normalize().applyQuaternion(rq); bend(p, from, L.position, W.position, to, pole, q1, q2); U.quaternion.copy(p.invert()).multiply(q1); L.quaternion.copy(q1).invert().multiply(q2); W.quaternion.copy(q2).invert().multiply(h); if (k < 1) [U, L, W].forEach((n, j) => n.quaternion.slerpQuaternions(was[j], n.quaternion.clone(), k)); let c = 4; for (const f of FING) for (const j of [1, 2, 3]) { const n = B[`${f}_0${j}_${side}`]; if (n) n.quaternion.slerp(grip[c], k); c++; } } };
}
