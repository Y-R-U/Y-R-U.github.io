import { prepareLight } from './light/radiance.js';
// Every place the game can go to. loadPlace(id, { state }) resolves to one description, the same shape for a house, a street or a park:
//   id, bounds { w, d, h, wall }       the whole place, centred on the origin
//   rooms { id: { box, cell, host, surface, open } }, roomAt(x, z), floorAreas [{ id, rect, surface, open }]
//   walls, openings, portals           plan of the building, for the light and for deciding what can be seen
//   placements, wallMounted, states, state   what stands where; states are lists of blows (see state.js)
//   spawns { name: { x, z, yaw } }, doors [{ id, from, to, x, z, w, open }]
//   light, sun { dir, color }, sky     lighting settings
//   doors with `to` and `at` (a spawn there) can be left through; several in one spot are offered together, each by its `way`;
//   folk(o) -> who is about in reality, see js/places/park/folk.js; mobs [{ kind, twin, level }]; title, seed, people, mirror: optional
//   prepare()                          optional: starts the painting that build() and the light will ask for in the worker; { rooms, things, light } are promises
//   build({ renderer, quality })       -> { group, floor, ceiling, cutWalls, hosts, hostOf(p), solids, lightWalls(px), buildProp, update(dt, info) }
// A place may bring its own light(), cutaway(props), merge list, placed(p, object) and air (see js/twin/air.js) in what build() returns; the ward does.
//   skin: () => Promise of the place's magical look, all parts optional:
//     { key, glsl, uniforms } see useLook in js/twin/look.js      forms { kind: form } as in js/skins/magic/index.js, registered before the things are placed
//     air { fixed, drips, dome, motes, lamps(list) } see js/twin/air.js      enter({ scene, built, place, quality }) once the shell stands, leave()
// stage.js turns such a description into a playable scene.
const PLACES = { ward: () => import('./ward/index.js'), home: () => import('./home/index.js'),
  bush: () => import('./bush/index.js'), park: () => import('./park/index.js'), station: () => import('./station/index.js'), unit: () => import('./unit/index.js'), road: () => import('./road/index.js'), site: () => import('./site/index.js'), docks: () => import('./docks/index.js') };
// The real drive home (docs/WORLD.md): only with ?place=drive as long as DRIVE is off
export const DRIVE = false; if (DRIVE || new URLSearchParams(globalThis.location?.search || '').get('place') === 'drive') PLACES.drive = () => import('./drive/index.js');
// The town on foot (docs/WORLD.md): only with ?place=town, or ?town=1 for the story with the town in it, as long as TOWN is off. Then the doors of the other places lead into its streets
export const TOWN = false, asked = new URLSearchParams(globalThis.location?.search || ''), walks = TOWN || asked.get('place') === 'town' || asked.get('town') === '1'; if (walks) PLACES.town = () => import('./town/index.js');
// Some places work out their land when their modules are first read. early(): those modules one at a time, with a frame between them, while another place is played (the long ones wait by themselves between frames)
const LAND = { bush: [() => import('./bush/plan.js'), () => import('./bush/layout.js')], park: [() => import('./park/plan.js'), () => import('./park/layout.js')],
  road: [() => import('./park/plan.js'), () => import('./road/layout.js')], site: [() => import('./park/plan.js'), () => import('./road/plan.js')] };
export async function early(id, turn) { for (const f of LAND[id] || []) { await f(); await turn(true); } return loadPlace(id); }
export const placeIds = Object.keys(PLACES);
export async function loadPlace(id, { state = 'tidy' } = {}) {
  if (!PLACES[id]) throw new Error('no such place: ' + id);
  const place = (await PLACES[id]()).default; if (!(state in place.states)) throw new Error(`${id} has no state ${state}`);
  prepareLight(place); place.prepare?.();
  if (walks) return (await import('./town/doors.js')).outside({ ...place, state });
  return { ...place, state };
}
