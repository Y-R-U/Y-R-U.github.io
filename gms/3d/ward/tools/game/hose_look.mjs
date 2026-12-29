// Pictures of the Hosemaster in every pose.   node tools/game/hose_look.mjs [cdp port] [folder] [tall|wide] [high] [first|third] [comma list of names]
import { player, sleep } from './lib.mjs';
const [port = 9271, out = '/tmp/ward/hose', how = 'tall', q = 'high', view = 'first', only = ''] = process.argv.slice(2), want = only ? new Set(only.split(',')) : null, g = await player({ port: +port, out, query: 'fresh=1&place=home&at=yard&story=off&npc=mobs&happen=none&quality=' + q, size: how === 'wide' ? [844, 500] : [390, 844] }), { ev, until } = g;
await until('window.__ready===true&&__ward.twin.open', 90000); await until("!!__ward.game.fight.bossOf('hose')", 60000); await ev('__ward.game.episode.auto=false;1');
await ev("__ward.game.episode.call('magic',{}).then(()=>1)"); await until("__ward.twin.world==='magic'&&!__ward.twin.switching", 9000); await sleep(600);
await ev(`(()=>{const w=__ward,G=w.game,H=window.__h=G.fight.bossOf('hose'),b=H.b;G.fight.mobs.clear();window.__hp=setInterval(()=>{G.fight.health=999;for(const m of [...G.fight.mobs.list])if(!m.def.boss)G.fight.mobs.remove(m)},100);
  window.__see=(x,z,tx,tz,p)=>{w.pose({x,z});w.pose({yaw:Math.atan2(x-tx,z-tz),pitch:p,view:'${view}'});};
  // hold a pose: brain stands still, the picture goes on
  window.__hold=(o)=>{const u=H.brain.update;H.__u||=u;H.brain.update=()=>{Object.assign(b,o)};};window.__free=()=>{H.brain.update=H.__u};return 1})()`);
const shot = async (n, x, z, tx, tz, p, wait = 900) => { if (want && !want.has(n)) return; await ev(`__see(${x},${z},${tx},${tz},${p});1`); await sleep(view === 'third' ? wait + 700 : wait); await g.shot(n); };
await shot('court', 2.3, 2.1, 2.2, -0.6, -0.30); await shot('court_near', 1.7, 0.95, 2.4, -0.4, -0.50);
const at = `x:3.5,z:4.5,went:5.65,hang:0,half:false,missed:0`, aim = `aim:{x:2.2,z:2.8,yaw:Math.atan2(-1.2,-1.9),len:2.25}`, yaw = `yaw:Math.atan2(-1.2,-1.9)`, atk = n => `attack:__h.b.def.attacks.${n},name:'${n}'`;
await ev(`__h.brain.begin();1`); for (const [n, t] of [['rise1', 700], ['rise2', 700], ['rise3', 900]]) { await sleep(t - 300); await shot(n, 0.6, 3.0, 2.2, 1.4, -0.12, 200); }
for (const [n, o] of [['face', `state:'face',u:0`], ['bite_wind', `state:'wind',u:.8,${atk('bite')}`], ['bite', `state:'strike',u:.4,${atk('bite')}`], ['whip_wind', `state:'wind',u:.9,side:1,${atk('whip')}`], ['whip', `state:'strike',u:.30,side:1,${atk('whip')}`], ['spray_wind', `state:'wind',u:.75,${atk('spray')}`], ['spray', `state:'strike',u:.5,${atk('spray')}`], ['recover', `state:'recover',u:.2,${atk('bite')}`], ['kink', `state:'face',u:0,missed:1`], ['knot', `state:'stuck',u:.4`], ['half', `state:'lose',u:.8`], ['bare', `state:'bare',u:.4`], ['lie', `state:'lie',u:1`]]) {
  if (want && !want.has(n)) continue; await ev(`__hold({${at},${yaw},${aim},${o}});1`); await shot(n, 1.85, 2.2, 3.4, 4.7, n === 'lie' ? -0.42 : -0.12);
}
await ev('clearInterval(__hp);1'); await g.end();
