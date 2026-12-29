// A small brown dog on a lead. It trots along, sniffs, and when it is frightened its ears go back, it gets small and it wants to be somewhere else. Nothing ever happens to it.
import * as THREE from 'three';
import { Bones, wrap } from '../mobs/rig.js';
import { Flesh, bead, coat, slowly } from '../wildlife/flesh.js';
const { sin, cos, max, min, abs, exp, hypot, atan2 } = Math;
const BONES = [['body', -1, [0, 0.34, 0]], ['head', 0, [0, 0.45, 0.22]], ['earL', 1, [0.05, 0.555, 0.265]], ['earR', 1, [-0.05, 0.555, 0.265]], ['fl', 0, [0.062, 0.30, 0.15]], ['fr', 0, [-0.062, 0.30, 0.15]], ['bl', 0, [0.062, 0.30, -0.17]], ['br', 0, [-0.062, 0.30, -0.17]], ['tail', 0, [0, 0.40, -0.25]]];
function grow(F) {
  F.ell([0, 0.345, 0.09], [0.098, 0.112, 0.16], 'body', 0.05).ell([0, 0.355, -0.13], [0.088, 0.094, 0.15], 'body', 0.06).cap([0, 0.40, 0.18], [0, 0.50, 0.265], 0.068, 0.056, 'head', 0.05).ell([0, 0.53, 0.29], [0.066, 0.063, 0.078], 'head', 0.03).cap([0, 0.512, 0.35], [0, 0.500, 0.425], 0.040, 0.028, 'head', 0.03).cap([0, 0.40, -0.25], [0, 0.55, -0.37], 0.026, 0.013, 'tail', 0.03).both((s, S) => { F.ell([s * 0.074, 0.505, 0.262], [0.017, 0.062, 0.036], 'ear' + S, 0.012); const l = S.toLowerCase(); F.cap([s * 0.062, 0.33, 0.15], [s * 0.060, 0.035, 0.155], 0.043, 0.024, 'f' + l, 0.04).ell([s * 0.060, 0.022, 0.172], [0.026, 0.022, 0.038], 'f' + l, 0.02).cap([s * 0.062, 0.34, -0.17], [s * 0.060, 0.035, -0.205], 0.054, 0.024, 'b' + l, 0.04).ell([s * 0.060, 0.022, -0.188], [0.026, 0.022, 0.038], 'b' + l, 0.02); });
  const tan = [0.30, 0.145, 0.055], white = [0.70, 0.64, 0.54], dark = [0.055, 0.035, 0.022];
  return F.build({ lo: [-0.15, -0.02, -0.43], hi: [0.15, 0.64, 0.49], cell: 0.030, tufts: 0, fur: (x, y) => y > 0.1 ? 0.35 : 0, colour: (x, y, z) => y < 0.13 || z > 0.36 && y < 0.56 || y < 0.27 && abs(x) < 0.05 || z < -0.33 || y > 0.55 && abs(x) < 0.013 && z > 0.29 ? white : y > 0.36 && z < 0.12 && z > -0.22 && y > 0.36 + 0.03 * sin(z * 30) ? dark : tan, small: () => [{ geo: bead([0, 0.516, 0.452], 0.0135, 6, 4), bone: 'head', colour: [0.012, 0.01, 0.01] }, ...[-1, 1].map(s => ({ geo: bead([s * 0.034, 0.548, 0.350], 0.0098, 6, 4), bone: 'head', colour: [0.015, 0.01, 0.006] })), { geo: new THREE.TorusGeometry(0.066, 0.008, 4, 12).rotateX(0.95).translate(0, 0.452, 0.222), bone: 'head', colour: [0.45, 0.03, 0.03] }] });
}
export async function createDog({ turn, groundAt, free = () => true }) {
  const geo = await slowly(() => grow(new Flesh(BONES)), turn), b = new Bones({ bones: BONES }), n = b.name, m = new THREE.SkinnedMesh(geo, coat({ rough: 0.8 })), o = new THREE.Group(); m.bindMode = 'detached'; m.bind(b.skeleton, new THREE.Matrix4()); m.boundingSphere = geo.boundingSphere || new THREE.Sphere(new THREE.Vector3(0, 0.3, 0), 0.7); m.castShadow = m.receiveShadow = false; o.name = 'dog'; o.userData.dynamic = true; o.add(m);
  const lead = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 1, 5), new THREE.MeshStandardMaterial({ color: '#7c1f22', roughness: 0.8 })); lead.castShadow = lead.receiveShadow = false; lead.frustumCulled = false; const all = new THREE.Group(); all.name = 'dogs'; all.userData.dynamic = true; all.add(o, lead);
  let x = 0, z = 0, yaw = 0, v = 0, step = 0, t = 0, fear = 0, crouch = 0, side = 0.75; const A = new THREE.Vector3(), D = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
  return {
    group: all, mesh: m, get pos() { return { x, z }; }, get fear() { return fear; }, get yaw() { return yaw; },
    put(px, pz, a) { x = px; z = pz; yaw = a; },
    // n0: who holds the lead. fright 0..1. from: what it does not like
    update(dt, n0, fright, from) {
      t += dt; fear += (fright - fear) * (1 - exp(-dt * (fright > fear ? 7 : 0.5))); const h = n0.o.rotation.y, P = n0.def, go = n0.speed > 0; let tx = P.x + sin(h) * 0.75 - cos(h) * 0.42, tz = P.z + cos(h) * 0.75 + sin(h) * 0.42;
      if (fear > 0.25) { const w = atan2(P.x - from.x, P.z - from.z) + side; tx = P.x + sin(w) * 1.15; tz = P.z + cos(w) * 1.15; if (!free(tx, tz)) { side = -side; tx = P.x + sin(w) * 0.5; tz = P.z + cos(w) * 0.5; } }
      const dx = tx - x, dz = tz - z, d = hypot(dx, dz), want = d < 0.12 ? 0 : min(d * 2.4, fear > 0.25 ? 3.2 : 2.1); v += (want - v) * (1 - exp(-dt * 7)); if (d > 0.02) { const k = min(1, v * dt / d); x += dx * k; z += dz * k; } step += v * dt * 10;
      // running it looks where it goes; otherwise it pulls away with its back to them and looks round
      const face = v > 0.35 ? atan2(dx, dz) : fear > 0.25 ? atan2(P.x - from.x, P.z - from.z) : go ? h : yaw; yaw += wrap(face - yaw) * (1 - exp(-dt * 7)); const s = min(1, v / 0.8), g = sin(step) * 0.55 * s, sniff = !fear && v < 0.2 ? max(0, sin(t * 0.7)) : 0; crouch += ((fear > 0.25 ? 1 : 0) - crouch) * (1 - exp(-dt * 5)); const k = fear > 0.25 ? 1 : crouch, back = wrap(atan2(from.x - x, from.z - z) - yaw);
      b.reset(); b.move(n.body, 0, 0.012 * abs(sin(step)) * s - 0.075 * crouch, 0); b.turn(n.body, 0.10 * crouch, 0, 0.02 * sin(t * 24) * crouch * (v < 0.2 ? 1 : 0)); for (const [i, q] of [['fl', 1], ['fr', -1], ['bl', -1], ['br', 1]]) b.turn(n[i], g * q + crouch * (i[0] === 'f' ? -0.55 : 0.55) * 0.6, 0, 0);
      b.turn(n.head, 0.75 * sniff + 0.20 * crouch + 0.04 * sin(step * 2) * s, k > 0.5 ? max(-1.15, min(1.15, back)) : 0.35 * sin(t * 0.9) * (1 - s)); for (const [i, q] of [['earL', 1], ['earR', -1]]) b.turn(n[i], 1.15 * crouch + 0.10 * sin(step * 2) * s, 0, q * (0.10 + 0.25 * crouch)); b.turn(n.tail, -1.9 * crouch, 0.55 * sin(t * (go ? 11 : 7)) * (1 - crouch)); b.solve(); b.write(); const y = groundAt(x, z); o.position.set(x, y, z); o.rotation.y = yaw;
      const B = n0.person.rig.B.middle_01_l; B.updateWorldMatrix(true, false); A.setFromMatrixPosition(B.matrixWorld); b.point(n.head, [0, 0.46, 0.18], D); D.applyAxisAngle(Y, yaw); D.x += x; D.y += y; D.z += z; lead.position.copy(A).add(D).multiplyScalar(0.5); D.sub(A); lead.scale.y = D.length(); lead.quaternion.setFromUnitVectors(Y, D.normalize());
    },
    dispose() { all.removeFromParent(); geo.dispose(); m.material.dispose(); b.skeleton.dispose(); lead.geometry.dispose(); lead.material.dispose(); },
  };
}
