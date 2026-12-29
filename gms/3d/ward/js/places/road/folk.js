// Two of Halloran's people on their break, in reality only: a mug each, no words. Same shape as js/places/park/folk.js.
import * as THREE from 'three';
import { createFamily } from '../../people/family.js';
import { siteOpen } from '../../game/reach.js';
function wear(person) {
  const B = person.rig.B, made = [], mesh = (g, color, rough) => { const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: rough })); made.push(m); return m; }, L = (l, n) => new THREE.LatheGeometry(l.map(p => new THREE.Vector2(...p)), n);
  const mug = new THREE.Group(); mug.add(mesh(L([[0, 0], [0.034, 0], [0.038, 0.01], [0.039, 0.09], [0.035, 0.09], [0.034, 0.075], [0, 0.075]], 18), '#e8e2d2', 0.3)); mug.visible = false; person.object.add(mug);
  return { mug, dispose() { for (const m of made) { m.geometry.dispose(); m.material.dispose(); } }, B };
}
const CREW = [{ id: 'kel', label: 'Builder', x: 7.35, z: 11.5, yaw: 0.05, young: 0.4, wear, who: { sex: 'man', outfit: 'visitor', seed: 21, skin: 'medium', hair: 'short02', hairColor: 'grey', age: 'old', top: '#d9641e', legs: '#26303f', build: 0.45 } },
  { id: 'jo', label: 'Builder', x: 7.55, z: 13.0, yaw: Math.PI - 0.05, young: 0.9, wear, who: { sex: 'woman', outfit: 'visitor', seed: 9, skin: 'light', hair: 'ponytail01', hairColor: 'auburn', top: '#d8c21f', legs: '#3a3f45', build: 0.05 } }];
export async function createFolk({ camera, surface, world, player, twin, lighting, quality, labels, turn, prepare, busy, data, door }) {
  door?.set(siteOpen(data)); let looked = 0;
  const group = new THREE.Group(); group.name = 'folk'; group.userData.dynamic = true;
  const crew = await createFamily({ cast: CREW, scene: group, camera, surface, world, player, quality, labels, turn, prepare: null, adopt: o => { twin.paintPerson(o, true); lighting.adopt(o); } }); await turn(true); await prepare(group); crew.busy = busy;
  const [a, b] = crew.list, v = new THREE.Vector3(), at = n => () => v.set(n.def.x, n.o.position.y + 1.62, n.def.z); let t = 0;
  return { group, crew, get quiet() { return crew.quiet; }, set quiet(q) { crew.quiet = q; }, bodies: () => crew.bodies(),
    update(dt) { t += dt; if ((looked -= dt) < 0) { looked = 2; door?.set(siteOpen(data)); } const near = Math.hypot(player.pos.x - a.def.x, player.pos.z - a.def.z) < 3.2; for (const [n, o, p] of [[a, b, 0], [b, a, 5]]) { if (n.taken) continue; n.carry = (t + p) % 13 < 9; n.gaze = near && n.stare <= 0 && (t + p) % 9 < 4 ? () => v.copy(camera.position) : at(o); } crew.update(dt); },
    dispose() { crew.dispose(); group.removeFromParent(); } };
}
