// Hands that arrive where they should: a palm on a point, and a telephone at the ear
import * as THREE from 'three';
const V = THREE.Vector3, S = new V(), E = new V(), W = new V(), G = new V(), N = new V(), pole = new V(), el = new V(), u = new V(), q = new THREE.Quaternion(), a = new THREE.Quaternion(), pq = new THREE.Quaternion();
const swing = (b, from, to, k) => { q.setFromUnitVectors(from.normalize(), to.normalize()); b.parent.getWorldQuaternion(pq); b.getWorldQuaternion(a); a.premultiply(q).premultiply(pq.invert()); b.quaternion.slerp(a, k); b.updateWorldMatrix(false, true); };
// the palm of side s ('l', 'r') to a point in the world; out: where the elbow points, in the frame of `by`
export function reach(person, s, to, out, by, k) {
  const B = person.rig.B, up = B['upperarm_' + s], lo = B['lowerarm_' + s], end = B['middle_01_' + s]; S.setFromMatrixPosition(up.matrixWorld); E.setFromMatrixPosition(lo.matrixWorld); W.setFromMatrixPosition(end.matrixWorld); const l1 = S.distanceTo(E), l2 = E.distanceTo(W); N.copy(to).sub(S); const d = Math.max(Math.abs(l1 - l2) + 0.02, Math.min(N.length(), (l1 + l2) * 0.985)), h = (l1 * l1 - l2 * l2 + d * d) / (2 * d), w = Math.sqrt(Math.max(0, l1 * l1 - h * h)); N.normalize(); pole.set(...out).applyQuaternion(by); pole.addScaledVector(N, -pole.dot(N)).normalize();
  el.copy(S).addScaledVector(N, h).addScaledVector(pole, w); swing(up, E.sub(S), el.sub(S), k); E.setFromMatrixPosition(lo.matrixWorld); W.setFromMatrixPosition(end.matrixWorld); swing(lo, W.sub(E), u.copy(to).sub(E), k);
}
export function createEar(person) {
  const o = person.object, B = person.rig.B, m = new THREE.Mesh(new THREE.CapsuleGeometry(0.017, 0.15, 4, 8), new THREE.MeshStandardMaterial({ color: '#22282b', roughness: 0.4 })); m.castShadow = m.receiveShadow = false; m.visible = false; o.add(m); let k = 0;
  return {
    mesh: m, on: false,
    update(dt) {
      k += ((this.on ? 1 : 0) - k) * (1 - Math.exp(-dt * 5)); m.visible = k > 0.4; if (k < 0.01) return; o.updateWorldMatrix(true, true); u.setFromMatrixPosition(B.head.matrixWorld); o.worldToLocal(u); G.set(u.x - 0.108, u.y + 0.055, u.z + 0.045); m.position.set(u.x - 0.098, u.y + 0.052, u.z + 0.035); m.rotation.set(-0.5, 0, 0.12); o.localToWorld(G);
      reach(person, 'r', G, [-0.6, -1, 0.35], o.quaternion, k);
      for (const f of ['index', 'middle', 'ring', 'pinky']) B[f + '_01_r']?.quaternion.slerp(a.setFromAxisAngle(u.set(0, 0, 1), 0.7), k);
    },
    dispose() { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); },
  };
}
