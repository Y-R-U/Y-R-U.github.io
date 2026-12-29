// A town park late in the afternoon: rose garden, lawn, pond, bandstand, maze, playground. Shape of this description: see js/places/index.js. Notes: NOTES.md here.
import { grown } from '../ahead.js';
import * as THREE from 'three';
import * as plan from './plan.js';
import { BOUNDS, SEEDS, SUN, GATE, BACKGATE, JETTY, BAND, MAZEMID, MAZEDOOR, PLAY, IN, groundAt, roomAt } from './plan.js';
import { PLACEMENTS, AFTERMATH, SOLIDS } from './layout.js';
import { KINDS_ALL } from './kinds.js';
import { propBuilder, addMaterial, addPainter } from '../kit.js';
import { defineKinds } from '../real.js';
import { atlas, atlasSteps, freeArt } from './art.js';
import { enter, leave } from './shading.js';
import { buildGround } from './ground.js';
import { buildFlora } from './flora.js';
import { buildWorks } from './works.js';
import { buildStreet } from './street.js';
import { setupParkLight } from './light.js';
import { PROPS, freeShapes, rabbit } from './props.js';
import { signs, signSteps } from './signs.js';
import { nearer, tonight, known } from './tonight.js';
import { write } from '../../twin/batch.js';

const SHOW = { low: 26, medium: 32, high: 36, ultra: 70 }, PI = Math.PI;
addPainter('pleaf', atlasSteps); addPainter('psign', signSteps);
addMaterial('pleaf', () => { const m = new THREE.MeshLambertMaterial({ map: atlas(), vertexColors: true, side: THREE.DoubleSide, alphaTest: 0.01, alphaToCoverage: true }); m.userData.bush = { leaf: true, card: true, sway: 0.7, cut: true, key: 'pl' }; return m; });
addMaterial('psign', () => new THREE.MeshStandardMaterial({ map: signs(), vertexColors: true, roughness: 0.6, side: THREE.DoubleSide }));
const list = PLACEMENTS.filter(p => PROPS[p.type]), have = new Set(list.map(p => p.type + p.bay));
const buildProp = propBuilder(PROPS, KINDS_ALL);
export default {
  // props with a skin to grow: worked out between frames before they are built ahead (js/places/prefetch.js)
  slow: { topiary: async turn => (await import('../../wildlife/flesh.js')).slowly(rabbit, turn) },
  buildProp,
  id: 'park', title: 'Jubilee Park', bounds: BOUNDS, seed: 13, relight: false, first: null,
  rooms: Object.fromEntries(Object.entries(SEEDS).map(([k, [x, z]]) => [k, { box: [x - 8, z - 8, x + 8, z + 8], cell: [x - 8, z - 8, x + 8, z + 8], host: k, surface: 'grass', open: true }])),
  roomAt, groundAt, surfaceAt: (x, z) => groundAt(x, z) - plan.landAt(x, z) > 0.05 && z < 26 ? 'boards' : z > 27 || plan.brickD(x, z) < 0 ? 'stone' : plan.gravelD(x, z) < 0 || plan.mazeD(x, z) < 0 ? 'gravel' : plan.playD(x, z) < 0 || plan.soilD(x, z) < 0 ? 'dirt' : 'grass',
  walls: [], openings: [], portals: [], floorAreas: [], placements: list, wallMounted: new Set(), states: { tidy: [], aftermath: AFTERMATH.filter(b => have.has(b[0])) },
  spawns: { start: { x: GATE.x, z: 25.9, yaw: 0 }, gate: { x: GATE.x, z: 25.9, yaw: 0 }, fountain: { x: 1.2, z: 20.6, yaw: 0.05 }, lawn: { x: 0, z: 7.6, yaw: 0 }, arena: { x: 0, z: -1.5, yaw: 0.6 }, bandstand: { x: BAND.x, z: BAND.z + 1.2, yaw: PI }, jetty: { x: JETTY.x1 + 1, z: JETTY.z, yaw: PI / 2 }, pond: { x: -17.2, z: -9.5, yaw: 1.1 }, westwalk: { x: -28.2, z: 16.4, yaw: -0.3 }, play: { x: PLAY.x - 5.4, z: PLAY.z - 1.2, yaw: -1.5 }, chess: { x: 17.9, z: 7.2, yaw: -0.7 }, maze: { x: MAZEDOOR.x, z: MAZEDOOR.z + 1.6, yaw: 0 }, mazemid: { x: MAZEMID.x + 1, z: MAZEMID.z + 0.9, yaw: 0.8 }, shed: { x: 30.2, z: -1.2, yaw: -0.3 }, backgate: { x: IN[2] - 1.6, z: BACKGATE.z, yaw: PI / 2 }, north: { x: -27, z: -19.6, yaw: 2.4 }, nook: { x: 10.2, z: -20, yaw: 0.9 } },
  doors: [{ id: 'street', to: 'home', at: 'frontDoor', text: 'Go home', way: 'Home', x: GATE.x, z: 27.4, w: GATE.w, open: true }, { id: 'bushgate', to: 'bush', at: 'gate', text: 'To the bush walk', x: 35.5, z: BACKGATE.z, w: BACKGATE.w, open: true }],
  light: {}, sun: SUN, sky: null, fountain: plan.FOUNTAIN, pond: plan.POND,
  skin: async () => (await import('../../skins/magic/park/index.js')).skin,
  // the Bin Chicken Emperor: a real fight (js/game/rival.js), only when he is challenged
  rival: true,
  // or, on some evenings, somebody else: tonight.js says who, and only one of them is ever built
  tonight, lair: { id: 'swan', lamp: 'flowertub6', leaves: 'swanmess1', over: ['parkchair2', 'parkchair3', 'parkchair4'], on: known, candle: async () => (await import('../../mobs/candle.js')).createCandle({ x: 2.22, y: groundAt(2.22, -14.6) + 0.47, z: -14.6 }) },
  async keeper(o) {
    const { skin, SHADE } = await import('../../skins/magic/park/index.js'), who = o.who === 'swan', opts = { ...o, groundAt, light: skin.mobLight, shade: SHADE };
    if (who) { const [{ createNightSwan }, m, old] = await Promise.all([import('../../mobs/swan/index.js'), import('../../mobs/swan/model.js'), import('../../mobs/ibis/model.js')]); old.forget(); await grown(async () => m.swan); return createNightSwan({ ...opts, home: { x: 0.5, z: -13.7, yaw: 0 } }); }
    if (o.was) (await import('../../mobs/swan/model.js')).forget(); const { createEmperor } = await import('../../mobs/ibis/index.js'); await grown(() => import('../../mobs/ibis/model.js').then(m => m.emperor)); return createEmperor({ ...opts, ...skin.emperor });
  },
  mobs: [{ kind: 'rat', twin: 'litterbin1', level: 3 }, { kind: 'thorn', twin: 'rose4', level: 3 }, { kind: 'mouse', twin: 'parkbench2', level: 4 }, { kind: 'rat', twin: 'litterbin5', level: 5 }, { kind: 'thorn', twin: 'rose14', level: 5 }, { kind: 'rat', twin: 'litterbin4', level: 6 }],
  // before the hero sees anything: is there a swan, and so a rope
  arrive({ sim, skins, handles }, data) { const e = sim.get('swansign1'), on = nearer(data) !== null; if (!e) return; if (on && e.state === 'away') e.back = 0; if (!on && e.state === 'here') sim.send(e.id, 1e9); for (const w of ['real', 'magic']) { const h = handles[w].get(e.id); if (h) { skins[w].get(e.id).object.scale.setScalar(on ? 1 : 1e-4); write(h); } } },
  folk: async o => (await import('./folk.js')).createFolk(o),
  build({ renderer, quality = 'high' } = {}) {
    if (renderer) renderer.domElement.style.background = '#000';      // leaf edges write partial alpha: nothing may shine through the canvas
    enter(); defineKinds(KINDS_ALL, PROPS);
    const group = new THREE.Group(), hosts = {}; group.name = 'park'; for (const k in SEEDS) { const g = new THREE.Group(); g.name = k; g.userData.region = k; hosts[k] = g; }
    const view = new THREE.Frustum(), pm = new THREE.Matrix4(), ground = buildGround(), flora = buildFlora({ quality }), works = buildWorks({ quality }), street = buildStreet({ quality }), far = SHOW[quality] || 42; group.add(ground.group, flora.group, works.group, street.group);
    const back = PLACEMENTS.reduce((m, p) => { const k = roomAt(p.x, p.z), s = SEEDS[k]; m[k] = Math.max(m[k] || 0, Math.hypot(p.x - s[0], p.z - s[1])); return m; }, {});
    return {
      group, floor: ground.group, ceiling: new THREE.Group(), hosts, cutWalls: [], solids: SOLIDS, merge: Object.values(hosts), flora, atlas: atlas(), hostOf: p => hosts[roomAt(p.x, p.z)], groundAt, buildProp,
      light: o => setupParkLight({ ...o, built: { flora, atlas: atlas() } }),
      cutaway: () => ({ parts: [], refresh() {}, update() {}, setFree() {}, addTrack: () => ({}), allVariants() {}, whole: f => f(), state: () => ({}) }),
      update({ camera }) { flora.update(camera); view.setFromProjectionMatrix(pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); const c = camera.position; for (const k in hosts) { const [x, z] = SEEDS[k]; hosts[k].visible = Math.hypot(x - c.x, z - c.z) - (back[k] || 0) < far; } works.update(camera, view); street.update(camera, view); },
      dispose() { ground.dispose(); flora.dispose(); leave(); freeArt(); freeShapes(); },
    };
  },
};
