// Puts the Low Tide House on: the building loses what only exists in reality and gets what only exists here.
import * as THREE from 'three';
import { onPaint, hook, T, allMagic, waveMaterial } from '../../../twin/look.js';
import { Form, MATS } from '../form.js';
import { createThin } from '../bush/thin.js';
import { volC, volD, setLamps, FIXED } from './light.js';
import { EXTRAS, LADIES } from './building.js';
import { dome, swimmers, above } from './sky.js';
import { mat } from '../../../places/kit.js';
// uTide: middle of the ring in the garden, how clearly it shows, how brightly the light in the quiet room burns
export const TIDE = { value: new THREE.Vector4(0.4, 6.3, 0, 0.55) };
export const UNIFORMS = { hVolC: { value: volC }, hVolD: { value: volD }, uTide: TIDE };
const PART = { shell: 'SHELL', indoorU: 'INDOOR', groundU: 'GROUND', clear: 'CLEAR', grass: 'GRASS', leaf: 'LEAF', climbers: 'LEAF', roofgreen: 'LEAF', paintings: 'PICTURE' }, told = new WeakSet(), noop = () => {};
function tell(m) {
  const part = PART[m.name]; if (!part || told.has(m) || m.isShaderMaterial) return m; told.add(m); const prev = m.onBeforeCompile, key = m.customProgramCacheKey.bind(m);
  m.onBeforeCompile = (s, r) => { prev.call(m, s, r); s.fragmentShader = `#define UN_${part}\n` + s.fragmentShader; }; m.customProgramCacheKey = () => key() + '|un' + part; return m;
}
const magicOn = () => T.twMix.value.x > 0.5 || T.twMix.value.y > 0.5;
const onlyReal = o => { let v = o.visible; Object.defineProperty(o, 'visible', { configurable: true, get: () => v && !allMagic(), set(x) { v = x; } }); };
const gone = o => { const g = o.geometry; if (!g?.attributes.position) return; if (!o.material.isShaderMaterial) { g.setAttribute('twGone', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(1), 1)); hook(o.material, 'shell'); } onlyReal(o); };
let sight = null, dressed = false, now = null, own = null;
export const air = { fixed: FIXED, drips: [], dome, lamps: setLamps, motes: 200 };
const mine = (name, kind) => { const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); m.name = name; return hook(m, kind); };
const swap = o => { if (o.material === MATS.flora) o.material = own.flora; else if (o.material === MATS.sap) o.material = own.sap; return o; };
export const grow = fn => { const body = new THREE.Group(), k = new Form({ body }); fn(k); k.finish(); return body.children.slice().map(swap); };
function spots() { const g = mat('glow'); if (g?.fragmentShader && !g.fragmentShader.includes('twIs')) { g.fragmentShader = 'float twEdge() { return 0.0; } float twIs(float x) { return 1.0; }\n' + g.fragmentShader; g.needsUpdate = true; } }
export const state = () => now;
export const enter = ({ scene, built, quality }) => { spots();
  if (!dressed) { dressed = true; onPaint(dress); } sight = null; const me = now = { scene, built, quality, thin: null, ladies: null }, { update } = built;
  built.update = i => { sight = i; update?.call(built, i); if (now !== me || !magicOn()) return; above(i.third && i.camera.position.y > 2.6); me.thin?.update(i.camera, i.camera.aspect > 0.85 ? 1.3 : i.third ? 0.8 : 1); me.ladies?.(); };
};
export const leave = () => { now = null; sight = null; };
const M4 = new THREE.Matrix4(), PV = new THREE.Vector3(), QT = new THREE.Quaternion(), SC = new THREE.Vector3(), EU = new THREE.Euler();
async function dress(scene, turn = async () => {}) {
  const me = now; if (!me || me.scene !== scene) return; const house = scene.getObjectByName('unit'); if (!house) return;
  own ||= { flora: mine('unit-flora', 'flora'), sap: mine('unit-sap', 'sap') };
  house.getObjectByName('sky')?.traverse(o => { if (o.isMesh || o.isLineSegments || o.isPoints) gone(o); });
  house.traverse(o => { if (o.isMesh && ['farU', 'skyU', 'unitrug', 'glow', 'pendant'].includes(o.material.name)) gone(o); }); await turn();
  const hens = scene.getObjectByName('hens'); hens?.traverse(o => { if (o.name === 'hens' && o.isMesh) gone(o); });
  scene.traverse(o => { if (o.isMesh) for (const m of [].concat(swap(o).material)) hook(tell(m)); });
  const props = scene.getObjectByName('props'), host = g => g.children.find(c => c.name === 'only:magic'), yard = host(props.getObjectByName('yard'));
  const follow = (parent, list) => { for (const m of list) m.material = waveMaterial(m.material, 2); const old = host(parent); if (old) { old.add(...list); return; } const g = new THREE.Group(); g.name = 'only:magic'; g.userData.follows = true; g.add(...list); Object.defineProperty(g, 'visible', { get: () => yard.visible, set: noop }); parent.add(g); };
  for (const [id, fn, from] of EXTRAS) {
    await turn(); const g = house.getObjectByName(id), list = grow(fn); if (!list.length) continue; if (!g) throw new Error('magic unit: no part ' + id);
    for (const m of list) { let on = true; Object.defineProperty(m, 'visible', { get: () => on && (!sight || from.some(r => sight.seen.has(r))), set(v) { on = v; } }); }
    if (host(g) && !host(g).userData.follows) host(g).add(...list); else follow(g, list);
  }
  const swim = swimmers(); Object.defineProperty(swim, 'visible', { get: () => magicOn() && (!sight || ['garden', 'lounge', 'art', 'own'].some(r => sight.seen.has(r))), set: noop }); scene.add(swim);
  // the Board of Directors stands where the hens stand
  const blobs = hens?.getObjectByName('blobs') || hens?.children.find(o => o.isInstancedMesh);
  if (blobs) { await turn(); const g = new THREE.Group(), last = []; g.name = 'board'; g.userData.dynamic = true; const list = LADIES.map(fn => { const q = new THREE.Group(); for (const m of grow(fn)) { m.material = waveMaterial(m.material, 2); m.castShadow = false; q.add(m); } g.add(q); return q; }); Object.defineProperty(g, 'visible', { get: () => magicOn() && (!sight || sight.seen.has('garden')), set: noop }); scene.add(g);
    let was = performance.now(); me.ladies = () => { const t = performance.now(), dt = Math.min(0.1, (t - was) / 1000); was = t; list.forEach((q, i) => { if (i >= blobs.count) { q.visible = false; return; } blobs.getMatrixAt(i, M4); M4.decompose(PV, QT, SC); const l = last[i] ||= { x: PV.x, z: PV.z, puff: 0, yaw: 0 }, v = Math.hypot(PV.x - l.x, PV.z - l.z) / Math.max(dt, 0.004); l.x = PV.x; l.z = PV.z; EU.setFromQuaternion(QT, 'YXZ'); l.yaw = EU.y; l.puff += ((v > 0.8 ? 1 : 0) - l.puff) * Math.min(1, dt * (v > 0.8 ? 9 : 1.2)); const tm = T.twTime.value, s = 1 + 0.45 * l.puff + 0.02 * Math.sin(tm * 2 + i); q.position.set(PV.x, 0.30 + 0.05 * Math.sin(tm * 1.1 + i * 1.9) + 0.12 * l.puff, PV.z); q.rotation.set(0.08 * Math.sin(tm * 0.9 + i), l.yaw, 0.10 * Math.sin(tm * 1.3 + i * 2) * (1 + 3 * l.puff)); q.scale.setScalar(s); }); };
    me.ladies(); }
  const list = []; scene.traverse(o => { if (!o.isMesh || o.parent?.name !== 'only:magic') return; list.push(o); let mask = o.layers.mask; Object.defineProperty(o.layers, 'mask', { configurable: true, get: () => allMagic() ? mask : mask & 1, set(v) { mask = v | (mask & ~1); } }); });
  const thin = createThin(); for (const m of list) { await turn(); await thin.add(m, turn); } me.thin = thin;
}
