// A walk through dry forest: car park, creek, picnic flat, lookout, den. Shape of this description: see js/places/index.js. Notes: NOTES.md here.
import { grown } from '../ahead.js';
import * as THREE from 'three';
import { BOUNDS, SEEDS, SUN, LOOKOUT, DEN, OLDTREE, groundAt, roomAt, along } from './plan.js';
import { PLACEMENTS, AFTERMATH, SOLIDS } from './layout.js';
import { KINDS_BUSH, RANGER } from './kinds.js';
import { KINDS, PLACES } from '../../twin/kinds.js';
import { propBuilder, addMaterial, addPainter } from '../kit.js';
import { defineKinds } from '../real.js';
import { atlas, atlasSteps, signs, signSteps, freeArt } from './art.js';
import * as plan from './plan.js';
import { buildLand } from './land.js';
import { buildFlora } from './flora.js';
import { buildAir } from './air.js';
import { setupBushLight } from './light.js';
import { PROPS } from './props.js';

const SHOW = { low: 24, medium: 30, high: 36, ultra: 60 }, at = (id, m, d = 0) => { const a = along(id, m); return { x: a.x, z: a.z, yaw: a.yaw + d }; };
addPainter('bleaf', atlasSteps); addPainter('bsign', () => signSteps(plan));
addMaterial('bleaf', () => { const m = new THREE.MeshLambertMaterial({ map: atlas(), vertexColors: true, side: THREE.DoubleSide, alphaTest: 0.01, alphaToCoverage: true }); m.userData.bush = { leaf: true, card: true, sway: 0.9, cut: true, key: 'bl' }; return m; });
addMaterial('bsign', () => new THREE.MeshStandardMaterial({ map: signs(plan), vertexColors: true, roughness: 0.7, side: THREE.DoubleSide }));
const LIZARDS = [[23.4, -22.6, 0.9], [-7.4, -19.9, -1.2], [4.4, 14.6, 2.0]].map(([x, z, yaw]) => { const k = plan.ROCKS.find(r => r.block && r.x === x && r.z === z), y = plan.landAt(x, z), top = y + k.r * k.sy * (1 - k.sink * 1.6) + k.r * k.sy * 0.93; return { at: [x, top, z], hide: [x + Math.sin(yaw + 2.4) * k.r * 1.15, y - 0.05, z + Math.cos(yaw + 2.4) * k.r * 1.15], yaw }; });
const list = PLACEMENTS.filter(p => PROPS[p.type]), have = new Set(list.map(p => p.type + p.bay));
const buildProp = propBuilder(PROPS, KINDS_BUSH);
const LOGS = list.filter(p => p.type === 'hollowlog').map(p => ({ x: p.x, z: p.z, yaw: p.rot + Math.PI / 2 })), LAMP = list.findLast(p => p.type === 'termite'), NEST = LAMP.bay, ACROSS = (() => { const L = plan.PATHS.find(p => p.id === 'track').line, d = q => Math.hypot(q[0] - 4.6, q[1] + 17.3); let i = 1; for (let k = 1; k < L.length - 1; k++) if (d(L[k]) < d(L[i])) i = k; return { x: L[i][0], z: L[i][1], yaw: Math.atan2(L[i + 1][0] - L[i - 1][0], L[i + 1][1] - L[i - 1][1]) + Math.PI / 2 - 0.3 }; })();
export default {
  buildProp,
  id: 'bush', title: 'Mulga Creek Walk', bounds: BOUNDS, seed: 11, relight: false, first: null,
  rooms: Object.fromEntries(Object.entries(SEEDS).map(([k, [x, z]]) => [k, { box: [x - 8, z - 8, x + 8, z + 8], cell: [x - 8, z - 8, x + 8, z + 8], host: k, surface: 'earth', open: true }])),
  roomAt, groundAt, creekZ: plan.creekZ, surfaceAt: (x, z) => groundAt(x, z) - plan.landAt(x, z) > 0.05 && Math.abs(x) < 2 ? 'boards' : plan.pathDist(x, z) < 0.95 || plan.laneDist(x, z) < 0.3 || Math.hypot(x - plan.CARPARK.x, z - plan.CARPARK.z) < 5.5 ? 'dirt' : 'litter', walls: [], openings: [], portals: [], floorAreas: [], placements: list, wallMounted: new Set(), states: { tidy: [], aftermath: AFTERMATH.filter(b => have.has(b[0])) },
  spawns: { start: { x: -34.1, z: 21.2, yaw: -1.5 }, gate: at('track', 6.5), wood: at('track', 15), bridge: at('track', 33.5), gully: { x: 5.2, z: 11.4, yaw: 0.9 }, clearing: at('track', 58), arena: { x: -14, z: -9.6, yaw: 0.3 }, upper: at('track', 74), steps: at('track', 94), lookout: { x: LOOKOUT.x - 0.6, z: LOOKOUT.z - 0.4, yaw: -0.95 }, denPath: at('den', 2.4), ford: at('loop', 21), oldTree: at('nook', 9), grove: at('grove', 10) },
  doors: [{ id: 'road', to: 'home', at: 'gate', text: 'Go home', way: 'Home', x: -36.5, z: 21.7, w: 1.1, open: true }, { id: 'parkgate', to: 'park', at: 'backgate', text: 'To the park', way: 'To the park', x: -27.6, z: 14.3, w: 2.4, open: true }],
  glance: { at: 'start', yaw: 1.75, tilt: -0.42 },      // on arriving, the eyes begin here for a moment; from outside they look at the wood, not at the sand
  skin: async () => (await import('../../skins/magic/bush/index.js')).skin,
  // the bear who sleeps in the stone ring over there
  async keeper(o) { const [{ createGuardian }, { skin, MOON }] = await Promise.all([import('../../mobs/bear/index.js'), import('../../skins/magic/bush/index.js')]); await grown(() => import('../../mobs/bear/model.js').then(m => m.body)); return createGuardian({ ...o, groundAt, ...skin.keeper, light: skin.mobLight, shade: MOON }); },
  // three logs between the creek and the track (js/mobs/log), a long way from the ring. Beaten, one of them lies across the track
  async other(o) { const [{ createHollowLog }, { skin, MOON }] = await Promise.all([import('../../mobs/log/index.js'), import('../../skins/magic/bush/index.js')]); return createHollowLog({ ...o, groundAt, homes: LOGS, rest: ACROSS, light: skin.mobLight, shade: MOON }); },
  lair: { id: 'log', lamp: 'termite' + NEST, leaves: t => 'hollowlog' + (t.lay + 1), rest: ACROSS, veil: ['hollowlog1', 'hollowlog2', 'hollowlog3'], blink: async () => (await import('./termites.js')).createTermites(), candle: async () => (await import('../../mobs/candle.js')).createCandle({ x: LAMP.x, y: groundAt(LAMP.x, LAMP.z) + 0.93, z: LAMP.z }) },
  mobs: [{ kind: 'thorn', twin: 'bottlebrush2', level: 2 }, { kind: 'rat', twin: 'parkbin2', level: 2 }, { kind: 'thorn', twin: 'teatree4', level: 3 }, { kind: 'mouse', twin: 'logbench3', level: 3 }, { kind: 'thorn', twin: 'bottlebrush4', level: 4 }, { kind: 'rat', twin: 'rotlog1', level: 4 },
    // near the four fires over there (skins/magic/bush/scenery.js): gully, ford, the grove, the upper track. The first six above are the first meeting, see js/game/tuning.js
    { kind: 'thorn', twin: 'dogwood5', level: 2 }, { kind: 'rat', twin: 'treefern2', level: 3 }, { kind: 'thorn', twin: 'dogwood10', level: 3 }, { kind: 'rat', twin: 'treefern6', level: 4 },
    { kind: 'thorn', twin: 'wattle1', level: 4 }, { kind: 'mouse', twin: 'picnic1', level: 3 }, { kind: 'rat', twin: 'deadwood4', level: 5 }, { kind: 'mouse', twin: 'termite6', level: 4 }],
  bearTrail: plan.bearTrail(), den: { ...DEN, y: groundAt(DEN.x, DEN.z) }, oldTree: OLDTREE, animals: {
    magpies: [[[-12.4, -9.4], [-26.5, 19], [-17.5, -13.5], [-10.8, -14.6]], [[-16.4, -9.8], [-11.5, -7.2], [-26, 23.4], [-18.6, -11.6]], [[-28.6, 18.4], [-15.2, -15.8], [-25.4, 24.2]]],
    wallaby: [[-20.6, -12.2], [-23.4, -16.6], [-25.8, -20.2]], lizards: LIZARDS,
  }, light: {}, sun: SUN, sky: null,
  build({ renderer, quality = 'high' } = {}) {
    if (renderer) renderer.domElement.style.background = '#000';      // leaf edges write partial alpha: nothing may shine through the canvas
    defineKinds(KINDS_BUSH, PROPS); PLACES.track ||= RANGER; void KINDS;
    const group = new THREE.Group(), hosts = {}; group.name = 'bush'; for (const k in SEEDS) { const g = new THREE.Group(); g.name = k; g.userData.region = k; hosts[k] = g; }
    const land = buildLand(), flora = buildFlora({ quality }), air = buildAir({ quality }), far = SHOW[quality] || 36; group.add(land.group, flora.group, air.group);
    return {
      group, floor: land.group, ceiling: new THREE.Group(), hosts, cutWalls: [], solids: SOLIDS, merge: Object.values(hosts), flora, atlas: atlas(), effects: air, hostOf: p => hosts[roomAt(p.x, p.z)], groundAt,
      buildProp,
      light: o => setupBushLight({ ...o, built: this_() }),
      cutaway: () => ({ parts: [], refresh() {}, update() {}, setFree() {}, addTrack: () => ({}), allVariants() {}, whole: f => f(), state: () => ({}) }),
      update({ camera }) { flora.update(camera); const c = camera.position; for (const k in hosts) { const [x, z] = SEEDS[k]; hosts[k].visible = Math.hypot(x - c.x, z - c.z) < far; } },
      dispose() { freeArt(); },
    };
    function this_() { return { flora, atlas: atlas() }; }
  },
};
