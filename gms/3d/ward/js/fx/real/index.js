import * as THREE from 'three';
import { RS, NL } from './glsl.js';
import { loadSheets } from './sheets.js';
import { createParticles } from './particles.js';
import { createIce, createStones, createStems } from './solids.js';
import { createLeaves } from './leaves.js';
import { createGrab, createLenses, createDome, createStreams } from './air.js';
import { createMarks, extend } from './surface.js';
import { rnd } from '../rand.js';
export { look } from './particles.js';
const CAPS = { low: [60, 220, 90], medium: [80, 360, 180], high: [110, 520, 260], ultra: [150, 700, 320] };
export const LIGHT = { fire: [1, 0.36, 0.07], arc: [0.55, 0.68, 1], cold: [0.45, 0.72, 1], warm: [1, 0.50, 0.17] };

export async function createReal(core, quality, amount) {
  Object.entries(await loadSheets()).forEach(([k, t]) => { RS['u' + k[0].toUpperCase() + k.slice(1)].value = t; });
  const [ns, nf, nl] = CAPS[quality] || CAPS.high, grab = createGrab(quality !== 'low');
  const cube = new THREE.WebGLCubeRenderTarget(128, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), tiny = new THREE.WebGLCubeRenderTarget(8, { type: THREE.HalfFloatType }); RS.uEnv.value = cube.texture;
  const smoke = createParticles(ns, 'fx:smoke', 25), fire = createParticles(nf, 'fx:fire', 26, smoke.mesh.material), ice = createIce(72), stones = createStones(44), stems = createStems(14), leaves = createLeaves(nl), lenses = createLenses(10, grab), dome = createDome(2, grab), streams = createStreams(14, grab), marks = createMarks();
  const parts = [ice, stones, stems, leaves, lenses, dome, streams, smoke, fire];
  const lights = Array.from({ length: NL }, () => ({ on: false, c: LIGHT.fire, free(s = 0.3) { this.held = false; this.age = 0; this.life = s; this.peak = 0; } }));
  // a dark place is lit by its own lamps more than by its walls: use whichever is brighter for loose things
  const lamps = (scene, S) => {
    const T = [0, 1, 2, 3].map(() => new THREE.Vector3()), v = new THREE.Vector3(), w = new THREE.Vector3(), put = (i, c, k) => { T[i].x += c.r * k; T[i].y += c.g * k; T[i].z += c.b * k; };
    scene.traverseVisible(l => { if (!l.isLight) return; const k = l.intensity / Math.PI; if (l.isHemisphereLight) { put(0, l.color, k / 2); put(0, l.groundColor, k / 2); put(1, l.color, k / 2); put(1, l.groundColor, -k / 2); } else if (l.isAmbientLight) put(0, l.color, k); else if (l.isDirectionalLight) { v.setFromMatrixPosition(l.matrixWorld).sub(w.setFromMatrixPosition(l.target.matrixWorld)).normalize(); put(0, l.color, k * 0.25); put(1, l.color, k * 0.5 * v.y); put(2, l.color, k * 0.5 * v.z); put(3, l.color, k * 0.5 * v.x); } });
    const lum = q => q.x * 0.21 + q.y * 0.72 + q.z * 0.07; if (lum(T[0]) > lum(S[0])) S.forEach((s, i) => s.copy(T[i]));
  };
  let captured = false, bright = 1; const flat = () => { if (captured) return; const k = 0.07 + 0.75 * bright, S = RS.uSH.value; S[0].set(k * (0.8 + 0.2 * bright), k * (0.85 + 0.15 * bright), k); S[1].setScalar(k * 0.35); S[2].setScalar(0); S[3].setScalar(0); };
  flat();
  const kit = {
    parts, smoke, fire, ice, stones, stems, leaves, lenses, dome, grab, marks, lights, extend,
    get floor() { return core.floor; }, get time() { return core.time; }, get shake() { return core.shake; },
    // smoke and dust go under fire and sparks, whatever order they were made in
    emit(P, n, pos, dir, k, home, delay, speedK) { n *= amount; const i = Math.floor(n) + (rnd() < n % 1 ? 1 : 0); if (i) (P.kind === 2 ? smoke : fire).emit(P, i, pos, dir, k, home, delay, speedK); },
    one(P, pos, dir, k, home, delay) { (P.kind === 2 ? smoke : fire).emit(P, 1, pos, dir, k, home, delay); },
    lens: lenses.get, stream: streams.get, mark: marks.get.bind(marks), jolt: core.jolt,
    // k: brightness at about a metre, 1 = as bright as a white wall in the ward. flick 0..1
    light(kind, x, y, z, r, k, life = 0.4, peak = 0.12, held = false, flick = 0) { let b = lights[0], bs = 1e9; for (const l of lights) { const s = l.on ? (l.held ? 50 : 1) + l.k * (1 - l.age / l.life) : -1; if (s < bs) { bs = s; b = l; } } Object.assign(b, { on: true, c: LIGHT[kind], x, y, z, r, k, life, peak, held, flick, age: 0, seed: rnd() * 90 }); return b; },
    setAmbient(b) { bright = b; flat(); },
    // room: { min, max } of the space, so sprites melt into its walls and reflections line up
    setRoom(b) { b ? (RS.uBox.value.set(b.min.x, b.max.x, b.min.z, b.max.z), RS.uTop.value = b.max.y) : (RS.uBox.value.set(-1e3, 1e3, -1e3, 1e3), RS.uTop.value = 1e3); },
    // Photographs the room once: ice, stones, leaves, smoke and the tool are lit by it. Call again after moving to another place.
    capture(renderer, scene, at) {
      const cam = new THREE.CubeCamera(0.05, 60, cube), hide = [core.group]; scene.traverse(o => { if (o.name === 'tool' || o.userData.dynamic) hide.push(o); }); const vis = hide.map(o => o.visible); hide.forEach(o => { o.visible = false; }); if (at) RS.uEnvC.value.copy(at); cam.position.copy(RS.uEnvC.value); cam.layers.enableAll();
      cam.update(renderer, scene); cam.renderTarget = tiny; cam.update(renderer, scene); hide.forEach((o, i) => { o.visible = vis[i]; });
      const px = new Uint16Array(8 * 8 * 4), S = RS.uSH.value, d = new THREE.Vector3(), h = THREE.DataUtils.fromHalfFloat; let W = 0; S.forEach(v => v.set(0, 0, 0));
      for (let f = 0; f < 6; f++) { renderer.readRenderTargetPixels(tiny, 0, 0, 8, 8, px, f); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const u = (x + 0.5) / 4 - 1, v = (y + 0.5) / 4 - 1; [() => d.set(1, -v, -u), () => d.set(-1, -v, u), () => d.set(u, 1, v), () => d.set(u, -1, -v), () => d.set(u, -v, 1), () => d.set(-u, -v, -1)][f](); const w = 1 / d.lengthSq() ** 1.5, i = (y * 8 + x) * 4; d.normalize(); W += w; const c = [0, 1, 2].map(k => Math.min(6, h(px[i + k])) * w); S[0].x += c[0]; S[0].y += c[1]; S[0].z += c[2]; [d.y, d.z, d.x].forEach((q, k) => { S[k + 1].x += c[0] * q * 2; S[k + 1].y += c[1] * q * 2; S[k + 1].z += c[2] * q * 2; }); } }
      S.forEach(v => v.multiplyScalar(1 / W)); lamps(scene, S); captured = true;
    },
    update(dt, time) {
      grab.begin(); RS.uTime.value = time; RS.uFloor.value = core.floor; ice.update(dt, core.floor); stones.update(dt, core.floor); stems.update(); leaves.update(time); lenses.update(dt); dome.update(dt); streams.update(dt); smoke.update(time); fire.update(time); marks.update(dt);
      let n = 0; for (const l of lights) { if (!l.on) continue; l.age += dt; if (!l.held && l.age >= l.life) { l.on = false; continue; } const a = l.age / l.life, e = l.held ? Math.min(1, l.age * 5) : a < l.peak ? a / l.peak : ((1 - a) / (1 - l.peak)) ** 1.8, t = time + l.seed, w = 1 + l.flick * (0.34 * Math.sin(t * 11.3 + 2 * Math.sin(t * 4.1)) + 0.22 * Math.sin(t * 27.7) + 0.16 * Math.sin(t * 53)), k = 2.0 * l.k * e * w * core.lightScale, j = l.flick * 0.05;
        RS.rLP.value[n].set(l.x + j * Math.sin(t * 17), l.y + j * Math.sin(t * 23), l.z + j * Math.cos(t * 19), l.r); RS.rLC.value[n++].set(l.c[0] * k, l.c[1] * k, l.c[2] * k, 0); } RS.rLN.value = n;
    },
    stats: () => ({ particles: smoke.live + fire.live, solids: ice.live + stones.live + stems.live + dome.live, leaves: leaves.live, streams: streams.live, tris: smoke.tris + fire.tris + ice.live * ice.tris + stones.live * stones.tris + stems.live * stems.tris + leaves.tris + lenses.tris + dome.tris + streams.live * 54 }),
    textureMB: () => +((2560 * 2048 * 4 * 4 / 3 + 2 * 1024 * 1024 * 4 * 4 / 3 + 128 * 128 * 6 * 8 * 4 / 3 + grab.bytes()) / 1048576).toFixed(1),
    clear() { parts.forEach(p => p.clear()); marks.clear(); lights.forEach(l => { l.on = false; }); RS.rLN.value = 0; },
    dispose() { parts.forEach(p => { p.mesh.geometry.dispose(); p.mesh.material.dispose(); }); for (const k of ['uSheet', 'uFrost', 'uCrack']) RS[k].value.dispose(); cube.dispose(); tiny.dispose(); grab.dispose(); },
  };
  return kit;
}
