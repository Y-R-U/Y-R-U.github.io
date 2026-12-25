// Things worn that go with the cloth under them instead of hanging on one bone: boards, straps, ribbons, a towel. Everything in the shape the body was made in (the bones' rest).
//   const on = clothOf(person); on.put(point, lift) moves a point on to the cloth, `lift` metres off it; person gets the mesh: on.cling(new Mesh(geometry, material))
import * as THREE from 'three';
import { exact } from './move/fingers.js';
const near = [0, 0, 0, 0], far = [0, 0, 0, 0], S = 0.03;
// arms: false leaves the sleeves out, for what lies on the trunk only
export function clothOf(person, { arms = true } = {}) {
  const body = person.meshes[0], g = body.geometry, P = g.attributes.position, N = g.attributes.normal, K = g.attributes.kind, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, cells = new Map(), key = (x, y, z) => (x + 64) * 16384 + (y + 8) * 128 + z + 64, c = v => Math.floor(v / S), n = new THREE.Vector3(), not = arms ? /^(hand|thumb|index|middle|ring|pinky)/ : /^(hand|thumb|index|middle|ring|pinky|upperarm|lowerarm)/, hand = body.skeleton.bones.map(b => not.test(b.name));
  for (let i = 0; i < P.count; i++) if (K.getX(i) < 0.5 && K.getY(i) < 0.5 && !hand[si.getX(i)]) { const k = key(c(P.getX(i)), c(P.getY(i)), c(P.getZ(i))); cells.has(k) ? cells.get(k).push(i) : cells.set(k, [i]); }
  // the four nearest corners of the cloth, with weights
  function find(x, y, z) {
    near.fill(-1); far.fill(9); for (let r = 1; r < 5 && near[3] < 0; r++) { near.fill(-1); far.fill(9); for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) for (let d = -r; d <= r; d++) for (const i of cells.get(key(c(x) + a, c(y) + b, c(z) + d)) || []) { const q = (P.getX(i) - x) ** 2 + (P.getY(i) - y) ** 2 + (P.getZ(i) - z) ** 2; if (q >= far[3]) continue; let j = 3; while (j && far[j - 1] > q) { far[j] = far[j - 1]; near[j] = near[j - 1]; j--; } far[j] = q; near[j] = i; } }
    let t = 0; for (let j = 0; j < 4; j++) t += far[j] = near[j] < 0 ? 0 : 1 / (far[j] + 1e-5); for (let j = 0; j < 4; j++) far[j] /= t || 1;
  }
  return {
    put(p, lift = 0) { find(p.x, p.y, p.z); let h = 0; n.set(0, 0, 0); for (let j = 0; j < 4; j++) { const i = near[j], w = far[j]; if (i < 0) continue; const a = N.getX(i), b = N.getY(i), d = N.getZ(i); n.x += a * w; n.y += b * w; n.z += d * w; h += w * ((p.x - P.getX(i)) * a + (p.y - P.getY(i)) * b + (p.z - P.getZ(i)) * d); } return p.addScaledVector(n.normalize(), lift - h); },
    // a flat band along these points, laid on the cloth
    band(points, wide, lift = 0.004, segments = 30) {
      const l = new THREE.CatmullRomCurve3(points).getSpacedPoints(segments), up = [], t = new THREE.Vector3(), pos = [], uv = [], idx = []; for (let k = 0; k < 3; k++) { l.forEach((p, i) => { this.put(p, lift); up[i] = n.clone(); }); if (k < 2) for (let i = 1; i < l.length - 1; i++) l[i].multiplyScalar(2).add(l[i - 1]).add(l[i + 1]).multiplyScalar(0.25); }
      for (let k = 0; k < 3; k++) for (let i = 1; i < l.length - 1; i++) up[i].multiplyScalar(2).add(up[i - 1]).add(up[i + 1]).normalize();
      l.forEach((p, i) => { t.subVectors(l[Math.min(i + 1, segments)], l[Math.max(i - 1, 0)]).cross(up[i]).normalize().multiplyScalar(wide / 2); pos.push(p.x - t.x, p.y - t.y, p.z - t.z, p.x + t.x, p.y + t.y, p.z + t.z); uv.push(0, i / segments, 1, i / segments); if (i) { const q = i * 2; idx.push(q - 2, q - 1, q, q - 1, q + 1, q); } });
      const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); G.setIndex(idx); G.computeVertexNormals(); return G;
    },
    // a cord along these points, `lift` off the cloth, each ring of it held by one place of the cloth; keep: points further than that from the cloth stay where they are
    cord(points, r, { lift = r, segments = 60, sides = 6, keep = 0.03 } = {}) { const l = new THREE.CatmullRomCurve3(points).getSpacedPoints(segments), was = new THREE.Vector3(); for (const p of l) { was.copy(p); if (this.put(p, lift).distanceTo(was) > keep) p.copy(was); } for (let k = 0; k < 2; k++) for (let i = 1; i < l.length - 1; i++) l[i].multiplyScalar(2).add(l[i - 1]).add(l[i + 1]).multiplyScalar(0.25); return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(l), segments, r, sides); },
    // by: how many corners in a row go together as one (the rings of a tube), or 0
    cling(mesh, by = 0) {
      const G = mesh.geometry, p = G.attributes.position, I = new Uint8Array(p.count * 4), W = new THREE.BufferAttribute(new Uint8Array(p.count * 4), 4, true), sum = new Map(), m = new THREE.Vector3();
      for (let v = 0; v < p.count; v++) {
        if (!by || v % by === 0) { m.set(0, 0, 0); for (let q = 0; q < (by || 1); q++) { m.x += p.getX(v + q); m.y += p.getY(v + q); m.z += p.getZ(v + q); } m.divideScalar(by || 1); find(m.x, m.y, m.z); sum.clear(); for (let j = 0; j < 4; j++) if (near[j] >= 0) for (let q = 0; q < 4; q++) { const w = sw.getComponent(near[j], q) * far[j], b = si.getComponent(near[j], q); if (w > 0) sum.set(b, (sum.get(b) || 0) + w); } }
        const l = [...sum].sort((a, b) => b[1] - a[1]).slice(0, 4), t = l.reduce((a, b) => a + b[1], 0); l.forEach(([b, w], q) => { I[v * 4 + q] = b; W.setComponent(v, q, w / t); }); exact(W, v);
      }
      G.setAttribute('skinIndex', new THREE.BufferAttribute(I, 4)); G.setAttribute('skinWeight', W); const s = new THREE.SkinnedMesh(G, mesh.material); s.frustumCulled = false; s.castShadow = s.receiveShadow = false; s.name = mesh.name || 'worn'; s.bind(body.skeleton, body.bindMatrix); body.parent.add(s); person.meshes.push(s); return s;
    },
  };
}
// the hose of a stethoscope that was hung on the chest bone (js/story/outfit.js): the same line, but on the cloth
export function layHose(person) {
  const group = person.object.getObjectByName('stethoscope'), old = group?.children[0], path = old?.geometry.parameters?.path; if (!path) return;
  const on = clothOf(person), hose = on.cling(new THREE.Mesh(on.cord(path.points, 0.0052, { segments: 60, sides: 7, lift: 0.0045 }), old.material), 8), end = person.dispose, fade = person.setOpacity; old.removeFromParent(); old.geometry.dispose();
  person.dispose = () => { hose.geometry.dispose(); end.call(person); }; person.setOpacity = o => { fade(o); hose.visible = o > 0.5; };
}
