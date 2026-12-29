// The parents' house and back yard. Shape of this description: see js/places/index.js.
import * as THREE from 'three';
import { grown } from '../ahead.js';
import { BOUNDS, ROOMS, WALLS, OPENINGS, PORTALS, SUN, PATIO, HOUSE, solids, roomAt } from './plan.js';
import { PLACEMENTS, WALL_MOUNTED, AFTERMATH } from './layout.js';
import { KINDS_HOME } from './kinds.js';
import { LIGHT, SKY } from './look.js';
import { propBuilder } from '../kit.js';
import { defineKinds } from '../real.js';
import { PROPS } from './props.js';
import { buildShell, frontLeaf } from './shell.js';
import { createFrontDoor } from './door.js';

const CUTS = [...WALLS.map(w => ({ id: w.id, axis: w.axis, at: (w.line[0] + w.line[1]) / 2 })), { id: 'fw', axis: 'x', at: -7.3 }, { id: 'fe', axis: 'x', at: 7.3 }, { id: 'fs', axis: 'z', at: 11.5 }];
const buildProp = propBuilder(PROPS, KINDS_HOME);
export default {
  buildProp,
  id: 'home', bounds: BOUNDS, rooms: ROOMS, roomAt, walls: WALLS, openings: OPENINGS, portals: PORTALS,
  floorAreas: [...Object.entries(ROOMS).map(([id, r]) => ({ id, rect: r.box, surface: r.surface, open: !!r.open })), { id: 'patio', rect: PATIO, surface: 'stone', open: true }],
  placements: PLACEMENTS, wallMounted: WALL_MOUNTED, states: { tidy: [], aftermath: AFTERMATH },
  spawns: { start: { x: -1.0, z: -5.4, yaw: 1.05 }, bed: { x: -4.7, z: -9.0, yaw: -0.6 }, kitchen: { x: 1.15, z: -2.6, yaw: 2.6 }, patio: { x: 1.15, z: 0.4, yaw: Math.PI }, yard: { x: -0.4, z: 7.0, yaw: 0.4 }, frontDoor: { x: -0.3, z: -10.9, yaw: Math.PI }, gate: { x: -5.8, z: 10.7, yaw: -0.25 }, patch: { x: -2.1, z: 7.4, yaw: Math.PI } },
  title: 'Home', skin: async () => (await import('../../skins/magic/home/index.js')).skin, first: 'aftermath', relight: false, passes: { low: 90, medium: 180, high: 280, ultra: 480 },
  mobs: [
    { kind: 'rat', twin: 'pot4', level: 1 }, { kind: 'rat', twin: 'pot9', level: 2 }, { kind: 'rat', twin: 'pot11', level: 3 }, { kind: 'thorn', twin: 'bush15', level: 1 }, { kind: 'thorn', twin: 'bush12', level: 2 }, { kind: 'thorn', twin: 'bush18', level: 3 },
    { kind: 'mouse', twin: 'chair4', level: 2 }, { kind: 'mouse', twin: 'gardenchair3', level: 1 }, { kind: 'mouse', twin: 'deskchair1', level: 3 }, { kind: 'king', twin: 'bbq1', level: 1 },
  ],
  // js/mobs/hose, on the wall by the back door: once the story has been through the yard, and while the Grill King is not up
  async other(o) { const [{ createHosemaster }, { skin }] = await Promise.all([import('../../mobs/hose/index.js'), import('../../skins/magic/home/index.js'), grown(() => import('../../mobs/hose/model.js').then(m => m.grownHose))]); return createHosemaster({ ...o, home: { x: 2.35, z: -0.62, yaw: Math.PI / 2 }, way: [[1.95, 0.8], [1.9, 2.3], [3.5, 4.5]], light: skin.mobLight }); },
  lair: { id: 'hose', thing: 'hosereel1', lamp: 'gardentap1', leaves: 'hosemess1', over: [], hush: 'hosemess1', yet: D => !D.story?.home || !!D.story.home.done?.found, tell: 'hose', blink: async () => (await import('./drip.js')).createDrip(), candle: async () => (await import('../../mobs/candle.js')).createCandle({ x: 3.14, y: 0, z: -0.66 }) },
  doors: [
    { id: 'frontDoor', from: 'hall', to: 'ward', at: 'door', way: 'To the hospital', x: -0.3, z: -11.4, w: 1.05, open: false }, { id: 'street', from: 'hall', to: 'park', at: 'gate', text: 'To the park', way: 'To the park', x: -0.3, z: -11.4, w: 1.05, open: false }, { id: 'backDoor', from: 'kitchen', to: 'yard', x: 1.15, z: -1.08, w: 1.2, open: true },
    { id: 'parentsDoor', from: 'hall', to: null, x: 1.2, z: -7.6, w: 0.86, open: false }, { id: 'bathDoor', from: 'hall', to: null, x: 1.2, z: -10.1, w: 0.86, open: false },
    { id: 'gate', from: 'yard', to: 'bush', at: 'start', text: 'Go for a walk', x: -5.2, z: 11.4, w: 0.98, open: false },
    { id: 'works', from: 'hall', to: 'road', at: 'start', text: 'To the street works', way: 'To the street works', x: -0.3, z: -11.4, w: 1.05, open: false },
  ],
  // the view from behind lies flatter in the yard (js/engine/camera.js): from the doorstep on, all the way three steps out
  outdoors: (x, z) => { const t = Math.min(1, Math.max(0, (z + 0.9) / 2.2)); return t * t * (3 - 2 * t); },
  light: LIGHT, sun: SUN, sky: SKY,
  build({ quality = 'high' } = {}) {
    defineKinds(KINDS_HOME, PROPS);
    const s = buildShell({ quality }), hosts = {}; for (const h of ['day', 'night', 'yard']) { const g = new THREE.Group(); g.name = h; g.userData.lightHost = h; hosts[h] = g; }
    const sky = s.root.getObjectByName('sky'), fd = frontLeaf(), front = createFrontDoor(fd.leaf); s.root.add(fd.group);
    return {
      front, group: s.root, floor: s.floor, ceiling: s.ceiling, hosts, solids: solids(), buildProp,
      cutWalls: CUTS.map(c => ({ ...c, group: s.groups[c.id] })),
      hostOf: p => p.on ? s.groups[p.on] : hosts[ROOMS[roomAt(p.x, p.z)].host],
      lightWalls: px => s.light.map(r => ({ ...r, px: r.px.map(v => v * px / 1024) })),
      portalBox(id) { const o = OPENINGS.find(q => q.id === id), w = WALLS.find(q => q.id === o.wall), z = w.axis === 'z'; return new THREE.Box3(new THREE.Vector3(z ? o.at - o.w / 2 : w.line[0], o.y0, z ? w.line[0] : o.at - o.w / 2), new THREE.Vector3(z ? o.at + o.w / 2 : w.line[1], o.y1, z ? w.line[1] : o.at + o.w / 2)); },
      // indoors the grass is only a colour behind glass; the ground and the sky stay, because they fill every window
      update({ here, seen, third, camera }) { s.grass.visible = seen.has('yard') && (third || here === 'yard' || camera.position.distanceTo(DOOR) < 4.5); s.yardFloor.visible = seen.has('yard'); sky.visible = (seen.has('yard') || front.ajar && seen.has('hall')) && (!third || here === 'yard' || camera.position.y < 2.6); fd.group.visible = seen.has('hall') && (!third || camera.position.z > -11.4);
        // low part, side trees, back. One piece, and its ball reaches far into the house: the box tells better when it is all behind the camera
        if (hosts.yard.visible) hosts.yard.visible = (view.setFromProjectionMatrix(pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)), YARD.some(b => view.intersectsBox(b)));
        // from the yard the back rooms are only seen over the top of the wall before them: too low a picture, and they need not be drawn
        if (third && here === 'yard' && camera.position.z > -1) hosts.night.visible &&= view.setFromProjectionMatrix(pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)).intersectsBox(OVER); },
    };
  },
};
const YARD = [[-8.5, -0.4, -1.2, 8.5, 3.4, 12.4], [-13.6, -0.4, 0.1, 13.6, 6.7, 8], [-13.6, -0.4, 8, 13.6, 8.4, 17.8]].map(b => new THREE.Box3(new THREE.Vector3(b[0], b[1], b[2]), new THREE.Vector3(b[3], b[4], b[5]))), DOOR = new THREE.Vector3(1.15, 1.2, -1.0); const view = new THREE.Frustum(), pm = new THREE.Matrix4(), OVER = new THREE.Box3(new THREE.Vector3(-7.6, 2.8, -11.8), new THREE.Vector3(1.3, 3, -6.2)); void HOUSE;
