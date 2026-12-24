// Two bones from a joint to a point, without making anything new: used for legs and resting arms, several times a frame.
import * as THREE from 'three';
const V = THREE.Vector3, Q = THREE.Quaternion, d = new V(), n = new V(), s = new V(), mid = new V(), low = new V(), a = new V(), b = new V(), q = new Q(), { min, max, abs, sqrt } = Math;
// base: turn of the parent; from: the upper joint; r1, r2: the two bones at rest; pole: where the middle joint goes. q1, q2 come out in the space of `from`. Returns how much was out of reach.
export function bend(base, from, r1, r2, to, pole, q1, q2, most = 0.9995) {
  const l1 = r1.length(), l2 = r2.length(); d.subVectors(to, from); const far = d.length(), L = max(abs(l1 - l2) + 0.02, min((l1 + l2) * most, far)); d.normalize();
  n.crossVectors(d, pole).normalize(); s.crossVectors(n, d).normalize(); const k = (l1 * l1 + L * L - l2 * l2) / (2 * l1 * L);
  mid.copy(d).multiplyScalar(k * l1).addScaledVector(s, sqrt(max(0, 1 - k * k)) * l1); low.copy(d).multiplyScalar(L).sub(mid);
  a.copy(r1).applyQuaternion(base).normalize(); b.copy(mid).normalize(); q1.setFromUnitVectors(a, b).multiply(base);
  a.copy(r2).applyQuaternion(q1).normalize(); b.copy(low).normalize(); q2.copy(q1).premultiply(q.setFromUnitVectors(a, b)); return far - L;
}
