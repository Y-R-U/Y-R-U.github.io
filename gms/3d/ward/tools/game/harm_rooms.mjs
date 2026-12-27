// node tools/game/harm_rooms.mjs [port] [runs]: what a visit does to the house from every way over at home, in points of js/game/harm.js, and what would follow. Scripted players (bots.js), the company the game itself chooses
import fs from 'node:fs';
import { player } from './lib.mjs';
import { TUNE } from '../../js/game/tuning.js';
import { judge } from '../../js/game/after.js';
const [port = '9261', runs = '8'] = process.argv.slice(2), g = await player({ port, query: 'fresh=1&npc=mobs&quality=low&place=home&at=yard' }), { ev, ok } = g, level = 12; let worst = 0, stuck = 0;
await ev(`(async()=>{__ward.game.episode.auto=false;await __ward.game.episode.call('magic',{});return 1})()`); await ev(fs.readFileSync(new URL('./bots.js', import.meta.url), 'utf8'));
console.log('| spot | room | won | seconds | points, mean | worst | left lying | half tidied | three visits, half tidied |\n|---|---|---|---|---|---|---|---|---|');
for (const [x, z] of TUNE.thin.at.home) {
  const r = await ev(`(()=>{const w=__ward,h=w.game.harm,sum=()=>h.of('home').owed+h.of('yard').owed,l=[];const room=w.stage.place.roomAt(${x},${z});for(let i=0;i<${runs};i++){w.twin.repairAll('debug');w.twin.settle();const a=sum(),f=Bots.fight({natural:6+i,skill:i%2?'mid':'low',level:${level},seed:i+3,at:{x:${x},z:${z},yaw:i,pitch:0},max:90});l.push({n:sum()-a,won:f.won,t:f.t,left:f.left,who:f.crowd.map(q=>q[0]).join('+')})}return {room,l}})()`), n = r.l.map(q => q.n), mean = n.reduce((a, b) => a + b, 0) / n.length, c = (v, carried = 0) => judge({ place: 'home', left: v[0], tidied: v[1], seen: true, carried, total: 30, done: 12 }).what, count = (f) => { const o = {}; for (const v of n) { const k = f(v); o[k] = (o[k] || 0) + 1; } return Object.entries(o).map(q => q.join(' ')).join(', '); };
  console.log(`| ${x}, ${z} | ${r.room} | ${r.l.filter(q => q.won).length} of ${runs} | ${(r.l.reduce((a, q) => a + q.t, 0) / runs).toFixed(0)} | ${mean.toFixed(1)} | ${Math.max(...n).toFixed(1)} | ${count(v => c([v, 0]))} | ${count(v => c([v / 2, v / 2]))} | ${count(v => c([v / 2, v / 2], v * 1.5))} |`); if (r.room !== 'yard') { worst = Math.max(worst, ...n); stuck += r.l.filter(q => !q.won && q.t >= 90).length; console.log('    ' + r.l.map(q => q.who + ' ' + q.n.toFixed(1) + (q.left ? ' left ' + q.left : '')).join('; ')); }
}
ok('no single visit indoors leads to the station', worst < TUNE.after.from.station, worst); ok('nobody stands behind the furniture for ever', stuck < 2, stuck); await g.end();
