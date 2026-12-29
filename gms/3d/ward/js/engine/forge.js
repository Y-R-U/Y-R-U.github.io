// Builds shader programs ahead of time, one at a time, while the game goes on. What is on the screen keeps its present program until the new one is ready.
import * as THREE from 'three';
import { asWhole, complete, allComplete } from '../twin/look.js';
import { afterFrame, work } from './turn.js';
const nap = () => work.covered ? new Promise(r => setTimeout(r, 3)) : afterFrame();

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
  let made = new Set(); function leave(keep = [], from = made) { if (from === made) held = null; const stay = new Set(); for (const r of keep) r.traverse(o => [].concat(o.material || []).forEach(m => stay.add(m))); for (const m of from) if (!stay.has(m)) { shelve(m); from.delete(m); } }
  // The shaders of places that are gone wait here, up to a number: coming back then builds none. A program lives as long as somebody counts as its user (three's usedTimes).
  const shelf = new Map(); shelf.most = 420; const programs = renderer.info.programs;
  // A ShaderMaterial's program is of no use later: three numbers its source afresh once the material is gone.
  const share = (l, m) => { const p = !m.isShaderMaterial && props.get(m).programs; if (p) for (const [k, q] of p) if (!l.has(k)) { q.usedTimes++; l.set(k, q); } };
  const release = q => { if (--q.usedTimes) return; const i = programs.indexOf(q); if (i >= 0) { programs[i] = programs.at(-1); programs.pop(); } q.destroy(); };
  function trim() { for (const [k, q] of shelf) { if (programs.length <= shelf.most) break; shelf.delete(k); release(q); } }
  function shelve(m) { share(shelf, m); m.dispose(); }
  // For a place that is kept. gone: materials nobody uses any more. held: their shaders, for when the same things are made again there.
  function pack(gone, kinds = new Map()) { held = null; for (const m of gone) { made.delete(m); share(kinds, m); m.dispose(); } const p = { made, kinds }; made = new Set(); return p; }
  const drop = p => { for (const [k, q] of p.kinds) if (shelf.has(k)) release(q); else shelf.set(k, q); p.kinds.clear(); trim(); };
  const unpack = p => { made = p.made; };
  // target: for drawing into this instead of the screen, which takes programs of its own; true = any.   items: [{ o: object, m: material }]. whole: with everything the other world needs, whatever the material uses at present. wait: until each one is ready to draw
  async function build(scene, items, turn, { whole = true, draw = true, target = null, wait = true } = {}) {
    if (target === true) target = off;
    const seen = new Set(), list = [], run = whole ? asWhole : f => f();
    // Three scans the whole target scene for lights on every compile. Share that
    // scan during loading, but keep the single-material slices during play.
    const batch = new THREE.Group();
    const flush = () => {
      const was = renderer.getRenderTarget();
      if (target) renderer.setRenderTarget(target);
      try { run(() => renderer.compile(batch, camera, scene)); }
      finally { if (target) renderer.setRenderTarget(was); batch.children.length = 0; }
    };
    for (const { o, m } of items) {
      const key = m.uuid + (m.isShaderMaterial ? o.geometry?.uuid : '') + (o.isSkinnedMesh ? 's' : o.isInstancedMesh ? 'i' : '') + (o.geometry?.attributes.color?.itemSize || '');
      if (seen.has(key)) continue;
      seen.add(key); made.add(m);
      if (!batch.children.length) await turn();
      const q = stand(o, m);
      list.push(q); batch.children.push(q);
      if (!work.covered || batch.children.length >= 12) flush();
    }
    if (batch.children.length) flush();
    if (wait) for (const q of list) { const p = props.get(q.material).currentProgram; for (let i = 0; !p.isReady() && i < 600; i++) { await nap(); await turn(true); } await turn(); p.getUniforms(); p.getAttributes(); if (draw && !work.covered) { await turn(); run(() => touch(scene, [q])); } }
    if (wait && draw && work.covered) for (let i = 0; i < list.length; i += 6) { await turn(); run(() => touch(scene, list.slice(i, i + 6))); }
    return list;
  }
  // own: also materials that bring shaders of their own, which know no plain version
  const meshes = (root, own = true) => { const l = []; root.traverse(o => { if (o.isMesh || o.isPoints || o.isSprite) for (const m of [].concat(o.material)) if (m && (own || !m.isShaderMaterial)) l.push({ o, m }); }); return l; };
  // From hold() until each thing's turn in finish() comes, whatever is drawn keeps the shaders it has, however much is hung into its materials meanwhile: otherwise the next frame would build them all at once. A new material on an old thing shows once its shader is ready.
  let held = null;
  function hold(scene) { held = { scene, on: new Map(), was: new Map(), new: new Set() }; for (const { o, m } of meshes(scene)) if (!Array.isArray(o.material) && props.get(m).currentProgram) { held.on.set(o, m); held.was.set(m, [m.onBeforeCompile, m.customProgramCacheKey]); } }
  function drawn(draw) {
    if (!held) return draw(); const back = [];
    for (const [o, m] of held.on) if (o.material !== m && !Array.isArray(o.material)) { const n = o.material; if (!held.new.has(n)) { held.new.add(n); if (!props.get(n).currentProgram) renderer.compile(stand(o, n), camera, held.scene); } if (!props.get(n).currentProgram.isReady()) { back.push([o, n]); o.material = m; } }
    const now = []; for (const [m, [b, k]] of held.was) { now.push([m, m.onBeforeCompile, m.customProgramCacheKey]); m.onBeforeCompile = b; m.customProgramCacheKey = k; }
    try { draw(); } finally { for (const [m, b, k] of now) { m.onBeforeCompile = b; m.customProgramCacheKey = k; } for (const [o, m] of back) o.material = m; }
  }
  // Everything in the scene goes over to its complete shaders. more: materials that are not on anything at the moment. target: also those for drawing into this
  async function finish(scene, turn, more = [], target = null) {
    // nothing is drawn meanwhile: straight over to the complete ones, all at once
    if (work.covered) { const all = meshes(scene); all.forEach(({ m }) => { if (!m.isShaderMaterial) complete(m); }); more.forEach(complete); allComplete(); held = null; if (target) await build(scene, all, turn, { draw: false, target, wait: false }); const compiled = await build(scene, all, turn, { draw: false });
      // Warm the compiled shader meshes without compiling the same list a second time.
      const shaders = compiled.filter(q => q.material.isShaderMaterial);
      for (let i = 0; i < shaders.length; i += 6) {
        await turn(); asWhole(() => touch(scene, shaders.slice(i, i + 6)));
      }
      return shaders;
    }
    const list = meshes(scene, false), copies = new Map(), items = [];
    for (const { o, m } of list) { if (!copies.has(m)) { const c = m.clone(); c.userData = m.userData; c.defines = m.defines && { ...m.defines }; c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; copies.set(m, c); } items.push({ o, m: copies.get(m) }); }
    await build(scene, items, turn, { draw: false }); if (target) await build(scene, items, turn, { draw: false, target });
    const other = o => { if (!target) return; const was = renderer.getRenderTarget(); renderer.setRenderTarget(target); renderer.compile(o, camera, scene); renderer.setRenderTarget(was); };
    for (const { o, m } of list) { await turn(); complete(m); held?.was.delete(m); const q = stand(o, m); asWhole(() => { other(q); renderer.compile(q, camera, scene); }); } more.forEach(complete); allComplete(); held = null;
    await build(scene, meshes(scene).filter(q => q.m.isShaderMaterial), turn); await turn(true); copies.forEach(c => c.dispose());
  }
  return { shelf, shelve, trim, drop, leave, pack, unpack, build, finish, hold, drawn, touch, meshes, stand };
}
