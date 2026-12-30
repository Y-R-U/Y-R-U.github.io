// The unfinished flats behind the street works, three floors in one place. Why, and the map: docs/SITE.md. Shape of this description: js/places/index.js.
import * as THREE from 'three';
import { SEAT, BOUNDS, ROOMS, WALLS, OPENINGS, PORTALS, SUN, C, STEP, FLOORS, SPAWNS, DOORS, solids, roomAt, storey } from './plan.js';
import { PLACEMENTS, WALL_MOUNTED, AFTERMATH } from './layout.js';
import { KINDS_SITE } from './kinds.js';
import { LIGHT, SKY } from './look.js';
import { propBuilder } from '../kit.js';
import { defineKinds } from '../real.js';
import { PROPS } from './props.js';
import { buildShell } from './shell.js';
import { FLOOR } from './court.js';

const CUTS = ['n0', 's0', 'e0', 'w0', ...WALLS.map(w => w.id).filter(id => !['n0', 's0', 'e0', 'w0'].includes(id))].map(id => WALLS.find(w => w.id === id)).map(w => ({ id: w.id, i: w.i, axis: w.axis, at: (w.line[0] + w.line[1]) / 2 }));
const buildProp = propBuilder(PROPS, KINDS_SITE), HOSTS = { f0: 'yard', f1: 'yard', f2: 'yard', day: 'day', night: 'night' }, OF = { f0: 0, day: 0, f1: 1, night: 1, f2: 2 };
export default {
  buildProp, id: 'site', title: 'Unfinished flats', bounds: BOUNDS, rooms: ROOMS, roomAt, storey, walls: WALLS, openings: OPENINGS, portals: PORTALS, seed: 23,
  floorAreas: Object.entries(ROOMS).map(([id, r]) => ({ id, rect: r.box, surface: r.surface, open: !!r.open })),
  placements: PLACEMENTS, wallMounted: WALL_MOUNTED, states: { tidy: [], aftermath: AFTERMATH }, spawns: SPAWNS, doors: DOORS,
  // the hoist wants its key
  bars: (d, D) => !!d.lift && !D.site?.key,
  skin: async () => (await import('../../skins/magic/site/index.js')).skin,
  folk: async o => (await import('./folk.js')).createFolk(o),
  // the top floor belongs to somebody
  async other(o) { const [{ createLandlord }, { skin }, { volC, volD }, { BOX }] = await Promise.all([import('../../mobs/lord/index.js'), import('../../skins/magic/site/index.js'), import('../../skins/magic/site/light.js'), import('../../skins/magic/site/world.js')]); return createLandlord({ ...o, ...FLOOR, light: skin.mobLight, fires: { c: volC, d: volD, min: BOX.min, size: BOX.size }, seen: () => o.hero.z > 8.3 }); },
  lair: { id: 'lord', thing: 'tarp1', lamp: 'tarp1', leaves: 'tarpmess1', rest: { x: -5.0, z: C[2] - 5.4, yaw: Math.PI / 2 }, hush: 'tarpmess1', yet: () => true, gone: true, creep: ['tarpfold1', 'tarpfold2', 'tarpfold3', 'tarpfold4'], candle: async () => (await import('../../mobs/candle.js')).createCandle({ x: SEAT.x - 0.55, y: 1.09, z: SEAT.z + 0.62 }) },
  // whoever lives in what: js/mobs. Only kinds that other places have too
  mobs: [{ kind: 'mouse', twin: 'brickstack1', level: 7 }, { kind: 'rat', twin: 'bucket1', level: 6 }, { kind: 'rat', twin: 'drum1', level: 7 }, { kind: 'mouse', twin: 'cablereel1', level: 7 }, { kind: 'rat', twin: 'drum4', level: 8 }, { kind: 'mouse', twin: 'officedesk1', level: 8 },
    { kind: 'mouse', twin: 'cablereel2', level: 8 }, { kind: 'rat', twin: 'bathtub1', level: 8 }, { kind: 'mouse', twin: 'brickstack3', level: 9 }, { kind: 'rat', twin: 'drum5', level: 9 },
    { kind: 'thorn', twin: 'rebar1', level: 9 }, { kind: 'thorn', twin: 'starters7', level: 10 }, { kind: 'thorn', twin: 'starters3', level: 11 }, { kind: 'rat', twin: 'drum6', level: 10 }, { kind: 'thorn', twin: 'rebar2', level: 10 }, { kind: 'mouse', twin: 'pallet3', level: 10 }],
  passes: { low: 90, medium: 180, high: 280, ultra: 480 }, relight: false,
  light: LIGHT, sun: SUN, sky: SKY,
  build({ quality = 'high' } = {}) {
    defineKinds(KINDS_SITE, PROPS); const s = buildShell({ quality }), hosts = {}; for (const [h, l] of Object.entries(HOSTS)) { const g = new THREE.Group(); g.name = h; g.userData.lightHost = l; hosts[h] = g; } let at = -1;
    const show = i => { if (i === at) return; at = i; s.floors.forEach((g, j) => { g.visible = j === i; }); s.decks.forEach((g, j) => { g.visible = j === i; }); s.lids.forEach((g, j) => { g.visible = j === i; }); s.outside.position.set(0, -i * STEP, C[i]); }; show(1);
    return {
      group: s.root, floor: s.floor, ceiling: s.ceiling, hosts, solids: solids(), buildProp, merge: [...CUTS.map(c => s.groups[c.id]), ...s.lids, ...Object.values(hosts)],
      cutWalls: CUTS.map(c => ({ ...c, group: s.groups[c.id] })), hostOf: p => p.on ? s.groups[p.on] : hosts[ROOMS[roomAt(p.x, p.z)].host],
      lightWalls: px => s.light.map(r => ({ ...r, px: r.px.map(v => v * px / 1024) })),
      portalBox(id) { const o = OPENINGS.find(q => q.id === id), w = WALLS.find(q => q.id === o.wall), z = w.axis === 'z'; return new THREE.Box3(new THREE.Vector3(z ? o.at - o.w / 2 : w.line[0], o.y0, z ? w.line[0] : o.at - o.w / 2), new THREE.Vector3(z ? o.at + o.w / 2 : w.line[1], o.y1, z ? w.line[1] : o.at + o.w / 2)); },
      // only the floor one stands on
      update({ here, seen }) { const i = here ? FLOORS.findIndex(l => l.includes(here)) : at; show(i); for (const r of [...seen]) if (!FLOORS[i].includes(r)) seen.delete(r); for (const h in hosts) if (OF[h] !== i) hosts[h].visible = false; },
    };
  },
};
