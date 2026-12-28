// Light for a place. Same interface as the ward's setupLighting: finalize(), update(dt), setPlayer(), adopt(), applySettings(), setView(), plus
// moved(entity) after something was knocked over or put right. Everything it needs to know comes from place.light and the built place.
import * as THREE from 'three';
import { fitOrtho, shadowMatrix, depthTarget } from '../../room/bake.js';
import { backdropTexture } from '../../room/textures.js';
import { bake, boxRadiance, renderDepth, createFloorPatch } from './bake.js';
import { U, patch } from './shading.js';

export const LAYER = { day: 23, night: 24, yard: 25, walls: 26, shell: 27, player: 28, sky: 29 };
const Q = {
  low:    { room: 64,  open: 96,  depth: 256, openDepth: 512,  floorPx: 36, wallPx: 512,  voxel: 0.2,  env: 64,  sun: 1536, set: { shadows: 'low', reflections: false, ao: true } },
  medium: { room: 160, open: 128, depth: 384, openDepth: 768,  floorPx: 48, wallPx: 1024, voxel: 0.16, env: 128, sun: 2048, set: { shadows: 'low', reflections: true, ao: true } },
  high:   { room: 256, open: 192, depth: 512, openDepth: 1024, floorPx: 64, wallPx: 1024, voxel: 0.14, env: 128, sun: 3072, set: { shadows: 'high', reflections: true, ao: true } },
  ultra:  { room: 448, open: 320, depth: 768, openDepth: 1024, floorPx: 80, wallPx: 1024, voxel: 0.12, env: 256, sun: 4096, set: { shadows: 'high', reflections: true, ao: true } },
};
const mats = m => Array.isArray(m) ? m : [m];

const EMPTY = Object.entries(U).filter(([, u]) => u.value === null || u.value?.isTexture).map(([k, u]) => [k, u.value]);
export function setupPlaceLighting({ renderer, scene, place, built, quality = 'high' }) {
  const opt = Q[quality] || Q.high, set = { ...opt.set }, L = place.light, B = place.bounds, keyDir = new THREE.Vector3(...place.sun.dir).normalize();
  const min = new THREE.Vector3(-B.w / 2 - 0.4, 0, -B.d / 2 - 0.4), size = new THREE.Vector3(B.w + 0.8, L.height, B.d + 0.8), all = [LAYER.day, LAYER.night, LAYER.yard, LAYER.walls, LAYER.shell];
  U.pMin.value.copy(min); U.pSize.value.copy(size); U.pSunDir.value.copy(keyDir); U.pSunCol.value.setRGB(...place.sun.color); U.pIn.value.set(...L.indoor); U.pBoxA.value.set(...L.probe.box.slice(0, 3)); U.pBoxB.value.set(...L.probe.box.slice(3)); U.pEnvC.value.set(...L.probe.at);
  const back = backdropTexture(); scene.background = new THREE.Color('#1b2a2e');
  let player = null, plRT = null, plCam = null, baked = null, zones = null, sunRT = null, floorPatch = null, sunCam = new THREE.OrthographicCamera(), sunLo = new THREE.Vector3(min.x, 0, min.z), sunHi = new THREE.Vector3(-min.x, L.top || 4.4, -min.z), stale = 0, envs = [];
  const emptyPlayerMap = U.pPlMap.value;
  const plMat = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide }), a = new THREE.Vector3(), b = new THREE.Vector3(), wp = new THREE.Vector3(), far = new THREE.Vector3(1e3, 1e3, 1e3), near = new THREE.Vector3(-1e3, -1e3, -1e3);

  function applySettings(s = {}) {
    for (const k of ['shadows', 'reflections', 'ao']) if (s[k] !== undefined) set[k] = s[k];
    U.pSet.value.set(set.ao ? 1 : 0, set.reflections ? 1 : 0, { off: 0, low: 1, high: 2 }[set.shadows] ?? 2, U.pSet.value.w);
  }
  applySettings();
  const adopt = (root, o = {}) => { root.traverse(m => { if (m.isMesh) for (const x of mats(m.material)) patch(x, o); }); return root; };
  function setPlayer(obj) { player = obj; obj.userData.dynamic = true; adopt(obj, { player: true }); obj.traverse(m => { if (m.isMesh) m.layers.enable(LAYER.player); }); }

  // Which light each room gets: its windows and lamps, the sun patches they let in, and whatever comes through open doors from next door
  function roomLight() {
    const out = {}, rooms = Object.entries(place.rooms).filter(([, r]) => !r.open);
    const face = (room, w) => w.axis === 'z' ? (w.n.includes(room) ? 's' : 'n') : w.n.includes(room) ? 'e' : 'w';
    let mean = {};
    for (const pass of [0, 1]) for (const [id, r] of rooms) {
      const box = [r.box[0], 0, r.box[1], r.box[2], B.h, r.box[3]], em = (L.lamps?.[id] || []).slice(), holes = [];
      for (const o of place.openings) {
        const w = place.walls.find(v => v.id === o.wall), k = w.axis === 'z' ? 0 : 1; if (![...w.n, ...w.p].includes(id) || o.at < r.box[k] || o.at > r.box[k + 2]) continue;
        const q = { face: face(id, w), a0: o.at - o.w / 2, a1: o.at + o.w / 2, b0: o.y0, b1: o.y1 }, other = (w.n.includes(id) ? w.p : w.n).find(n => n !== id && (place.rooms[n].box[k] < o.at && place.rooms[n].box[k + 2] > o.at));
        if (o.shut) continue;
        if (other && !place.rooms[other].open) em.push({ ...q, L: mean[other] || [0.2, 0.2, 0.2] }); else { em.push({ ...q, L: L.window }); holes.push(q); }
      }
      if (out[id]) out[id].texture.dispose(); out[id] = boxRadiance({ box, albedo: L.albedo[id], emitters: em, sun: { dir: keyDir.toArray(), color: place.sun.color, holes } }); mean[id] = out[id].mean; void pass;
    }
    return out;
  }
  function renderSun() {
    const rt = renderer.getRenderTarget(), vis = []; scene.traverse(o => { if (!o.visible && o.isGroup) { vis.push(o); o.visible = true; } });
    fitOrtho(sunCam, keyDir, sunLo, sunHi); renderer.setRenderTarget(sunRT); renderer.clear(); renderDepth(renderer, scene, sunCam, all, near, far); renderer.setRenderTarget(rt); vis.forEach(o => { o.visible = false; });
  }

  function include(o, host = null, dyn = false) {
    dyn = dyn || o.userData.dynamic || o.isSkinnedMesh; host = o.userData.lightHost || host;
    if (o.isMesh && !dyn) { const ms = mats(o.material); for (const m of ms) patch(m); if (host && ms.every(m => !m.transparent && !m.userData.noOcclude)) o.layers.enable(LAYER[ms.every(m => m.userData.shell) ? 'shell' : host]); if (ms.every(m => m.userData.sky)) o.layers.enable(LAYER.sky); }
    for (const c of o.children) include(c, host, dyn);
  }

  // May be called again (a story changed the whole place): everything is baked afresh. compile: called once every material has its light
  async function finalize({ compile = null, turn = null } = {}) {
    if (baked) { for (const t of [baked.floor, baked.wall, baked.volA, baked.volB, sunRT, ...envs]) t?.dispose?.(); floorPatch?.dispose?.(); stale = 0; }
    const t0 = performance.now(), hidden = []; scene.updateMatrixWorld(true); scene.traverse(o => { if (o.isGroup && !o.visible && !o.name.startsWith('only:')) { hidden.push(o); o.visible = true; } });
    include(scene); await compile?.();
    zones?.forEach(z => z.radiance?.dispose()); const rad = roomLight();
    zones = Object.entries(place.rooms).map(([id, r]) => r.open
      ? { id, open: true, box: [r.box[0], 0, r.box[1], r.box[2], L.height, r.box[3]], cell: r.cell, layers: [LAYER.yard, LAYER.shell], radiance: null, bounce: L.bounce[id], N: opt.open, depth: opt.openDepth, lo: [r.cell[0], 0.03, r.box[1] - 0.5], hi: [r.cell[2], L.top || 4.4, r.cell[3]] }
      : { id, box: [r.box[0], 0, r.box[1], r.box[2], B.h, r.box[3]], cell: r.cell, layers: [LAYER[r.host], LAYER.walls], radiance: rad[id].texture, bounce: rad[id].mean.map(v => v * 0.2), N: opt.room, depth: opt.depth, lo: [r.box[0] + 0.014, 0.014, r.box[1] + 0.014], hi: [r.box[2] - 0.014, B.h - 0.1, r.box[3] - 0.014] });
    baked = await bake({ renderer, scene, zones, turn: turn || undefined, walls: built.lightWalls(opt.wallPx), min, size, opt, sky: { ...L.sky, sunDir: place.sun.dir } });
    U.pFloorLM.value = baked.floor.texture; U.pWallLM.value = baked.wall.texture; U.pVolA.value = baked.volA.texture; U.pVolB.value = baked.volB.texture;
    sunRT = new THREE.WebGLRenderTarget(opt.sun, opt.sun, { format: THREE.RedFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false }); sunRT.depthTexture = new THREE.DepthTexture(opt.sun, opt.sun, THREE.UnsignedShortType);
    renderSun(); shadowMatrix(sunCam, U.pSunM.value); U.pSunM.value.elements[14] -= 0.03 / (sunCam.far - sunCam.near); U.pSunMap.value = sunRT.depthTexture; U.pSunPx.value = 1 / opt.sun;

    const bg = scene.background, pm = new THREE.PMREMGenerator(renderer), probe = (at, layers, color) => {
      const cube = new THREE.WebGLCubeRenderTarget(opt.env, { type: THREE.HalfFloatType, generateMipmaps: false }), cc = new THREE.CubeCamera(0.05, 200, cube); cc.position.set(...at); cc.layers.set(layers[0]); layers.slice(1).forEach(l => cc.layers.enable(l)); cc.children.forEach(c => { c.layers.mask = cc.layers.mask; });
      scene.environment = null; scene.background = color; cc.update(renderer, scene); const e = pm.fromCubemap(cube.texture); cube.dispose(); return e;
    };
    const out = probe(L.outside, [LAYER.sky], new THREE.Color().setRGB(...L.sky.ground)); U.pEnvOut.value = out.texture; const inn = probe(L.probe.at, [LAYER.shell, LAYER.sky], new THREE.Color().setRGB(...L.sky.ground)); pm.dispose();
    envs = [inn, out]; scene.environment = inn.texture; scene.background = bg;
    hidden.forEach(o => { o.visible = false; });
    floorPatch = createFloorPatch({ renderer, scene, baked, min, size, sky: L.sky });
    api.info = { bakeMs: Math.round(performance.now() - t0), dims: baked.dims, textureMB: +((baked.bytes + opt.sun * opt.sun * 3 + (inn.width * inn.height + out.width * out.height) * 8) / 1048576).toFixed(1) };
  }

  // Something changed place. The sun shadow is redrawn at once; the soft light on the floor follows over the next frames.
  function moved(e) {
    if (!baked) return; stale = 1;
    for (const p of [e, e.home]) { const id = place.roomAt(p.x, p.z), z = zones.find(q => q.id === id); if (z) floorPatch.add(z, p.x, p.z, L.patch?.[e.kind] || 1.7); }
  }
  function update(dt, camera, calm = true) {
    U.pTime.value = (U.pTime.value + dt) % 1000;
    if (stale && calm) { stale = 0; renderSun(); } else if (calm && floorPatch?.busy) floorPatch.step(1);
    if (!player || !player.visible || !baked) { U.pPl.value.w = 0; return; }
    player.getWorldPosition(wp); U.pPl.value.set(wp.x, wp.y, wp.z, 1); if (set.shadows === 'off') return;
    plRT ||= depthTarget(512); plCam ||= new THREE.OrthographicCamera(); a.set(wp.x - 0.8, 0, wp.z - 0.8); b.set(wp.x + 0.8, 2.0, wp.z + 0.8); fitOrtho(plCam, keyDir, a, b);
    const rt = renderer.getRenderTarget(), s = [scene.overrideMaterial, scene.background, scene.environment]; plCam.layers.set(LAYER.player); scene.overrideMaterial = plMat; scene.background = scene.environment = null;
    renderer.setRenderTarget(plRT); renderer.clear(); renderer.render(scene, plCam); renderer.setRenderTarget(rt); [scene.overrideMaterial, scene.background, scene.environment] = s;
    shadowMatrix(plCam, U.pPlM.value); U.pPlMap.value = plRT.depthTexture;
  }
  const first = scene.background;
  // the uniforms outlive the place: left pointing at its maps, the next one would upload them again
  const dispose = () => { back.dispose?.(); for (const [k, v] of EMPTY) U[k].value = v; scene.onBeforeRender = () => {}; };
  const api = { dispose, backdrop: back, caster: plMat, include: root => include(root), finalize, update, moved, applySettings, adopt, setPlayer, supports: ['shadows', 'reflections', 'ao'], settings: set, info: {}, get busy() { return !!stale || !!floorPatch?.busy; },
    // Stage.back calls finishLight before drawing. Keep the baked maps and shaders.
    sleepShadows() {
      sunRT?.dispose(); stale = 1;
      plRT?.dispose(); U.pPlMap.value = emptyPlayerMap; U.pPl.value.w = 0;
      floorPatch?.sleep();
    },
    finishLight() { if (stale) { stale = 0; renderSun(); } while (floorPatch?.busy) floorPatch.step(4); },
    setView(v) { U.pSet.value.w = v === 'third' ? 1 : 0; scene.background = v === 'third' ? back : first; } };
  return api;
}
