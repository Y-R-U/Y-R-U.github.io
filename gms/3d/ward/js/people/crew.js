// The two who come with the ambulance when somebody at home has rung. Who they are, what they wear and carry; js/game/party.js lets them come in, wait and go.
// Green like their van, a leaf for a badge. Kind and dry; they have seen worse kitchens.
import * as THREE from 'three';
import { clothOf } from './cling.js';
const X = new THREE.Vector3(1, 0, 0), Z = new THREE.Vector3(0, 0, 1), q = new THREE.Quaternion(), a = new THREE.Quaternion(), v = new THREE.Vector3(), ARM = /^(upperarm|lowerarm|hand|thumb|index|middle|ring|pinky)/;
// in one go, or a piece at a time with a turn() between the pieces
const whole = g => { let r; do r = g.next(); while (!r.done); return r.value; }, pieces = async (g, turn) => { let r; while (!(r = g.next()).done) await turn(); return r.value; };
// everything sewn on in one piece that lies on the cloth: silver bands, shoulder boards, a leaf, a name
export const sewn = (person, o) => whole(sewing(person, o));
function* sewing(person, { bands = '#d3d9d4', boards = '#12301f', badge = true } = {}) {
  const body = person.meshes[0], pos = body.geometry.attributes.position, sk = body.skeleton, B = person.rig.B, at = b => new THREE.Vector3().setFromMatrixPosition(new THREE.Matrix4().copy(sk.boneInverses[sk.bones.indexOf(b)]).invert()), arm = at(B.upperarm_l), neck = at(B.neck_01), hip = at(B.pelvis), arms = sk.bones.map(b => ARM.test(b.name)), first = body.geometry.attributes.skinIndex;
  const all = clothOf(person); yield; const on = clothOf(person, { arms: false }); yield; const P = [], C = [], I = [], p = new THREE.Vector3(), k = new THREE.Color();
  const trunk = []; for (let i = 0; i < pos.count; i++) if (!arms[first.getX(i)] && pos.getY(i) > hip.y + 0.1) trunk.push([pos.getX(i), pos.getY(i), pos.getZ(i)]);
  let level = null, belt = []; const reach = (y, dir) => { if (y !== level) { level = y; belt = trunk.filter(q => Math.abs(q[1] - y) < 0.03).map(([x, , z]) => { const d = Math.hypot(x, z) || 1; return [x / d, z / d, d]; }); } let r = 0; for (const [x, z, d] of belt) if (x * dir[0] + z * dir[1] > 0.94 && d > r) r = d; return r; };
  const front = (x, y, d = 1) => { let z = -9; for (const q of trunk) if (Math.abs(q[0] - x) < 0.028 && Math.abs(q[1] - y) < 0.028) z = Math.max(z, q[2] * d); return z < -8 ? 0.12 * d : z * d; };
  const grid = (rows, color, lift, cloth = on) => { const o = P.length / 3, n = rows[0].length; k.set(color); rows.forEach((r, j) => r.forEach((c, i) => { cloth.put(p.set(...c), lift); P.push(p.x, p.y, p.z); C.push(k.r, k.g, k.b); if (i && j) { const m = o + j * n + i; I.push(m - n - 1, m, m - n, m - n - 1, m - 1, m); } })); };
  const ring = (y, wide, color, lift) => { const N = 36, pts = Array.from({ length: N + 1 }, (_, i) => { const t = i / N * Math.PI * 2, d = [Math.sin(t), Math.cos(t)], r = reach(y, d) || 0.13; return [d[0] * r, d[1] * r]; }); grid([-1, 1].map(s => pts.map(([x, z]) => [x, y + s * wide / 2, z])), color, lift); };
  const chest = neck.y - 0.27, waist = hip.y + 0.16; for (const y of [chest, waist]) { ring(y, 0.052, '#0f2a1a', 0.0035); ring(y, 0.034, bands, 0.0055); yield; }
  const patch = (cx, cy, w, h, color, lift, n = 4) => grid(Array.from({ length: n }, (_, j) => Array.from({ length: n }, (_, i) => { const x = cx + (i / (n - 1) - 0.5) * w, y = cy + (0.5 - j / (n - 1)) * h; return [x, y, front(x, y) + 0.004]; })), color, lift);
  yield; if (badge) { const cx = 0.082, cy = neck.y - 0.17, leaf = t => 0.021 * Math.sin(Math.PI * Math.min(1, t)) ** 0.7; patch(cx, cy, 0.056, 0.062, '#f0ead6', 0.005); grid(Array.from({ length: 7 }, (_, j) => { const t = j / 6, y = cy + 0.025 - 0.05 * t; return [-1, 0, 1].map(s => { const x = cx + s * leaf(0.06 + 0.88 * t); return [x, y, front(x, y) + 0.004]; }); }), '#3f8a5c', 0.0075); patch(-0.08, neck.y - 0.17, 0.074, 0.02, '#f0ead6', 0.005, 3); patch(-0.08, neck.y - 0.17, 0.054, 0.006, '#22402f', 0.0068, 3); }
  const top = x => { let y = -9; for (let i = 0; i < pos.count; i++) if (Math.abs(pos.getX(i) - x) < 0.016 && pos.getY(i) < arm.y + 0.13 && Math.abs(pos.getZ(i) - arm.z) < 0.07) y = Math.max(y, pos.getY(i)); return y; };
  for (const s of [-1, 1]) { const x0 = arm.x * 0.7, x1 = arm.x * 1.08, y0 = top(s * x0), y1 = top(s * x1), row = (l, r, h) => Array.from({ length: 5 }, (_, i) => { const t = l + (r - l) * i / 4; return [-1, 0, 1].map(z => [s * (x0 + (x1 - x0) * t), y0 + (y1 - y0) * t + h, arm.z + 0.004 + z * 0.021]); }); grid(row(0, 1, 0.004), boards, 0.006, all); for (const t of [0.35, 0.6]) grid(row(t, t + 0.12, 0.006).filter((_, i) => i % 4 === 0), bands, 0.0085, all); yield; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
  return all.cling(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, side: THREE.DoubleSide })));
}
// a soft green bag with everything in it, mostly plasters. Carried low in the right hand, or stood on the floor
function* kitbag() {
  const P = [], N = [], C = [], c = new THREE.Color(), put = (g, col, p = [0, 0, 0], r = [0, 0, 0]) => { g = g.index ? g.toNonIndexed() : g; g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...r)).setPosition(...p)); c.set(col); P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); for (let i = 0; i < g.attributes.position.count; i++) C.push(c.r, c.g, c.b); };
  const s = new THREE.Shape(), w = 0.21, h = 0.13, r = 0.05; s.moveTo(-w + r, -h); s.lineTo(w - r, -h); s.quadraticCurveTo(w, -h, w, -h + r); s.lineTo(w, h - r); s.quadraticCurveTo(w, h, w - r, h); s.lineTo(-w + r, h); s.quadraticCurveTo(-w, h, -w, h - r); s.lineTo(-w, -h + r); s.quadraticCurveTo(-w, -h, -w + r, -h);
  yield; put(new THREE.ExtrudeGeometry(s, { depth: 0.15, bevelSize: 0.018, bevelThickness: 0.018, bevelSegments: 2, curveSegments: 4 }), '#2c6646', [0, 0, -0.075]); for (const z of [0.0945, -0.0945]) { put(new THREE.BoxGeometry(0.43, 0.024, 0.002), '#d3d9d4', [0, -0.055, z]); put(new THREE.CircleGeometry(0.043, 18), '#f0ead6', [0, 0.035, z + Math.sign(z) * 0.001], [0, z > 0 ? 0 : Math.PI, 0]); put(new THREE.SphereGeometry(0.024, 10, 6).scale(0.62, 1.2, 0.12), '#3f8a5c', [0, 0.035, z + Math.sign(z) * 0.002], [0, 0, 0.5]); }
  for (const z of [-0.05, 0.05]) put(new THREE.TorusGeometry(0.07, 0.008, 5, 12, Math.PI), '#1d2a22', [0, 0.14, z], [z * 4, 0, 0]); put(new THREE.BoxGeometry(0.4, 0.008, 0.012), '#1d2a22', [0, 0.149, 0]);
  yield; const g = new THREE.BufferGeometry(); for (const [k, l] of [['position', P], ['normal', N], ['color', C]]) g.setAttribute(k, new THREE.Float32BufferAttribute(l, 3)); return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }));
}
function* wear(person, { bag }) {
  const made = [yield* sewing(person)], B = person.rig.B; let kit = null, k = 1; if (bag) { yield; kit = yield* kitbag(); kit.castShadow = kit.receiveShadow = false; made.push(kit); person.object.add(kit); kit.position.set(-0.3, 0.45, 0.02); }
  return {
    get bag() { return kit; },
    // n.down: the bag stands beside him
    update(n, dt) {
      if (!kit) return; k += ((n.down ? 0 : 1) - k) * (1 - Math.exp(-dt * 4)); B.upperarm_r.quaternion.slerp(a.setFromAxisAngle(X, 0.04).multiply(q.setFromAxisAngle(Z, -0.10)), k * 0.8); B.lowerarm_r.quaternion.slerp(a.setFromAxisAngle(X, -0.12), k * 0.8); for (const f of ['index', 'middle', 'ring', 'pinky']) { B[f + '_01_r'].quaternion.slerp(a.setFromAxisAngle(Z, 1.0), k); B[f + '_02_r']?.quaternion.slerp(a.setFromAxisAngle(Z, 0.9), k); }
      B.hand_r.updateWorldMatrix(true, false); B.middle_01_r.updateWorldMatrix(true, false); v.setFromMatrixPosition(B.middle_01_r.matrixWorld); n.o.worldToLocal(v); kit.position.set(v.x * k - 0.40 * (1 - k), (v.y - 0.235) * k + 0.15 * (1 - k), v.z * k + 0.12 * (1 - k)); kit.rotation.set(0.05 * Math.sin(v.z * 9) * k, Math.PI / 2 - 0.12, 0);
    },
    dispose() { for (const m of made) { m.geometry.dispose(); m.material.dispose(); } },
  };
}
export const AMBULANCE = [
  { id: 'pat', label: 'Pat', x: 0, z: 0, yaw: 0, young: 0.45, wear: p => whole(wear(p, { bag: false })), wearing: (p, turn) => pieces(wear(p, { bag: false }), turn), who: { sex: 'woman', outfit: 'visitor', seed: 47, skin: 'light', hair: 'short02', hairColor: 'grey', age: 'old', top: '#357553', legs: '#1b3527', build: 0.3 } },
  { id: 'olu', label: 'Olu', x: 0, z: 0, yaw: 0, young: 0.7, wear: p => whole(wear(p, { bag: true })), wearing: (p, turn) => pieces(wear(p, { bag: true }), turn), who: { sex: 'man', outfit: 'visitor', seed: 29, skin: 'dark', hair: 'short01', hairColor: 'black', top: '#357553', legs: '#1b3527', build: 0.15 } },
];
