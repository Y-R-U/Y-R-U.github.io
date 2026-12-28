// Moves one object between its damage steps. Works the same for both looks:
//   object   stands where the simulation says        (group)
//   body     everything that tips over as one piece  (group in object)
//   parts    named groups inside body with their own pose per step; `loose` ones leave the body and end up on the floor
// A form only supplies poses; where things land always comes from the simulation, so both looks end up in the same place.
import { land } from '../engine/land.js';
import * as THREE from 'three';
import { KINDS } from './kinds.js';

const AX = [[1, 0], [0, 1], [-1, 0], [0, -1]], Y = new THREE.Vector3(0, 1, 0);
const V = new THREE.Vector3(), S0 = new THREE.Vector3(), S1 = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler(), M = new THREE.Matrix4();
const clamp01 = x => Math.min(1, Math.max(0, x)), mix = (a, b, t) => a + (b - a) * t, soft = t => t * t * (3 - 2 * t);
const settle = t => 1 - (1 - t) ** 3 * Math.cos(t * 7);                          // overshoots a little, then rests
const fallEase = t => t < 0.72 ? (t / 0.72) ** 2 : 1 - 0.055 * Math.sin(Math.PI * (t - 0.72) / 0.28);
export const hash = (s, n = 0) => { let h = 2166136261 ^ n; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h = Math.imul(h ^ h >>> 15, 2246822507); h ^= h >>> 13; return (h >>> 0) / 4294967296; };

function hull(points) {                                    // convex outline of [[a, y]...]
  const p = points.sort((a, b) => a[0] - b[0] || a[1] - b[1]), out = [], turn = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  for (const half of [p, [...p].reverse()]) { const n = out.length; for (const q of half) { while (out.length >= n + 2 && turn(out.at(-2), out.at(-1), q) <= 0) out.pop(); out.push(q); } out.pop(); }
  return out;
}
export const partOf = name => { const g = new THREE.Group(); g.name = name; return g; };

export class Rig {
  // points(): Float32Array of body-space positions of everything that tips over; near(x, z, r): is that bit of floor free (world space)
  constructor(entity, object, { points, floorFree }) {
    Object.assign(this, { e: entity, object, points, floorFree, parts: new Map(), hulls: {}, t: 1, time: 0.5, moving: false });
    this.body = partOf('body'); if (object.children.length) this.body.add(...object.children); object.add(this.body);
    this.now = { x: entity.x, z: entity.z, rot: entity.rot, ang: 0, fall: 0, yaw: null }; this.from = { ...this.now }; this.to = { ...this.now };
  }
  // pivot: where the part turns about, in body space. loose: falls to the floor by itself from `from` on
  part(name, { pivot = [0, 0, 0], loose = 0, hidden = false, flat = false, lie = 'z', size = 0.05, parent = this.body } = {}) {
    const g = partOf(name); parent.add(g);
    const p = { name, g, pivot: new THREE.Vector3(...pivot), loose, hidden, flat, lie, size, p: new THREE.Vector3(), q: new THREE.Quaternion(), s: hidden ? 0 : 1, hop: 0 };
    this.parts.set(name, p); return g;
  }
  outline(fall) {
    if (this.hulls[fall]) return this.hulls[fall];
    const [ax, az] = AX[fall], P = this.points(), l = []; let sa = 0, sy = 0;
    for (let i = 0; i < P.length; i += 3) { const a = P[i] * ax + P[i + 2] * az; l.push([a, P[i + 1]]); sa += a; sy += P[i + 1]; }
    const h = hull(l), n = P.length / 3; h.com = [sa / n, sy / n]; return this.hulls[fall] = h;
  }
  ground(h, ang) { const c = Math.cos(ang), s = Math.sin(ang); let y = Infinity, a = Infinity, b = -Infinity; for (const p of h) { y = Math.min(y, p[1] * c - p[0] * s); const q = p[0] * c + p[1] * s; a = Math.min(a, q); b = Math.max(b, q); } return { lift: -y, mid: (a + b) / 2 }; }
  // the angle near 90 degrees at which it would really come to rest
  restAngle(h) { let best = Math.PI / 2, low = Infinity; for (let a = 1.31; a < 1.95; a += 0.02) { const y = h.com[1] * Math.cos(a) - h.com[0] * Math.sin(a) + this.ground(h, a).lift; if (y < low - 1e-4) { low = y; best = a; } } return best; }

  groundAt(x, z) { return land.at(x, z); }
  // step pose from simulation facts plus the form's own poses: { part: { p, r, s, hop } , body: { p, r, lean } }
  setStep(step, poses = {}, { animate = true } = {}) {
    const e = this.e, k = KINDS[e.kind] || {}, first = this.now, to = { x: e.x, z: e.z, rot: e.rot, ang: 0, fall: first.fall, mid: 0, slide: 0, bp: [0, 0, 0], br: [0, 0, 0], floor: false };
    Object.assign(to, poses.body && { bp: poses.body.p || to.bp, br: poses.body.r || to.br, floor: !!poses.body.floor });
    const tips = k.mode === 'topple' && step >= 2 || k.mode === 'bed' && step === 3 && e.spill;
    if (tips) {
      const side = k.mode === 'bed' ? (e.spill > 0 ? 0 : 2) : e.fall >= 0 ? e.fall : e.lean ?? 0, h = this.outline(side), r = e.base[0], [ax, az] = AX[side];
      to.fall = side;
      if (k.mode === 'bed') { to.ang = this.restAngle(h); to.mid = 0; to.slide = 1; }
      else if (e.fall >= 0) { to.ang = this.restAngle(h); to.mid = ((ax ? r.w : r.d) / 2 + k.h / 2) * e.off + r.x * ax + r.z * az; to.slide = 1; }
      else to.ang = 0.24;                                  // no room to fall: leans on whatever is in the way
    }
    const busy = this.moving; this.from = { ...this.now, bp: [...(this.now.bp || [0, 0, 0])], br: [...(this.now.br || [0, 0, 0])] }; this.to = to;
    if (tips && this.from.ang < 0.01) this.from.fall = to.fall;
    let i = 0;
    for (const p of this.parts.values()) {
      const q = poses[p.name] || {}; i++;
      p.p0 = p.p.clone(); p.q0 = p.q.clone(); p.s0 = p.s;
      const down = p.loose && step >= p.loose;
      if (down && !p.down) {                               // leaves the body: carry on from where it is now
        this.object.updateMatrixWorld(true); M.copy(this.object.matrixWorld).invert().multiply(p.g.matrixWorld); this.object.add(p.g);
        const pv = V.copy(p.pivot).applyMatrix4(M); p.p0.copy(pv).sub(p.pivot); p.q0.setFromRotationMatrix(M); p.s0 = p.hidden ? 0 : 1; p.down = true; p.spot = null;
      } else if (!down && p.down) {                         // and flies back into it from where it lies
        this.object.updateMatrixWorld(true); M.copy(this.body.matrixWorld).invert().multiply(p.g.matrixWorld); this.body.add(p.g); p.p0.copy(V.copy(p.pivot).applyMatrix4(M)).sub(p.pivot); M.decompose(S0, p.q0, S1); p.down = false; p.home = 0.22 + 0.25 * hash(e.id, i + 80);
      }
      if (down) { p.spot ||= this.landing(p, i, to); p.p1 = p.spot.p; p.q1 = p.spot.q; p.s1 = 1; p.hop = p.spot.hop; }
      else { p.p1 = new THREE.Vector3(...(q.p || [0, 0, 0])); p.q1 = new THREE.Quaternion().setFromEuler(E.set(...(q.r || [0, 0, 0]))); p.s1 = q.s ?? (p.hidden ? 0 : 1); p.hop = q.hop || p.home || 0; p.home = 0; }
    }
    this.step = step; this.time = tips || step === 3 ? 0.75 : step ? 0.45 : 0.55; this.t = animate ? 0 : 1; this.moving = true;
    if (!animate) this.update(0);
    return busy;
  }
  // A spot on the floor for a loose part, the same every time for the same object and part.
  landing(p, i, to) {
    if (p.fixed) return { p: new THREE.Vector3(...p.fixed.p), q: new THREE.Quaternion().setFromEuler(E.set(...p.fixed.r)), hop: 0.05 };
    const e = this.e, id = e.id, base = Math.max(0.25, ...e.base.map(r => Math.hypot(r.w, r.d) / 2)), s = Math.sin(e.rot), c = Math.cos(e.rot);
    let x = 0, z = 0; const from = p.p0.clone().add(p.pivot);
    const go = to.slide ? AX[to.fall] : e.kind === 'headwall' || !e.base.length ? [0, 1] : null, reach = KINDS[e.kind]?.h || 0.5;
    for (let n = 0; n < 24; n++) {
      const h = (k) => hash(id, i * 97 + n * 13 + k), a = h(1) * Math.PI * 2, r = 0.12 + h(2) * (0.35 + n * 0.02);
      if (go) { const d = to.mid + (e.kind === 'bed' ? 0.75 : reach * (0.3 + 0.55 * h(3))) + r * 0.6, w = (h(4) - 0.5) * 1.1; x = go[0] * d + go[1] * w + from.x * Math.abs(go[1]) * 0.6; z = go[1] * d + go[0] * w + from.z * Math.abs(go[0]) * 0.6; }
      else { x = Math.cos(a) * (base + r); z = Math.sin(a) * (base + r); }
      if (this.floorFree(e.x + x * c + z * s, e.z - x * s + z * c, Math.max(0.05, Math.min(0.25, p.size)))) break;
    }
    const lie = p.flat ? 0 : Math.PI / 2, yaw = hash(id, i) * 6.28, q = new THREE.Quaternion().setFromAxisAngle(Y, yaw).multiply(Q.setFromEuler(p.lie === 'x' ? E.set(lie, 0, 0) : E.set(0, 0, lie)));
    const up = land.flat ? 0 : land.at(e.x + x * c + z * s, e.z - x * s + z * c) - land.at(e.x, e.z);
    return { p: new THREE.Vector3(x - p.pivot.x, p.size - p.pivot.y + up, z - p.pivot.z), q, hop: p.size < 0.002 ? 0 : 0.12 + 0.2 * hash(id, i + 50) };
  }
  // true while anything moved
  update(dt) {
    if (!this.moving) return false;
    this.t = clamp01(this.t + dt / this.time); const t = this.t, a = this.from, b = this.to, n = this.now, k = settle(t), g = b.ang > a.ang + 0.2 ? fallEase(t) : soft(t);
    if (t === 1) this.moving = false;
    for (const c of ['x', 'z']) n[c] = mix(a[c], b[c], t === 1 ? 1 : k);
    n.rot = a.rot + Math.atan2(Math.sin(b.rot - a.rot), Math.cos(b.rot - a.rot)) * (t === 1 ? 1 : k); if (t === 1) n.rot = b.rot;
    n.fall = b.ang ? b.fall : a.fall; n.ang = mix(a.ang, b.ang, t === 1 ? 1 : g);
    n.bp = b.bp.map((v, i) => mix((a.bp || [0, 0, 0])[i], v, t === 1 ? 1 : b.floor ? fallEase(t) : k)); n.br = b.br.map((v, i) => mix((a.br || [0, 0, 0])[i], v, t === 1 ? 1 : k));
    this.object.position.set(n.x, this.groundAt(n.x, n.z), n.z); this.object.rotation.y = n.rot;
    this.body.position.set(...n.bp); this.body.quaternion.setFromEuler(E.set(...n.br));
    if (n.ang > 1e-4) {
      const [ax, az] = AX[n.fall], h = this.outline(n.fall), gnd = this.ground(h, n.ang), end = b.slide ? b : a.slide ? a : null, full = end ? this.ground(h, end.ang) : null;
      const shift = end ? (end.mid - full.mid) * clamp01(n.ang / end.ang) : -gnd.mid * 0.3;
      this.body.position.x += ax * shift; this.body.position.z += az * shift; this.body.position.y += gnd.lift;
      this.body.quaternion.premultiply(Q.setFromAxisAngle(V.set(az, 0, -ax), n.ang));
      n.mid = end?.mid; n.slide = end ? 1 : 0;
    } else { n.mid = 0; n.slide = 0; }
    if (this.step === 0 && t === 1) n.fall = 0;
    for (const p of this.parts.values()) {
      const kk = t === 1 ? 1 : p.down || p.hop ? soft(t) : k;
      p.p.lerpVectors(p.p0, p.p1, kk); if (p.hop && t < 1) p.p.y += Math.sin(Math.PI * Math.min(1, t * 1.15)) * p.hop * (t * 1.15 < 1 ? 1 : 0);
      p.q.slerpQuaternions(p.q0, p.q1, clamp01(kk)); const progress = soft(clamp01(t * 2.5));
      // The clay pot and beanbags squash along one axis around their pivots.
      if (Array.isArray(p.s0) || Array.isArray(p.s1)) {
        p.s = [0,1,2].map(i => mix(p.s0[i] ?? p.s0, p.s1[i] ?? p.s1, progress));
      } else p.s = mix(p.s0, p.s1, progress);
      if (t === 1) { p.q.copy(p.q1); p.s = p.s1; }
      p.g.quaternion.copy(p.q); if (Array.isArray(p.s)) p.g.scale.fromArray(p.s).clampScalar(1e-4, Infinity);
      else p.g.scale.setScalar(Math.max(1e-4, p.s));
      p.g.position.copy(V.copy(p.pivot).multiply(p.g.scale).negate().applyQuaternion(p.q)).add(p.pivot).add(p.p);
    }
    return true;
  }
}
