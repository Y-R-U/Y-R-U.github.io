// A candle that stands in for somebody who is away: it burns down until they are back, and then burns the wrong colour. One small mesh. For places whose keeper brings none of his own (js/game/lair.js)
import * as THREE from 'three';
import { Skin } from './ibis/model.js';
import { swanMaterial, M } from './swan/material.js';
import { lathe, tube } from '../props/geo.js';
const H = 0.42, { sin, cos, max } = Math, ONE = [['all', -1, [0, 0, 0]]];
export function createCandle({ x, y, z }) {
  const mat = swanMaterial(), S = new Skin(ONE), R = 0.062; S.fresh = true; S.add(lathe([[R * 1.25, 0], [R * 1.05, 0.02], ...Array.from({ length: 9 }, (_, i) => [R + 0.003 * sin(i * 2.1), 0.05 + i / 8 * (H - 0.06)]), [R * 0.82, H], [0, H - 0.012]], 14, { crease: 120 }), '#6d6148', 'all', M.wax);
  for (let i = 0; i < 6; i++) { const a = i * 1.17, l = 0.08 + 0.18 * ((i * 5) % 4) / 4, q = R + 0.006; S.add(tube([[sin(a) * R * 0.8, H, cos(a) * R * 0.8], [sin(a) * q, H - 0.03, cos(a) * q], [sin(a) * q, H - l, cos(a) * q]], t => 0.011 + 0.006 * t, { radial: 5 }), '#7a6d52', 'all', M.wax); } const wax = new THREE.Mesh(S.done(1), mat);
  const f = new THREE.Mesh(new THREE.SphereGeometry(0.030, 8, 10).applyMatrix4(new THREE.Matrix4().makeScale(1, 2.3, 1)).translate(0, 0.055, 0), new THREE.MeshBasicMaterial({ color: '#ff9a3c' })), object = new THREE.Group(); { const P = f.geometry.attributes.position; for (let i = 0; i < P.count; i++) { const k = max(0.05, 1 - max(0, P.getY(i) - 0.05) * 11); P.setX(i, P.getX(i) * k); P.setZ(i, P.getZ(i) * k); } }
  object.add(wax, f); object.position.set(x, y, z); object.name = 'candle'; object.userData.dynamic = wax.userData.noMerge = f.userData.noMerge = true; let t = 0;
  return { object, on: false, left: 0, here: true, update(dt, show) { object.visible = show && this.on; if (!object.visible) return; t += dt; const h = 0.42 + 0.58 * this.left; wax.scale.set(1, h, 1); f.position.y = H * h; const k = 0.92 + 0.10 * sin(t * 11) * sin(t * 23); f.scale.set(1, k * (this.here ? 1.25 : 1), 1); f.rotation.z = 0.06 * sin(t * 3.1); f.material.color.set(this.here ? '#5b8cff' : '#ff9a3c'); }, dispose() { mat.dispose(); wax.geometry.dispose(); f.geometry.dispose(); f.material.dispose(); } };
}
