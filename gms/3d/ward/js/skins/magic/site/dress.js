// Puts the keep on: the building loses what only exists in reality and gets what only exists here. Brother of ../station/dress.js.
import * as THREE from 'three';
import { onPaint, hook, T, allMagic, waveMaterial } from '../../../twin/look.js';
import { WORLD_GLSL, LANTERN_GLSL } from '../world.js';
import { MATS } from '../form.js';
import { TEX } from '../texture.js';
import { createThin } from '../bush/thin.js';
import { U } from '../../../places/light/shading.js';
import { SKY_GLSL, KDIR } from './world.js';
import { volC, volD, setLamps, warm, FIXED } from './light.js';
import { EXTRAS } from './building.js';
import { Form, forget } from './kit.js';
import { turn } from '../../../engine/turn.js';

export const UNIFORMS = { hVolC: { value: volC }, hVolD: { value: volD }, kSun: U.pSunMap, kSunM: U.pSunM, kSunPx: U.pSunPx };
const PART = { shell: 'SHELL', floorS: 'GROUND', smesh: 'NET', siteart: 'SIGN' }, told = new WeakSet(), noop = () => {};
function tell(m) {
  const part = PART[m.name]; if (!part || told.has(m) || m.isShaderMaterial) return m; told.add(m); const prev = m.onBeforeCompile, key = m.customProgramCacheKey.bind(m);
  m.onBeforeCompile = (s, r) => { prev.call(m, s, r); s.fragmentShader = `#define SIT_${part}\n` + s.fragmentShader; }; m.customProgramCacheKey = () => key() + '|sit' + part; return m;
}
const magicOn = () => T.twMix.value.x > 0.5 || T.twMix.value.y > 0.5;
const onlyReal = o => { let v = o.visible; Object.defineProperty(o, 'visible', { configurable: true, get: () => v && !allMagic(), set(x) { v = x; } }); };
const gone = o => { const g = o.geometry; if (!g?.attributes.position) return; if (!o.material.isShaderMaterial) { g.setAttribute('twGone', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(1), 1)); hook(o.material, 'shell'); } onlyReal(o); };
const domeMat = () => new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false, uniforms: { ...T, twDet: { value: TEX.det } },
  vertexShader: 'varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.0); gl_Position = vec4(p.xy, p.w * 0.99999, p.w); }',
  fragmentShader: `${LANTERN_GLSL} varying vec3 vD; uniform float twTime; uniform vec4 twWave, twMix; uniform sampler2D twDet; float twH(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    ${KDIR} float kDetL(vec2 q) { return textureLod(twDet, q, 0.0).b; } float kDisc(float r, float a) { return smoothstep(a, -a, r); }
    ${WORLD_GLSL.slice(WORLD_GLSL.indexOf('vec3 twStars'), WORLD_GLSL.indexOf('// sky seen'))} ${SKY_GLSL}
    void main() { gl_FragColor = vec4(kSky(normalize(vD)), mix(twMix.y, twMix.x, twMix.z > 0.0 ? smoothstep(3.0, 12.0, twWave.w) : 1.0));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
const dome = () => { const o = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 2), domeMat()); o.frustumCulled = false; o.renderOrder = -5; o.name = 'dome'; Object.defineProperty(o, 'visible', { get: () => magicOn(), set: noop }); return o; };
export const air = { fixed: FIXED, drips: [], dome, lamps: setLamps, motes: 260 };
let dressed = false, now = null, own = null;
const mine = (name, kind) => { const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); m.name = name; return hook(m, kind); };
const swap = o => { if (o.material === MATS.flora) o.material = own.flora; else if (o.material === MATS.sap) o.material = own.sap; return o; };
const grow = async (fn, turn) => { const body = new THREE.Group(), k = new Form({ body }); for (const f of [].concat(fn)) { f(k); await turn(); } k.finish(); return body.children.slice().map(swap); };

export const enter = ({ scene, built, quality }) => {
  if (!dressed) { dressed = true; onPaint(dress); } warm(turn); const me = now = { scene, built, quality, thin: null }, { update } = built;
  built.update = i => { update?.call(built, i); if (now === me && me.thin && magicOn()) me.thin.update(i.camera, i.camera.aspect > 0.85 ? 1.4 : i.third ? 0.8 : 1); };
};
export const leave = () => { now = null; own = null; forget(); };
async function dress(scene, turn = async () => {}) {
  const me = now; if (!me || me.scene !== scene) return; const house = scene.getObjectByName('site'); if (!house) return;
  own ||= { flora: mine('site-flora', 'flora'), sap: mine('site-sap', 'sap') };
  house.getObjectByName('outside').traverse(o => { if (o.isMesh) gone(o); }); house.traverse(o => { if (o.isMesh && (['clear', 'smesh'].includes(o.material.name) || o.material.name === 'solid')) gone(o); }); await turn();
  scene.traverse(o => { if (o.isMesh) for (const m of [].concat(swap(o).material)) hook(tell(m)); });
  const props = scene.getObjectByName('props'), host = g => g.children.find(c => c.name === 'only:magic'), yard = host(props.getObjectByName('f0'));
  for (const [id, fn] of EXTRAS) {
    await turn(); const g = house.getObjectByName(id), list = await grow(fn, turn); if (!g) throw new Error('magic site: no part ' + id); if (now !== me) return; if (!list.length) continue;
    const old = host(g); for (const m of list) { m.material = waveMaterial(m.material, 2); m.name = 'keep-' + id; } if (old) { old.add(...list); continue; }
    const q = new THREE.Group(); q.name = 'only:magic'; q.add(...list); Object.defineProperty(q, 'visible', { get: () => yard.visible, set: noop }); g.add(q);
  }
  const list = []; scene.traverse(o => { if (!o.isMesh || o.parent?.name !== 'only:magic') return; list.push(o); let mask = o.layers.mask; Object.defineProperty(o.layers, 'mask', { configurable: true, get: () => allMagic() ? mask : mask & 1, set(v) { mask = v | (mask & ~1); } }); });
  const thin = createThin(); for (const m of list) { await turn(); await thin.add(m, turn); } me.thin = thin;
}
