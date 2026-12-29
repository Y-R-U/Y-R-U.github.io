// The way home by car: the town of js/world, seen from the seat beside the driver or from behind the car. Shape of this description: js/places/index.js. Plan and notes: docs/WORLD.md
import * as THREE from 'three';
import { TREES, TILES } from '../../world/map.js';
import { footprints } from '../../world/street.js';
import { createTown } from '../../world/tiles.js';
import { createSun } from '../../world/light.js';
import { createCar, EYE } from '../../world/car.js';
import { createTraffic } from '../../world/traffic.js';
import { createRide } from '../../world/ride.js';
import { U, W, enter, leave, landMap, sky, patch } from '../../world/shading.js';
import { paintStack, paintLeaves, paintSigns, freeArt } from '../../world/pixels.js';
import { createRearView } from '../../world/glass.js';
import { createSeat } from './seat.js';
import { now } from './now.js';
const box = [-6, -6, 6, 6]; let art = null;
export default {
  id: 'drive', title: 'The way home', bounds: { w: 12, d: 12, h: 4, wall: 0.2 }, seed: 5, relight: false, first: null, map: null,
  rooms: { car: { box, cell: box, host: 'car', surface: 'stone', open: true } }, roomAt: () => 'car', groundAt: () => 0, surfaceAt: () => 'stone',
  walls: [], openings: [], portals: [], floorAreas: [], placements: [], wallMounted: new Set(), states: { tidy: [] }, spawns: { start: { x: 0, z: 0, yaw: 0 } }, doors: [], light: {}, sun: { dir: [-0.8, 0.42, -0.46], color: [1, 1, 1] }, sky: null, mobs: [], buildProp: () => null,
  prepare() { return { rooms: art ||= Promise.all([paintStack(), paintLeaves(), landMap(TREES, footprints)]) }; },
  folk: async o => (await import('./folk.js')).createFolk(o),
  build({ renderer, quality = 'high' }) {
    enter(); const group = new THREE.Group(), hosts = { car: new THREE.Group() }, town = createTown({ quality }), traffic = createTraffic(), car = createCar(), ride = createRide(), heaven = sky(); group.name = 'drive'; group.add(town.group, traffic.group, car.group, heaven);
    art.then(([stack, leaves, land]) => { W.wTex.value = stack; W.wLeaf.value = leaves; U.bLand.value = land; }); W.wSign.value = paintSigns(); W.wTex.value ||= null;
    const seat = createSeat({ car, ride, EYE }), sun = createSun({ renderer, quality, town, casters: { still: traffic.casters, own: car.shade, fill: traffic.fill } }); let hero = null, rear = null, ready = false, paused = true; const set = { shadows: quality === 'low' ? 'low' : 'high', reflections: quality !== 'low', ao: true };
    const world = { town, car, ride, traffic, sun, seat, get time() { return ride.t; }, set paused(v) { paused = v; }, get paused() { return paused; }, rate: 1, tiles: () => TILES, onEnd: null, listeners: [],
      seek(t) { ride.seek(t); car.pose(ride); }, async whole(turn = async () => {}) { await town.fill(ride.x, ride.z, turn); sun.now(ride.x + Math.sin(ride.yaw) * 34, ride.z + Math.cos(ride.yaw) * 34, ride.y); } };
    now.world = globalThis.__drive = world; car.pose(ride);
    const light = {
      supports: ['shadows', 'reflections', 'ao'], settings: set, info: {}, applySettings(s = {}) { for (const k in set) if (s[k] !== undefined) set[k] = s[k]; U.bSet.value.set(set.ao ? 1 : 0, set.reflections ? 1 : 0, { off: 0, low: 1, high: 2 }[set.shadows] ?? 2, 0); }, adopt(root, o = {}) { root.traverse(m => { if (m.isMesh) for (const x of [].concat(m.material)) if (!x.isShaderMaterial) patch(x, o); }); return root; }, busy: false,
      setPlayer(o) { hero = o; o.userData.dynamic = true; light.adopt(o); }, addBody: () => () => {}, include() {}, sleepShadows() {}, moved() {}, finishLight() {}, setView() {},
      async finalize({ compile = null, turn = async () => {} } = {}) { await art; await world.whole(turn); await compile?.(); ready = true; },
      update(dt, camera) { U.bTime.value = (U.bTime.value + dt) % 3600; if (!ready) return; if (dt > 0 && !paused) { ride.update(Math.min(dt, 0.1) * world.rate); car.pose(ride); } if (hero) hero.visible = false; seat.place(camera, dt); town.update(camera, camera.position.x * 0.4 + 0.6 * (ride.x + Math.sin(ride.yaw) * 40), camera.position.z * 0.4 + 0.6 * (ride.z + Math.cos(ride.yaw) * 40)); traffic.update(ride.t, camera, ride); U.bEye.value.set(0, -999, 0, 0);
        sun.update(ride.x + Math.sin(ride.yaw) * 34, ride.z + Math.cos(ride.yaw) * 34, ride.y); sun.car(ride.x, ride.y, ride.z, true); for (const f of world.listeners) f(dt, camera); if (seat.state.third === 0 && !sun.drew) rear?.update(camera); if (ride.done) { const f = world.onEnd; world.onEnd = null; f?.(); } },
      dispose() { sun.dispose(); },
    };
    return {
      group, floor: town.group, ceiling: new THREE.Group(), hosts, cutWalls: [], solids: [], merge: [], hostOf: () => hosts.car, buildProp: () => null, world, light({ scene }) { rear = createRearView({ renderer, scene, car, hide: [car.group] }); world.rear = rear; scene.background = new THREE.Color('#c9a98a'); scene.environment = null; light.applySettings(); return light; },
      cutaway: () => ({ parts: [], refresh() {}, update() {}, setFree() {}, addTrack: () => ({}), allVariants() {}, whole: f => f(), state: () => ({}) }), update({ camera, third }) { seat.from(camera, third); },
      // left standing for later: the game's own camera back as it was
      sleep() { world.paused = true; seat.dispose(); },
      dispose() { town.dispose(); traffic.dispose(); car.dispose(); seat.dispose(); if (now.world === world) { now.world = null; delete globalThis.__drive; } leave(); art?.then(a => a.forEach(t => t.dispose())); art = null; freeArt(); W.wTex.value = W.wLeaf.value = W.wSign.value = null; },
    };
  },
};
