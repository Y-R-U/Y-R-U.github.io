import * as THREE from 'three';
import { merge, mtx, apply, detail } from './geo.js';
import { mat } from './materials.js';

const col = new THREE.Color();
// Collects coloured parts, bakes transforms, emits one mesh per material.
export class Kit {
  constructor() { this.parts = {}; this.m = new THREE.Matrix4(); }
  at(p, r, fn, s) { const o = this.m; this.m = o.clone().multiply(mtx(p, r, s)); fn(this); this.m = o; return this; }
  add(material, geo, color = 0xffffff, p, r, s) {
    const g = geo.clone(); if (p || r || s) apply(g, mtx(p, r, s)); apply(g, this.m);
    const n = g.attributes.position.count, a = new Float32Array(n * 3), k = g.attributes.k?.array; col.set(color);
    for (let i = 0; i < n; i++) { const q = k ? k[i] : 1; a[i * 3] = col.r * q; a[i * 3 + 1] = col.g * q; a[i * 3 + 2] = col.b * q; }
    g.deleteAttribute('k'); g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    (this.parts[material] ||= []).push(g); return this;
  }
  bake() { return Object.entries(this.parts).map(([m, l]) => [m, merge(l)]); }
}
const cache = new Map();
// Geometry built once per key and shared by every prop that asks for it.
export function once(key, fn) {
  key += '@' + detail();
  if (!cache.has(key)) { const k = new Kit(); fn(k); cache.set(key, k.bake()); }
  return cache.get(key);
}
export function toMeshes(baked, parent) {
  for (const [m, g] of baked) {
    const o = new THREE.Mesh(g, mat(m)); o.name = m;
    o.castShadow = m !== 'clear' && m !== 'print' && m !== 'screen'; o.receiveShadow = m !== 'clear'; parent.add(o);
  }
  return parent;
}
