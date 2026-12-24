// Builds shader programs ahead of time, one at a time, while the game goes on. What is on the screen keeps its present program until the new one is ready.
import * as THREE from 'three';
import { asWhole, complete, allComplete } from '../twin/look.js';
import { afterFrame } from './turn.js';

export function createForge(renderer, camera) {
  const props = renderer.properties, holder = new THREE.Scene(), dot = new THREE.Vector4(), cut = new THREE.Vector4(); holder.matrixWorldAutoUpdate = false; const off = new THREE.WebGLRenderTarget(4, 4);
  // the same thing with another material; everything else is read from the thing itself
  const stand = (o, material) => Object.create(o, Object.fromEntries(Object.entries({ material, parent: null, children: [], visible: true, frustumCulled: false, layers: new THREE.Layers(), onBeforeRender: () => {}, onAfterRender: () => {} }).map(([k, value]) => [k, { value, writable: true, enumerable: true, configurable: true }])));
  // One pixel of it on the canvas, right after a frame: what the driver puts off until the first use happens now, and buffers and textures go up.
  function touch(scene, list, background = null) {
    holder.environment = scene.environment; holder.fog = scene.fog; holder.background = background; holder.children = list; const ratio = renderer.getPixelRatio(), auto = renderer.autoClear, test = renderer.getScissorTest(); renderer.getViewport(dot); renderer.getScissor(cut);
    renderer.setRenderTarget(null); renderer.autoClear = false; renderer.setViewport(0, 0, 1 / ratio, 1 / ratio); renderer.setScissor(0, 0, 1 / ratio, 1 / ratio); renderer.setScissorTest(true); 
    // instanced things that have nothing to show yet show one
    const none = list.map(o => o.geometry).filter(g => g.isInstancedBufferGeometry && !g.instanceCount), full = list.map(o => [o.geometry, o.geometry.drawRange.count]).filter(([g, n]) => n === 0); none.forEach(g => { g.instanceCount = 1; }); full.forEach(([g]) => { g.drawRange.count = 3; });
    try { renderer.render(holder, camera); } finally { none.forEach(g => { g.instanceCount = 0; }); full.forEach(([g]) => { g.drawRange.count = 0; }); renderer.autoClear = auto; renderer.setViewport(dot); renderer.setScissor(cut); renderer.setScissorTest(test); holder.children = []; }
  }
  // lets go of every shader made for the place that is left, except those of the objects that travel along
  const made = new Set(); function leave(keep = []) { const stay = new Set(); for (const r of keep) r.traverse(o => [].concat(o.material || []).forEach(m => stay.add(m))); for (const m of made) if (!stay.has(m)) { m.dispose(); made.delete(m); } }
  // target: for drawing into this instead of the screen, which takes programs of its own; true = any.   items: [{ o: object, m: material }]. whole: with everything the other world needs, whatever the material uses at present. wait: until each one is ready to draw
  async function build(scene, items, turn, { whole = true, draw = true, target = null, wait = true } = {}) {
    if (target === true) target = off;
    const seen = new Set(), list = [], run = whole ? asWhole : f => f();
    for (const { o, m } of items) { const key = m.uuid + (m.isShaderMaterial ? o.geometry?.uuid : '') + (o.isSkinnedMesh ? 's' : o.isInstancedMesh ? 'i' : '') + (o.geometry?.attributes.color?.itemSize || ''); if (seen.has(key)) continue; seen.add(key); made.add(m); await turn(); const q = stand(o, m); const was = renderer.getRenderTarget(); if (target) renderer.setRenderTarget(target); try { run(() => renderer.compile(q, camera, scene)); } finally { if (target) renderer.setRenderTarget(was); } list.push(q); }
    if (wait) for (const q of list) { const p = props.get(q.material).currentProgram; for (let i = 0; !p.isReady() && i < 600; i++) { await afterFrame(); await turn(true); } await turn(); p.getUniforms(); p.getAttributes(); if (draw) { await turn(); run(() => touch(scene, [q])); } }
    return list;
  }
  // own: also materials that bring shaders of their own, which know no plain version
  const meshes = (root, own = true) => { const l = []; root.traverse(o => { if (o.isMesh || o.isPoints || o.isSprite) for (const m of [].concat(o.material)) if (m && (own || !m.isShaderMaterial)) l.push({ o, m }); }); return l; };
  // Everything in the scene goes over to its complete shaders. more: materials that are not on anything at the moment
  async function finish(scene, turn, more = []) {
    const list = meshes(scene, false), copies = new Map(), items = [];
    for (const { o, m } of list) { if (!copies.has(m)) { const c = m.clone(); c.userData = m.userData; c.defines = m.defines && { ...m.defines }; c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; copies.set(m, c); } items.push({ o, m: copies.get(m) }); }
    await build(scene, items, turn, { draw: false });
    for (const { o, m } of list) { await turn(); complete(m); renderer.compile(stand(o, m), camera, scene); } more.forEach(complete); allComplete();
    await build(scene, meshes(scene).filter(q => q.m.isShaderMaterial), turn); await turn(true); copies.forEach(c => c.dispose());
  }
  return { leave, build, finish, touch, meshes, stand };
}
