// How it moves: a trunk that bends in five places, fourteen feet that stay where they are put, and a front end that comes apart.
import * as THREE from 'three';
import { Bones, Feet, wrap } from '../rig.js';
import { BONES, LEGS, H, NOSE, PAIRS, log } from './model.js';
import { logMaterial } from './material.js';
import { syncShade } from '../ibis/material.js';
const { sin, cos, PI, min, max, abs, exp, atan2, hypot, pow } = Math, ss = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, bell = (u, a, b) => u <= a || u >= b ? 0 : sin(PI * (u - a) / (b - a)), lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a, b) => max(a, min(b, x)), out = u => 1 - (1 - u) ** 3;
// up: height of the body.   arch: front lifted, back held.   curl: sideways.   jaw: open.   reach: the first pair of roots in the air.   fold: legs drawn in under it.   limp: legs that no longer care.   glow, heat: what is in there
const LOW = -0.44, STAND = { jaw: 0.16, glow: 0.75, heat: 0.25 }, POSE = {
  court: () => ({ up: LOW, fold: 1, glow: 0 }), fled: () => ({ up: LOW, fold: 1, glow: 0 }), hid: () => ({ up: LOW, fold: 1, glow: 0 }),
  // first the legs, all of them
  rise: (b, u, t, f) => ({ up: lerp(LOW, 0.10, ss(0.10, 0.62, u)) - 0.10 * ss(0.8, 1, u), fold: 1 - ss(0.0, 0.30, u), arch: 0.34 * bell(u, 0.45, 1.05), curl: f * 0.6 * ss(0.4, 0.7, u), jaw: 0.95 * bell(u, 0.60, 1.02) + 0.05, reach: 0.9 * bell(u, 0.5, 1.0), glow: 0.2 + 0.9 * ss(0.4, 0.8, u), heat: 0.5 * ss(0.6, 0.9, u), shake: 0.010 * bell(u, 0.55, 0.95), roll: 0.10 * sin(u * 14) * (1 - u) }),
  face: (b, u, t, f) => ({ ...STAND, curl: f * 0.7 + 0.10 * sin(t * 1.3), arch: 0.05 + 0.04 * sin(t * 0.9), jaw: 0.14 + 0.10 * max(0, sin(t * 2.1)) + 0.10 * max(0, sin(t * 0.7)), up: 0.02 * sin(t * 1.7) }),
  wind: (b, u, t, f) => { const k = out(min(1, u * 1.35)), late = ss(0.55, 1, u); switch (b.name) {
    case 'snap': return { ...STAND, up: 0.08 * k, fwd: -0.42 * k, arch: 0.42 * k, jaw: 0.35 + 0.75 * k, reach: 0.55 * k, curl: f * 0.4, glow: 0.8 + 0.5 * late, heat: 0.4 + 0.5 * late, shake: 0.012 * late };
    case 'whirl': return { ...STAND, up: -0.10 * k, curl: -0.95 * b.side * k, yaw: -0.45 * b.side * k, roll: 0.14 * b.side * k, jaw: 0.30, glow: 0.8, heat: 0.4, shake: 0.008 * late };
    case 'charge': return { ...STAND, up: -0.17 * k + 0.02 * sin(t * 31) * late, arch: 0.10 * k, jaw: 0.35 + 0.60 * late, wave: 0.35 * late, scrabble: k, curl: f * 0.2, glow: 0.8 + 0.5 * late, heat: 0.35 + 0.6 * late, shake: 0.006 };
    default: return { ...STAND, up: 0.02 * k, fwd: -0.22 * k, arch: 0.72 * k, jaw: 0.10 + 0.55 * late, reach: 0.8 * k, glow: 0.8 + 1.0 * k, heat: 0.4 + 0.6 * k, shake: 0.014 * late }; } },
  strike: (b, u, t, f) => { switch (b.name) {
    case 'snap': return { up: -0.10, fwd: u < 0.75 ? 0.62 : 0.4, arch: -0.10, jaw: u < 0.40 ? 1.0 : 0.0, reach: u < 0.4 ? 0.7 : 0, glow: 1.2, heat: 0.8 };
    case 'whirl': return { up: -0.12, curl: 0.85 * b.side, spin: b.side * ss(0.0, 1.0, u), roll: -0.12 * b.side, jaw: 0.45, glow: 1.0, heat: 0.6, gather: 0.5 };
    case 'charge': return { up: -0.15 + 0.03 * sin(t * 26), arch: 0.06, jaw: 0.95 + 0.08 * sin(t * 40), wave: 1, glow: 1.3, heat: 0.95 };
    default: { const k = bell(u, 0.05, 0.75); return { up: 0.02, fwd: 0.18 * k, arch: 0.72 - 0.50 * k, jaw: 1.05, reach: 0.6, glow: 1.9, heat: 1 }; } } },
  recover: (b, u, t, f) => ({ ...STAND, up: -0.10 * (1 - u), fwd: b.name === 'snap' ? 0.30 * (1 - ss(0.2, 0.9, u)) : 0, arch: -0.06 * (1 - u), curl: f * 0.5 * u, jaw: 0.10 + 0.14 * max(0, sin(t * 9)), glow: 0.55, heat: 0.15, limp: 0.12 * (1 - u) }),
  stuck: (b, u, t) => { const tug = u < 0.86 ? pow(max(0, sin(t * 6.5)), 2) : 0, free = ss(0.86, 1, u); return b.how === 'back'
    ? { up: lerp(-0.30, 0.0, free), turn: 1 - free, wild: 1 - free, curl: 0.35 * sin(t * 5.1), jaw: 0.35 + 0.35 * sin(t * 8.3), glow: 1.3, heat: 0.7, arch: 0.10 * sin(t * 4) }
    : { up: 0.02 + 0.04 * tug, fwd: 0.10 - 0.10 * tug, arch: -0.05 + 0.10 * tug, jaw: 0.62, bite: 1, curl: 0.42 * sin(t * 4.4) * (1 - free), roll: 0.10 * sin(t * 6.5), scrabble: 0.8 * (1 - free), tail: 0.5 + 0.5 * sin(t * 6.5), glow: 0.95, heat: 0.45 + 0.4 * tug, shake: 0.012 * tug }; },
  // it lies down among the leaves as if nothing had been the matter
  sink: (b, u, t) => ({ up: lerp(0, LOW - 0.10, ss(0.10, 0.85, u)), fold: ss(0.15, 0.85, u), jaw: 0.5 * (1 - ss(0, 0.35, u)), glow: 0.8 * (1 - ss(0.2, 0.8, u)), roll: 0.10 * sin(t * 19) * bell(u, 0.05, 0.8), shake: 0.010 * bell(u, 0, 0.8) }),
  gloat: (b, u, t, f) => b.vx || b.vz ? { ...STAND, jaw: 0.08, arch: 0.04, glow: 0.6 } : { ...STAND, arch: 0.45, curl: f * 0.8, reach: 0.6, jaw: 0.25 + 0.25 * max(0, sin(t * 13)), glow: 1.0, heat: 0.4 },
  bare: (b, u, t) => { const k = ss(0.05, 0.45, u); return { up: LOW * 0.72 * k * (1 - 0.35 * ss(0.7, 1, u)), arch: 0.35 * bell(u, 0, 0.35), jaw: 0.9 * bell(u, 0, 0.6) + 0.06, limp: k * (1 - 0.6 * ss(0.7, 1, u)), roll: 0.16 * k * (1 - ss(0.7, 1, u)), glow: 1.4 * (1 - 0.75 * k), heat: 0.6 * (1 - k), shake: 0.014 * (1 - k) }; },
  seat: () => ({ up: -0.16, limp: 0.35, arch: -0.05, jaw: 0.05, glow: 0.30, heat: 0 }), lie: (b, u, t) => ({ up: lerp(-0.16, LOW, ss(0, 0.6, u)), fold: ss(0.2, 0.7, u), jaw: 0.10 * bell(u, 0.3, 0.8), glow: 0.30 * (1 - ss(0.4, 0.9, u)) }),
};
const QUICK = { snap: 32, whirl: 20, charge: 12, spit: 24 }, RATE = { court: 9, hid: 9, rise: 7, face: 6, wind: 10, recover: 7, stuck: 12, sink: 9, gloat: 5, bare: 8, seat: 4, lie: 6, fled: 20 };
const KEYS = ['up', 'fwd', 'arch', 'curl', 'yaw', 'roll', 'jaw', 'reach', 'fold', 'limp', 'wild', 'turn', 'scrabble', 'wave', 'gather', 'tail', 'glow', 'heat', 'shake', 'spin'];
export function createLogView({ groundAt = () => 0 } = {}) {
  const mat = logMaterial(), geo = log(), mesh = new THREE.SkinnedMesh(geo, mat), b = new Bones({ bones: BONES }), object = new THREE.Group(), group = new THREE.Group(), n = b.name, FIRST = n.log0, wide = new THREE.Sphere(new THREE.Vector3(0, 0.6, 0), 16), tight = new THREE.Sphere(new THREE.Vector3(0, 0.6, 0), 3.2);
  mesh.bindMode = 'detached'; mesh.bind(b.skeleton, new THREE.Matrix4()); mesh.boundingSphere = wide; mesh.name = object.name = 'mob-log'; group.name = 'mob'; mesh.userData.noMerge = mesh.userData.dynamic = object.userData.dynamic = group.userData.dynamic = mesh.userData.noOcclude = true; object.add(mesh); group.add(object);
  let off = 0, t = 0, face = 0, seen = false, tilt = 0, bank = 0, shown = false; group.getWorldPosition = q => q.set(object.position.x, object.position.y + 0.8 + off, object.position.z);
  const feet = new Feet(b, LEGS.map((q, i) => ({ hip: n['hip' + i], knee: n['knee' + i], foot: n['foot' + i], toe: 0, pole: [q.s * 0.55, 1, 0.08 * (q.k - 3)], restPole: [q.s * 0.55, 1, 0], poleHand: [q.s * 0.8, 1, 0] }))), apply = feet.apply.bind(feet), root = { x: 0, z: 0, yaw: 0, scale: 1 }, I = new THREE.Matrix4(), W = new THREE.Matrix4(), v = new THREE.Vector3(), E = new THREE.Euler(0, 0, 0, 'YXZ'), Q = new THREE.Quaternion(), one = new THREE.Vector3(), U = mat.uniforms, c = {};
  feet.apply = (r, lift) => { const y0 = feet.legs.map(l => l.y); I.copy(object.matrix).invert(); for (const l of feet.legs) { v.set(l.x, groundAt(l.x, l.z), l.z).applyMatrix4(I); l.y += clamp(v.y, -0.45, 0.45); } apply(r, lift); feet.legs.forEach((l, i) => { l.y = y0[i]; }); };
  const OFF = LEGS.map((q, i) => (q.k / PAIRS * 1.6 + (i % 2) * 0.5) % 1);
  // the three on the ground: each on its own bone, wherever it lies
  function lying(s) { for (const q of s.logs) { const e = b.skeleton.bones[FIRST + q.i].matrixWorld; if (!q.on || q.up <= 0) { e.makeScale(0, 0, 0); continue; } const a = sin(q.yaw), k = cos(q.yaw), y0 = groundAt(q.x - a * 1.2, q.z - k * 1.2), y1 = groundAt(q.x + a * 1.2, q.z + k * 1.2), w = q.up < 1 ? 0.10 * sin(t * 23 + q.i) * (1 - q.up) : 0; one.set(1, 1, 1); v.set(q.x, (y0 + y1) / 2 - 0.03 - 0.90 * (1 - ss(0, 1, q.up)), q.z); W.compose(v, Q.setFromEuler(E.set(-atan2(y1 - y0, 2.4), q.yaw, w)), one); e.multiplyMatrices(I, W); } }
  const body = on => { if (on === shown) return; shown = on; mesh.boundingSphere = on ? tight : wide; };
  return {
    object: group, body: object, mesh, bones: b, mat, c, triangles: { log: geo.userData.triangles }, place() { seen = false; }, flash(dir) { U.uHit.value = 1; if (dir) U.uHitD.value.set(-dir.x, 0.3, -dir.z).normalize(); },
    update(dt, s, hero) {
      t += dt; off = hero && hypot(hero.x - s.x, hero.z - s.z) > 11 ? 999 : 0; const up = s.state !== 'court' && s.state !== 'hid' && s.state !== 'fled', logs = s.logs.some(q => q.on); if (up && !shown) { seen = false; } body(up); if (logs) mesh.boundingSphere = wide; root.x = s.x; root.z = s.z;
      const to = hero && s.state !== 'seat' && s.state !== 'lie' ? clamp(wrap(atan2(hero.x - s.x, hero.z - s.z) - s.yaw), -1.0, 1.0) : 0; face += (to - face) * (1 - exp(-dt * 6)); const p = POSE[s.state](s, s.u, t, face), rate = s.state === 'strike' ? QUICK[s.name] || 14 : RATE[s.state] || 8, K = seen ? 1 - exp(-dt * rate) : 1; for (const k of KEYS) if (k !== 'spin') c[k] = (c[k] || 0) + ((p[k] || 0) - (c[k] || 0)) * K; c.spin = (p.spin || 0) * PI * 2; root.yaw = s.yaw + c.spin;
      const a = sin(root.yaw), k = cos(root.yaw), y0 = groundAt(s.x - a * 1.1, s.z - k * 1.1), y1 = groundAt(s.x + a * 1.1, s.z + k * 1.1), y = (y0 + y1) / 2, z = 1 - exp(-dt * 12); tilt += (-atan2(y1 - y0, 2.2) - tilt) * (seen ? z : 1); bank = 0; object.position.set(s.x, seen && abs(object.position.y - y) < 1 ? object.position.y + (y - object.position.y) * (1 - exp(-dt * 18)) : y, s.z); object.rotation.y = root.yaw; object.updateMatrix(); object.updateMatrixWorld(true); I.copy(object.matrix).invert(); if (!seen) { feet.place(root); seen = true; }
      const sp = hypot(s.vx, s.vz), fast = ss(2.5, 6, sp), walk = min(1, sp / 0.8), whirl = s.state === 'strike' && s.name === 'whirl'; feet.update(dt, root, { offsets: OFF, duty: lerp(0.62, 0.5, fast), stride: lerp(0.52, 1.05, fast), lift: lerp(0.17, 0.24, fast) }, s.vx, s.vz, whirl ? s.side * 9 : s.spin); if (whirl) for (const l of feet.legs) { const h = feet.world(root, l.home[0] * 0.95, l.home[2]); l.x = h[0]; l.z = h[1]; l.yaw = root.yaw; }
      if (up) {
        const step = feet.phase * PI * 2, jit = c.shake * sin(t * 61), bob = 0.018 * walk * sin(step * 2) + 0.030 * fast * sin(step), Z = i => 0.13 * c.wave * sin(t * 15 + i * 1.5) + 0.035 * walk * sin(step + i * 1.2);
        b.reset(); b.move(n.mid, jit, c.up + bob + 0.006 * sin(t * 1.9), c.fwd); b.turn(n.mid, tilt - 0.10 * c.arch + 0.02 * walk * sin(step), c.yaw + c.curl * 0.12 + Z(0) * 0.4, c.roll + PI * c.turn + 0.03 * walk * sin(step));
        b.turn(n.back, 0.10 * c.arch + 0.25 * c.tail * 0.4, -c.curl * 0.30 + Z(1)); b.turn(n.tail, -0.18 * c.arch + 0.55 * c.tail, -c.curl * 0.42 + Z(2)); b.turn(n.neck, -0.95 * c.arch - tilt * 0.3, c.curl * 0.50 + Z(-1)); const open = c.jaw + 0.02 * sin(t * 2.3), bite = p.bite || 0; b.turn(n.up, -0.62 * open, c.curl * 0.10); b.turn(n.low, 0.52 * open, 0, 0); b.move(n.low, 0, 0, -0.02 * bite);
        // legs that are not on the ground just now
        feet.legs.forEach((l, i) => { const q = LEGS[i], f = q.k === PAIRS - 1 ? c.reach : 0, w = c.wild, m = c.limp * (0.4 + 0.6 * abs(sin(i * 5.3))), sc = c.scrabble * (q.k < 5 ? 0.55 : 0.8) * (0.5 + 0.5 * sin(t * 24 + i * 2.1)), wig = sin(t * 11 + i * 2.4); l.free = clamp(max(f, w, m, sc, c.fold), 0, 1); if (l.free < 0.01) return;
          const X = q.s; if (w > 0.4) { l.hand[0] = -X * (0.34 + 0.26 * wig); l.hand[1] = H + c.up + 0.62 + 0.18 * sin(t * 9 + i); l.hand[2] = q.z + 0.25 * sin(t * 8 + i * 1.7); } else if (f >= max(m, sc, c.fold)) { l.hand[0] = X * (0.62 + 0.10 * wig); l.hand[1] = H + 0.62 + 0.15 * wig; l.hand[2] = 0.95 + 0.10 * sin(t * 7 + i) + c.fwd; } else if (c.fold >= max(m, sc)) { l.hand[0] = X * 0.40; l.hand[1] = -0.10; l.hand[2] = q.z - 0.1; } else if (m >= sc) { l.hand[0] = X * (1.12 + 0.1 * sin(i * 3)); l.hand[1] = 0.05; l.hand[2] = q.foot[2] - 0.28; } else { l.hand[0] = q.foot[0]; l.hand[1] = 0.20; l.hand[2] = q.foot[2] + 0.22 * wig; } });
        b.solve(); for (const l of feet.legs) l.poleHand[1] = c.wild > 0.4 ? -1 : 1; feet.apply(root, 0); const kill = ss(0.75, 1, c.fold); if (kill > 0) for (let i = 0; i < LEGS.length; i++) for (const q of ['hip', 'knee', 'foot']) b.s[n[q + i]] = max(1e-4, 1 - kill); b.write();
      } else { b.s.fill(1e-4); b.solve(); b.write(); }
      lying(s); b.skeleton.computeBoneTexture?.call; const lie = s.logs[s.lies], calm = !up && lie?.on, A = (t % 4.2) / 4.2, air = A < 0.42 ? ss(0.02, 0.40, A) : 1 - ss(0.46, 0.95, A); U.uLie.value = calm ? s.lies + 1 : 0; U.uAir.value = calm ? air * min(1, lie.up) : 0; U.uGlow.value = calm ? 0.05 + 0.30 * air : c.glow; U.uHeat.value = calm ? 0 : c.heat; U.uLid.value = up ? max(c.fold, (t * 0.31) % 1 < 0.03 ? 1 : 0) : 1; U.uHit.value *= exp(-dt * 8); object.visible = up || logs; syncShade();
    },
    get air() { return U.uAir.value; }, get breath() { return t % 4.2; }, breathe(at) { t += at; },
    mark(name, o) { const m = { mouth: ['neck', [0, H, NOSE - 0.3]], back: ['back', [0, H + 0.4, -0.8]], tail: ['tail', [0, H, -1.5]] }[name]; b.point(n[m[0]], m[1], o); return o.applyMatrix4(object.matrixWorld); },
    dispose() { mat.dispose(); geo.dispose(); b.skeleton.dispose(); },
  };
}
