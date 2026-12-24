import * as THREE from 'three';
import { buildAtlas } from './atlas.js';
import { SHARED } from './glsl.js';
import { PAL_NAMES } from './palette.js';
import { createSprites } from './sprites.js';
import { createRibbons } from './ribbons.js';
import { createSolids, createVines, createBubbles } from './solids.js';
import { crystalGeo, rockGeo, blobGeo, vineGeo } from './geo.js';
import { createLights, extendMaterials } from './lights.js';
import { reseed } from './rand.js';
export { preset } from './sprites.js';
export { rnd, range, reseed } from './rand.js';

const CAPS = { low: [360, 32], medium: [560, 40], high: [800, 48], ultra: [1100, 64] };
export const FLOOR_UP = new THREE.Vector3(0, 1, 0);

// Two kits share one group, clock, shake and floor. fx itself draws the cartoon set; fx.real, once loaded, draws the realistic one.
export function createFx({ quality = 'high', styles = ['toon'] } = {}) {
  const [cap, dcap] = CAPS[quality] || CAPS.high, group = new THREE.Group(); group.name = 'fx'; group.userData.dynamic = true;
  const lights = createLights(), amount = { low: 0.5, medium: 0.75, high: 1, ultra: 1.25 }[quality] || 1; let parts = [], loading = null, room = null, bright = 1;
  let time = 0, trauma = 0, kickX = 0, kickY = 0, carry = 0;
  const join = ps => { for (const p of ps) { group.add(p.mesh); p.mesh.visible = false; p.mesh.userData.noOcclude = true; } }, every = () => fx.real ? [...parts, ...fx.real.parts] : parts;

  function buildToon() {
    if (parts.length) return; SHARED.uAtlas.value = buildAtlas();
    const sprites = createSprites(cap), decals = createSprites(dcap, true), ribbons = createRibbons(20);
    const crystals = createSolids('crystal', crystalGeo(), 72), rocks = createSolids('rock', rockGeo(), 32), blobs = createSolids('blob', blobGeo(), 5), vines = createVines(vineGeo(), 14), bubbles = createBubbles(3);
    parts = [decals, crystals, rocks, blobs, vines, bubbles, ribbons, sprites]; join(parts); Object.assign(fx, { sprites, decals, ribbons, crystals, rocks, blobs, vines, bubbles, decal: decals.decal, ribbon: ribbons.get });
  }

  const fx = {
    group, lights, floor: 0, real: null, quality,
    // offsets for the camera to add after it has placed itself: metres, radians, degrees of field of view
    shake: { x: 0, y: 0, roll: 0, fov: 0, amount: 0 }, shakeScale: 1, lightScale: 1,
    get time() { return time; },
    get cap() { return (fx.sprites ? cap + dcap : 0) + (fx.real ? fx.real.smoke.cap + fx.real.fire.cap : 0); },
    get live() { return (fx.sprites ? fx.sprites.live + fx.decals.live : 0) + (fx.real ? fx.real.smoke.live + fx.real.fire.live : 0); },
    ready: style => style === 'real' ? !!fx.real : parts.length > 0,
    // nothing of a style is fetched, built or compiled before this
    async load(style) {
      if (style !== 'real') return buildToon();
      return loading ||= import('./real/index.js').then(async m => { const r = await m.createReal(fx, quality, amount); r.setAmbient(bright); r.setRoom(room); join(r.parts); fx.real = r; extendMaterials(r.extend); });
    },
    // 1 = white ward, 0 = dungeon: sets how much is ink and how much is glow
    setAmbient(b) { SHARED.uBright.value = bright = b; fx.real?.setAmbient(b); },
    setFloor(y) { fx.floor = y; SHARED.uFloor.value = y; },
    // optional { min, max }: walls and ceiling of the place, used by the realistic set only
    setRoom(b) { room = b; fx.real?.setRoom(b); },
    emit(P, n, pos, dir, k, home, delay, speedK) { n *= amount; const i = Math.floor(n); carry += n - i; const extra = carry >= 1 ? (carry -= 1, 1) : 0; if (i + extra) fx.sprites.emit(P, i + extra, pos, dir, k, home, delay, speedK); },
    one(P, pos, dir, k, home, delay) { fx.sprites.emit(P, 1, pos, dir, k, home, delay); },
    light: lights.get,
    jolt(a, dx = 0, dy = 0) { trauma = Math.min(1, Math.max(trauma, a) + a * 0.25); kickX += dx * a; kickY += dy * a; },
    update(dt) {
      time += dt; SHARED.uTime.value = time;
      if (fx.sprites) { fx.crystals.update(dt, fx.floor); fx.rocks.update(dt, fx.floor); fx.blobs.update(dt, fx.floor); fx.vines.update(); fx.bubbles.update(dt); fx.ribbons.update(dt); fx.sprites.update(time); fx.decals.update(time); }
      fx.real?.update(dt, time); lights.update(dt, time, fx.lightScale);
      trauma = Math.max(0, trauma - dt * 1.7); kickX *= Math.exp(-dt * 11); kickY *= Math.exp(-dt * 11);
      const k = trauma * trauma * fx.shakeScale, s = fx.shake; s.amount = k;
      s.x = k * 0.07 * Math.sin(time * 61) + kickX * 0.05 * fx.shakeScale; s.y = k * 0.06 * Math.sin(time * 73 + 1) + kickY * 0.05 * fx.shakeScale; s.roll = k * 0.022 * Math.sin(time * 47 + 2); s.fov = k * 2.2;
    },
    stats() {
      const f = fx.sprites ? fx : null, r = fx.real?.stats(), S = f ? [fx.crystals, fx.rocks, fx.blobs, fx.vines, fx.bubbles] : [];
      return { sprites: (f ? fx.sprites.live : 0) + (r ? r.particles : 0), decals: f ? fx.decals.live : 0, live: fx.live, cap: fx.cap, ribbons: (f ? fx.ribbons.live : 0) + (r ? r.streams : 0), solids: S.reduce((n, p) => n + p.live, 0) + (r ? r.solids + r.leaves / 6 : 0), marks: fx.real?.marks.live || 0,
        calls: every().reduce((n, p) => n + (p.mesh.visible ? 1 : 0), 0), tris: (f ? fx.sprites.mesh.geometry.instanceCount * 2 * fx.sprites.mesh.visible + fx.decals.mesh.geometry.instanceCount * 2 * fx.decals.mesh.visible + fx.ribbons.live * 54 + S.reduce((n, p) => n + p.live * p.tris, 0) : 0) + (r ? r.tris : 0) };
    },
    clear() { parts.forEach(p => p.clear()); fx.real?.clear(); lights.clear(); trauma = kickX = kickY = 0; },
    reseed(n) { reseed(n); carry = 0; },
    // Compiles and once draws every effect program into the current canvas, off screen. Call before the first visible frame.
    warm(renderer, camera, extras = []) {
      const all = every(), s = new THREE.Scene(), home = group.parent, vis = all.map(p => p.mesh.visible), back = extras.map(o => o.parent), auto = renderer.autoClear;
      all.forEach(p => { p.mesh.visible = true; if (p.mesh.geometry.isInstancedBufferGeometry) p.mesh.geometry.instanceCount ||= 1; else p.mesh.geometry.setDrawRange(0, 6); });
      s.add(group, ...extras); renderer.compile(s, camera); renderer.autoClear = false; renderer.render(s, camera); renderer.autoClear = auto;
      all.forEach((p, i) => { p.mesh.visible = vis[i]; }); home ? home.add(group) : s.remove(group); extras.forEach((o, i) => { back[i] ? back[i].add(o) : s.remove(o); });
    },
    // for js/engine/forge.js: every effect, and what else is handed in, as { o, m }
    warmList(extras = []) { const l = []; for (const r of [...every().map(p => p.mesh), ...extras]) r.traverse(o => { if (o.material) for (const m of [].concat(o.material)) l.push({ o, m }); }); return l; },
    // Loads a style, photographs the room for it and compiles it. Await this while a loading picture is up.
    async prepare(style, { renderer, scene, camera, at, room: box, extras = [] } = {}) { await fx.load(style); if (box) fx.setRoom(box); if (style === 'real' && scene) fx.real.capture(renderer, scene, at); if (renderer && camera) fx.warm(renderer, camera, extras); },
    dispose() { if (parts.length) { parts.forEach(p => { p.mesh.geometry.dispose(); p.mesh.material.dispose(); }); SHARED.uAtlas.value.dispose(); } fx.real?.dispose(); group.removeFromParent(); },
    palettes: PAL_NAMES,
  };
  if (styles.includes('toon')) buildToon();
  return fx;
}
