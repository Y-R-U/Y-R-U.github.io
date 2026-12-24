// Keeps every object inside its merged mesh, also while it moves. After merging, each object is only a set of vertex ranges tied to
// the groups it was built from; move those groups and `write` copies the result into the ranges. No extra draw calls, ever.
import * as THREE from 'three';
import { mergeSteps } from '../engine/merge.js';

const mergeable = o => o.isMesh && !o.isSkinnedMesh && !o.isInstancedMesh && !o.userData.noMerge && !o.userData.dynamic
  && !o.customDepthMaterial && !o.morphTargetInfluences?.length && !Object.hasOwn(o, 'onBeforeRender');
const M = new THREE.Matrix4(), HI = new THREE.Matrix4();

// objects: Map id -> Object3D below root. Returns Map id -> handle. Ranges follow from merge.js filling its buckets in traversal order.
export function mergeTracked(root, objects) { const it = trackedSteps(root, objects); for (;;) { const r = it.next(); if (r.done) return r.value; } }
export function* trackedSteps(root, objects) {
  root.updateWorldMatrix(true, true);
  const owner = new Map(); objects.forEach((o, id) => o.traverse(m => owner.set(m, id)));
  const buckets = new Map(), handles = new Map([...objects].map(([id, object]) => [id, { id, object, chunks: [] }]));
  root.traverse(o => {
    if (o === root || !mergeable(o)) return;
    for (let p = o; p && p !== root; p = p.parent) if (!p.visible || p.userData.noMerge) return;
    const g = o.geometry, total = (g.index || g.attributes.position).count, list = Array.isArray(o.material) ? g.groups.map(x => [o.material[x.materialIndex], Math.min(x.count, total - x.start)]) : [[o.material, total]];
    for (const [m, n] of list) {
      if (!m || n <= 0) continue;
      const key = [m.uuid, o.castShadow, o.receiveShadow, o.renderOrder, o.layers.mask].join();
      if (!buckets.has(key)) buckets.set(key, { at: 0, parts: [] });
      const b = buckets.get(key); if (owner.has(o)) b.parts.push({ id: owner.get(o), node: o.parent, at: b.at, n }); b.at += n;
    }
  });
  yield* mergeSteps(root);
  const made = root.children.slice(root.children.length - buckets.size); HI.copy(root.matrixWorld).invert();
  let i = 0; for (const b of buckets.values()) {
    const mesh = made[i++], ix = mesh.geometry.index;
    if (ix.count !== b.at) throw new Error('twin: merged ranges do not match ' + mesh.name);
    for (const p of b.parts) {
      let a = Infinity, z = 0; for (let k = p.at; k < p.at + p.n; k++) { const v = ix.array[k]; if (v < a) a = v; if (v > z) z = v; }
      handles.get(p.id).chunks.push({ mesh, root, start: a, count: z - a + 1, at: p.at, n: p.n, toNode: M.multiplyMatrices(HI, p.node.matrixWorld).clone().invert(), groups: [{ node: p.node, idx: null, last: null }], pos: null, nor: null }); yield;
    }
  }
  return handles;
}

// Resting shape of a chunk in the space of the group it was built in; copied out the first time it is needed.
export function rest(c) {
  if (c.pos) return c;
  const P = c.mesh.geometry.attributes.position.array, N = c.mesh.geometry.attributes.normal.array, e = c.toNode.elements;
  c.pos = new Float32Array(c.count * 3); c.nor = new Float32Array(c.count * 3);
  for (let i = 0, s = c.start * 3; i < c.count * 3; i += 3) {
    const x = P[s + i], y = P[s + i + 1], z = P[s + i + 2], a = N[s + i], b = N[s + i + 1], d = N[s + i + 2];
    for (let k = 0; k < 3; k++) { c.pos[i + k] = e[k] * x + e[4 + k] * y + e[8 + k] * z + e[12 + k]; c.nor[i + k] = e[k] * a + e[4 + k] * b + e[8 + k] * d; }
  }
  return c;
}

// Connected pieces of a chunk: [{ verts, min, max, mid, mat }]
export function islands(c) {
  rest(c);
  const n = c.count, up = new Int32Array(n).map((_, i) => i), ix = c.mesh.geometry.index.array, seen = new Map(), out = new Map(), p = c.pos;
  const find = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, join = (a, b) => { a = find(a); b = find(b); if (a !== b) up[b] = a; };
  for (let i = 0; i < n; i++) { const k = (Math.round(p[i * 3] * 2e4) + 65536) * 17179869184 + (Math.round(p[i * 3 + 1] * 2e4) + 65536) * 131072 + Math.round(p[i * 3 + 2] * 2e4) + 65536, j = seen.get(k); if (j === undefined) seen.set(k, i); else join(j, i); }
  for (let k = c.at; k < c.at + c.n; k += 3) { const a = ix[k] - c.start; join(a, ix[k + 1] - c.start); join(a, ix[k + 2] - c.start); }
  for (let i = 0; i < n; i++) {
    const r = find(i); let o = out.get(r); if (!o) out.set(r, o = { chunk: c, mat: c.mesh.material.name, verts: [], min: [9, 9, 9], max: [-9, -9, -9] });
    o.verts.push(i); for (let k = 0; k < 3; k++) { const v = p[i * 3 + k]; if (v < o.min[k]) o.min[k] = v; if (v > o.max[k]) o.max[k] = v; }
  }
  return [...out.values()].map(o => (o.mid = o.min.map((v, k) => (v + o.max[k]) / 2), o));
}

// Hands vertices over to other groups. parts: Map node -> [[chunk, verts]...]; nodes must be at rest in the chunk's own group space.
export function regroup(handle, parts) {
  for (const c of handle.chunks) {
    const lists = new Map(), taken = new Uint8Array(c.count);
    for (const [node, l] of parts) for (const [ch, verts] of l) if (ch === c) { if (!lists.has(node)) lists.set(node, []); for (const v of verts) { taken[v] = 1; lists.get(node).push(v); } }
    if (!lists.size) continue;
    const own = c.groups[0].node, left = []; for (let i = 0; i < c.count; i++) if (!taken[i]) left.push(i);
    c.groups = [[own, left], ...lists].filter(([, v]) => v.length).map(([node, v]) => ({ node, idx: Uint32Array.from(v), last: null }));
  }
}

// Copies the present position of the groups into the merged meshes. Untouched groups cost nothing.
export function write(handle) {
  handle.object.updateWorldMatrix(true, true);
  for (const c of handle.chunks) {
    let first = c.count, last = -1;
    for (const g of c.groups) {
      M.multiplyMatrices(HI.copy(c.root.matrixWorld).invert(), g.node.matrixWorld);
      if (g.last && !g.dirty && M.equals(g.last)) continue;
      if (!g.last && !g.dirty && !c.pos) rest(c);
      (g.last ||= new THREE.Matrix4()).copy(M); g.dirty = false;
      const e = M.elements, p = g.pos || c.pos, q = g.nor || c.nor, P = c.mesh.geometry.attributes.position.array, N = c.mesh.geometry.attributes.normal.array, l = g.idx, n = l ? l.length : c.count, s = c.start * 3;
      for (let j = 0; j < n; j++) {
        const v = l ? l[j] : j, i = v * 3, o = s + i, x = p[i], y = p[i + 1], z = p[i + 2], a = q[i], b = q[i + 1], d = q[i + 2];
        P[o] = e[0] * x + e[4] * y + e[8] * z + e[12]; P[o + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; P[o + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
        N[o] = e[0] * a + e[4] * b + e[8] * d; N[o + 1] = e[1] * a + e[5] * b + e[9] * d; N[o + 2] = e[2] * a + e[6] * b + e[10] * d;
        if (v < first) first = v; if (v > last) last = v;
      }
    }
    if (last < 0) continue;
    const geo = c.mesh.geometry; if (!geo.userData.roomy) { geo.userData.roomy = true; geo.boundingSphere.radius += 1.5; }
    for (const a of [geo.attributes.position, geo.attributes.normal]) { if (a.updateRanges.length > 24) { a.clearUpdateRanges(); a.addUpdateRange(0, a.array.length); } else a.addUpdateRange((c.start + first) * 3, (last - first + 1) * 3); a.needsUpdate = true; }
  }
}

// Puts the triangles of some chunks last in their mesh, so that one draw range can leave them out. rest: every other chunk. Returns Map mesh -> where they begin.
export function putLast(chunks, others = []) {
  const by = new Map(), out = new Map(); for (const c of chunks) { if (!by.has(c.mesh)) by.set(c.mesh, []); by.get(c.mesh).push(c); }
  for (const [mesh, l] of by) {
    const ix = mesh.geometry.index, n = ix.array.length; l.sort((a, b) => a.at - b.at); const at = n - l.reduce((s, c) => s + c.n, 0); out.set(mesh, at); if (l[0].at === at) continue;
    const old = ix.array.slice(), now = ix.array; let w = 0, r = 0; for (const c of l) { now.set(old.subarray(r, c.at), w); w += c.at - r; r = c.at + c.n; } now.set(old.subarray(r), w);
    for (const c of others) if (c.mesh === mesh) c.at -= l.reduce((s, q) => s + (q.at < c.at ? q.n : 0), 0);
    let k = at; for (const c of l) { now.set(old.subarray(c.at, c.at + c.n), k); c.at = k; k += c.n; } ix.needsUpdate = true;
  }
  return out;
}
