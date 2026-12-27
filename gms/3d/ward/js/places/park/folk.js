// Who is about in the park, in reality: Merv the gardener, and the ducks, ibises and the dog walker. js/main.js makes them after the picture has opened.
//   { group, bodies(), warm, gardener, life, update(dt, hero, camera), dispose() }    say(text, kind, index): a line of Merv's, for the subtitles
import * as THREE from 'three';
import { createParkLife } from './life.js';
import { createWhite } from './white.js';
import { createThief } from '../../mobs/ibis/thief.js';
import { groundAt } from './plan.js';
import { createGardener, LINES } from '../../people/gardener.js';
export async function createFolk({ camera, surface, world, player, twin, lighting, quality, labels, warm = 0, turn, prepare, say, busy, data, sound }) {
  const group = new THREE.Group(); group.name = 'folk'; group.userData.dynamic = true; await turn(true);
  const life = await createParkLife({ turn, scene: group, world, lighting: { adopt: lighting.adopt, addBody: lighting.addBody }, quality, paint: o => twin.paintPerson(o, true) }); await turn(true);
  const gardener = await createGardener({ scene: group, camera, surface, world, player, twin, quality, labels, warm, turn, adopt: o => { twin.paintPerson(o, true); lighting.adopt(o); } });
  const white = await createWhite({ data, group, turn, world, adopt: o => { twin.paintPerson(o, true); (lighting.addBody || lighting.adopt)(o); }, sound }); await turn(true);
  const thief = createThief({ scene: group, groundAt, adopt: o => { twin.paintPerson(o, true); lighting.adopt(o); } }); await turn(true);
  const say0 = gardener.say, told = {}; let now = 0; gardener.say = (kind = 'greet', force = false) => { if (!force && now - (told[kind] ?? -999) < 170) return null; const l = say0(kind, force); if (l) told[kind] = now; return l; };      // his own words need a rest, unless he is asked
  gardener.onLine = (text, kind) => say(text, kind, LINES[kind]?.indexOf(text) ?? 0); gardener.busy = busy; await turn(true); await prepare(group);
  return { group, gardener, life, white, get warm() { return gardener.warm; }, bodies: () => gardener.bodies(), quiet(v) { gardener.quiet = v; }, update(dt, hero, cam) { now += dt; life.update(dt, hero, cam); gardener.update(dt); thief.update(dt); white?.update(dt, hero, cam); },
    // whoever was the Emperor a moment ago: an ibis in front of the hero, off with half a sandwich
    thief(p, yaw, kind) { if (kind === 'swan') { white?.cross(); return; } const s = Math.sin(yaw), c = Math.cos(yaw), q = world.nearestFree(p.x - s * 3.2, p.z - c * 3.2) || p; thief.play({ x: q.x, z: q.z }, { x: -s * 0.8 + c * 0.6, z: -c * 0.8 - s * 0.6 }); }, get stealing() { return thief.busy; },
    dispose() { white?.dispose(); thief.dispose(); life.dispose(); gardener.dispose(); group.removeFromParent(); } };
}
