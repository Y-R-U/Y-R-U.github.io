// Binary creatures written by tools/mobs/bake.mjs: gzip( u32 length | json | typed arrays ), millimetres / 12.
import * as THREE from 'three';
const cache = new Map(), TYPES = { Uint8Array, Int8Array, Uint16Array, Int16Array };
export function loadBody(name) {
  if (!cache.has(name)) cache.set(name, (async () => {
    const res = await fetch(new URL(`./data/${name}.bin`, import.meta.url)); if (!res.ok) throw new Error(`mob ${name}: HTTP ${res.status}`);
    const buf = await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), n = new DataView(buf).getUint32(0, true), meta = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), a = {};
    for (const [k, [t, off, len]] of Object.entries(meta.arrays)) a[k] = new TYPES[t](buf, 4 + n + off, len);
    const pos = new Float32Array(a.pos.length); for (let i = 0; i < pos.length; i++) pos[i] = a.pos[i] / 12000;
    const at = { position: new THREE.BufferAttribute(pos, 3), normal: new THREE.BufferAttribute(a.nor, 4, true), mix4: new THREE.BufferAttribute(a.mix, 4, true), col4: new THREE.BufferAttribute(a.col, 4, true), fx4: new THREE.BufferAttribute(a.fx, 4, true), skinIndex: new THREE.BufferAttribute(a.si, 4), skinWeight: new THREE.BufferAttribute(a.sw, 4, true) };
    const made = new Map();
    // parts: the pieces this one wears. Vertices are shared, only the index differs.
    const geometry = parts => {
      const key = parts.join(); if (made.has(key)) return made.get(key); let len = 0; for (const p of parts) { if (!meta.parts[p]) throw new Error(`${name} has no part ${p}`); len += meta.parts[p][1]; }
      const ix = new Uint16Array(len); let o = 0; for (const p of parts) { const [s, l] = meta.parts[p]; ix.set(a.idx.subarray(s, s + l), o); o += l; }
      const g = new THREE.BufferGeometry(); for (const k in at) g.setAttribute(k, at[k]); g.setIndex(new THREE.BufferAttribute(ix, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.6, 0), 2.6); made.set(key, g); return g;
    };
    return { name, meta, bones: meta.bones, parts: Object.keys(meta.parts), marks: Object.fromEntries(meta.marks.map(([n, b, p, r]) => [n, { bone: meta.bones.findIndex(q => q[0] === b), p, r }])), geometry };
  })().catch(e => { cache.delete(name); throw e; }));
  return cache.get(name);
}
