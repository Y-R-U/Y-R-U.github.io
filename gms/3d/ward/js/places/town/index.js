// The town on foot (docs/WORLD.md): the streets of js/world with the hero in them. The shape of this description: js/places/index.js. Reality only: there is no other world here, so nothing can change over.
import * as THREE from 'three';
import { SOUTH, TREES, TILES, DOORS, ROADS, BLOCKS, frameOf } from '../../world/map.js';
import { shopCount } from '../../world/houses.js';
import { footprints } from '../../world/street.js';
import { createTown } from '../../world/tiles.js';
import { createSun } from '../../world/light.js';
import { createTraffic } from '../../world/traffic.js';
import { createFlow } from '../../world/flow.js';
import { createSpace, floorAt, street } from '../../world/walk.js';
import { createClose } from '../../world/close.js';
import { U, W, enter, leave, landMap, sky, patch } from '../../world/shading.js';
import { paintStack, paintLeaves, paintSigns, freeArt } from '../../world/pixels.js';
import { PLAYER_RADIUS } from '../../layout.js';
import { now } from './now.js';
const BOUNDS = { w: 640, d: 1800, h: 14, wall: 0.2 }, box = [-320, -900, 320, 900], { sin, cos, hypot, min, max, exp } = Math; let art = null, space = null, to = null;
const JL = ROADS.jubilee.line, SHOPS = BLOCKS.find(b => b.kind === 'shops'), FRONT = (f => JL.near(f.x, f.z).d)(frameOf('jubilee', 1, (SHOPS.s0 + SHOPS.s1) / 2));
export default {
  streetMap(b) {
    b.lineJoin = b.lineCap = 'round';
    b.fillStyle = '#94bb94';
    b.fillRect(SOUTH.west, SOUTH.back, SOUTH.east - SOUTH.west, 62);
    for (const { line, hw } of Object.values(ROADS)) {
      b.beginPath();
      for (const [x, z] of line.P) b.lineTo(x, z);
      b.strokeStyle = '#68898b'; b.lineWidth = hw * 2; b.stroke();
    }
    b.strokeStyle = '#f9e6b4'; b.lineWidth = 3;
    b.beginPath(); b.moveTo(SOUTH.west, SOUTH.path); b.lineTo(SOUTH.east, SOUTH.path);
    for (const q of BLOCKS) {
      if (q.kind !== 'lane') continue;
      const t = TILES.find(t => t.place === q.of);
      if (!t) continue;
      const f = frameOf(q.road, q.side, (q.s0 + q.s1) / 2, 0);
      b.moveTo(f.x, f.z); b.lineTo(t.gate, SOUTH.path); b.lineTo(t.gate, SOUTH.gate);
    }
    b.stroke();
    for (const t of TREES) {
      b.fillStyle = t.kind === 'jac' ? '#917fa988' : '#48886488';
      b.beginPath(); b.arc(t.x, t.z, 2, 0, 2 * Math.PI); b.fill();
    }
    // Keep the gap in the shopfronts, and the station forecourt.
    b.fillStyle = '#865c4e';
    for (const q of BLOCKS) {
      if (q.kind !== 'shops' && q.kind !== 'station') continue;
      const shops = q.kind === 'shops', width = shops ? (q.s1 - q.s0 - 6) / (shopCount + 1) : 16;
      for (let i = 0; i <= (shops ? shopCount : 0); i++) {
        if (i === 4) continue;
        const f = frameOf(q.road, q.side, q.s0 + (shops ? 3 + width * (i + .5) : 32));
        b.save(); b.translate(f.x, f.z); b.rotate(-f.yaw);
        b.fillRect(-width / 2, shops ? -14 : -20, width - .5, 13); b.restore();
      }
    }
    for (const f of footprints) {
      b.save(); b.translate(f.x, f.z); b.rotate(-f.yaw);
      b.fillStyle = '#355657'; b.fillRect(-f.w / 2, -f.d / 2, f.w, f.d); b.restore();
    }
  },
  id: 'town', title: 'The streets', bounds: BOUNDS, seed: 5, relight: false, first: null, map: null, sealed: true,
  rooms: { street: { box, cell: box, host: 'street', surface: 'stone', open: true } }, roomAt: () => 'street', groundAt: (x, z) => space ? space.groundAt(x, z) : floorAt(x, z),
  surfaceAt(x, z) { const q = street(x, z), v = q.v; return v < 0.2 || v > 2.55 && v < 4.25 ? 'stone' : v < 4.5 ? 'grass' : space?.near.floors.some(f => { const dx = x - f.x, dz = z - f.z; return Math.abs(dx * f.c - dz * f.s) < f.hw && Math.abs(dx * f.s + dz * f.c) < f.hd; }) ? 'stone' : 'grass'; },
  walls: [], openings: [], portals: [], floorAreas: [], placements: [], wallMounted: new Set(), states: { tidy: [] }, light: {}, sun: { dir: [-0.8, 0.42, -0.46], color: [1, 1, 1] }, sky: null, mobs: [], buildProp: () => null,
  spawns: { start: { x: -0.8, z: -14.4, yaw: 0 }, ...Object.fromEntries(DOORS.map(d => [d.id, { x: d.sx, z: d.sz, yaw: d.yaw }])) }, doors: DOORS.map(({ id, to, at, text, way, x, z }) => ({ id, to, at, text, way, x, z, w: 1, open: true, back: true })),
  words: { rooms: 'Sweeping the footpaths', things: 'Parking the cars', light: 'Letting the evening in', ready: 'Shutting the gate behind you' },
  // where the hero will stand: that street is made first
  standAt(p) { to = p; }, prepare() { return { rooms: art ||= Promise.all([paintStack(), paintLeaves(), landMap(TREES, footprints)]) }; },
  folk: async o => (await import('./folk.js')).createFolk(o),
  build({ renderer, quality = 'high' }) {
    enter(); const group = new THREE.Group(), hosts = { street: new THREE.Group() }, few = { low: [3, 2], medium: [5, 4] }[quality] || [7, 6], town = createTown({ quality }), flow = createFlow({ count: few[0] }), traffic = createTraffic({ live: flow, reach: 230 }), close = createClose({ town, quality }), heaven = sky(); group.name = 'street'; group.add(town.group, traffic.group, close.group, heaven);
    art.then(([stack, leaves, land]) => { W.wTex.value = stack; W.wLeaf.value = leaves; U.bLand.value = land; }); W.wSign.value = paintSigns(); W.wTex.value ||= null;
    space = createSpace(town, BOUNDS, PLAYER_RADIUS); const mine = space, sun = createSun({ renderer, quality, town, casters: { still: traffic.casters, own: null, fill: traffic.fill } }), set = { shadows: quality === 'low' ? 'low' : 'high', reflections: quality !== 'low', ao: true }, hero = { x: to?.x ?? -0.8, z: to?.z ?? -14.4, y: 0, o: null }, blocks = Array.from({ length: 4 }, () => ({ x: 1e4, z: 1e4, hw: 0.95, hd: 2.33, s: 0, c: 1, tag: 'car', h: 1.4 })); blocks.forEach(b => mine.world.add(b));
    const world = { town, flow, traffic, close, sun, space: mine, hero, few, listeners: [], camera: null, tiles: () => TILES, guard: 1, low: 0, async whole(turn = async () => {}) { await town.fill(hero.x, hero.z, turn); await close.fill(hero.x, hero.z, turn); mine.refresh(hero.x, hero.z, true); sun.now(hero.x, hero.z, hero.y); }, wait: 0 };
    now.world = globalThis.__town = world; let ready = false, third = false, cam = null, was = 90;
    // seconds without a street under the feet: after a jump everything round the hero is made at once
    const jump = () => { if ([...town.live.values()].some(e => hypot(e.t.x - hero.x, e.t.z - hero.z) < 45)) return; while (town.near45(hero.x, hero.z)) { /* until it stands */ } sun.now(hero.x, hero.z, hero.y); };
    // the camera behind the hero never goes into a house: the line from his head to it is cut short
    const V = new THREE.Vector3(); function guard(camera, dt) { let k = 1; if (third) { V.set(hero.x, hero.y + 1.45, hero.z); const dx = camera.position.x - V.x, dy = camera.position.y - V.y, dz = camera.position.z - V.z, l = hypot(dx, dz); if (l > 0.3) for (const r of mine.world.rects) { if (!(r.h > 1.5) || r.hw < 0.3 && r.hd < 0.3 || hypot(r.x - V.x, r.z - V.z) > l + r.hw + r.hd) continue; const ox = (V.x - r.x) * r.c - (V.z - r.z) * r.s, oz = (V.x - r.x) * r.s + (V.z - r.z) * r.c, ux = dx * r.c - dz * r.s, uz = dx * r.s + dz * r.c, e = 0.22; let a = 0, b = 1; for (const [o, u, h] of [[ox, ux, r.hw + e], [oz, uz, r.hd + e]]) { if (Math.abs(u) < 1e-6) { if (Math.abs(o) > h) { a = 2; break; } continue; } const p = (-h - o) / u, q = (h - o) / u; a = max(a, min(p, q)); b = min(b, max(p, q)); } if (a > b || a <= 0 || a >= 1) continue; const floor = hero.y - 0.1, y = V.y + dy * a - floor; if (y < r.h + 0.6) k = min(k, a); } }
      const wall = k; world.guard += (k - world.guard) * (1 - exp(-dt * (k < world.guard ? 22 : 3))); if (k < world.guard) world.guard = min(world.guard, k + 0.15);
      // under an awning he keeps his distance and comes down instead: the line to him stays below the cloth as far as it reaches
      let want = 0; if (third && awning(V.x, V.z)) { const dx = camera.position.x - V.x, dy = camera.position.y - V.y, dz = camera.position.z - V.z, l = hypot(dx, dz); let t = 0.125; while (t < 1 && awning(V.x + dx * wall * t, V.z + dz * wall * t)) t += 0.125; const most = 0.85 / t; if (dy > most && l > 0.05) want = Math.atan2(dy, l) - Math.atan2(most, l); }
      world.low += (want - world.low) * (1 - exp(-dt * (want > world.low ? 14 : 4))); if (world.low < 1e-3) world.low = 0;
      if (third && world.low) { const l = hypot(camera.position.x - V.x, camera.position.z - V.z), a = Math.atan2(camera.position.y - V.y, l) - world.low; camera.position.y = V.y + Math.tan(a) * l; camera.rotation.x = min(0.1, camera.rotation.x + world.low); }
      if (world.guard < 0.995 && third) { camera.position.lerpVectors(V, camera.position, max(0.12, world.guard)); const d = camera.position.distanceTo(V), up = min(1, max(0, (2 - d) / 1.2)); /* close behind him: over the shoulder */ camera.position.x += cos(camera.rotation.y) * 0.1 * up; camera.position.z -= sin(camera.rotation.y) * 0.1 * up; camera.position.y += max(0, hero.y + 2 - camera.position.y) * up; camera.rotation.x -= 0.1 * up; }
      if (third) camera.updateMatrixWorld(true); }
    const awning = (x, z) => { const q = JL.near(x, z); return q.s > SHOPS.s0 + 2.5 && q.s < SHOPS.s1 - 2.5 && Math.abs(q.d - FRONT) < 2.9 && x > JL.at(q.s).x; };
    const light = {
      supports: ['shadows', 'reflections', 'ao'], settings: set, info: {}, applySettings(s = {}) { for (const k in set) if (s[k] !== undefined) set[k] = s[k]; U.bSet.value.set(set.ao ? 1 : 0, set.reflections ? 1 : 0, { off: 0, low: 1, high: 2 }[set.shadows] ?? 2, U.bSet.value.w); }, busy: false,
      adopt(root, o = {}) { root.traverse(m => { if (m.isMesh) for (const x of [].concat(m.material)) if (!x.isShaderMaterial) patch(x, o); }); return root; },
      setPlayer(o) { hero.o = o; o.userData.dynamic = true; light.adopt(o, { player: true }); o.traverse(m => { if (m.isMesh) m.layers.enable(28); }); }, addBody: () => () => {}, include() {}, sleepShadows() {}, moved() {}, finishLight() {}, setView(v) { third = v === 'third'; },
      async finalize({ compile = null, turn = async () => {} } = {}) { await art; await world.whole(turn); await compile?.(); ready = true; },
      update(dt, camera) {
        U.bTime.value = (U.bTime.value + dt) % 3600; if (!ready) return; if (hero.o) { hero.x = hero.o.position.x; hero.z = hero.o.position.z; hero.y = hero.o.position.y; } if (cam !== camera) { cam = camera; was = camera.far; } if (camera.far !== 640) { camera.far = 640; camera.updateProjectionMatrix(); } jump(); mine.refresh(hero.x, hero.z);
        flow.update(dt, hero, world.others?.() || []); { let i = 0; for (const c of flow.cars) if (i < 4 && hypot(c.x - hero.x, c.z - hero.z) < 24) Object.assign(blocks[i++], { x: c.x, z: c.z, s: sin(c.yaw), c: cos(c.yaw) }); while (i < 4) { blocks[i].x = 1e4; blocks[i++].z = 1e4; } }
        guard(camera, dt); const fx = -sin(camera.rotation.y), fz = -cos(camera.rotation.y); town.update(camera, hero.x, hero.z, 1.6, hero.x + fx * 34, hero.z + fz * 34); town.gates(hero.x, hero.z, dt); close.update(camera, hero.x, hero.z, town.stats.wait ? 0 : 1.2); traffic.update(0, camera, null); U.bEye.value.set(hero.x, hero.y + 1, hero.z, 0);
        sun.update(hero.x, hero.z, hero.y); sun.body(world.scene, hero.x, hero.y, hero.z, third && !!hero.o?.visible); for (const f of world.listeners) f(dt, camera);
      },
      dispose() { sun.dispose(); },
    };
    return {
      group, floor: town.group, ceiling: new THREE.Group(), hosts, cutWalls: [], solids: [], merge: [], hostOf: () => hosts.street, buildProp: () => null, world, light({ scene }) { world.scene = scene; scene.background = new THREE.Color('#c9a98a'); scene.environment = null; light.applySettings(); return light; },
      cutaway: () => ({ parts: [], refresh() {}, update() {}, setFree() {}, addTrack: () => ({}), allVariants() {}, whole: f => f(), state: () => ({}) }), update() {},
      sleep() { if (cam) { cam.far = was; cam.updateProjectionMatrix(); } },
      dispose() { if (cam) { cam.far = was; cam.updateProjectionMatrix(); } town.dispose(); traffic.dispose(); close.dispose(); if (space === mine) space = null; if (now.world === world) { now.world = null; delete globalThis.__town; } leave(); art?.then(a => a.forEach(t => t.dispose())); art = null; freeArt(); W.wTex.value = W.wLeaf.value = W.wSign.value = null; },
    };
  },
};
