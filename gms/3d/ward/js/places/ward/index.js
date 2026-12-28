// The hospital bay. Room, props and light come from js/room and js/props; this file only says so in the shape every place has.
import * as THREE from 'three';
import { ROOM, PLACEMENTS, WALL_MOUNTED } from '../../layout.js';
import { buildRoom } from '../../room/index.js';
import { buildProp } from '../../props/index.js';
import { createCutaway } from '../../engine/cutaway.js';
import { setupWardLight } from './light.js';
import { prepareRoomTextures } from '../../room/textures.js';
import { prepareRadiance } from '../../room/bake.js';
import { readableLabels } from './labels.js';
import { prepareSurfaces } from '../../props/textures.js';

const W = ROOM.w / 2, D = ROOM.d / 2, HALF = 1.62;
const sideOf = p => W - Math.abs(p.x) < D - Math.abs(p.z) ? (p.x < 0 ? 'w' : 'e') : (p.z < 0 ? 'n' : 's');
const sink = PLACEMENTS.find(p => p.type === 'sink');
export default {
  buildProp,
  id: 'ward', title: 'Hospital room', bounds: ROOM, seed: 1, people: true, relight: true, skin: async () => ({}),
  rooms: { ward: { host: 'main', box: [-W, -D, W, D], cell: [-W, -D, W, D] } }, roomAt: () => 'ward', portals: [],
  placements: PLACEMENTS, wallMounted: WALL_MOUNTED, states: { tidy: [] },
  spawns: { start: { x: -1.62, z: 2.05, yaw: 0.45 }, door: { x: 0.9, z: 3.95, yaw: 0 }, middle: { x: 0.6, z: 3.3, yaw: 0 }, window: { x: 0, z: -3.6, yaw: Math.PI } },
  doors: [{ id: 'entrance', to: 'home', at: 'frontDoor', x: 0.9, z: D, w: 1.7 }],
  mobs: [{ kind: 'mouse', twin: 'armchair4', level: 1, variant: 0 }, { kind: 'rat', twin: 'plant', level: 1 }, { kind: 'mouse', twin: 'bins', level: 2, variant: 2 }],
  mirror: { x: sink.x, y: HALF, z: D - 0.0225, w: 0.462, h: 0.622 },
  prepare: () => ({ rooms: prepareRoomTextures(), things: prepareSurfaces(), light: prepareRadiance() }),
  build() {
    const labels = readableLabels();
    const room = buildRoom(), hosts = { main: new THREE.Group() }, tracks = new THREE.Group(); hosts.main.name = 'main'; tracks.name = 'tracks'; const group = new THREE.Group(); group.name = 'ward'; group.add(room.group, tracks);
    return {
      group, hosts, solids: room.colliders || [], buildProp,
      hostOf: p => WALL_MOUNTED.has(p.type) ? room.walls[sideOf(p)] : hosts.main, merge: [...Object.values(room.walls), room.ceiling, hosts.main, tracks],
      // rails stay up when a curtain comes down
      placed(p, object) { const t = p.type === 'curtain' && object.getObjectByName('track'); if (t) tracks.attach(t); },
      light(o) { labels.collect(o.scene); return setupWardLight({ ...o, room }); },
      labels,
      update({ camera }) { labels.update(camera); },
      sleep: labels.sleep, dispose: labels.dispose,
      cutaway(props) { const c = createCutaway({ room, dims: ROOM }); c.setFree(props); c.addTrack(tracks); c.refresh(); return c; },
    };
  },
};
