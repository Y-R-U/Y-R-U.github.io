// People who are only out for a walk: a lady with a dog in the park, two with a flask in the bush. js/game/strollers.js lets them walk.
import * as THREE from 'three';
const at = (person, b) => { const s = person.meshes[0].skeleton; return new THREE.Vector3().setFromMatrixPosition(new THREE.Matrix4().copy(s.boneInverses[s.bones.indexOf(b)]).invert()); };
// a small rucksack with a rolled mat, on the back it is measured on; one mesh
function pack(person, color, roll) {
  const B = person.rig.B, c = at(person, B.spine_03), pos = person.meshes[0].geometry.attributes.position, P = [], N = [], C = [], k = new THREE.Color(); let z = 0; for (let i = 0; i < pos.count; i++) if (Math.abs(pos.getX(i)) < 0.09 && Math.abs(pos.getY(i) - c.y) < 0.12) z = Math.min(z, pos.getZ(i));
  const put = (g, col, p, r = [0, 0, 0]) => { g = g.index ? g.toNonIndexed() : g; g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...r)).setPosition(...p)); k.set(col); P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); for (let i = 0; i < g.attributes.position.count; i++) C.push(k.r, k.g, k.b); };
  put(new THREE.SphereGeometry(1, 16, 12).scale(0.135, 0.20, 0.088), color, [0, -0.05, z - 0.062]); put(new THREE.SphereGeometry(1, 12, 8).scale(0.095, 0.085, 0.045), roll, [0, -0.115, z - 0.128]); put(new THREE.CapsuleGeometry(0.044, 0.23, 4, 10), roll, [0, 0.165, z - 0.055], [0, 0, Math.PI / 2]);
  for (const s of [-1, 1]) { let f = 0; for (let i = 0; i < pos.count; i++) if (Math.abs(pos.getX(i) - s * 0.105) < 0.03 && Math.abs(pos.getY(i) - c.y - 0.02) < 0.06) f = Math.max(f, pos.getZ(i)); let t = -9; for (let i = 0; i < pos.count; i++) if (Math.abs(pos.getX(i) - s * 0.105) < 0.02 && Math.abs(pos.getZ(i) - c.z) < 0.06 && pos.getY(i) < c.y + 0.35) t = Math.max(t, pos.getY(i)); t -= c.y;
    put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.10, 0.10, z - 0.02], [0.105, t + 0.012, z * 0.4], [0.107, t + 0.010, f * 0.45], [0.108, t - 0.09, f + 0.012], [0.115, -0.02, f + 0.014], [0.15, -0.12, f * 0.4], [0.12, -0.16, z - 0.01]].map(q => new THREE.Vector3(q[0] * s, q[1], q[2]))), 20, 0.0125, 5), roll, [0, 0, 0]); }
  const g = new THREE.BufferGeometry(); for (const [n, l] of [['position', P], ['normal', N], ['color', C]]) g.setAttribute(n, new THREE.Float32BufferAttribute(l, 3)); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 })); m.castShadow = m.receiveShadow = false; m.position.set(-c.x, 0, -c.z); B.spine_03.add(m); return { dispose() { g.dispose(); m.material.dispose(); } };
}
const none = () => ({ dispose() {} });
export const WALKERS = [
  { id: 'lady', label: 'The lady with the dog', x: 0, z: 0, yaw: 0, young: 0.35, wear: none, who: { sex: 'woman', outfit: 'visitor', seed: 61, skin: 'light', hair: 'bob02', hairColor: '#b9a58c', age: 'old', top: '#8a3350', legs: '#2f3a52', build: 0.1 } },
  { id: 'moss', label: 'A walker', x: 0, z: 0, yaw: 0, young: 0.4, wear: p => pack(p, '#b5642c', '#39484a'), who: { sex: 'man', outfit: 'visitor', seed: 71, skin: 'medium', hair: 'short01', hairColor: 'grey', age: 'old', top: '#4c6a80', legs: '#6b5f49', build: 0.2 } },
  { id: 'fern', label: 'A walker', x: 0, z: 0, yaw: 0, young: 0.9, wear: p => pack(p, '#3f7a6a', '#c9a23c'), who: { sex: 'woman', outfit: 'visitor', seed: 73, skin: 'dark', hair: 'ponytail01', hairColor: 'black', top: '#c9a03a', legs: '#3c4650', build: 0 } },
];
