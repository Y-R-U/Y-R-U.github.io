// An ordinary street in the morning, half closed for works: trench, pit, heaps, a digger, the builders' yard, a scaffolded shell. Shape of this description: see js/places/index.js. Notes: NOTES.md here.
import { grown } from '../ahead.js';
import * as THREE from 'three';
import * as plan from './plan.js';
import { BOUNDS, SEEDS, SUN, EXIT, IN, MAP, groundAt, roomAt } from './plan.js';
import { PLACEMENTS, AFTERMATH, SOLIDS } from './layout.js';
import { MOBS } from './camps.js';
import { KINDS_ALL } from './kinds.js';
import { propBuilder } from '../kit.js';
import { defineKinds } from '../real.js';
import { atlas, freeArt } from './art.js';
import { enter, leave } from './shading.js';
import { buildGround } from './ground.js';
import { buildFlora } from './flora.js';
import { buildStreet } from './street.js';
import { buildWorks } from './works.js';
import { setupRoadLight } from './light.js';
import { PROPS } from './props.js';

const SHOW = { low: 24, medium: 30, high: 36, ultra: 70 }, E = Math.PI / 2, list = PLACEMENTS.filter(p => PROPS[p.type]), have = new Set(list.map(p => p.type + p.bay));
const buildProp = propBuilder(PROPS, KINDS_ALL);
export default {
  buildProp,
  id: 'road', title: 'Banksia Street', bounds: BOUNDS, map: MAP, seed: 17, relight: false, first: null,
  rooms: Object.fromEntries(Object.entries(SEEDS).map(([k, [x, z]]) => [k, { box: [x - 8, z - 8, x + 8, z + 8], cell: [x - 8, z - 8, x + 8, z + 8], host: k, surface: 'stone', open: true }])),
  roomAt, groundAt, surfaceAt: (x, z) => groundAt(x, z) - plan.landAt(x, z) > 0.03 ? 'boards' : plan.deep(x, z) || z > plan.LOT[1] || z > plan.DUG[1] && z < plan.DUG[3] && x > plan.DUG[0] && x < plan.DUG[2] ? 'dirt' : z > plan.Z.pathN1 && z < plan.Z.kerbN || z > plan.Z.kerbS && z < plan.Z.pathS0 ? 'grass' : 'stone',
  walls: [], openings: [], portals: [], floorAreas: [], placements: list, wallMounted: new Set(), states: { tidy: [], aftermath: AFTERMATH.filter(b => have.has(b[0])) },
  spawns: { start: { x: -30.4, z: EXIT.z, yaw: -E + 0.12 }, corner: { x: -25, z: -9.4, yaw: -E }, lane: { x: -16.8, z: -11.4, yaw: -E }, northpath: { x: -8, z: -16, yaw: -E - 0.3 }, bridge: { x: 0.5, z: -9.6, yaw: Math.PI }, southpath: { x: -6, z: -0.3, yaw: -E + 0.35 }, pit: { x: 19.2, z: -5.6, yaw: E }, pitside: { x: 15, z: -0.4, yaw: 0.15 }, digger: { x: 11.4, z: -12.6, yaw: -E - 0.4 }, east: { x: 29.6, z: -12.4, yaw: E - 0.1 }, gate: { x: 11.4, z: -0.4, yaw: Math.PI }, yard: { x: 11.4, z: 6.4, yaw: Math.PI }, flats: { x: 17.3, z: 8.6, yaw: E }, yardback: { x: 11.2, z: 14.0, yaw: -0.35 }, shell: { x: 17.2, z: 1.9, yaw: -E - 0.5 }, west: { x: -23.0, z: -15.9, yaw: E + 0.5 } },
  doors: [{ id: 'home', to: 'home', at: 'frontDoor', text: 'Go home', way: 'Home', x: IN[0] - 0.4, z: EXIT.z, w: EXIT.w, open: true }, { id: 'flats', to: 'site', at: 'start', text: 'Into the unfinished flats', way: 'Into the unfinished flats', x: plan.FLATS.x - 0.35, z: plan.FLATS.z, w: plan.FLATS.w, open: true }],
  light: {}, sun: SUN, sky: null, mobs: MOBS,
  skin: async () => (await import('../../skins/magic/road/index.js')).skin,
  // the Foreman: a real fight (js/game/rival.js), only when he is woken, and only while he is there (js/game/lair.js)
  rival: true, lair: { id: 'foreman', thing: 'mixer1', lamp: 'siglamp1', leaves: 'greypuddle1', blink: async () => (await import('./blink.js')).createBlink() },
  async keeper(o) { const [{ createForeman }, { skin, SHADE, FOREMAN }] = await Promise.all([import('../../mobs/foreman/index.js'), import('../../skins/magic/road/index.js'), grown(() => import('../../mobs/foreman/model.js').then(m => m.foreman))]), at = id => list.find(p => p.type + p.bay === id), h = at('mixer1'), c = at('siglamp1'); return createForeman({ ...o, groundAt, home: { x: h.x, z: h.z - 0.35, yaw: Math.PI + 0.12 }, candle: { x: c.x, z: c.z, top: FOREMAN.top }, cones: FOREMAN.cones, light: skin.mobLight, shade: SHADE }); },
  folk: async o => (await import('./folk.js')).createFolk(o),
  build({ renderer, quality = 'high' } = {}) {
    if (renderer) renderer.domElement.style.background = '#000';
    enter(); defineKinds(KINDS_ALL, PROPS);
    const group = new THREE.Group(), hosts = {}; group.name = 'road'; for (const k in SEEDS) { const g = new THREE.Group(); g.name = k; g.userData.region = k; hosts[k] = g; }
    const view = new THREE.Frustum(), pm = new THREE.Matrix4(), ground = buildGround(), flora = buildFlora({ quality }), works = buildWorks({ quality }), street = buildStreet({ quality }), far = SHOW[quality] || 36; group.add(ground.group, flora.group, works.group, street.group);
    const back = PLACEMENTS.reduce((m, p) => { const k = roomAt(p.x, p.z), s = SEEDS[k]; m[k] = Math.max(m[k] || 0, Math.hypot(p.x - s[0], p.z - s[1])); return m; }, {});
    return {
      group, floor: ground.group, ceiling: new THREE.Group(), hosts, cutWalls: [], solids: SOLIDS, merge: Object.values(hosts), flora, works, atlas: atlas(), hostOf: p => hosts[roomAt(p.x, p.z)], groundAt, buildProp,
      light: o => setupRoadLight({ ...o, built: { flora, atlas: atlas() } }),
      cutaway: () => ({ parts: [], refresh() {}, update() {}, setFree() {}, addTrack: () => ({}), allVariants() {}, whole: f => f(), state: () => ({}) }),
      // is the gate to the flats open yet: js/places/road/folk.js
      door: works.flats,
      update({ camera }) { flora.update(camera); view.setFromProjectionMatrix(pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); const c = camera.position; for (const k in hosts) { const [x, z] = SEEDS[k]; hosts[k].visible = Math.hypot(x - c.x, z - c.z) - (back[k] || 0) < far; } works.update(camera, view); street.update(camera, view); },
      dispose() { ground.dispose(); flora.dispose(); leave(); freeArt(); },
    };
  },
};
