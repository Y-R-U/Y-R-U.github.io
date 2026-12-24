// What a shoulder and an elbow can do. Called after everything that moves the arms of a person, once a frame: whatever asked for more gets the nearest arm there is.
// To point at something behind, turn the person; see turned().
import * as THREE from 'three';
const V = THREE.Vector3, Q = THREE.Quaternion, d = new V(), e = new V(), f = new V(), q = new Q(), p = new Q(), c = new Q(), i = new Q(), { min, max, sqrt, hypot } = Math;
// upper arm, seen from the chest (+z forward, y up): hanging it may swing back a good way, level or raised hardly at all
const BACK = [-0.50, -0.16], IN = 0.72, FOLD = 2.5;
export function limitArms(B) {
  let held = 0;
  for (const [s, g] of [['l', 1], ['r', -1]]) {
    const up = B['upperarm_' + s], lo = B['lowerarm_' + s], hand = B['hand_' + s], col = B['clavicle_' + s];
    d.copy(lo.position).applyQuaternion(up.quaternion).applyQuaternion(col.quaternion).normalize(); e.copy(d);
    const k = max(0, min(1, (d.y + 0.9) / 0.7)), back = BACK[0] + (BACK[1] - BACK[0]) * k;
    if (d.z < back) { const r = hypot(d.x, d.y) || 1, w = sqrt(1 - back * back) / r; d.set(d.x * w, d.y * w, back); }
    if (d.x * g < -IN) { const r = hypot(d.y, d.z) || 1, w = sqrt(1 - IN * IN) / r; d.set(-g * IN, d.y * w, d.z * w); }
    if (d.distanceToSquared(e) > 1e-8) { held++; c.copy(col.quaternion); i.copy(c).invert(); q.setFromUnitVectors(e, d); up.quaternion.premultiply(p.copy(i).multiply(q).multiply(c)); }
    // the forearm: not folded into the upper arm, and with a raised elbow not behind the back
    d.copy(lo.position).normalize(); f.copy(hand.position).normalize(); e.copy(f).applyQuaternion(lo.quaternion); const a = d.angleTo(e);
    if (a > FOLD) { held++; f.crossVectors(e, d).normalize(); lo.quaternion.premultiply(q.setFromAxisAngle(f, a - FOLD)); }
    f.copy(hand.position).normalize().applyQuaternion(lo.quaternion).applyQuaternion(up.quaternion).applyQuaternion(col.quaternion); const lim = -0.62 + 0.5 * k;
    if (f.z < lim) { held++; e.copy(f); const r = hypot(f.x, f.y) || 1, w = sqrt(1 - lim * lim) / r; f.set(f.x * w, f.y * w, lim); c.copy(col.quaternion).multiply(up.quaternion); i.copy(c).invert(); q.setFromUnitVectors(e, f); lo.quaternion.premultiply(p.copy(i).multiply(q).multiply(c)); }
  }
  return held;
}
// which way to stand for an arm to reach towards `to` while still half facing `yaw`
export const turned = (yaw, to, most = 1.05) => { const w = Math.atan2(Math.sin(to - yaw), Math.cos(to - yaw)); return Math.abs(w) <= most ? yaw : yaw + Math.sign(w) * (Math.abs(w) - most); };
