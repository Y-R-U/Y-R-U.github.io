// A save from after the story, for tests of what goes on then. put(g, { place, level, ... }) writes it and loads the page with the story on.
import { sleep } from './lib.mjs';
import { ORDER as HOME } from '../../js/story/home/scenes.js';
import { ORDER as WALKS } from '../../js/story/walks/scenes.js';
import { TABLE, SKILLS } from '../../js/game/skills.js';
const all = l => Object.fromEntries(l.map(k => [k, 1]));
export function late({ place = 'home', at = null, level = 9, skills = {}, been = ['ward', 'home', 'bush', 'park', 'road'], coins = 0, bag = {}, lairs = {}, beside = {}, clock = 5400, more = {} } = {}) {
  return { version: 2, place, at, world: 'real', clock, places: Object.fromEntries(been.map(p => [p, { left: clock, sim: null }])), skills: Object.fromEntries(SKILLS.map(s => [s.id, TABLE[skills[s.id] ?? level]])), harm: null,
    hero: { health: 100, beaten: { kinds: { mouse: 20, rat: 20, thorn: 20 }, places: {} }, told: {}, bag: { slots: { pocketL: { id: 'blade', n: 1 } }, active: ['pocketL'], ground: {}, coins, ...bag } },
    story: { hero: 'man', done: true, own: 1, wear: 'casual', tone: {}, home: { done: all([...HOME, 'ride']), tone: {}, at: clock - 900 }, walks: { done: all(WALKS), tone: {}, at: clock - 900 }, nights: { tone: {}, used: {}, count: 0, backs: 0 } }, lairs, happen: { seen: {}, next: clock + 1e6, beside }, will: undefined, ...more };
}
export async function put(g, save, q = 'quality=high&happen=none') {
  await g.send('Page.navigate', { url: `http://127.0.0.1:${process.env.PORT || 8815}/gms/3d/ward/css/ward.css` }); await sleep(400);
  await g.ev(`localStorage.clear();localStorage.setItem('ward.world',${JSON.stringify(JSON.stringify(save))});1`); await g.send('Page.navigate', { url: `http://127.0.0.1:${process.env.PORT || 8815}/gms/3d/ward/index.html?${q}` }); await sleep(500);
  const r = await g.until('window.__ready===true&&__ward.twin.open', 90000); await g.ev(TOOLS); return r;
}
export const TOOLS = `window.T={at(x,z,a,b){const W=__ward,q=W.world.free(x,z)?{x,z}:W.world.nearestFree(x,z);W.player.teleport(q.x,q.z);if(a!==undefined)T.look(a,b)},look(x,z,h=0){const p=__ward.player.pos;__ward.rig.yaw=Math.atan2(p.x-x,p.z-z);__ward.rig.pitch=h;__ward.rig.snap?.()},said:id=>Object.keys(__ward.game.happen.state.beside[id]?.said||{}),kind:()=>__ward.game.fight.mobs.list.filter(m=>!m.guest).forEach(m=>{if(m.twin)__ward.twin.veil(m.twin,false);__ward.game.fight.mobs.remove(m)})};__ward.game.episode.auto=false;__ward.game.thin.enabled=false;__ward.setView('first');1`;
