// node tools/game/sim_camps.mjs [port] [file] [places] [levels] [runs]: every open place at several hero levels, whoever the game itself sends, against the same scripted player with and without stepping aside. Table to the screen, every fight to `file`
import fs from 'node:fs';
import { player, sleep } from './lib.mjs'; import { TUNE } from '../../js/game/tuning.js';
const [port = '9244', file = '/tmp/camps.json', places = 'home,bush,road,park', levels = '3,8,14,18,25', runs = '2'] = process.argv.slice(2), all = [];
const HOME = [{ id: 'patio', x: 1.6, z: 5.0 }, { id: 'lawn', x: -1.5, z: 7.5 }, { id: 'shed', x: -4.4, z: 5.2 }];
console.log('| place | hero | camp | creatures | creature level | won, steps aside | won, does not | seconds | lowest health, steps aside | lowest, does not |\n|---|---|---|---|---|---|---|---|---|---|');
for (const place of places.split(',')) {
  const g = await player({ port, query: `fresh=1&story=off&npc=mobs&quality=low&place=${place}` }), { ev } = g; await g.until('window.__ready===true&&__ward.twin.open', 60000); await ev(`(async()=>{__ward.game.episode.auto=false;await __ward.game.episode.call('magic',{});return 1})()`); await ev(fs.readFileSync(new URL('./bots.js', import.meta.url), 'utf8'));
  const spots = place === 'home' ? HOME : TUNE.camps[place].map(c => ({ id: c.id, x: c.x + (c.x > 0 ? -4 : 4), z: c.z + (c.z > 0 ? -3 : 3), cx: c.x, cz: c.z }));
  for (const L of levels.split(',').map(Number)) for (const c of spots) {
    const r = {}; for (const skill of ['feet', 'fists']) { r[skill] = []; for (let i = 0; i < +runs; i++) { const o = await ev(`(()=>{const n=__ward.game.fight.mobs.brain.nav;n.ready();const q=n.openSpot(${c.x},${c.z},0.3);__ward.setView?.('first');return Bots.fight({natural:30,skill:'${skill}',level:${L},seed:${i + 3 + L},max:110,at:{x:q.x,z:q.z,yaw:${c.cx === undefined ? 0.4 : `Math.atan2(q.x-(${c.cx}),q.z-(${c.cz}))`},pitch:-.1}})})()`); if (o?.odd) console.log('     not a fight: the world changed', place, L, c.id); else if (o) { r[skill].push(o); all.push({ place, L, camp: c.id, skill, ...o }); } else console.log('     no answer', place, L, c.id, g.errors.at(-1)?.slice(0, 200)); } }
    console.log(row(place, L, c.id, r.feet, r.fists));
  }
  await g.close();
}
function row(p, L, id, a, b) { const m = (l, f) => l.length ? l.reduce((s, q) => s + f(q), 0) / l.length : 0, both = [...a, ...b], lv = both.flatMap(q => q.crowd.map(c => c[1])), win = l => `${l.filter(q => q.won).length}/${l.length}${l.some(q => !q.won && q.hp) ? ' (time)' : ''}`; return `| ${p} | ${L} | ${id} | ${m(both, q => q.crowd.length).toFixed(1)} | ${Math.min(...lv)}-${Math.max(...lv)} | ${win(a)} | ${win(b)} | ${m(both, q => q.fight).toFixed(0)} | ${m(a, q => q.low).toFixed(0)}% | ${m(b, q => q.low).toFixed(0)}% |`; }
console.log("\nin short"); for (const p of places.split(',')) for (const L of levels.split(',').map(Number)) { const l = all.filter(q => q.place === p && q.L === L); console.log(row(p, L, 'all', l.filter(q => q.skill === 'feet'), l.filter(q => q.skill === 'fists'))); }
fs.writeFileSync(file, JSON.stringify(all)); await sleep(50); process.exit(0);
