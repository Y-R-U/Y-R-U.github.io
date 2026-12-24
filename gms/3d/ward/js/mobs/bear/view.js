// How he moves: the four-legged rig of the other creatures, twice the size and a third of the hurry.
import * as THREE from 'three';
import { Quad, ss, bell, wob, clamp, lerp } from '../quad.js';
import { wrap } from '../rig.js';
import { body, BONES } from './model.js';
import { bearMaterial, breathMaterial, syncShade } from './material.js';
import { BEAR } from './data.js';
const { sin, cos, PI, min, max, abs, exp, atan2, hypot } = Math, out = u => 1 - (1 - u) ** 3;
const SIT = (t, f) => ({ up: -0.335, pitch: -0.60, fwd: -0.05, arch: -0.10, neck: 0.26, look: f * 0.8, roll: 0.02 * sin(t * 0.7) });
const LIE = t => ({ up: -0.395, neck: 0.52, nod: 0.16, lid: 1, squash: 0.02 * sin(t * 0.9), arch: 0.05, tilt: 0.10, ears: 0.3 });
// pose for every state of brain.js: (b, u, t, f) with u 0..1 through it, t seconds in it, f which way the head has to turn to see the hero
export const POSES = {
  asleep: (b, u, t) => LIE(t), doze: (b, u, t) => { const a = ss(0.2, 1, u), s = SIT(t, 0), l = LIE(t); const o = {}; for (const k of new Set([...Object.keys(s), ...Object.keys(l)])) o[k] = lerp(s[k] || 0, l[k] || 0, a); return o; },
  wake: (b, u, t, f) => u < 0.30 ? { ...LIE(t), lid: 1 - ss(0.12, 0.28, u) * 0.6, neck: 0.35, nod: 0.05 } : u < 0.72 ? { up: -0.05 * (1 - ss(0.3, 0.5, u)), neck: -0.12, nod: -0.10 + 0.20 * sin(t * 13) * bell(u, 0.42, 0.72), roll: 0.09 * sin(t * 17) * bell(u, 0.40, 0.74), yaw: 0.05 * sin(t * 15) * bell(u, 0.4, 0.74), lid: 0.35, ears: 0.4 } : { neck: -0.02, look: f, anger: 0.6, jaw: 0.35 * bell(u, 0.76, 0.98), lid: 0.1 },
  face: (b, u, t, f) => ({ neck: 0.25 + 0.02 * sin(t * 0.8), nod: -0.04, look: f, anger: 0.72, lid: 0.18, chest: 0.05, up: -0.02 + 0.008 * sin(t * 1.1), jaw: 0.05 * max(0, sin(t * 0.7)), ears: 0.4 }),
  wind: (b, u, t, f) => {
    const s = b.side, q = s > 0 ? 'l' : 'r', k = out(min(1, u * 1.35)); switch (b.name) {
      case 'swipe': return { rear: 0.34 * k, roll: -s * 0.16 * k, yaw: s * 0.24 * k, bend: s * 0.20 * k, look: f - s * 0.2 * k, neck: 0.02, anger: 1, jaw: 0.3 * k, ['h' + q]: k, ['h' + q + 'x']: s * 0.50, ['h' + q + 'y']: 0.18 + 0.02 * sin(t * 22) * ss(0.6, 1, u), ['h' + q + 'z']: 0.05, ['w' + q]: -0.7 };
      case 'stamp': return { rear: 1.0 * k, neck: -0.10, nod: 0.18, anger: 1, jaw: 0.55 * ss(0.5, 1, u), up: 0.05 * k, hl: k, hr: k, hlx: 0.22, hrx: -0.22, hly: 0.16 + 0.05 * k, hry: 0.16 + 0.05 * k, hlz: 0.30, hrz: 0.30, wl: -0.5, wr: -0.5, roll: 0.02 * sin(t * 20) * ss(0.6, 1, u) };
      case 'roar': return { neck: -0.46 * k, nod: -0.22 * k, chest: -0.12 * k, arch: -0.10 * k, swell: k, pitch: -0.10 * k, fwd: -0.10 * k, lid: 0.6 * k, anger: 0.7, ears: 0.6 };
      default: return { neck: 0.34 * k, nod: 0.22 * k, up: -0.07 * k, fwd: -0.13 * k, pitch: 0.07 * k, anger: 1, jaw: 0.2, ears: 1, look: f * 0.5, ['h' + q]: 0.75 * bell((t * 1.9) % 1, 0.1, 0.9), ['h' + q + 'x']: s * 0.20, ['h' + q + 'y']: -0.36, ['h' + q + 'z']: 0.34 - 0.30 * ((t * 1.9) % 1) };
    } },
  strike: (b, u, t, f) => {
    const s = b.side, q = s > 0 ? 'l' : 'r'; switch (b.name) {
      case 'swipe': { const a = ss(0.05, 0.75, u); return { rear: 0.30 * (1 - a * 0.6), roll: s * 0.14 * a, yaw: s * (0.24 - 0.62 * a), bend: s * (0.20 - 0.45 * a), look: f * 0.6, neck: 0.12, anger: 1, jaw: 0.7, fwd: 0.16 * a, ['h' + q]: 1, ['h' + q + 'x']: s * lerp(0.52, -0.34, a), ['h' + q + 'y']: lerp(0.16, -0.16, a), ['h' + q + 'z']: lerp(0.10, 0.44, sin(a * PI * 0.72)), ['w' + q]: 0.4 }; }
      case 'stamp': { const a = ss(0, 0.55, u); return { rear: 1 - a, neck: 0.10 * a, nod: 0.25 * a, up: -0.13 * ss(0.45, 0.7, u), squash: 0.5 * ss(0.5, 0.7, u), pitch: 0.10 * a, anger: 1, jaw: 0.8 }; }
      case 'roar': { const e = ss(0, 0.10, u) * (1 - ss(0.86, 1, u)); return { jaw: 1.35 * e + 0.06 * sin(t * 47) * e, neck: 0.05 - 0.12 * e, nod: -0.22 * e + 0.030 * sin(t * 41) * e, fwd: 0.18 * e, chest: 0.10 * e, tilt: 0.10 * sin(t * 6.3) * e, look: f * 0.5 + 0.20 * sin(t * 4.1) * e, anger: 1, lid: 0.45 * e, ears: 1, roll: 0.020 * sin(t * 33) * e }; }
      default: return { neck: 0.24, nod: 0.12, anger: 1, jaw: 0.45, ears: 1, look: f * 0.3, up: -0.03 };
    } },
  recover: (b, u, t, f) => b.name === 'charge' ? { pitch: -0.12 * (1 - u), up: -0.08 * (1 - u), neck: 0.05, look: f * u, anger: 0.4, jaw: 0.35, lid: 0.25 } : { neck: 0.22, nod: 0.12, up: -0.05 * (1 - ss(0.6, 1, u)), look: f * 0.7, anger: 0.35, jaw: 0.35 + 0.15 * sin(t * 6), lid: 0.30, squash: 0.03 * sin(t * 6) },
  guardless: (b, u, t) => { const k = ss(0, 0.12, u) * (1 - ss(0.86, 1, u)); return { up: -0.335 * k, pitch: -0.55 * k, fwd: -0.05, neck: 0.28 + 0.06 * sin(t * 2.2), nod: 0.12, look: 0.35 * sin(t * 2.0) * k, tilt: 0.28 * sin(t * 2.0 + 0.8) * k, roll: 0.09 * sin(t * 2.0) * k, lid: 0.45, jaw: 0.30, ears: 0.8, anger: 0, hl: 0.35 * k, hlx: 0.24, hly: -0.10, hlz: 0.24, hr: 0.35 * k, hrx: -0.24, hry: -0.10, hrz: 0.24 }; },
  bonk: (b, u, t) => { const k = ss(0.02, 0.18, u) * (1 - ss(0.85, 1, u)); return { fwd: -0.30 * bell(u, 0, 0.16), up: -0.335 * k, pitch: -0.62 * k, neck: 0.20 + 0.10 * sin(t * 2.6), look: 0.55 * sin(t * 2.6) * k, tilt: 0.40 * sin(t * 2.6 + 1.2) * k, roll: 0.13 * sin(t * 2.6 + 0.4) * k, lid: 0.55, jaw: 0.45, hr: k * ss(0.35, 0.5, u), hrx: -0.05 + 0.03 * sin(t * 9), hry: 0.42, hrz: 0.22, wr: -0.6 }; },
  putout: (b, u, t, f) => { const a = ss(0.10, 0.28, u), z = ss(0.30, 0.85, u), e = 1 - ss(0.90, 1, u); return { rear: 0.10 * a * e, neck: 0.18, nod: 0.12, look: f * 0.7, lid: 0.38, anger: 0.15, roll: 0.07 * a * e, fwd: 0.16 * z * e, hr: a * e, hrx: lerp(-0.16, 0.02, z), hry: lerp(-0.22, -0.30, z), hrz: lerp(0.34, 0.62, z), wr: -0.35, jaw: 0.15 * bell(u, 0.5, 0.9) }; },
  sulk: (b, u, t, f) => ({ ...SIT(t, f * 0.3), hl: bell(u, 0.15, 0.85), hlx: 0.10 + 0.02 * sin(t * 12), hly: 0.10 + 0.05 * sin(t * 12), hlz: 0.27, wl: -0.8, lid: 0.55, tilt: 0.15 }),
  sit: (b, u, t, f) => { const k = ss(0, 0.6, u), s = SIT(t, f), o = {}; for (const q in s) o[q] = s[q] * k; return { ...o, jaw: 0.5 * bell(u, 0.55, 0.9), nod: -0.16 * bell(u, 0.5, 0.95), lid: 0.35 }; },
  // a nod, a paw held out with something in it, and then a wave along the path
  listen: (b, u, t, f) => { const k = ss(0, 1, u), s = SIT(t, f), o = {}; for (const q in s) o[q] = s[q] * k; return { ...o, lid: 0.30 + 0.06 * sin(t * 0.6), nod: 0.05 * sin(t * 0.5) }; },
  pass: (b, u, t, f) => { const give = bell(u, 0.10, 0.62), wave = ss(0.70, 0.78, u); return { ...SIT(t, f), nod: 0.24 * bell(u, 0.0, 0.14) + 0.02 * sin(t), lid: 0.32 + 0.4 * bell(u, 0.0, 0.14), hl: max(give, wave * 0.9), hlx: lerp(0.10, 0.50, wave), hly: lerp(-0.16, 0.10 + 0.04 * sin(t * 2.4), wave), hlz: lerp(0.52, 0.28, wave), wl: lerp(-0.9, -0.2, wave), tilt: 0.10 * sin(t * 0.7), jaw: 0.10 * max(0, sin(t * 0.8)) }; },
};
const QUICK = { asleep: 0.10, wake: 0.20, face: 0.22, wind: 0.38, strike: 1.5, recover: 0.32, guardless: 0.26, bonk: 0.40, putout: 0.32, sulk: 0.20, sit: 0.17, listen: 0.16, pass: 0.22, doze: 0.13 };

export function createBearView({ groundAt = () => 0, scale = BEAR.scale } = {}) {
  const geo = body(), mat = bearMaterial(), Bd = { bones: BONES, marks: { mouth: { p: [0, 0.70, 1.0] } } }, q = new Quad(Bd, { trotAt: 1.4, runAt: 2.3, leg: 0.5, toe: 0.19, stride: 1.12, lift: 0.95, rearPitch: 1.10, rearDrop: -0.05, rearFwd: 0.02, paw: [0.21, -0.24, 0.24], pawZ: 0.02, tailUp: 0, seed: 3 });
  const mesh = new THREE.SkinnedMesh(geo, mat), object = new THREE.Group(); object.name = 'mob'; mesh.name = 'mob-bear'; mesh.bindMode = 'detached'; mesh.bind(q.b.skeleton, new THREE.Matrix4()); mesh.boundingSphere = geo.boundingSphere; mesh.userData.noMerge = mesh.userData.dynamic = object.userData.dynamic = mesh.userData.noOcclude = true; object.add(mesh);
  const NP = 9, puffs = Array.from({ length: NP }, () => ({ t: 9, life: 1, x: 0, y: 0, z: 0, vx: 0, vz: 0, k: 0 })), bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NP * 3), 3)); bg.setAttribute('puff', new THREE.BufferAttribute(new Float32Array(NP * 2), 2)); const air = new THREE.Points(bg, breathMaterial()), A = new THREE.Vector3(); air.name = 'mob-bear-breath'; air.frustumCulled = false; air.renderOrder = 6; air.userData.noMerge = air.userData.dynamic = air.userData.noOcclude = true; object.add(air); let next = 1, count = 0, pi = 0;
  object.scale.setScalar(scale);
  const root = { x: 0, z: 0, yaw: 0, scale }, n = new THREE.Vector3(), Q = new THREE.Quaternion(), tilt = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), I = new THREE.Matrix4(), v = new THREE.Vector3(), feet = q.feet, apply = feet.apply.bind(feet), U = mat.uniforms; let face = 0, t = 0, blink = 2, seen = false, rune = 0;
  // every foot finds the ground under it; the body takes the slope
  feet.apply = (r, lift) => { const y0 = feet.legs.map(l => l.y); I.copy(object.matrix).invert(); for (const l of feet.legs) { v.set(l.x, groundAt(l.x, l.z), l.z).applyMatrix4(I); l.y += max(-0.2, min(0.25, v.y)) * scale; } apply(r, lift); feet.legs.forEach((l, i) => { l.y = y0[i]; }); };
  return {
    object, mesh, quad: q, triangles: geo.userData.triangles, mat,
    flash(dir, k = 1) { U.uHit.value = k; if (dir) U.uHitD.value.set(-dir.x, 0.3, -dir.z).normalize(); },
    update(dt, b, hero) {
      t += dt; root.x = b.x; root.z = b.z; root.yaw = b.yaw; if (!seen) { feet.place(root); seen = true; } const y = groundAt(b.x, b.z), a = 0.9; n.set(groundAt(b.x - a, b.z) - groundAt(b.x + a, b.z), 2 * a, groundAt(b.x, b.z - a) - groundAt(b.x, b.z + a)).normalize(); if (q.c.rear > 0.3) n.lerp(Y, min(1, q.c.rear)).normalize(); tilt.setFromUnitVectors(Y, n); Q.slerp(tilt, 1 - exp(-dt * 6));
      object.position.set(b.x, object.position.y + (y - object.position.y) * (abs(y - object.position.y) > 1.5 ? 1 : 1 - exp(-dt * 12)), b.z); object.quaternion.setFromAxisAngle(Y, b.yaw).premultiply(Q); object.updateMatrix();
      const h = b.carry || hero, to = h ? clamp(wrap(atan2(h.x - b.x, h.z - b.z) - b.yaw), -0.95, 0.95) : 0; face += (to - face) * (1 - exp(-dt * 4)); const p = (b.pose || POSES[b.state])(b, b.u, b.t, face), sp = hypot(b.vx || 0, b.vz || 0), W = min(1, sp / 0.5) * (1 - ss(2, 4, sp)), ph = (feet.phase || 0) * PI * 2; if (W > 0.01) { p.up = (p.up || 0) - 0.030 * W * abs(cos(ph)); p.roll = (p.roll || 0) + 0.045 * W * sin(ph); p.neck = (p.neck || 0) + 0.05 * W * abs(cos(ph - 0.5)); } q.update(dt, root, p, { vx: b.vx, vz: b.vz, spin: b.spin, quick: QUICK[b.state] || 0.3 });
      // each step comes down through the whole body
      blink -= dt; if (blink < 0) blink = 2 + 3 * ((t * 7.13) % 1); const bl = blink < 0.18 ? sin(blink / 0.18 * PI) : 0, wind = b.state === 'wind' ? b.u : b.state === 'strike' ? 1 : 0; U.uLid.value = min(1, max(q.c.lid, bl)); U.uAnger.value = q.c.anger; U.uHeat.value += (wind - U.uHeat.value) * (1 - exp(-dt * 6)); U.uHit.value *= exp(-dt * 6); rune += ((b.done ? 1 : min(1, b.respect / b.def.respect.need)) - rune) * (1 - exp(-dt * 3)); U.uRune.value = rune; const dy = h && hero ? clamp((1.2 - 1.75) / max(1.5, b.dist || 3), -0.5, 0.3) : 0; U.uLook.value.set(clamp((to - face) * 1.2 + 0.15 * wob(t * 0.6, 2), -0.6, 0.6), dy);
      // breath: two or three puffs each time he lets it out
      next -= dt; if (next < 0) { const roar = b.state === 'strike' && b.name === 'roar', slow = b.state === 'asleep' || b.state === 'doze'; if (++count % 3 === 0 && !roar) next = slow ? 2.6 : 1.7; else next = roar ? 0.08 : 0.17; const P = puffs[pi++ % NP]; object.updateMatrixWorld(true); this.mark('mouth', A); P.t = 0; P.life = roar ? 1.0 : 1.9; P.x = A.x; P.y = A.y; P.z = A.z; const v = roar ? 3.2 : 0.55, w = b.yaw + face * 0.8; P.vx = sin(w) * v; P.vz = cos(w) * v; P.k = roar ? 0.42 : slow ? 0.24 : 0.34; }
      const X = bg.attributes.position.array, Y2 = bg.attributes.puff.array; puffs.forEach((P, i) => { P.t += dt; const u = P.t / P.life, e = exp(-dt * 1.6); P.vx *= e; P.vz *= e; P.x += P.vx * dt; P.z += P.vz * dt; P.y += 0.10 * dt; X[i * 3] = P.x; X[i * 3 + 1] = P.y; X[i * 3 + 2] = P.z; Y2[i * 2] = u >= 1 ? 0 : P.k * min(1, u * 7) * (1 - u) ** 1.4; Y2[i * 2 + 1] = 0.30 + 0.85 * Math.sqrt(min(1, u)); }); bg.attributes.position.needsUpdate = bg.attributes.puff.needsUpdate = true;
      syncShade();
    },
    // where a paw or the mouth is, in the world
    mark(name, o) { const m = { mouth: ['head', [0, 0.72, 1.05]], handL: ['handL', [0.2, 0.05, 0.40]], handR: ['handR', [-0.2, 0.05, 0.40]], back: ['chest', [0, 1.1, 0.1]] }[name]; q.b.point(q.n[m[0]], m[1], o); return o.applyMatrix4(object.matrixWorld); },
    place() { seen = false; }, dispose() { mat.dispose(); bg.dispose(); air.material.dispose(); q.b.skeleton.dispose(); },
  };
}
void hypot; void cos;
