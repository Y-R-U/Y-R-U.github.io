// Whoever lives in the log that has come apart: a file of them on the move, and the mud with which they close the gap. In reality only; js/game/lair.js says how far they are.
import * as THREE from 'three';
import { groundAt } from './plan.js';
import { ball, noise } from '../../props/geo.js';
import { spot } from './hollow.js';
const N = 44, { sin, cos, PI, min, max, hypot } = Math, q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), P = new THREE.Vector3(), V = new THREE.Vector3();
export function createTermites() {
  const object = new THREE.Group(), body = ball(0.0065, 0.0055, 0.015, 4), pos = [], nor = [], col = [], ix = []; object.name = 'termites';
  const add = (g, hue) => { const o = pos.length / 3, n = g.attributes.position.count, c = new THREE.Color(hue); pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); for (let i = 0; i < n; i++) col.push(c.r, c.g, c.b); for (const i of g.index.array) ix.push(o + i); return { o, n, p: g.attributes.position.array.slice(), r: g.attributes.normal.array.slice() }; };
  const small = Array.from({ length: N }, () => add(body, '#d9b483'));
  // mud, in lumps from both broken ends towards the middle
  const L = []; for (let i = 0; i < 15; i++) { const u = i / 14, side = i % 2 ? 1 : -1, g = ball(0.11 + 0.03 * sin(i * 3), 0.085, 0.12, 6), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const f = 1 + 0.35 * noise(p.getX(k) * 22 + i, p.getY(k) * 22 + p.getZ(k) * 13); p.setXYZ(k, p.getX(k) * f, p.getY(k) * f, p.getZ(k) * f); } g.computeVertexNormals(); const x = side < 0 ? -0.24 + 0.36 * u : 0.72 - 0.36 * u; L.push({ m: add(g, '#75543c'), x, y: 0.05 + 0.20 * Math.abs(sin(i * 2.3)), z: 0.20 * sin(i * 1.9), at: 0.05 + 0.85 * u }); }
  const g = new THREE.BufferGeometry(), A = new THREE.Float32BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage), B = new THREE.Float32BufferAttribute(nor, 3).setUsage(THREE.DynamicDrawUsage), mat = new THREE.MeshLambertMaterial({ vertexColors: true }); g.setAttribute('position', A); g.setAttribute('normal', B); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(ix); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.3, 0), 1.8);
  const mesh = new THREE.Mesh(g, mat); mesh.userData.dynamic = mesh.userData.noOcclude = mesh.userData.noMerge = object.userData.dynamic = true; object.add(mesh); object.visible = false; let t = 0, was = '';
  const put = (m, x, y, z, s, turn) => { for (let i = 0; i < m.n; i++) { V.set(m.p[i * 3] * s, m.p[i * 3 + 1] * s, m.p[i * 3 + 2] * s); if (turn) V.applyQuaternion(turn); A.setXYZ(m.o + i, V.x + x, V.y + y, V.z + z); if (turn) { V.set(m.r[i * 3], m.r[i * 3 + 1], m.r[i * 3 + 2]).applyQuaternion(turn); B.setXYZ(m.o + i, V.x, V.y, V.z); } } };
  // two ways: over the ground from one half to the other, and round the bark by the seam
  const way = (i, u) => i % 3 ? [-0.75 + 1.75 * u, 0.012 + max(0, 0.10 * sin(u * PI * 2 + 1)), 0.40 + 0.10 * sin(u * 7) + 0.012 * sin(i * 5), 0] : (() => { const a = -0.5 + (PI + 1) * u, p = spot(-0.62 + 0.05 * sin(u * 9), a, 1, 0.012); return [p[0], p[1] - 0.06, p[2], 1]; })();
  return { object, lit: true, get count() { return N; }, built: 0,
    update(dt, e, k, here) {
      object.visible = !!e && !here; if (!object.visible) return; t += dt; const apart = e.step === 3; object.position.set(e.x, groundAt(e.x, e.z), e.z); object.rotation.y = e.rot; this.built = k;
      const key = e.id + e.step + (k * 200 | 0); if (key !== was) { was = key; L.forEach((l, i) => put(l.m, apart ? l.x : 0.18 + 0.02 * i, apart ? l.y : 0.33 + 0.38 * sin(i), apart ? l.z : 0.38 * cos(i), apart ? min(1, max(0, (k - l.at * 0.85) * 7)) * (0.75 + 0.5 * k) : i % 5 ? 0 : 0.55 * k, null)); }
      for (let i = 0; i < N; i++) { const back = i % 2, u0 = (i / N + t * (0.022 + 0.004 * (i % 3))) % 1, u = back ? 1 - u0 : u0, a = way(i, u), b = way(i, min(1, u + 0.01)), s = back ? -1 : 1; P.set(a[0], a[1], a[2]); E.set(-Math.atan2(b[1] - a[1], hypot(b[0] - a[0], b[2] - a[2])) * s, Math.atan2((b[0] - a[0]) * s, (b[2] - a[2]) * s) + 0.25 * sin(t * 9 + i * 2), 0); put(small[i], P.x, P.y, P.z, 1, q.setFromEuler(E)); } A.needsUpdate = B.needsUpdate = true;
    },
    dispose() { g.dispose(); mat.dispose(); } };
}
