// Puts the other street on. The street itself is shared: houses, trees, road, trench, scaffold and things, coloured by world.js. Here only what is not shared changes places:
// sky, grass, what exists over there alone (scenery.js), the digger's sleep and the man on the signs. Brother of ../park/dress.js.
import { onPaint, allMagic, waveMaterial, isPlain, T } from '../../../twin/look.js';
import { MATS } from '../form.js';
import { THREE, forget } from './kit.js';
import { man, repaint } from '../../../places/road/art.js';
import { setStill, setLamps } from './glow.js';
import { buildScenery, LAMPS, CAMPS } from './scenery.js';
import { dome, mist, grass } from './sky.js';
import { DIGGER } from '../../../places/road/plan.js';
import { PLACEMENTS } from '../../../places/road/layout.js';
const SIGNS = PLACEMENTS.filter(p => p.type === 'roadsign' && p.variant === 3), fwd = new THREE.Vector3(), told = new WeakSet(), noop = () => {}, magicOn = () => T.twMix.value.x > 0.5 || T.twMix.value.y > 0.5;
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
export function enter({ scene, built, quality = 'high' }) {
  if (!dressed) { dressed = true; onPaint(dress); }
  const flora = built.flora, group = new THREE.Group(); group.name = 'only:road'; group.userData.dynamic = true; let host = null, renderer = null, wave = false, last = 0, warm = null, head = 0, headTo = 0, away = 0, was2 = false;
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
    // the digger sleeps. It breathes; and whenever nobody has looked for a while it lies differently: with its head towards the hero
    const d = built.works.digger, on = magicOn(), c = i.camera, sees = (x, z, k) => { c.getWorldDirection(fwd); const a = x - c.position.x, b = z - c.position.z, l = Math.hypot(a, b) || 1; return (a * fwd.x + b * fwd.z) / l > k; };
    if (on) { if (!sees(DIGGER.x, DIGGER.z, 0.45) && !sees(DIGGER.x, DIGGER.z + 3, 0.45)) headTo = head = Math.max(-0.95, Math.min(0.95, Math.atan2(c.position.x - DIGGER.x, c.position.z - DIGGER.z))); } else { headTo = 0; head += -head * Math.min(1, dt * 2.5); if (Math.abs(head) < 0.002) head = 0; }
    const br = on ? Math.sin(t * 0.00095) : 0; d.top.rotation.set(0.010 * br, head, 0); d.top.scale.set(1, 1 + 0.014 * br, 1); now.eyes.visible = on;
    // the man on the signs: other than before each time all three have been out of sight, at work again in reality
    if (on !== was2) { was2 = on; away = 0; if (!on) repaint(0); } if (on) { away = SIGNS.some(p => Math.hypot(p.x - c.position.x, p.z - c.position.z) < 24 && sees(p.x, p.z, 0.5)) ? 0 : away + dt; if (away > 1.2 && away < 90) { away = 100; repaint(1 + (man.pose + Math.floor(Math.random() * 3)) % 4); } }
  };
  now = { group, built, scene, quality, eyes: new THREE.Group(), ready: false, twins: [], loose: [], camps: CAMPS, setHost(h) { host = h; } };
}
// Shaders that nobody else builds ahead (js/engine/forge.js leaves out ShaderMaterial): one a frame, then one pixel of each
async function warmUp(renderer, camera, list) {
  const holder = new THREE.Scene(), tiny = new THREE.WebGLRenderTarget(2, 2), frame = () => new Promise(r => requestAnimationFrame(r)); holder.matrixWorldAutoUpdate = false;
  const mine = now; for (const o of list) { const c = new THREE.Mesh(o.geometry, o.material); c.frustumCulled = false; await frame(); if (now !== mine) break; holder.children = [c]; await renderer.compileAsync(holder, camera); await frame(); if (now !== mine) break; const was = renderer.getRenderTarget(); renderer.setRenderTarget(tiny); renderer.render(holder, camera); renderer.setRenderTarget(was); } holder.children = []; tiny.dispose();
}
export function leave() { now = null; repaint(0); forget(); }
async function dress(scene, turn = async () => {}) {
  const me = now; if (!me || me.scene !== scene) return; const { built, quality, group } = me, land = built.floor, outside = () => !allMagic(), works = built.group.getObjectByName('works'), street = built.group.getObjectByName('street');
  const scenery = me.scenery = await buildScenery({ quality, turn }); await turn(true);
  const blades = built.flora.grass, own = [dome(), mist(), ...(blades ? [grass(blades)] : [])]; group.add(scenery.group, ...own); me.loose.push(...own); await turn();
  setStill(LAMPS); await turn(); only(land.getObjectByName('sky'), outside); if (blades) only(blades, outside);
  scene.traverse(o => { if (o.isMesh && (o.material === MATS.flora || o.material === MATS.sap)) o.material = o.material === MATS.flora ? scenery.own.flora : scenery.own.sap; });
  land.getObjectByName('ground').children.forEach(o => tell(o.material, 'GROUND')); for (const { m } of built.flora.sets) tell(m.material, m.material.map === built.atlas ? 'CROWN' : 'BARK');
  for (const r of [works, street]) r.traverse(o => { if (o.isMesh) tell(o.material, o.name === 'shrubs' ? 'CROWN' : 'THING'); });
  for (const h of Object.values(built.hosts)) for (const m of h.children) if (m.isMesh) tell(m.material, 'THING');
  me.eyes.add(...scenery.eyes); me.eyes.visible = false; built.works.digger.top.add(me.eyes); me.loose.push();
  // both sorts of material, so that neither is built in the middle of a switch
  for (const m of scenery.group.children) { const w = waveMaterial(m.material, 2), h = new THREE.Mesh(m.geometry, w); h.visible = false; h.name = 'spare'; group.add(h); me.twins.push([m, m.material, w]); }
  let host = null; scene.traverse(o => { if (!host && o.name === 'only:magic') host = o; }); me.setHost(host || { get visible() { return magicOn(); } }); scene.add(group); me.ready = true;
}
export const air = { fixed: [], drips: [], dome: null, motes: 0, lamps: setLamps };
