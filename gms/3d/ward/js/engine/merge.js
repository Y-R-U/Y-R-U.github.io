import * as THREE from 'three';

const MAPS = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'lightMap', 'bumpMap', 'emissiveMap', 'alphaMap', 'displacementMap'];
const needsUv = m => m.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile || m.isShaderMaterial || MAPS.some(k => m[k]);
const mergeable = o => o.isMesh && !o.isSkinnedMesh && !o.isInstancedMesh && !o.userData.noMerge && !o.userData.dynamic
  && !o.customDepthMaterial && !o.morphTargetInfluences?.length && !Object.hasOwn(o, 'onBeforeRender');

// Folds every static mesh below `root` into one mesh per material. Geometry ends up in root space.
export function mergeStatic(root) { for (const _ of mergeSteps(root)); }
// the same in small steps: `for (const _ of mergeSteps(root)) await turn()`
export function* mergeSteps(root) {
  root.updateWorldMatrix(true, true);
  const inv = root.matrixWorld.clone().invert(), buckets = new Map(), removed = [];
  root.traverse(o => {
    if (o === root || !mergeable(o)) return;
    for (let p = o; p && p !== root; p = p.parent) if (!p.visible || p.userData.noMerge) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material], g = o.geometry, total = g.index ? g.index.count : g.attributes.position.count;
    const parts = Array.isArray(o.material) ? g.groups.map(x => ({ m: mats[x.materialIndex], a: x.start, n: Math.min(x.count, total - x.start) })) : [{ m: mats[0], a: 0, n: total }];
    for (const { m, a, n } of parts) {
      if (!m || n <= 0) continue;
      const key = [m.uuid, o.castShadow, o.receiveShadow, o.renderOrder, o.layers.mask].join();
      if (!buckets.has(key)) buckets.set(key, { m, o, parts: [] });
      buckets.get(key).parts.push({ g, a, n, mx: new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld) });
    }
    removed.push(o);
  });
  const keep = [];
  root.traverse(o => { if (o !== root && !removed.includes(o) && (o.isMesh || o.isLight || o.isSprite || o.isPoints || o.isLine) && (o.parent !== root)) keep.push(o); });
  keep.filter(o => { for (let p = o.parent; p && p !== root; p = p.parent) if (keep.includes(p)) return false; return true; }).forEach(o => root.attach(o));
  for (const b of buckets.values()) {
    const mesh = new THREE.Mesh(yield* build(b), b.m);
    mesh.name = b.parts.length === 1 ? b.o.name : `merged:${b.m.name || b.m.type}`;
    mesh.castShadow = b.o.castShadow; mesh.receiveShadow = b.o.receiveShadow; mesh.renderOrder = b.o.renderOrder; mesh.layers.mask = b.o.layers.mask;
    if (b.parts.length === 1) Object.assign(mesh.userData, b.o.userData);
    root.add(mesh);
  }
  const old = new Set(removed.map(o => o.geometry));
  for (const o of removed) o.removeFromParent();
  old.forEach(g => g.dispose());
  prune(root);
}

function prune(o) {
  for (const c of [...o.children]) { prune(c); if (!c.children.length && (c.type === 'Group' || c.type === 'Object3D') && !c.name && !Object.keys(c.userData).length) o.remove(c); }
}

// Preserve full floats for editable positions and normals, HDR colours, tiled
// UVs, and negative material codes. Bounded channels have <= 1/131070 error.
const packed = new URLSearchParams(globalThis.location?.search).get('buffers') !== 'float';
function attribute(name, data, size) {
  if (packed && data.length >= 256 && (name === 'color' || name.startsWith('uv'))) {
    for (let i = 0; i < data.length; i++) {
      if (!(data[i] >= 0 && data[i] <= 1)) return new THREE.BufferAttribute(data, size);
    }
    const out = new Uint16Array(data.length);
    for (let i = 0; i < data.length; i++) out[i] = Math.round(data[i] * 65535);
    return new THREE.BufferAttribute(out, size, true);
  }
  return new THREE.BufferAttribute(data, size);
}

function* build({ m, parts }) {
  const has = n => parts.some(p => p.g.attributes[n]);
  const attrs = [['normal', 3]];
  if (m.vertexColors && has('color')) attrs.push(['color', parts.some(p => p.g.attributes.color?.itemSize === 4) ? 4 : 3]);
  if (needsUv(m)) for (const n of ['uv', 'uv1', 'uv2']) if (has(n)) attrs.push([n, 2]);
  if (m.normalMap && has('tangent')) attrs.push(['tangent', 4]);

  let vc = 0, ic = 0;
  for (const p of parts) {
    const count = p.g.attributes.position.count, idx = p.g.index;
    p.map = new Int32Array(count).fill(-1); p.verts = [];
    for (let i = p.a; i < p.a + p.n; i++) { const v = idx ? idx.getX(i) : i; if (p.map[v] < 0) { p.map[v] = vc + p.verts.length; p.verts.push(v); } }
    vc += p.verts.length; ic += p.n; yield;
  }
  const pos = new Float32Array(vc * 3), out = attrs.map(([n, s]) => ({ n, s, a: new Float32Array(vc * s) }));
  const index = vc > 65535 ? new Uint32Array(ic) : new Uint16Array(ic);
  const v3 = new THREE.Vector3(), nm = new THREE.Matrix3();
  let v = 0, w = 0;
  for (const p of parts) {
    yield; if (!p.g.attributes.normal) p.g.computeVertexNormals();
    const A = p.g.attributes, flip = p.mx.determinant() < 0; nm.getNormalMatrix(p.mx);
    for (const src of p.verts) {
      v3.fromBufferAttribute(A.position, src).applyMatrix4(p.mx).toArray(pos, v * 3);
      for (const { n, s, a } of out) {
        const t = A[n];
        if (n === 'normal') v3.fromBufferAttribute(t, src).applyMatrix3(nm).normalize().toArray(a, v * 3);
        else if (!t) { for (let k = 0; k < s; k++) a[v * s + k] = n === 'color' ? 1 : A.uv && n !== 'uv' && n !== 'tangent' ? A.uv.getComponent(src, k) : 0; }
        else for (let k = 0; k < s; k++) a[v * s + k] = k < t.itemSize ? t.getComponent(src, k) : 1;
      }
      v++;
    }
    const idx = p.g.index, at = i => p.map[idx ? idx.getX(i) : i];
    for (let i = p.a; i + 2 < p.a + p.n; i += 3) { index[w++] = at(i); index[w++] = at(flip ? i + 2 : i + 1); index[w++] = at(flip ? i + 1 : i + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  for (const { n, s, a } of out) g.setAttribute(n, attribute(n, a, s));
  g.setIndex(new THREE.BufferAttribute(index, 1));
  g.computeBoundingSphere(); g.computeBoundingBox();
  return g;
}
