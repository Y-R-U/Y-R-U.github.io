// Puts the magical station on: the building loses what only exists in reality and gets what only exists here.
import * as THREE from 'three';
import { onPaint, hook, T, allMagic, waveMaterial } from '../../../twin/look.js';
import { WORLD_GLSL, LANTERN_GLSL } from '../world.js';
import { Form, MATS } from '../form.js';
import { TEX } from '../texture.js';
import { createThin } from '../bush/thin.js';
import { SKY_GLSL } from './world.js';
import { volC, volD, setLamps, FIXED } from './light.js';
import { EXTRAS } from './building.js';
import { mat } from '../../../places/kit.js';

export const UNIFORMS = { hVolC: { value: volC }, hVolD: { value: volD } };
const PART = { shell: 'SHELL', indoorS: 'INDOOR', tarmac: 'GROUND', clear: 'CLEAR', glow: 'NONE', prints: 'PRINT' }, told = new WeakSet(), noop = () => {};
function tell(m) {
  const part = PART[m.name]; if (!part || told.has(m) || m.isShaderMaterial) return m; told.add(m); const prev = m.onBeforeCompile, key = m.customProgramCacheKey.bind(m);
  m.onBeforeCompile = (s, r) => { prev.call(m, s, r); s.fragmentShader = `#define STN_${part}\n` + s.fragmentShader; }; m.customProgramCacheKey = () => key() + '|stn' + part; return m;
}
const magicOn = () => T.twMix.value.x > 0.5 || T.twMix.value.y > 0.5;
const onlyReal = o => { let v = o.visible; Object.defineProperty(o, 'visible', { configurable: true, get: () => v && !allMagic(), set(x) { v = x; } }); };
const gone = o => { const g = o.geometry; if (!g?.attributes.position) return; if (!o.material.isShaderMaterial) { g.setAttribute('twGone', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(1), 1)); hook(o.material, 'shell'); } onlyReal(o); };
const domeMat = () => new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false, uniforms: { ...T, twDet: { value: TEX.det } },
  vertexShader: 'varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.0); gl_Position = vec4(p.xy, p.w * 0.99999, p.w); }',
  fragmentShader: `${LANTERN_GLSL} varying vec3 vD; uniform float twTime; uniform vec4 twWave, twMix; uniform sampler2D twDet; float twH(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    float hDet(vec2 q) { return texture2D(twDet, q).b; } float hDisc(float r, float a) { return smoothstep(a, -a, r); }
    ${WORLD_GLSL.slice(WORLD_GLSL.indexOf('vec3 twStars'), WORLD_GLSL.indexOf('// sky seen'))} ${SKY_GLSL}
    void main() { gl_FragColor = vec4(hSky(normalize(vD)), mix(twMix.y, twMix.x, twMix.z > 0.0 ? smoothstep(3.0, 12.0, twWave.w) : 1.0));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
let sight = null, dressed = false, now = null;
const dome = () => { const o = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 2), domeMat()); o.frustumCulled = false; o.renderOrder = -5; o.name = 'dome'; Object.defineProperty(o, 'visible', { get: () => magicOn(), set: noop }); return o; };
export const air = { fixed: FIXED, drips: [], dome, lamps: setLamps, motes: 240 };
let own = null;
const mine = (name, kind) => { const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); m.name = name; return hook(m, kind); };
const swap = o => { if (o.material === MATS.flora) o.material = own.flora; else if (o.material === MATS.sap) o.material = own.sap; return o; };
const grow = fn => { const body = new THREE.Group(), k = new Form({ body }); fn(k); k.finish(); return body.children.slice().map(swap); };

// the soft spots of light in reality are off while the ring runs: the twin adds its cut to every material, and this one is not of the kind that knows what it means
function spots() { const g = mat('glow'); if (!g.fragmentShader.includes('twIs')) { g.fragmentShader = 'float twEdge() { return 0.0; } float twIs(float x) { return 1.0; }\n' + g.fragmentShader; g.needsUpdate = true; } }
export const enter = ({ scene, built, quality }) => { spots();
  if (!dressed) { dressed = true; onPaint(dress); } sight = null; const me = now = { scene, built, quality, thin: null }, { update } = built;
  built.update = i => { sight = i; update?.call(built, i); if (now === me && me.thin && magicOn()) me.thin.update(i.camera, i.camera.aspect > 0.85 ? 1.4 : i.third ? 0.8 : 1); };
};
export const leave = () => { now = null; sight = null; };
async function dress(scene, turn = async () => {}) {
  const me = now; if (!me || me.scene !== scene) return; const house = scene.getObjectByName('station'); if (!house) return;
  own ||= { flora: mine('station-flora', 'flora'), sap: mine('station-sap', 'sap') };
  house.getObjectByName('sky').traverse(o => { if (o.isMesh || o.isLineSegments) gone(o); });
  house.traverse(o => { if (o.isMesh && ['wet', 'glow', 'mat2', 'prints'].includes(o.material.name)) gone(o); }); await turn();
  scene.traverse(o => { if (o.isMesh) for (const m of [].concat(swap(o).material)) hook(tell(m)); });
  const props = scene.getObjectByName('props'), host = g => g.children.find(c => c.name === 'only:magic'), yard = host(props.getObjectByName('yard'));
  const follow = (parent, list) => { for (const m of list) m.material = waveMaterial(m.material, 2); const old = host(parent); if (old) { old.add(...list); return; } const g = new THREE.Group(); g.name = 'only:magic'; g.userData.follows = true; g.add(...list); Object.defineProperty(g, 'visible', { get: () => yard.visible, set: noop }); parent.add(g); };
  for (const [id, fn, from] of EXTRAS) {
    await turn(); const g = house.children.find(c => c.name === id), list = grow(fn); if (!list.length) continue; if (!g) throw new Error('magic station: no part ' + id);
    for (const m of list) { let on = true; Object.defineProperty(m, 'visible', { get: () => on && (!sight || from.some(r => sight.seen.has(r))), set(v) { on = v; } }); }
    if (host(g) && !host(g).userData.follows) host(g).add(...list); else follow(g, list);
  }
  const list = []; scene.traverse(o => { if (!o.isMesh || o.parent?.name !== 'only:magic') return; list.push(o); let mask = o.layers.mask; Object.defineProperty(o.layers, 'mask', { configurable: true, get: () => allMagic() ? mask : mask & 1, set(v) { mask = v | (mask & ~1); } }); });
  const thin = createThin(); for (const m of list) { await turn(); await thin.add(m, turn); } me.thin = thin;
}
