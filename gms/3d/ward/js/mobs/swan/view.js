// How she moves: a neck of eight pieces that is always one curve, feet that stay where they are put, a wing like a door and a wing like the rest of the door.
import * as THREE from 'three';
import { Bones, Feet, wrap } from '../rig.js';
import { BONES, NN, TOP, N0, swan } from './model.js';
import { bendNeck, mixNeck } from './neck.js';
import { swanMaterial } from './material.js';
import { syncShade } from '../ibis/material.js';
import { SWAN } from './data.js';
const { sin, cos, PI, min, max, abs, exp, atan2, hypot } = Math, ss = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, bell = (u, a, b) => u <= a || u >= b ? 0 : sin(PI * (u - a) / (b - a)), lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a, b) => max(a, min(b, x)), out = u => 1 - (1 - u) ** 3;
// the neck: how far each piece leans forward from upright, from the shoulders to the head, and how far the bill points down
const N = {
  rest:  [[0.62, 0.40, 0.02, -0.34, -0.46, -0.24, 0.20, 0.62], 0.34], proud: [[0.30, 0.16, 0.00, -0.13, -0.16, -0.08, 0.10, 0.34], 0.10], fight: [[0.78, 0.46, -0.10, -0.60, -0.70, -0.20, 0.55, 1.05], 0.28],
  coil:  [[0.72, 0.10, -0.75, -1.35, -1.25, -0.30, 0.95, 1.55], 0.30], stab: [[1.02, 1.16, 1.32, 1.46, 1.58, 1.66, 1.66, 1.58], 0.30], low: [[1.40, 1.50, 1.30, 1.00, 0.85, 0.95, 1.15, 1.35], 0.12],
  up:    [[0.16, 0.06, 0.00, -0.03, -0.05, -0.08, -0.12, -0.20], -1.12], droop: [[0.95, 1.25, 1.60, 1.95, 2.25, 2.45, 2.55, 2.55], 2.2], back: [[0.55, 0.05, -0.55, -0.95, -0.95, -0.45, 0.15, 0.70], 0.16], round: [[0.10, -0.45, -1.10, -1.75, -2.25, -2.60, -2.80, -2.80], -2.5], sleep: [[0.75, 0.35, -0.55, -1.35, -1.75, -1.60, -1.0, -0.2], 0.50],
};
// open: both wings out.   lift: how high they are held.   turn: 0 flat, 1 a wall towards the hero.   fold: how far the tips are drawn in.   busk: folded wings raised
const STAND = { neck: 'fight', busk: 0.35, lid: 0.10, anger: 0.6 }, POSE = {
  // she listens. It is not a compliment
  court: (b, u, t, f) => { const q = bell(u, 0.30, 0.52), s = ss(0.62, 0.72, u) * (1 - ss(0.94, 1, u)); return { neck: s > 0.4 ? 'sleep' : q > 0.35 ? 'up' : 'rest', look: s > 0.4 ? 0 : f * 0.7 + 0.10 * sin(t * 0.5), low: 0.0, busk: 0.45 + 0.05 * sin(t * 0.9), lid: 0.30 + 0.62 * s, tail: 0.1 }; },
  rise: (b, u, t, f) => { const k = ss(0.05, 0.4, u), h = bell(u, 0.35, 0.98); return { neck: u < 0.25 ? 'rest' : u < 0.86 ? 'proud' : 'fight', look: f, up: 0.07 * k, pitch: -0.16 * h, open: ss(0.36, 0.60, u) * (1 - ss(0.84, 0.98, u)), lift: 0.55 * h, turn: 0.75 * h, jaw: 0.7 * bell(u, 0.45, 0.95), lid: 0.2 * (1 - k), anger: 0.4 + 0.6 * k, busk: 0.6, flap: 0.10 * sin(t * 7) * h }; },
  face: (b, u, t, f) => ({ ...STAND, look: f, sway: 0.10 * sin(t * 1.4), jaw: 0.10 * max(0, sin(t * 0.9)), tail: 0.25 * sin(t * 2.2) }),
  wind: (b, u, t, f) => { const k = out(min(1, u * 1.4)), late = ss(0.55, 1, u); switch (b.name) {
    case 'peck': return { ...STAND, neck: 'coil', look: f * 0.5, up: 0.05 * k, pitch: -0.10 * k, fwd: -0.10 * k, jaw: 0.35 * late, shake: 0.012 * late, anger: 1, busk: 0.7 };
    case 'sweep': { const s = b.side; return { ...STAND, neck: 'back', look: f, yaw: -0.55 * s * k, roll: 0.10 * s * k, up: 0.03 * k, one: s * k, lift: 0.50 * k, turn: 0.45, back: 0.75 * k, anger: 1, jaw: 0.3 * late, busk: 0.6 }; }
    case 'glide': return { ...STAND, neck: 'low', look: f * 0.4, low: 0.85 * k, pitch: 0.04 * k, fwd: -0.12 * k, busk: 1.25 * k, anger: 1, jaw: 0.2 * late, shake: 0.008 * late };
    case 'hiss': return { ...STAND, neck: 'low', look: f, up: 0.05 * k, pitch: -0.20 * k, open: ss(0.12, 0.55, u), lift: 0.62 * k, turn: 1.0 * k, flap: 0.05 * sin(t * 15) * late, anger: 1, jaw: 0.5 * late, busk: 0.6 };
    default: return { ...STAND, neck: 'up', pitch: -0.12 * k, up: 0.08 * k, jaw: 0.8 * late, look: 0, busk: 1.0 * k, open: 0.0, lid: 0.55 * k, tail: 0.5 }; } },
  strike: (b, u, t, f) => { switch (b.name) {
    case 'peck': return { neck: u < 0.72 ? 'stab' : 'back', look: 0, pitch: 0.20, fwd: 0.24, up: -0.05, jaw: u < 0.55 ? 0.4 : 0.05, anger: 1, busk: 0.8 };
    case 'sweep': { const s = b.side, a = ss(0.05, 0.75, u); return { neck: 'back', look: f, yaw: lerp(-0.55, 0.65, a) * s, roll: -0.10 * s, fwd: 0.12 * bell(u, 0, 1), one: s, lift: lerp(0.50, 0.02, a), turn: 0.60, back: lerp(0.75, -1.15, a), jaw: 0.7, anger: 1, busk: 0.4, gust: 0.4 }; }
    case 'glide': return { neck: 'low', low: 0.9, pitch: 0.05 + 0.03 * sin(t * 6), roll: 0.05 * sin(t * 4.3), look: f * 0.3, busk: 1.35, jaw: 0.5, anger: 1, tail: 0.4, gust: 0.35 };
    case 'hiss': { const w = max(bell(u, 0.18, 0.40), bell(u, 0.68, 0.90)); return { neck: w > 0.25 ? 'stab' : 'low', look: f, up: 0.06, pitch: -0.16 + 0.14 * w, fwd: 0.10 * w, open: 1, lift: 0.62 - 0.12 * w, turn: 1.0, flap: 0.10 * sin(t * 13) * (0.4 + w), jaw: 0.6 + 0.4 * w, anger: 1, gust: 0.25 + 0.75 * w, shake: 0.010 }; }
    default: return { neck: 'up', up: 0.10, pitch: -0.14, jaw: 1, look: 0.10 * sin(t * 9), busk: 1.2, lid: 0.8, tail: 0.8, shake: 0.012 }; } },
  recover: (b, u, t, f) => ({ ...STAND, neck: u < 0.45 && b.name === 'peck' ? 'droop' : u < 0.75 ? 'back' : 'fight', look: f * u, low: b.name === 'glide' ? 0.9 * (1 - ss(0.2, 0.8, u)) : 0, up: -0.03, open: b.name === 'hiss' ? 1 - ss(0, 0.6, u) : 0, lift: 0.2, turn: 0.5, jaw: 0.25 + 0.12 * sin(t * 8), lid: 0.25, anger: 0.5, one: b.name === 'sweep' ? b.side * (1 - ss(0, 0.5, u)) : 0, back: -0.9 * (1 - u) }),
  // the torn wing has got under her own foot
  stuck: (b, u, t) => { const tug = u < 0.8 ? max(0, sin(t * 8)) : 0, k = 1 - ss(0.82, 0.98, u); return { neck: k > 0.5 ? 'round' : 'fight', side: -0.85, look: -0.55 * k, one: -k, lift: -0.30 * k + 0.12 * tug, turn: 0.75, back: 0.35, roll: -0.17 * k + 0.05 * tug, up: -0.07 * k + 0.03 * tug, yaw: -0.25 * k + 0.12 * tug, jaw: 0.30 * tug, lid: 0.02, anger: 0.1, busk: 0.5, tail: sin(t * 9) }; },
  // both wings half out, bill to the sky: everything within a mile that was asleep
  lose: (b, u, t) => { const k = ss(0, 0.14, u) * (1 - ss(0.86, 1, u)); return { ...STAND, neck: k > 0.3 ? 'up' : 'fight', pitch: -0.26 * k, up: 0.10 * k, open: k, lift: 0.75 * k, turn: 0.85 * k, flap: 0.13 * sin(t * 12) * k, jaw: k * (0.85 + 0.15 * sin(t * 19)), lid: 0.7 * k, busk: 0.8, gust: 0.5 * k, shake: 0.012 * k, tail: 0.6 }; },
  gloat: (b, u, t, f) => b.vx || b.vz ? { neck: 'proud', busk: 0.8, look: 0.15 * sin(t * 1.3), lid: 0.45, tail: 0.2 * sin(t * 5) } : { neck: 'proud', look: f * 0.5, busk: 0.95 + 0.1 * sin(t * 3), lid: 0.5, up: 0.04, jaw: 0.2 * max(0, sin(t * 4)), tail: 0.7 * sin(t * 12) },
  // enough: the wings come down, the bill comes down, and then she arranges herself
  bare: (b, u, t) => { const a = 1 - ss(0.55, 0.9, u); return { neck: u < 0.42 ? 'droop' : u < 0.62 ? 'rest' : u < 0.88 ? 'round' : 'proud', side: 0.8, look: u > 0.62 && u < 0.88 ? 0.5 : 0, up: -0.10 * a, pitch: 0.10 * a, open: 0.75 * a * ss(0, 0.10, u), lift: -0.22 * a, turn: 0.85, roll: 0.03 * sin(t * 3) * a, lid: 0.6 * a, busk: 0.15 + 0.3 * u, tail: u > 0.9 ? sin(t * 14) : 0 }; },
  seat: (b, u, t, f) => ({ neck: 'proud', busk: 0.35, look: 0.12 * sin(t * 1.2), lid: 0.35, tail: 0.15 * sin(t * 4) }),
  sit: (b, u, t) => ({ neck: u > 0.55 && u < 0.72 ? 'rest' : 'proud', low: 1, look: 0.35 * sin(t * 0.35) * (sin(t * 0.13) > 0.3 ? 1 : 0.15), busk: 0.30 + 0.03 * sin(t * 1.1), lid: 0.38 + 0.12 * sin(t * 0.4), sway: 0.055 * sin(t * 2 * PI * 0.5) }), fled: () => ({ neck: 'rest' }),
};
// she carries herself low: the knees are up among the feathers
const STANDS = 0.235;
const QUICK = { peck: 34, sweep: 24, glide: 9, hiss: 22, call: 12 }, RATE = { court: 2.2, rise: 5, face: 6, wind: 9, recover: 7, stuck: 11, lose: 9, gloat: 5, bare: 4.5, seat: 4, sit: 2.4, fled: 20 };
const KEYS = ['look', 'side', 'low', 'up', 'fwd', 'pitch', 'roll', 'yaw', 'open', 'one', 'lift', 'turn', 'back', 'flap', 'busk', 'jaw', 'lid', 'anger', 'tail', 'gust', 'sway', 'shake'];
export function createSwanView({ groundAt = () => 0, scale = SWAN.size } = {}) {
  const mat = swanMaterial(), geo = swan(), mesh = new THREE.SkinnedMesh(geo, mat), b = new Bones({ bones: BONES }), object = new THREE.Group(), group = new THREE.Group(), n = b.name, ids = Array.from({ length: NN }, (_, i) => n['n' + i]); mesh.bindMode = 'detached'; mesh.bind(b.skeleton, new THREE.Matrix4()); mesh.boundingSphere = geo.boundingSphere; mesh.name = object.name = 'mob-swan'; group.name = 'mob'; mesh.userData.noMerge = mesh.userData.dynamic = object.userData.dynamic = group.userData.dynamic = mesh.userData.noOcclude = true; object.add(mesh); group.add(object); object.scale.setScalar(scale);
  let off = 0, t = 0, face = 0, blink = 2, seen = false, down = N.rest[1]; group.getWorldPosition = q => q.set(object.position.x, object.position.y + 1.2 + off, object.position.z);
  const feet = new Feet(b, ['L', 'R'].map(s => ({ hip: n['thigh' + s], knee: n['shin' + s], foot: n['foot' + s], toe: 0.15, pole: [0, 0.05, -1], restPole: [0, 0, -1], air: -0.20 }))), apply = feet.apply.bind(feet), root = { x: 0, z: 0, yaw: 0, scale }, E = new THREE.Euler(), Q = new THREE.Quaternion(), wing = (i, x, y, z) => { Q.setFromEuler(E.set(x, y, z, 'YZX')); b.q[i * 4] = Q.x; b.q[i * 4 + 1] = Q.y; b.q[i * 4 + 2] = Q.z; b.q[i * 4 + 3] = Q.w; }, I = new THREE.Matrix4(), v = new THREE.Vector3(), U = mat.uniforms, c = {}, neck = [...N.rest[0]], A = [...neck];
  feet.apply = (r, lift) => { const y0 = feet.legs.map(l => l.y); if (lift < 0.5) { I.copy(object.matrix).invert(); for (const l of feet.legs) { v.set(l.x, groundAt(l.x, l.z), l.z).applyMatrix4(I); l.y += clamp(v.y, -0.2, 0.25) * scale; } } apply(r, lift); feet.legs.forEach((l, i) => { l.y = y0[i]; }); };
  return {
    object: group, body: object, mesh, bones: b, mat, c, neck, triangles: { swan: geo.userData.triangles }, place() { seen = false; }, flash(dir) { U.uHit.value = 1; if (dir) U.uHitD.value.set(-dir.x, 0.3, -dir.z).normalize(); },
    update(dt, s, hero) {
      off = hero && hypot(hero.x - s.x, hero.z - s.z) > 9 ? 999 : 0; t += dt; root.x = s.x; root.z = s.z; root.yaw = s.yaw; const to = hero && s.state !== 'sit' && s.state !== 'seat' ? clamp(wrap(atan2(hero.x - s.x, hero.z - s.z) - s.yaw), -1.35, 1.35) : 0; face += (to - face) * (1 - exp(-dt * 5)); const p = (s.pose || POSE[s.state])(s, s.u, t, face), rate = s.state === 'strike' ? QUICK[s.name] || 14 : RATE[s.state] || 8, K = seen ? 1 - exp(-dt * rate) : 1; for (const k of KEYS) c[k] = (c[k] || 0) + ((p[k] || 0) - (c[k] || 0)) * K; const [list, dn] = N[p.neck]; if (p.open && s.state !== 'bare') c.open = min(c.open, ss(SWAN.open - 0.75, SWAN.open, s.dist)); mixNeck(neck, neck, list, K); down += (dn - down) * K;
      const y = groundAt(s.x, s.z); object.position.set(s.x, seen && abs(object.position.y - y) < 1 ? object.position.y + (y - object.position.y) * (1 - exp(-dt * 16)) : y, s.z); object.rotation.y = s.yaw; object.updateMatrix(); object.updateMatrixWorld(true); if (!seen) { feet.place(root); seen = true; }
      const sp = hypot(s.vx, s.vz), sail = s.state === 'strike' && s.name === 'glide', walk = sail ? 0 : min(1, sp / 0.9) * (1 - c.low), lift = c.low > 0.25 ? 1 : 0; feet.update(dt, root, { offsets: [0, 0.5], duty: 0.62, stride: 0.62, lift: 0.10 }, sail ? 0 : s.vx, sail ? 0 : s.vz, s.spin); const step = feet.phase * PI * 4, breath = sin(t * 1.5), jit = c.shake * sin(t * 57);
      // on land she waddles, and dares anybody to say so
      b.reset(); b.move(n.body, 0.028 * walk * sin(step / 2), c.up - STANDS - 0.29 * c.low + 0.016 * walk * sin(step) + 0.004 * breath + (sail ? 0.022 * sin(t * 5) : 0), c.fwd); b.turn(n.body, c.pitch + 0.02 * walk * sin(step), c.yaw + 0.05 * walk * sin(step / 2), c.roll + 0.085 * walk * sin(step / 2) + c.sway); b.s[n.body] = 1 + 0.008 * breath;
      const nod = 0.07 * walk * sin(step + 0.6), twist = c.look + c.side * (p.neck === 'round' ? 1 : 0); for (let i = 0; i < NN; i++) A[i] = neck[i] - c.pitch * 0.85 + nod * (i < 3 ? 1 : i > 5 ? -1 : 0) + 0.022 * sin(t * 1.1 + i * 0.5) + jit; bendNeck(b, ids, n.head, A, down - c.pitch * 0.5 - 0.05 * walk * sin(step + 1.2) + jit, twist * 0.72, -c.roll * 0.8 - c.sway * 1.4);
      b.turn(n.jaw, 0.50 * c.jaw); b.turn(n.crown, 0.03 * sin(t * 2.1) + 0.25 * c.gust, 0, 0.03 * sin(t * 1.7)); b.turn(n.tail, 0.10 + 0.05 * breath, 0.22 * c.tail, 0);
      for (const [S, q] of [['L', 1], ['R', -1]]) { const w = max(c.open, max(0, q * c.one)), k = ss(0.10, 0.80, w), torn = q < 0, hang = torn ? 0.75 : 1, fl = c.flap * (torn ? 0.6 : 1), up = c.lift * hang; wing(n['wing' + S], -1.25 * c.turn * w, q * (-0.20 - c.back * 0.55), q * (up + fl)); wing(n['mid' + S], 0, q * (-0.25 * (1 - w) - c.back * 0.35), q * (0.35 * up + 1.2 * fl - (torn ? 0.30 : 0))); wing(n['tip' + S], 0, q * (0.9 * (1 - w) - c.back * 0.30), q * (0.15 + 1.4 * fl - (torn ? 0.35 : 0))); b.s[n['wing' + S]] = b.s[n['mid' + S]] = b.s[n['tip' + S]] = max(1e-4, w > 0.02 ? 0.25 + 0.75 * ss(0, 0.9, w) : 0); b.s[n['shut' + S]] = max(1e-4, 1 - k); const bu = c.busk * (torn ? 0.30 : 1); b.turn(n['shut' + S], 0.34 * bu + 0.03 * walk * sin(step), q * 0.12 * bu, q * (-0.10 - 0.16 * bu)); }
      b.solve(); for (const l of feet.legs) l.air = -0.20; feet.apply(root, lift); if (c.low > 0.05) for (const S of ['L', 'R']) for (const q of ['thigh', 'shin', 'foot']) b.s[n[q + S]] = max(1e-4, 1 - ss(0.35, 0.8, c.low)); b.write();
      blink -= dt; if (blink < 0) blink = 2.2 + 3 * ((t * 7.13) % 1); const bl = blink < 0.16 ? sin(blink / 0.16 * PI) : 0; U.uLid.value = min(1, max(c.lid, bl)); U.uAnger.value = c.anger; U.uGust.value = min(1, c.gust + sp * 0.05); U.uHit.value *= exp(-dt * 8); U.uLook.value.set(clamp(to - face + 0.08 * sin(t * 0.9), -0.4, 0.4), -0.06); object.visible = s.state !== 'fled'; syncShade();
    },
    mark(name, o) { const m = { bill: ['head', [0, TOP, N0[2] + 0.34]], breast: ['body', [0, 1.0, 0.55]], tipL: ['tipL', [2.5, 1.22, -0.5]], tipR: ['tipR', [-2.3, 1.22, -0.5]] }[name]; b.point(n[m[0]], m[1], o); return o.applyMatrix4(object.matrixWorld); },
    dispose() { mat.dispose(); b.skeleton.dispose(); },
  };
}
