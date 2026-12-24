// node tools/game/test_camps.mjs [port] [out]: at every fire of the park, the bush and the street, two or three wait beside it, at a level the hero is ready for
import { player, sleep } from './lib.mjs'; import { TUNE } from '../../js/game/tuning.js';
const [port, out] = process.argv.slice(2), W = '__ward', G = '__ward.game', C = TUNE.camps, Q = p => `fresh=1&npc=mobs&place=${p}`, g = await player({ port, out, query: Q('park') }), { ev, ok, until } = g;
for (const place of ['park', 'bush', 'road']) {
  if (place !== 'park') await g.reload(Q(place));
  await until('window.__ready===true', 60000); await until(`${W}.twin.open`, 60000); await ev(`${G}.episode.auto=false;${G}.skills.set('striking',6);1`);
  if (place === 'park') ok('the fires stand where the table says', await ev(`import('./js/skins/magic/park/scenery.js').then(m=>m.CAMPS.every(c=>${JSON.stringify(C.park)}.some(q=>q.id===c.id&&q.x===c.x&&q.z===c.z)))`));
  for (const c of C[place]) {
    await ev(`(()=>{const q=${W}.world.nearestFree(${c.x}+${c.x > 0 ? -4 : 4},${c.z}+${c.z > 0 ? -3 : 3});${W}.pose({x:q.x,z:q.z,yaw:Math.atan2(q.x-(${c.x}),q.z-(${c.z})),pitch:-.12,view:'first'});return 1})()`); await sleep(300);
    await ev(`${G}.episode.call('magic',{}).then(()=>1)`); await sleep(1500);
    const l = JSON.parse(await ev(`JSON.stringify(${G}.fight.mobs.list.filter(m=>m.up&&!m.def.boss).map(m=>[m.kind,m.level,Math.round(Math.hypot(m.x-(${c.x}),m.z-(${c.z}))*10)/10]))`)); ok(`${place} ${c.id}: company at the fire`, l.length >= c.n[0] && l.length <= c.n[1] && l.every(m => m[1] >= 1 && m[1] <= c.level[1] && m[2] < 9), l); await g.shot(`camp_${place}_${c.id}`);
    if (['nook', 'pines', 'gully', 'upper'].includes(c.id)) { // the first visit to a place has its own company as long as nobody was beaten there
      const blows = n => ev(`(async()=>{const F=${G}.fight,L=()=>F.mobs.list.filter(q=>q.up&&!q.def.boss);for(let i=0;i<${n}&&L().length;i++){const t=L()[0];F.fill();F.choose(t);const q=${W}.world.nearestFree(t.x+.9,t.z+.9);${W}.pose({x:q.x,z:q.z,yaw:Math.atan2(q.x-t.x,q.z-t.z),pitch:-.2});F.attack();await new Promise(r=>setTimeout(r,330))}return L().length})()`);
      await blows(2); await g.shot(`fight_${c.id}`); ok('and they can be beaten there', await blows(100) === 0);
    }
    await ev(`${G}.episode.call('real',{}).then(()=>1)`); await sleep(300); await ev(`${W}.twin.sim.repairAll('debug');${W}.twin.settle();1`);
  }
}
await g.end();
