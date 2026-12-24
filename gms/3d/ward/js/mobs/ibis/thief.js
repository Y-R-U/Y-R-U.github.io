// The Emperor as reality knows him: an ibis on the lawn who leaves with half a sandwich. Only seen in the ordinary world.
//   const t = createThief({ scene, groundAt, adopt: o => lighting.adopt(o) });   t.play({ x, z }, away)   once reality is back, away = a direction to leave in;   t.update(dt);   t.busy;   t.dispose()
import * as THREE from 'three';
import { Bones, wrap } from '../rig.js';
import { SMALL, courtier } from './model.js';
import { T } from '../../twin/look.js';
const { sin, cos, PI, min, max, exp, atan2 } = Math;
export function createThief({ scene, groundAt = () => 0, adopt = null, scale = 0.95 } = {}) {
  const geo = courtier(true), mat = new THREE.MeshStandardMaterial({ color: '#d2ccc2', vertexColors: true, roughness: 0.85, side: THREE.DoubleSide }), b = new Bones({ bones: SMALL }), n = b.name, mesh = new THREE.SkinnedMesh(geo, mat), object = new THREE.Group(); mesh.bindMode = 'detached'; mesh.bind(b.skeleton, new THREE.Matrix4()); mesh.boundingSphere = geo.boundingSphere; mesh.name = 'ibis-thief'; mesh.userData.noMerge = mesh.userData.dynamic = object.userData.dynamic = mesh.userData.noOcclude = true; object.add(mesh); object.scale.setScalar(scale); object.visible = false; adopt?.(object); scene.add(object);
  let t = -1, x = 0, z = 0, yaw = 0, dir = 0;
  return {
    object, mesh, triangles: geo.userData.triangles, get busy() { return t >= 0; },
    play(at, away = { x: 0, z: -1 }) { x = at.x; z = at.z; dir = atan2(away.x, away.z); yaw = dir + 2.4; t = 0; },
    update(dt) {
      object.visible = t >= 0 && T.twMix.value.x < 0.5; if (t < 0) return; t += dt; const look = t < 1.6, go = min(1, max(0, (t - 2.0) / 0.5)), f = sin(t * 19), fly = max(0, t - 2.6), walk = go * (1 - min(1, fly * 4)); yaw += wrap((look ? yaw : dir) - yaw) * (1 - exp(-dt * 6)); const v = go * (1.2 + 5 * min(1, fly)); x += sin(yaw) * v * dt; z += cos(yaw) * v * dt;
      b.reset(); const pk = t < 1.0 ? sin(min(1, t) * PI) : 0, h = t * 13; b.turn(n.body, 0.55 * pk + 0.1 * go); b.turn(n.neck, 0.6 * pk); b.turn(n.head, 0, look && t > 1 ? 0.9 * sin((t - 1) * 9) : 0); b.turn(n.legL, walk * 0.7 * sin(h) + 1.1 * min(1, fly * 2) - 0.55 * pk); b.turn(n.legR, -walk * 0.7 * sin(h) + 1.1 * min(1, fly * 2) - 0.55 * pk); const w = min(1, max(0, t - 2.2) * 2); b.turn(n.wingL, 0, 0, w * (1.1 + 0.9 * f)); b.turn(n.wingR, 0, 0, -w * (1.1 + 0.9 * f)); b.s[n.chips] = t > 0.6 ? 1 : 1e-4; b.solve(); b.write();
      object.position.set(x, groundAt(x, z) + 1.6 * fly ** 1.35, z); object.rotation.y = yaw; object.updateMatrixWorld(true); if (t > 7) { t = -1; object.visible = false; }
    },
    dispose() { scene.remove(object); geo.dispose(); mat.dispose(); b.skeleton.dispose(); },
  };
}
void cos;
