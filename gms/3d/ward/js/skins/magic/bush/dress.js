// Puts the magical bush on. The wood itself is shared: the same trees, ground, stones, planks and plants, coloured by world.js. Here only what is not shared changes places:
// sky, creek, air, and the few things that exist over there (scenery.js).
import { onPaint, allMagic, waveMaterial, isPlain, T } from '../../../twin/look.js';
import { MATS } from '../form.js';
import { THREE } from './kit.js';
import { WAKE, BREATH, BREATH_GLSL } from './world.js';
import { setStill, setLamps } from './glow.js';
import { buildScenery, LAMPS, CAMPS } from './scenery.js';
import { dome, valley, air as buildAir, creek, eyes } from './sky.js';
import { U } from '../../../places/bush/shading.js';
import { BRIDGE } from '../../../places/bush/plan.js';

const told = new WeakSet(), noop = () => {}, magicOn = () => T.twMix.value.x > 0.5 || T.twMix.value.y > 0.5;
// Which part of the land a material is. And in the magical world nobody needs the light of the real one: its looks into the shadow map are left out.
function tell(m, part) {
  if (told.has(m)) return; told.add(m); const prev = m.onBeforeCompile, key = m.customProgramCacheKey.bind(m);
  m.onBeforeCompile = (s, r) => { prev.call(m, s, r); if (isPlain(m)) return; s.fragmentShader = `#define Z_${part}\n` + s.fragmentShader.replace(') ? bShadow(bP, bN) :', ') ? (twMix.x > 0.5 && twMix.y > 0.5 ? 0.5 : bShadow(bP, bN)) :'); if (part === 'BRIDGE') { s.uniforms.zBreath = BREATH; s.vertexShader = 'uniform float zBreath;\n' + s.vertexShader.replace('#include <begin_vertex>', x => x + '\n' + BREATH_GLSL); }
    // no grass grows in a fire
    if (part === 'CROWN') s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', x => x + `\n if (iA.w < 1.3 && twMix.x > 0.5 && twMix.y > 0.5 && (${CAMPS.map(c => `distance(iA.xz, vec2(${c.x.toFixed(2)}, ${c.z.toFixed(2)})) < 0.85`).join(' || ')})) transformed *= 0.0;`).replace('void main() {', 'uniform vec4 twMix;\nvoid main() {'); };
  m.customProgramCacheKey = () => key() + (isPlain(m) ? '' : '|z' + part); if (!isPlain(m)) m.needsUpdate = true;
}
let dressed = false, now = null;
// visible only while ok(). Being switched off and on again by a pass leaves no mark
const only = (o, ok) => { let off = !o.visible; Object.defineProperty(o, 'visible', { configurable: true, get: () => !off && ok(), set(v) { if (v || ok()) off = !v; } }); return o; };
export const state = () => now;
// 0 asleep, 1 awake: the stone ring in the clearing, eased by itself
export const wake = v => { if (now) now.wakeTo = v; };
export function enter({ scene, built, quality = 'high' }) {
  if (!dressed) { dressed = true; onPaint(dress); } WAKE.value = BREATH.value = 0;
  const flora = built.flora, group = new THREE.Group(); group.name = 'only:bush'; group.userData.dynamic = true; let host = null, renderer = null, wave = false, last = 0, breathed = false, warm = null;
  Object.defineProperty(group, 'visible', { get: () => !!host?.visible, set: noop });
  // light.js asks for everything just before it draws the light map: then things with a form of their own have to throw their shadow too
  const { fill, stale } = flora, cut = [];
  flora.fill = (camera, all) => { if (!camera) for (const g of Object.values(built.hosts)) for (const m of g.children) if (m.isMesh) { cut.push([m, m.visible, m.geometry.drawRange.count]); m.visible = true; m.geometry.drawRange.count = Infinity; } fill(camera, all); };
  flora.stale = () => { stale(); for (const [m, v, n] of cut) { m.visible = v; m.geometry.drawRange.count = n; } cut.length = 0; };
  const update = built.update, was = scene.onBeforeRender; scene.onBeforeRender = (r, s, camera, rt) => { renderer = r; was?.call(scene, r, s, camera, rt); };
  built.update = i => {
    update.call(built, i); if (!now?.ready) return; const t = performance.now(), dt = Math.min(0.1, (t - last) / 1000); last = t;
    const sw = T.twMix.value.z > 0; if (sw !== wave) { wave = sw; for (const [m, plain, c] of now.twins) m.material = sw ? c : plain; }
    now.eye = i.camera.position; if (renderer && !warm) warm = warmUp(renderer, i.camera, now.loose);
    if (WAKE.value !== now.wakeTo) WAKE.value += Math.sign(now.wakeTo - WAKE.value) * Math.min(Math.abs(now.wakeTo - WAKE.value), dt / 2.2);
    // the bridge breathes once for everybody who steps on it, and is a bridge again
    if (!magicOn()) { breathed = false; BREATH.value = 0; } else if (breathed) BREATH.value = Math.min(1, BREATH.value + dt / 3.8); else { const p = U.bPl.value.y > -50 ? U.bPl.value : i.camera.position; if (Math.abs(p.x - BRIDGE.x) < 1 && Math.abs(p.z - BRIDGE.z) < 1.5) breathed = true; }
  };
  now = { group, built, scene, quality, wakeTo: 0, ready: false, twins: [], loose: [], setHost(h) { host = h; } };
}
// Shaders that nobody else builds ahead (js/engine/forge.js leaves out ShaderMaterial): one a frame, then one pixel of each
async function warmUp(renderer, camera, list) {
  const holder = new THREE.Scene(), tiny = new THREE.WebGLRenderTarget(2, 2), frame = () => new Promise(r => requestAnimationFrame(r)); holder.matrixWorldAutoUpdate = false;
  const mine = now; for (const o of list) { const c = new THREE[o.isPoints ? 'Points' : 'Mesh'](o.geometry, o.material); c.frustumCulled = false; await frame(); if (now !== mine) break; holder.children = [c]; await renderer.compileAsync(holder, camera); await frame(); if (now !== mine) break; const was = renderer.getRenderTarget(); renderer.setRenderTarget(tiny); renderer.render(holder, camera); renderer.setRenderTarget(was); } holder.children = []; tiny.dispose();
}
export function leave() { now = null; }
async function dress(scene, turn = async () => {}) {
  const me = now; if (!me || me.scene !== scene) return; const { built, quality, group } = me, land = built.floor, real = built.effects, outside = () => !allMagic();
  const scenery = await buildScenery({ quality, turn, flora: built.flora }); await turn(true);
  const v = valley(), sky = [v, dome(), eyes(quality), buildAir(real, quality, built.atlas), creek(land.getObjectByName('water'))]; group.add(scenery.group, ...sky); for (const s of sky) s.traverse(o => { if (o.material) me.loose.push(o); }); only(v, () => me.eye && (me.eye.x - 27) ** 2 + (me.eye.z + 20) ** 2 < 620); await turn();
  setStill(LAMPS); await turn(); only(real.group, () => !magicOn()); for (const n of ['water', 'sky']) only(land.getObjectByName(n), outside);
  scene.traverse(o => { if (o.isMesh && (o.material === MATS.flora || o.material === MATS.sap)) o.material = o.material === MATS.flora ? scenery.own.flora : scenery.own.sap; });
  land.getObjectByName('ground').children.forEach(o => tell(o.material, 'GROUND')); tell(land.getObjectByName('stone').material, 'STONE'); tell(land.getObjectByName('timber').material, 'BRIDGE'); tell(land.getObjectByName('logs').material, 'BARK');
  for (const { m } of built.flora.sets) tell(m.material, !m.material.map ? 'STONE' : m.material.map === built.atlas ? 'CROWN' : 'BARK');
  for (const h of Object.values(built.hosts)) for (const m of h.children) if (m.isMesh) tell(m.material, 'THING');
  // both sorts of material, so that neither is built in the middle of a switch
  for (const m of scenery.group.children) { const w = waveMaterial(m.material, 2), h = new THREE.Mesh(m.geometry, w); h.visible = false; h.name = 'spare'; group.add(h); me.twins.push([m, m.material, w]); }
  let host = null; scene.traverse(o => { if (!host && o.name === 'only:magic') host = o; }); me.setHost(host || { get visible() { return magicOn(); } }); scene.add(group); me.ready = true;
}
export const air = { fixed: [], drips: [], dome: null, motes: 0, lamps: setLamps };
