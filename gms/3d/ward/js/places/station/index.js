// The police station of a small town, at night, in the rain. Shape of this description: see js/places/index.js.
import * as THREE from 'three';
import { BOUNDS, ROOMS, WALLS, OPENINGS, PORTALS, MOON, DOOR1, solids, roomAt } from './plan.js';
import { PLACEMENTS, WALL_MOUNTED, AFTERMATH } from './layout.js';
import { KINDS_STATION } from './kinds.js';
import { LIGHT, SKY } from './look.js';
import { propBuilder } from '../kit.js';
import { defineKinds } from '../real.js';

import { PROPS } from './props.js';
import { buildShell, cellDoor } from './shell.js';
import { createCellDoor } from './door.js';

const CUTS = ['n', 's', 'e', 'w', 'b', 'm1', 'm2', 'c1', 'c2', 'k1', 'k2', 'k3', 'i1'].map(id => WALLS.find(w => w.id === id)).map(w => ({ id: w.id, axis: w.axis, at: (w.line[0] + w.line[1]) / 2 }));
const buildProp = propBuilder(PROPS, KINDS_STATION);
export default {
  buildProp,
  id: 'station', title: 'Police station', bounds: BOUNDS, rooms: ROOMS, roomAt, walls: WALLS, openings: OPENINGS, portals: PORTALS, seed: 5, night: true,
  floorAreas: Object.entries(ROOMS).map(([id, r]) => ({ id, rect: r.box, surface: r.surface, open: !!r.open })),
  placements: PLACEMENTS, wallMounted: WALL_MOUNTED, states: { tidy: [], aftermath: AFTERMATH },
  spawns: { start: { x: 4.5, z: 3.75, yaw: PI2() }, cell: { x: 4.5, z: 3.75, yaw: PI2() }, front: { x: -0.4, z: 9.3, yaw: 0.5 }, office: { x: -1.2, z: 3.2, yaw: 1.0 }, corridor: { x: 1.63, z: 4.6, yaw: 0 }, interview: { x: -0.2, z: -0.5, yaw: 0.9 }, yard: { x: 1.4, z: -4.2, yaw: 0.2 }, cell2: { x: 3.6, z: 1.6, yaw: -PI2() } },
  skin: async () => (await import('../../skins/magic/station/index.js')).skin,
  // besides these, partners come to the tower room one by one: js/mobs/station/training.js
  mobs: [{ kind: 'rat', twin: 'pot5', level: 2 }, { kind: 'mouse', twin: 'deskchair3', level: 3 }, { kind: 'mimic', twin: 'filing3', level: 3 }, { kind: 'thorn', twin: 'houseplant4', level: 4 }, { kind: 'rat', twin: 'houseplant2', level: 4 }, { kind: 'mimic', twin: 'filing5', level: 5 }],
  passes: { low: 90, medium: 180, high: 280, ultra: 480 }, relight: false,
  doors: [{ id: 'entrance', from: 'lobby', to: 'home', at: 'frontDoor', text: 'Go home', way: 'Go home', x: -0.4, z: 10.5, w: 1.7, open: false }],
  light: LIGHT, sun: MOON, sky: SKY,
  folk: async o => (await import('./folk.js')).createFolk(o),
  build({ quality = 'high' } = {}) {
    defineKinds(KINDS_STATION, PROPS); const s = buildShell({ quality }), hosts = {}, cd = cellDoor(); for (const h of ['day', 'night', 'yard']) { const g = new THREE.Group(); g.name = h; g.userData.lightHost = h; hosts[h] = g; }
    s.root.add(cd.group); const sky = s.root.getObjectByName('sky'), rain = s.root.getObjectByName('rain'), door = createCellDoor(cd.leaf);
    return {
      group: s.root, floor: s.floor, ceiling: s.ceiling, hosts, solids: solids(), buildProp, door,
      cutWalls: CUTS.map(c => ({ ...c, group: s.groups[c.id] })), hostOf: p => p.on ? s.groups[p.on] : hosts[ROOMS[roomAt(p.x, p.z)].host],
      lightWalls: px => s.light.map(r => ({ ...r, px: r.px.map(v => v * px / 1024) })),
      portalBox(id) { const o = OPENINGS.find(q => q.id === id), w = WALLS.find(q => q.id === o.wall), z = w.axis === 'z'; return new THREE.Box3(new THREE.Vector3(z ? o.at - o.w / 2 : w.line[0], o.y0, z ? w.line[0] : o.at - o.w / 2), new THREE.Vector3(z ? o.at + o.w / 2 : w.line[1], o.y1, z ? w.line[1] : o.at + o.w / 2)); },
      update({ seen, third, camera }) { s.ground.visible = seen.has('yard'); rain.visible = seen.has('yard') && (!third || camera.position.y < 4); sky.visible = !third || camera.position.y < 2.6; cd.group.visible = ['cell1', 'corridor', 'cell2'].some(r => seen.has(r)); },
    };
  },
};
function PI2() { return Math.PI / 2; } void DOOR1;
