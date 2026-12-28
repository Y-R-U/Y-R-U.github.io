// Small changes to the Blender people that only the cast needs: a name on the badge, another colour of scrubs, a stethoscope; and a mouth and eyelids that a scene can move.
import * as THREE from 'three';
import { pack } from '../people/blend/pack.js';
import { quat } from '../people/blend/rig.js';

const up = ([x, y, w, h]) => [512 + x, 512 - y - h, w, h];
export async function fit(person, { sex, outfit }, dress) {
  const P = person.parts || await pack('body'), B = person.rig.B;
  // after update(): k 0..1
  let was = 0; person.mouth = k => { B.jaw.quaternion.copy(quat(P.jawAngle * 0.25 * k, 0, 0)); if (person.face) { const n = performance.now(); person.face.apply(Math.min(0.1, (n - was) / 1000)); was = n; } };
  // smiles and brows take a moment to work out, so only those who act have them: see face.js
  let making = null; person.faced = () => making ||= import('./face.js').then(m => m.faceOf(person)).then(f => person.face = f);
  person.lids = k => { const q = quat(P.lidAngle * 1.04 * k, 0, 0); if (k > 0.02) for (const b of [B.lid_l, B.lid_r]) if (Math.abs(b.quaternion.x) < Math.abs(q.x)) b.quaternion.copy(q); };
  // feet relaxed forward, under a bed table
  person.toes = () => { for (const b of [B.foot_l, B.foot_r]) b.quaternion.multiply(quat(0.8, 0, 0)); };
  if (!dress) return;
  const C = person.parts || await pack(`outfit_${sex}_${outfit === 'nurse' ? 'scrubs' : 'jumper'}`), map = person.meshes[0].material.map, g = map.image.getContext('2d'), r = Object.fromEntries(Object.entries(C.rects).map(([k, v]) => [k, up(v)]));
  const lany = g.getImageData(...r.lany), badge = g.getImageData(...r.badge);
  if (dress.cloth) { g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = dress.cloth; for (const k of ['front', 'back', 'sl', 'sr', 'll', 'lr']) if (r[k]) g.fillRect(...r[k]); g.restore(); g.putImageData(lany, r.lany[0], r.lany[1]); g.putImageData(badge, r.badge[0], r.badge[1]); }
  const [x, y, w, h] = r.badge; g.fillStyle = '#f4f7f8'; g.fillRect(x + 1, y + h * 0.66, w - 2, h * 0.33); g.textAlign = 'center'; g.fillStyle = '#27343a'; let px = 13; do g.font = `bold ${px}px Arial`; while (g.measureText(dress.name).width > w - 6 && --px > 6); g.fillText(dress.name, x + w / 2, y + h * 0.79); g.font = '8px Arial'; g.fillText(dress.role, x + w / 2, y + h * 0.9); g.textAlign = 'start';
  map.needsUpdate = true;
  if (dress.stethoscope) stethoscope(person, B);
}

// Hangs round the neck and moves with the chest. Follows the body it is measured on.
function stethoscope(person, B) {
  const body = person.meshes[0], pos = body.geometry.attributes.position, chest = B.spine_03, neck = new THREE.Vector3(), c = new THREE.Vector3(); person.object.updateMatrixWorld(true);
  const inv = body.skeleton.boneInverses, at = n => c.clone().setFromMatrixPosition(new THREE.Matrix4().copy(inv[body.skeleton.bones.indexOf(B[n])]).invert()); neck.copy(at('neck_01')); const base = at('spine_03');
  // front and back of the body at a point
  const skin = (x, y, dir, r = 0.024) => { let z = -9; for (let i = 0; i < pos.count; i++) if (Math.abs(pos.getX(i) - x) < r && Math.abs(pos.getY(i) - y) < r) z = Math.max(z, pos.getZ(i) * dir); return z * dir; };
  const top = (x, z) => { let y = -9; for (let i = 0; i < pos.count; i++) if (Math.abs(pos.getX(i) - x) < 0.022 && Math.abs(pos.getZ(i) - z) < 0.03 && pos.getY(i) < neck.y + 0.03) y = Math.max(y, pos.getY(i)); return y; };
  const pts = [], n = neck.y, f = (x, y, lift = 0.011) => new THREE.Vector3(x, y, skin(x, y, 1) + lift);
  pts.push(f(-0.085, n - 0.22), f(-0.092, n - 0.15), f(-0.088, n - 0.08)); for (const z of [0.045, 0]) pts.push(new THREE.Vector3(-0.082, top(-0.082, neck.z + z) + 0.011, neck.z + z)); pts.push(new THREE.Vector3(-0.05, n + 0.012, skin(-0.05, n, -1) - 0.012), new THREE.Vector3(0.05, n + 0.012, skin(0.05, n, -1) - 0.012));
  for (const z of [0, 0.045]) pts.push(new THREE.Vector3(0.082, top(0.082, neck.z + z) + 0.011, neck.z + z)); pts.push(f(0.088, n - 0.08), f(0.092, n - 0.16), f(0.088, n - 0.25));
  const rubber = new THREE.MeshStandardMaterial({ color: '#17191d', roughness: 0.55 }), steel = new THREE.MeshStandardMaterial({ color: '#c3c9cc', roughness: 0.28, metalness: 0.6 }), group = new THREE.Group(); group.name = 'stethoscope'; group.position.copy(base).negate();
  const add = (geo, m) => { const o = new THREE.Mesh(geo, m); o.castShadow = o.receiveShadow = false; group.add(o); return o; }, curve = new THREE.CatmullRomCurve3(pts); add(new THREE.TubeGeometry(curve, 60, 0.0052, 7), rubber);
  const end = pts.at(-1), disc = add(new THREE.CylinderGeometry(0.021, 0.021, 0.011, 18).rotateX(Math.PI / 2), steel); disc.position.set(end.x, end.y - 0.02, end.z + 0.004);
  const a = pts[0]; for (const s of [-1, 1]) { const o = add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([a.clone(), new THREE.Vector3(a.x + s * 0.012, a.y - 0.04, a.z + 0.002), new THREE.Vector3(a.x + s * 0.024, a.y - 0.085, a.z + 0.004)]), 10, 0.0028, 6), steel); void o; const tip = add(new THREE.SphereGeometry(0.0062, 8, 6), rubber); tip.position.set(a.x + s * 0.025, a.y - 0.09, a.z + 0.004); }
  chest.add(group); const old = person.dispose, fade = person.setOpacity; person.dispose = () => { group.traverse(o => o.geometry?.dispose()); rubber.dispose(); steel.dispose(); old.call(person); }; person.setOpacity = o => { fade(o); group.visible = o > 0.5; };
}
