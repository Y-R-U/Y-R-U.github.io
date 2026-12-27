// node tools/game/swan_cost.mjs [port] [emperor|swan]: triangles and draw calls of the park over there on High, all the way round from five spots
import { player, sleep } from './lib.mjs';
const [port, who = 'emperor'] = process.argv.slice(2), g = await player({ port, query: 'fresh=1&place=park&story=off&happen=none&quality=high', size: [390, 844] }), { ev, until } = g;
await until('window.__ready===true&&__ward.twin.open', 90000);
await ev(`(()=>{const G=__ward.game,b=G.happen.state.beside;G.episode.auto=false;G.thin.enabled=false;G.after.enabled=false;b.lost.in=['comb','bell','tin','hose','lid'];b.band.played=1;return 1})()`);
if (who === 'swan') { await ev(`(()=>{const G=__ward.game;G.happen.state.beside.complaint=Object.assign(G.happen.state.beside.complaint||{},{dark:5,at:1e9});G.save.write();return 1})()`); await ev(`__ward.game.go('home','start').then(()=>1)`); await until('window.__ready===true', 60000); await ev(`__ward.game.go('park','lawn').then(()=>1)`); await until('window.__ready===true&&__ward.twin.open', 60000); }
await ev(`__ward.game.episode.call('magic',{}).then(()=>1)`); await until(`__ward.twin.world==='magic'&&!__ward.twin.switching`, 9000); await sleep(400);
let T = 0, C = 0; const near = who === 'swan';
for (const [n, x, z] of [['front row', 0.5, -11.6], ['band path', -5, -10.5], ['lawn', 0, -1.5], ['fountain', 1, 19.5], ['jetty', -19, -4.6], ['ring east', 14, -4]]) {
  await ev(`(()=>{const q=__ward.world.nearestFree(${x},${z})||{x:${x},z:${z}};__ward.player.teleport(q.x,q.z);return 1})()`); await sleep(1500); await ev('__ward.game.fight.health=100;1');
  const r = await ev(`(async()=>{const i=__ward.renderer.info;let t=0,c=0,ty=0;for(let k=0;k<24;k++){__ward.rig.yaw=k/24*6.283;__ward.rig.pitch=0;for(let j=0;j<2;j++)await new Promise(requestAnimationFrame);if(i.render.triangles>t){t=i.render.triangles;ty=k}c=Math.max(c,i.render.calls)}return [t,c,ty,__ward.game.fight.mobs.list.length,__ward.game.fight.keeper?.mob.kind]})()`); console.log(n, JSON.stringify(r)); T = Math.max(T, r[0]); C = Math.max(C, r[1]);
}
console.log('most', T, C); void near; await g.end();
