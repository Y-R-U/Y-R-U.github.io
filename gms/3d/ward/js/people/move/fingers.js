// Two more bones in every finger, made from the finished mesh when a person is built: nothing to download, no file changed. Both meshes of the person get the longer skeleton.
import * as THREE from 'three';
export const FINGERS = ['index', 'middle', 'ring', 'pinky', 'thumb'];
// weights are bytes and must add up to exactly 255: one step missing moves a point of the face by six millimetres
export function exact(sw, i) { const a = sw.array, o = i * 4; let t = 0, top = o; for (let q = o; q < o + 4; q++) { t += a[q]; if (a[q] > a[top]) top = q; } a[top] += 255 - t; }
// What is measured on the whole body is written down in `found`; tools/people_lite/bake.mjs puts it into the light files, and there it is read again (`marks`) instead of measured on fewer corners.
export const note = (person, what, value) => ((person.found ||= {})[what] = value);
export function moreFingers(person) {
  const B = person.rig.B; if (B.index_02_l) return; const body = person.meshes[0], sk = body.skeleton, g = body.geometry, pos = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, v = new THREE.Vector3(), o = new THREE.Vector3(), d = new THREE.Vector3(), bones = [...sk.bones], inv = [...sk.boneInverses], W = [0, 0, 0, 0];
  const id = new Map(); bones.forEach((b, i) => id.set(b.name, i)); const known = person.marks?.fingers, found = known || note(person, 'fingers', {}), of = new Map(); for (const f of FINGERS) for (const s of ['_l', '_r']) of.set(id.get(f + '_01' + s), []);
  for (let i = 0; i < pos.count; i++) for (let j = 0; j < 4; j++) if (sw.getComponent(i, j) > 0.02) of.get(si.getComponent(i, j))?.push(i, j);
  for (const f of FINGERS) for (const s of ['_l', '_r']) {
    const b0 = id.get(f + '_01' + s), l = of.get(b0); o.setFromMatrixPosition(inv[b0]).negate(); let far = 0; d.set(0, 0, 0);
    if (known) { d.fromArray(known[f + s]); far = known[f + s][3]; } else { for (let k = 0; k < l.length; k += 2) { v.fromBufferAttribute(pos, l[k]).sub(o); if (sw.getComponent(l[k], l[k + 1]) > 0.9) d.add(v); } d.normalize(); for (let k = 0; k < l.length; k += 2) far = Math.max(far, v.fromBufferAttribute(pos, l[k]).sub(o).dot(d)); found[f + s] = [d.x, d.y, d.z, far]; }
    const cut = f === 'thumb' ? [0.42 * far, 0.72 * far] : [0.46 * far, 0.74 * far], made = [2, 3].map((n, i) => { const b = new THREE.Bone(); b.name = `${f}_0${n}${s}`; b.position.copy(d).multiplyScalar(cut[i] - (i ? cut[0] : 0)); (i ? B[`${f}_02${s}`] : B[`${f}_01${s}`]).add(b); B[b.name] = b; bones.push(b); inv.push(new THREE.Matrix4().makeTranslation(-o.x - d.x * cut[i], -o.y - d.y * cut[i], -o.z - d.z * cut[i])); return bones.length - 1; });
    const soft = far * 0.085, st = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
    for (let k = 0; k < l.length; k += 2) {
      const i = l[k], j = l[k + 1], w = sw.getComponent(i, j), x = v.fromBufferAttribute(pos, i).sub(o).dot(d), a = st((x - cut[0] + soft) / (2 * soft)), b = st((x - cut[1] + soft) / (2 * soft)); if (a <= 0) continue;
      const want = [[b0, w * (1 - a)], [made[0], w * a * (1 - b)], [made[1], w * a * b]].filter(q => q[1] > 0.004); let first = true;
      for (const [bone, x2] of want) { let slot = j; if (!first) { slot = -1; for (let q = 0; q < 4; q++) if (sw.getComponent(i, q) < 0.004) { slot = q; break; } if (slot < 0) { slot = 0; for (let q = 1; q < 4; q++) if (sw.getComponent(i, q) < sw.getComponent(i, slot)) slot = q; } } si.setComponent(i, slot, bone); sw.setComponent(i, slot, x2); first = false; }
      let t = 0; for (let q = 0; q < 4; q++) t += W[q] = sw.getComponent(i, q); for (let q = 0; q < 4; q++) sw.setComponent(i, q, W[q] / t); exact(sw, i);
    }
  }
  si.needsUpdate = sw.needsUpdate = true; const skel = new THREE.Skeleton(bones, inv), old = sk; for (const m of person.meshes) m.bind(skel, m.bindMatrix); old.dispose(); const end = person.dispose; person.dispose = () => { end(); skel.dispose(); };
}
