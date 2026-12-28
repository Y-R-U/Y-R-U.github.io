// A small modern mental health unit on a bright morning after rain. Shape of this description: see js/places/index.js.
import * as THREE from 'three';
import { BOUNDS, ROOMS, WALLS, OPENINGS, PORTALS, SUN, EXIT, TERRACE, GRAVEL, solids, roomAt } from './plan.js';
import { PLACEMENTS, WALL_MOUNTED, AFTERMATH } from './layout.js';
import { KINDS_UNIT } from './kinds.js';
import { LIGHT, SKY } from './look.js';
import { propBuilder } from '../kit.js';
import { defineKinds } from '../real.js';
import { PROPS, COARSE } from './props.js';
import { buildShell, frontLeaf } from './shell.js';
import { createFrontDoor } from './door.js';

const P = Math.PI, CUTS = ['n', 'gs', 'e', 'w', 's', 'm', 'k', 'i1', 'i2', 'q1', 'q2', 'q3', 'ge', 'gw'].map(id => WALLS.find(w => w.id === id)).map(w => ({ id: w.id, axis: w.axis, at: (w.line[0] + w.line[1]) / 2 }));
const OUT = [new THREE.Vector3(-0.4, 1.4, -1), new THREE.Vector3(-3.3, 1.4, -1), new THREE.Vector3(2.35, 1.4, -1), new THREE.Vector3(6.55, 1.4, -1), new THREE.Vector3(-7.15, 1.4, -1)];
const make = propBuilder(PROPS, KINDS_UNIT);
const buildProp = (t, o) => make(t, COARSE.has(t) && o?.quality === 'high' ? { ...o, quality: 'medium' } : o);
export default {
  buildProp,
  id: 'unit', title: 'The unit', bounds: BOUNDS, rooms: ROOMS, roomAt, walls: WALLS, openings: OPENINGS, portals: PORTALS, seed: 6,
  floorAreas: [...Object.entries(ROOMS).map(([id, r]) => ({ id, rect: r.box, surface: r.surface, open: !!r.open })), { id: 'terrace', rect: TERRACE, surface: 'stone', open: true }, { id: 'gravel', rect: GRAVEL, surface: 'gravel', open: true }],
  placements: PLACEMENTS, wallMounted: WALL_MOUNTED, states: { tidy: [], aftermath: AFTERMATH },
  spawns: {
    start: { x: -7.0, z: -4.3, yaw: P + 0.1 }, bed: { x: -7.0, z: -4.3, yaw: P + 0.1 }, front: { x: 7.9, z: -7.2, yaw: P / 2 }, lounge: { x: -0.4, z: -4.9, yaw: P }, kitchen: { x: 0.35, z: -4.0, yaw: -P / 2 - 0.35 }, corridor: { x: -4.4, z: -7.2, yaw: -P / 2 },
    desk: { x: 0.8, z: -7.6, yaw: 0 }, art: { x: 5.0, z: -3.1, yaw: -P / 2 - 0.2 }, quiet: { x: -6.2, z: -9.6, yaw: 0.6 }, garden: { x: -0.4, z: 2.0, yaw: P }, beds: { x: -6.4, z: 9.4, yaw: 0.1 }, hens: { x: 5.0, z: 4.6, yaw: -P / 2 }, greenhouse: { x: 7.0, z: 9.9, yaw: -P / 2 },
  },
  passes: { low: 90, medium: 180, high: 280, ultra: 480 }, relight: false,
  doors: [{ id: 'front', from: 'corridor', to: 'home', at: 'frontDoor', text: 'Go home', way: 'Go home', x: EXIT.x - 0.45, z: EXIT.z, w: EXIT.w, open: false }],
  light: LIGHT, sun: SUN, sky: SKY,
  folk: async o => (await import('./folk.js')).createFolk(o),
  build({ quality = 'high' } = {}) {
    defineKinds(KINDS_UNIT, PROPS); const s = buildShell({ quality }), hosts = {}, fd = frontLeaf(), door = createFrontDoor(fd.leaf); for (const h of ['day', 'night', 'yard']) { const g = new THREE.Group(); g.name = h; g.userData.lightHost = h; hosts[h] = g; }
    s.root.add(fd.group); const sky = s.root.getObjectByName('sky');
    return {
      group: s.root, floor: s.floor, ceiling: s.ceiling, hosts, solids: solids(), buildProp, door,
      cutWalls: CUTS.map(c => ({ ...c, group: s.groups[c.id] })), hostOf: p => p.on ? s.groups[p.on] : hosts[ROOMS[roomAt(p.x, p.z)].host],
      lightWalls: px => s.light.map(r => ({ ...r, px: r.px.map(v => v * px / 1024) })),
      portalBox(id) { const o = OPENINGS.find(q => q.id === id), w = WALLS.find(q => q.id === o.wall), z = w.axis === 'z'; return new THREE.Box3(new THREE.Vector3(z ? o.at - o.w / 2 : w.line[0], o.y0, z ? w.line[0] : o.at - o.w / 2), new THREE.Vector3(z ? o.at + o.w / 2 : w.line[1], o.y1, z ? w.line[1] : o.at + o.w / 2)); },
      // from deep inside, the grass is only a colour behind glass
      update({ here, seen, third, camera }) { const g = seen.has('garden'); s.ground.visible = g; s.grass.visible = g && (here === 'garden' || !third && OUT.some(p => p.distanceTo(camera.position) < 1.3)); sky.visible = (g || here === 'corridor') && (!third || camera.position.y < 2.6); fd.group.visible = seen.has('corridor'); },
    };
  },
};
