// Puts the magical park on. The park itself is shared: the same trees, lawn, paths, bandstand, maze and things, coloured by world.js. Here only what is not shared changes places:
// sky, pond, fountain water, grass, and the little that exists over there alone (scenery.js). Brother of ../bush/dress.js.
import { onPaint, allMagic, waveMaterial, isPlain, T } from '../../../twin/look.js';
import { MATS } from '../form.js';
import { THREE, forget } from './kit.js';
import { COURT } from './world.js';
import { setStill, setLamps } from './glow.js';
import { buildScenery, LAMPS, CAMPS } from './scenery.js';
import { dome, pond, mist, basin, grass } from './sky.js';
const told = new WeakSet(), noop = () => {}, magicOn = () => T.twMix.value.x > 0.5 || T.twMix.value.y > 0.5;
// Which part of the land a material is. And in the magical world nobody needs the light of the real one: its looks into the shadow map are left out.
function tell(m, part) {
  if (told.has(m) || m.isShaderMaterial) return; told.add(m); const prev = m.onBeforeCompile, key = m.customProgramCacheKey.bind(m);
  m.onBeforeCompile = (s, r) => { prev.call(m, s, r); if (isPlain(m)) return; s.fragmentShader = `#define Z_${part}\n` + s.fragmentShader.replace(') ? bShadow(bP, bN) :', ') ? (twMix.x > 0.5 && twMix.y > 0.5 ? 0.5 : bShadow(bP, bN)) :'); };
  m.customProgramCacheKey = () => key() + (isPlain(m) ? '' : '|z' + part); if (!isPlain(m)) m.needsUpdate = true;
}
let dressed = false, now = null;
// visible only while ok(). Being switched off and on again by a pass leaves no mark
const only = (o, ok) => { let off = !o.visible; Object.defineProperty(o, 'visible', { configurable: true, get: () => !off && ok(), set(v) { if (v || ok()) off = !v; } }); return o; };
export const state = () => now;
// 1: the court is up, candles burn. By itself it follows the Emperor
export const court = v => { if (now) { now.courtTo = v; now.told = true; } };
export function enter({ scene, built, quality = 'high' }) {
  if (!dressed) { dressed = true; onPaint(dress); } COURT.value = 0;
  const flora = built.flora, group = new THREE.Group(); group.name = 'only:park'; group.userData.dynamic = true; let host = null, renderer = null, wave = false, last = 0, warm = null, look = 0;
  Object.defineProperty(group, 'visible', { get: () => !!host?.visible, set: noop });
  // light.js asks for everything just before it draws the light map: then things with a form of their own have to throw their shadow too
  const { fill, stale } = flora, cut = [];
  flora.fill = (camera, all) => { if (!camera) for (const g of Object.values(built.hosts)) for (const m of g.children) if (m.isMesh) { cut.push([m, m.visible, m.geometry.drawRange.count]); m.visible = true; m.geometry.drawRange.count = Infinity; } fill(camera, all); };
  flora.stale = () => { stale(); for (const [m, v, n] of cut) { m.visible = v; m.geometry.drawRange.count = n; } cut.length = 0; };
  const update = built.update, was = scene.onBeforeRender; scene.onBeforeRender = (r, s, camera, rt) => { renderer = r; was?.call(scene, r, s, camera, rt); };
  built.update = i => {
    update.call(built, i); if (!now?.ready) return; const t = performance.now(), dt = Math.min(0.1, (t - last) / 1000); last = t;
    const sw = T.twMix.value.z > 0; if (sw !== wave) { wave = sw; for (const [m, plain, c] of now.twins) m.material = sw ? c : plain; }
    if (renderer && !warm) warm = warmUp(renderer, i.camera, now.loose);
    if (!now.told && (look -= dt) < 0) { look = 0.25; now.king ||= scene.getObjectByName('mob-emperor'); const k = now.king; now.courtTo = k && magicOn() && k.position.y < 6 && Math.hypot(k.position.x, k.position.z + 9.0) > 0.5 ? 1 : 0; }
    if (COURT.value !== now.courtTo) COURT.value += Math.sign(now.courtTo - COURT.value) * Math.min(Math.abs(now.courtTo - COURT.value), dt / 1.4);
  };
  now = { group, built, scene, quality, courtTo: 0, ready: false, twins: [], loose: [], camps: CAMPS, setHost(h) { host = h; } };
}
// Shaders that nobody else builds ahead (js/engine/forge.js leaves out ShaderMaterial): one a frame, then one pixel of each
async function warmUp(renderer, camera, list) {
  const holder = new THREE.Scene(), tiny = new THREE.WebGLRenderTarget(2, 2), frame = () => new Promise(r => requestAnimationFrame(r)); holder.matrixWorldAutoUpdate = false;
  const mine = now; for (const o of list) { const c = new THREE.Mesh(o.geometry, o.material); c.frustumCulled = false; await frame(); if (now !== mine) break; holder.children = [c]; await renderer.compileAsync(holder, camera); await frame(); if (now !== mine) break; const was = renderer.getRenderTarget(); renderer.setRenderTarget(tiny); renderer.render(holder, camera); renderer.setRenderTarget(was); } holder.children = []; tiny.dispose();
}
export function leave() { now = null; forget(); }
async function dress(scene, turn = async () => {}) {
  const me = now; if (!me || me.scene !== scene) return; const { built, quality, group } = me, land = built.floor, outside = () => !allMagic(), works = built.group.getObjectByName('works'), street = built.group.getObjectByName('street'), spray = works.getObjectByName('spray');
  const scenery = me.scenery = await buildScenery({ quality, turn }); await turn(true);
  const blades = built.flora.grass, own = [dome(), pond(land.getObjectByName('water')), mist(), basin(spray), ...(blades ? [grass(blades)] : [])]; group.add(scenery.group, ...own); me.loose.push(...own); await turn();
  setStill(LAMPS); await turn(); for (const n of ['water', 'sky']) only(land.getObjectByName(n), outside); only(spray, outside); if (blades) only(blades, outside);
  scene.traverse(o => { if (o.isMesh && (o.material === MATS.flora || o.material === MATS.sap)) o.material = o.material === MATS.flora ? scenery.own.flora : scenery.own.sap; });
  land.getObjectByName('ground').children.forEach(o => tell(o.material, 'GROUND')); tell(land.getObjectByName('lilies').material, 'CROWN'); for (const { m } of built.flora.sets) tell(m.material, m.material.map === built.atlas ? 'CROWN' : 'BARK');
  works.traverse(o => { if (o.isMesh) tell(o.material, o.name === 'hedge' ? 'HEDGE' : o.name === 'sprigs' ? 'CROWN' : 'THING'); }); street.traverse(o => { if (o.isMesh) tell(o.material, 'THING'); });
  for (const h of Object.values(built.hosts)) for (const m of h.children) if (m.isMesh) tell(m.material, 'THING');
  // both sorts of material, so that neither is built in the middle of a switch
  for (const m of scenery.group.children) { const w = waveMaterial(m.material, 2), h = new THREE.Mesh(m.geometry, w); h.visible = false; h.name = 'spare'; group.add(h); me.twins.push([m, m.material, w]); }
  let host = null; scene.traverse(o => { if (!host && o.name === 'only:magic') host = o; }); me.setHost(host || { get visible() { return magicOn(); } }); scene.add(group); me.ready = true;
}
export const air = { fixed: [], drips: [], dome: null, motes: 0, lamps: setLamps };
