// Puts the magical home on. `skin` is what js/places/index.js calls a place's skin: the world shader, the forms, the lamps and sky, and enter().
// When the scene is painted, the building loses what only exists in reality and gets what only exists here.
import * as THREE from 'three';
import { onPaint, hook, T, allMagic, waveMaterial } from '../../../twin/look.js';
import { WORLD_GLSL, LANTERN_GLSL } from '../world.js';
import { Form, MATS } from '../form.js';
import { TEX } from '../texture.js';
import { SKY_GLSL, TRAIL } from './world.js';
import { volC, volD, setHomeLamps } from './light.js';
import { trail, trailStep, tread, meadow, thinner } from './grass.js';
import { SHELL_EXTRAS } from './building.js';
import { LIGHT, setMobLight } from '../../../mobs/material.js';
import { U } from '../../../places/light/shading.js';

export const UNIFORMS = { hVolC: { value: volC }, hVolD: { value: volD }, hTrail: { value: trail } };
const PART = { shell: 'SHELL', indoor: 'INDOOR', ground: 'GROUND', rug: 'RUG', sky: 'SKY', clear: 'CLEAR', meadow: 'GRASS' }, told = new WeakSet();
// tells the shader which part of the building a material is; must happen before it is hooked
function tell(m) {
  const part = PART[m.name]; if (!part || told.has(m)) return m; told.add(m); const prev = m.onBeforeCompile, key = m.customProgramCacheKey.bind(m);
  m.onBeforeCompile = (s, r) => {
    prev.call(m, s, r); s.fragmentShader = `#define HOME_${part}\n` + s.fragmentShader;
    if (part === 'GRASS') { s.uniforms.hTrail = UNIFORMS.hTrail; s.vertexShader = 'uniform sampler2D hTrail;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      { vec4 tr = texture2D(hTrail, (position.xz - vec2(${TRAIL.x.toFixed(2)}, ${TRAIL.z.toFixed(2)})) / vec2(${TRAIL.w.toFixed(2)}, ${TRAIL.d.toFixed(2)})); float b = tr.b * uv.x; transformed.xz += (tr.rg * 2.0 - 1.0) * b * 0.15; transformed.y *= 1.0 - 0.74 * tr.b; }`); }
  };
  m.customProgramCacheKey = () => key() + '|home' + part; return m;
}
// cloth of mode 10 (uv1.x) hangs still in the middle of the view and writhes at its edges
const haunt = m => { const prev = m.onBeforeCompile, key = m.customProgramCacheKey.bind(m), call = 'twFlora(vTw, normalize(mat3(modelMatrix) * normal), uv, uv1);'; m.onBeforeCompile = (s, r) => { prev.call(m, s, r); s.vertexShader = s.vertexShader.replace(call, `{ vec2 k_ = uv, m_ = uv1; if (m_.x >= 10.0) { m_ = vec2(0.0); k_.x *= 0.35 + 3.4 * smoothstep(0.955, 0.82, dot(normalize(vTw - cameraPosition), -vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]))); } twFlora(vTw, normalize(mat3(modelMatrix) * normal), k_, m_); }`); }; m.customProgramCacheKey = () => key() + '|haunt'; return m; };
let own = null, meadowMat = null;                                                        // made on the first visit, once the home's look is the one in force
const mine = (name, kind, extra) => { const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); m.name = name; Object.assign(m.userData, extra); return hook(tell(m), kind); };
const onlyReal = mesh => { let v = mesh.visible; Object.defineProperty(mesh, 'visible', { configurable: true, get: () => v && !allMagic(), set(x) { v = x; } }); return () => v; };
const gone = mesh => { mesh.geometry.setAttribute('twGone', new THREE.BufferAttribute(new Float32Array(mesh.geometry.attributes.position.count).fill(1), 1)); return onlyReal(mesh); };
// magical things throw shadows only while their world is on; in reality the light must not know about them
const moonShadow = mesh => { let mask = mesh.layers.mask; Object.defineProperty(mesh.layers, 'mask', { configurable: true, get: () => allMagic() ? mask : mask & 1, set(v) { mask = v | (mask & ~1); } }); };

let sky = null;                                                                          // the real dome, which the shader repaints; the one below stands in where that is not drawn
const domeMat = () => new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false, uniforms: { ...T, twDet: { value: TEX.det } },
  vertexShader: 'varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.0); gl_Position = vec4(p.xy, p.w * 0.99999, p.w); }',
  fragmentShader: `${LANTERN_GLSL} varying vec3 vD; uniform float twTime; uniform vec4 twWave, twMix; uniform sampler2D twDet; float twH(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    float hDet(vec2 q) { return texture2D(twDet, q).b; } float hDisc(float r, float a) { return smoothstep(a, -a, r); }
    ${WORLD_GLSL.slice(WORLD_GLSL.indexOf('vec3 twStars'), WORLD_GLSL.indexOf('// sky seen'))} ${SKY_GLSL}
    void main() { gl_FragColor = vec4(hSky(normalize(vD)), mix(twMix.y, twMix.x, twMix.z > 0.0 ? smoothstep(3.0, 12.0, twWave.w) : 1.0));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });

const dome = () => { const o = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 2), domeMat()); o.frustumCulled = false; o.renderOrder = -5; o.name = 'dome'; Object.defineProperty(o, 'visible', { get: () => !sky?.visible, set() {} }); return o; };
export const lampsMoved = list => setHomeLamps(new Map(list.map((l, i) => [i, l])));
export const air = fixed => ({ fixed, drips: [], dome, lamps: lampsMoved, motes: 260 });

let feet = null;                                                                         // others who leave a trail: () => [{ x, z, r }]
export const setFeet = f => { feet = f; };
const swap = o => { if (o.material === MATS.flora) o.material = own.flora; else if (o.material === MATS.sap) o.material = own.sap; return o; };
const grow = (fn, m) => { const body = new THREE.Group(), k = new Form({ body }); if (m) k.m.copy(m); fn(k); k.finish(); return body.children.slice().map(swap); };

// From another room, or from above, nobody sees anything smaller than three centimetres, and from further off five: other lists of triangles leave those out.
// From outside, rooms the hero is not in and that are 4 m off count as further off, and so does the yard from high up (HIGH metres), where its lawn is thinned too.
// Parts that wait folded up to nothing until something breaks stay in both.
// what is one mesh in parts (js/twin/batch.js) is judged as a whole
const thinned = [], shares = new WeakMap(), edge = (P, ix, i) => { let e = 0; for (let j = 0; j < 3; j++) { const a = ix[i + j] * 3, b = ix[i + (j + 1) % 3] * 3; e = Math.max(e, (P[a] - P[b]) ** 2 + (P[a + 1] - P[b + 1]) ** 2 + (P[a + 2] - P[b + 2]) ** 2); } return e; };
function shareOf(m) {
  const at = m.geometry.attributes.position; let s = shares.get(at); if (s) return s; s = { all: 0, far: 0, away: 0, dim: 0 }; shares.set(at, s);
  for (const o of m.parent.children) if (o.isMesh && o.geometry.attributes.position === at && o.geometry.index) { const ix = o.geometry.index.array; s.all += ix.length; for (let i = 0; i < ix.length; i += 3) { const e = edge(at.array, ix, i); for (const [n, k] of LISTS) if (e < 1e-6 || e > k) s[n] += 3; } } return s;
}
const LISTS = [['far', 9e-4], ['away', 25e-4], ['dim', 72e-4]];
function thin(m, rooms) {
  const g = m.geometry, P = g.attributes.position.array, full = g.index, share = full && shareOf(m); if (!full || share.all < 1500) return; const ix = full.array, far = [], away = [], dim = [], inner = !rooms.includes('yard') && m.parent.parent?.parent?.name === 'props';      // dim: what stands in a room, seen through its windows from 7 m off
  for (let i = 0; i < ix.length; i += 3) { const e = edge(P, ix, i); for (const [l, k] of [[far, 9e-4], [away, 25e-4], [dim, inner ? 72e-4 : 9]]) if (e < 1e-6 || e > k) l.push(ix[i], ix[i + 1], ix[i + 2]); }
  const list = (l, n) => share[n] < share.all * 0.93 ? new THREE.BufferAttribute(new ix.constructor(l), 1) : full; thinned.push({ g, full, far: list(far, 'far'), away: list(away, 'away'), dim: inner ? list(dim, 'dim') : null, rooms, box: (g.computeBoundingBox(), g.boundingBox.clone()) }); g.userData.lists = [full, thinned.at(-1).far, thinned.at(-1).away, ...(inner ? [thinned.at(-1).dim] : [])];
}
const FRONT = new Set(['yard', 'living', 'kitchen']);
const HIGH = 9, distant = t => { const c = sight.camera?.position; return !!c && (c.y > HIGH || !t.rooms.includes(sight.here) && t.box.distanceToPoint(c) > 4); };
const nearOnly = () => { for (const t of thinned) { const want = t.dim && sight?.here === 'yard' && sight.camera && t.box.distanceToPoint(sight.camera.position) > 7 ? t.dim : !sight || !sight.third && t.rooms.includes(sight.here) ? t.full : sight.third ? distant(t) ? t.away : t.far : FRONT.has(sight.here) === FRONT.has(t.rooms[0]) && (sight.here === 'yard') === (t.rooms[0] === 'yard') ? t.far : t.away; if (t.g.index !== want) t.g.setIndex(want); } };

let dressed = false, sight = null;                                                        // what the place says can be seen: { here, seen, third }
let level = null, blades = null;
export const enter = ({ built, quality }) => { level = quality || null; if (!dressed) { dressed = true; onPaint(dress); } sight = blades = null; thinned.length = 0; const { update } = built; built.update = i => { sight = i; update?.call(built, i); nearOnly(); if (blades) thinner(blades, i.third ? i.camera.position.y : 0); }; };
async function dress(scene, turn) {
  const house = scene.getObjectByName('house'); if (!house) return;
  own ||= { flora: haunt(mine('home-flora', 'flora')), sap: mine('home-sap', 'sap') }; meadowMat ||= mine('meadow', 'flora', { noOcclude: true }); sky = house.getObjectByName('sky');
  const far = sky.getObjectByName('far'), turf = house.getObjectByName('grass'); gone(far); const turfOn = gone(turf); far.renderOrder = 1; sky.children[0].renderOrder = 50;   // the sky last, so that only what is really seen of it is worked out
  hook(far.material, 'shell'); hook(turf.material, 'shell'); await turn();
  scene.traverse(o => { if (o.isMesh) for (const m of [].concat(swap(o).material)) hook(tell(m)); });
  const props = scene.getObjectByName('props'), host = g => g.children.find(c => c.name === 'only:magic'), yard = host(props.getObjectByName('yard')), quality = level || (turf.geometry.index.count / 3 < 12000 ? 'low' : turf.geometry.index.count / 3 < 22000 ? 'medium' : turf.geometry.index.count / 3 < 36000 ? 'high' : 'ultra');
  // parts of the building without things on them have no group of their own in the twin: they follow the yard's and cut themselves off at the ring
  const follow = (parent, list) => { for (const m of list) m.material = waveMaterial(m.material, 2); const old = host(parent); if (old) { old.add(...list); return; } const g = new THREE.Group(); g.name = 'only:magic'; g.userData.follows = true; g.add(...list); Object.defineProperty(g, 'visible', { get: () => yard.visible, set() {} }); parent.add(g); };
  for (const [id, fn, from, outside] of SHELL_EXTRAS) {
    await turn();
    const g = id === 'yard' ? null : house.children.find(c => c.name === id), list = grow(k => fn(k, quality)); if (!list.length) continue;
    for (const m of list) { let on = true; Object.defineProperty(m, 'visible', { get: () => on && (!sight || (!outside || sight.here === 'yard' || sight.third) && from.some(r => sight.seen.has(r))), set(v) { on = v; } }); }
    if (id === 'yard') yard.add(...list); else if (host(g) && !host(g).userData.follows) host(g).add(...list); else follow(g, list);
  }
  await turn(true); const lawn = new THREE.Mesh(blades = meadow(quality), meadowMat); lawn.name = 'meadow'; Object.defineProperty(lawn, 'visible', { get: turfOn, set() {} }); yard.add(lawn);
  scene.traverse(o => { if (o.isMesh && o !== lawn && o.parent?.name === 'only:magic') moonShadow(o); });
  for (const [n, rooms] of [['day', ['living', 'kitchen']], ['night', ['bedroom', 'hall']], ['yard', ['yard']]]) for (const m of host(props.getObjectByName(n)).children) if (m.isMesh && m !== lawn) { await turn(); thin(m, rooms); }
  for (const [id, , rooms] of SHELL_EXTRAS) if (id !== 'yard') { const g = host(house.children.find(c => c.name === id)); for (const m of g?.children || []) if (m.isMesh && !thinned.some(t => t.g === m.geometry)) { await turn(); thin(m, rooms.filter(r => r !== 'yard' || id !== 's')); } }
  // a heartbeat of its own: one triangle nobody sees, drawn first
  const beat = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(9), 3)), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); beat.frustumCulled = false; beat.renderOrder = -100; beat.name = 'beat'; let last = 0; scene.add(beat);
  beat.onBeforeRender = (r, s, cam) => {
    const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (T.twMix.value.x + T.twMix.value.y < 0.5) return;
    if (!LIGHT.mbNight.value) setMobLight('keeper');                                       // creatures made later ask for the common light first; other places set their own again
    const p = U.pPl.value.w ? U.pPl.value : cam.position; tread(p.x, p.z); feet?.().forEach(f => tread(f.x, f.z, f.r, 0.55)); trailStep(dt);
  };
}
