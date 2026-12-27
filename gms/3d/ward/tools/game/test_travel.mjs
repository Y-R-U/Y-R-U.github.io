// node tools/game/test_travel.mjs [port] [out] [trips] [npc]: through the doors and back by touch, and whether the graphics card gets everything back
import { player, sleep } from './lib.mjs';
const [port, out, trips = '10', npc = 'off'] = process.argv.slice(2), g = await player({ port, out, query: 'fresh=1&npc=' + npc }), { ev, ok } = g;
const mem = () => ev('(()=>{const s=__ward.stats();return {geometries:s.geometries,textures:s.textures,programs:s.programs}})()');
await ev('__ward.game.episode.auto=false'); ok('wakes in the ward', await ev("__ward.stage.place.id==='ward'")); await sleep(500);
ok('no door offered at the bed', !await g.mid('#bUse')); await ev("__ward.pose({x:0.9,z:3.9,yaw:Math.PI})"); await sleep(300); ok('the door says where it leads', await ev("document.querySelector('#bUse span').textContent==='Go home'") && await g.mid('#bUse'));
await g.press('#bUse'); const t0 = Date.now(); ok('the picture of the next place covers it', await g.until("!document.querySelector('#loading').hidden&&!document.querySelector('#loading').classList.contains('off')&&/home-[pl].webp/.test(document.querySelector('#lidT').style.backgroundImage)", 3000)); await sleep(500); await g.shot('travel_dark');
ok('arrives at home', await g.until("!__ward.game.busy&&__ward.stage?.place.id==='home'", 40000), `${Date.now() - t0} ms`); await sleep(1200); await g.shot('home_first');
ok('at the front door', await ev('Math.hypot(__ward.player.pos.x+0.3,__ward.player.pos.z+10.9)<0.6')); const log = [];
await ev("(()=>{const n=__ward.twin.sim.list().find(e=>!e.step&&e.max<=40);window.__hit=n.id;__ward.twin.hit(n.id,999,{x:1,z:0},'debug')})()"); await sleep(1500);
for (let i = 0; i < +trips; i++) { const to = i % 2 ? 'home' : 'ward'; await ev(`__ward.go('${to}',${i % 2 ? "'frontDoor'" : "'door'"})`); await g.until('window.__ready', 60000); await sleep(300); log.push({ to, ...await mem() }); }
const w = log.filter(l => l.to === 'ward'), h = log.filter(l => l.to === 'home'); console.log('ward', JSON.stringify(w)); console.log('home', JSON.stringify(h));
for (const [n, l] of [['ward', w], ['home', h]]) if (l.length > 1) ok(`${n}: nothing piles up`, l.at(-1).geometries === l[0].geometries && l.at(-1).textures === l[0].textures && l.at(-1).programs <= l[0].programs + 2);
if (+trips % 2) await ev("__ward.go('home','frontDoor')"); ok('what broke at home is still broken', await ev('__ward.twin.sim.get(window.__hit).step>0'));
await ev("__ward.game.episode.auto=false;__ward.go('ward','door')"); await g.until('window.__ready', 60000); ok('the place just left is kept', await ev("__ward.kept.has('home')")); await ev('__ward.kept.clear()'); const end = await mem(); await g.reload('fresh=1&npc=' + npc); await sleep(npc === 'off' ? 400 : 4000); const fresh = await mem(); console.log('after trips', JSON.stringify(end), 'fresh page', JSON.stringify(fresh));
ok('no more memory than a fresh page', end.geometries <= fresh.geometries + 12 && end.textures <= fresh.textures + 8); await g.end();
