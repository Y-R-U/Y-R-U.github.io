// node tools/game/test_unlock.mjs [port] [out]: buttons come one by one; saves from before keep everything; the way home from the bush is walked with a thumb
import { player, sleep } from './lib.mjs';
import { createUnlocks, NAMES } from '../../js/game/unlock.js';
const [port = '9244', out = '.'] = process.argv.slice(2);
const g = await player({ port, out, query: 'fresh=1&story=off&npc=off&locks=1&place=bush&at=start' }), { ok, ev, until } = g;
{ const got = [], d = {}, u = createUnlocks({ data: d, old: false, show: n => got.push(n) }); const s = { place: 'home', hp: 1, engaged: true, level: 1, ember: 1, shaping: 1 }, run = (sec, o) => { for (let t = 0; t < sec; t += 0.5) { const n = u.need(0.5, { ...s, ...o }); if (n) u.give(n); } };
  ok('a new hero has a sword and nothing else', NAMES.filter(n => u.has(n)).join() === 'sword'); u.visit(); run(5); ok('the spark comes first', got.join() === 'spark_bolt', got); u.wound(); run(10, { hp: 0.4 }); ok('the heart when it hurts', got.at(-1) === 'heal_swirl' && got.length === 2, got); run(10, { level: 3, engaged: false }); ok('not two in one breath', got.length === 2, got); u.visit(); run(80, { level: 3, engaged: false }); ok('then the book', got.at(-1) === 'book', got); for (let i = 0; i < 4; i++) u.wound(); for (let i = 0; i < 5; i++) { u.visit(); run(80, { level: 9, hp: 0.7, engaged: false, ember: 5, shaping: 9 }); } ok('and in the end all of it, each once', new Set(got).size === 6 && got.length === 6, got);
  const o = createUnlocks({ data: {}, old: true }); ok('an old save keeps everything', NAMES.every(n => o.has(n))); }
await until('window.__seen===true', 45000); await sleep(3000); const y0 = await ev('(()=>{__ward.game.begin();return __ward.rig.yaw})()'); await sleep(300); await g.shot('arrive_0'); await until('window.__ready===true', 45000); const G = '__ward.game', has = () => ev(`JSON.stringify(${JSON.stringify(NAMES)}.filter(n=>${G}.unlocked(n)))`).then(JSON.parse);
ok('new game: the sword', (await has()).join() === 'sword', await has());
// the glance past the gate, and the walk home
await sleep(3000); const y1 = await ev('__ward.rig.yaw'); ok('the eyes pass the gate, then look ahead', Math.abs(y0 - y1) > 1.5 && Math.abs(Math.sin((y1 + 1.5) / 2)) < 0.05, [y0, y1]);
await ev('__ward.rig.yaw=1.7;__ward.rig.pitch=0;1'); await sleep(300); await g.shot('gate_seen'); const t0 = Date.now(); await g.down(3, 80, 700); await g.move(3, 80, 640); const got = await until("!document.querySelector('#bUse').hidden&&document.querySelector('#bUse span').textContent==='Go home'", 9000); await g.up(3); ok('a few steps up the path are enough', got, ((Date.now() - t0) / 1000).toFixed(1) + ' s'); await g.shot('gate_offer'); await sleep(200); await g.press('#bUse'); ok('and one is home', await until("__ward.stage?.place.id==='home'&&!__ward.game.busy", 45000));
await ev(`${G}.unlock('spark_bolt');1`); await ev(`${G}.keep?.();1`); await sleep(2500);
await g.reload('story=off&npc=off&locks=1'); ok('kept over a reload', (await has()).join() === 'sword,spark_bolt', await has());
ok('unknown names do nothing', await ev(`${G}.unlock('nonsense')`) === false);
await g.end();
