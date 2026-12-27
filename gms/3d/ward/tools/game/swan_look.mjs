// node tools/game/swan_look.mjs [port] [folder] [wide|tall] [pose,pose..]: the Night Swan over there, one picture for each of her movements
import { player, sleep } from './lib.mjs';
const [port, out = 'docs/pictures/swan', how = 'wide', only = ''] = process.argv.slice(2), g = await player({ port, out, query: 'fresh=1&place=home&story=off&happen=none&quality=high', size: how === 'wide' ? [844, 500] : [390, 844] }), { ev, until, ok } = g;
await until('window.__ready===true', 90000);
await ev(`(()=>{const G=__ward.game,b=G.happen.state.beside;G.episode.auto=false;b.lost.in=['comb','bell','tin','hose','lid'];b.band.played=1;b.complaint=Object.assign(b.complaint||{},{dark:5,at:1e9,quiet:1});return 1})()`);
await ev(`__ward.game.go('park','lawn').then(()=>1)`); await until('window.__ready===true&&__ward.twin.open&&!!__ward.game.fight.keeper', 60000); await ev('__ward.game.episode.auto=false;__ward.game.thin.enabled=false;1');
ok('she keeps the park tonight', await ev('__ward.game.fight.keeper.mob.kind') === 'swan', await ev('JSON.stringify([__ward.game.fight.keeper.boss.triangles,__ward.game.fight.keeper.mob.level])'));
await ev(`__ward.game.episode.call('magic',{}).then(()=>1)`); await until(`__ward.twin.world==='magic'&&!__ward.twin.switching`, 9000); await sleep(1200);
// name, state, attack, how far through, seconds before the picture, where the hero stands and looks from her: beside, before
const L = [['court', 'court', null, .1, 2, 1.6, 4.6], ['listens', 'court', null, .4, 1.5, -3.2, 2.2], ['rise', 'rise', null, .62, 1.2, 0.6, 4.6], ['face', 'face', null, 0, 1, 0.3, 3.4], ['peck_wind', 'wind', 'peck', .8, .8, 2.6, 2.4], ['peck', 'strike', 'peck', .5, .5, 2.9, 1.6], ['sweep_wind', 'wind', 'sweep', .85, .8, 0.4, 3.8], ['sweep', 'strike', 'sweep', .55, .5, 0.6, 4.0], ['glide', 'strike', 'glide', .5, 1.2, 2.6, 4.2], ['hiss_wind', 'wind', 'hiss', .95, 1.2, 0.3, 5.4], ['hiss', 'strike', 'hiss', .3, .6, 0.5, 5.2], ['call', 'lose', null, .5, 1.4, 1.0, 5.4], ['stuck', 'stuck', null, .4, 1, 1.4, 3.6], ['bare', 'bare', null, .3, 1.4, 0.8, 4.0], ['sit', 'sit', null, .2, 3, 2.4, 2.4], ['back', 'face', null, 0, 1, 1.2, -4.4]];
for (const [n, st, name, u, wait, side, fore] of L) { if (only && !only.split(',').includes(n)) continue;
  await ev(`(()=>{const w=__ward,k=w.game.fight.keeper.boss,b=k.b;w.game.fight.health=100;if(!k.brain.u0)k.brain.u0=k.brain.update;const st=${JSON.stringify(st)},a=${JSON.stringify(name)};
    b.x=1;b.z=-7.5;b.yaw=0.15;b.side=1;b.half=false;b.dignity=b.max;b.home.x=1;const s=Math.sin(b.yaw),c=Math.cos(b.yaw);w.player.teleport(b.x+s*${fore}+c*${side},b.z+c*${fore}-s*${side});
    k.brain.update=dt=>{b.state=st;b.name=a;b.attack=a?b.def.attacks[a]:null;b.t+=dt;b.u=${u};b.vx=b.vz=0;b.aim.yaw=b.yaw;b.aim.len=6;b.dist=3;};b.t=0;k.hx=1;
    w.rig.yaw=Math.atan2(w.player.pos.x-b.x,w.player.pos.z-b.z);w.rig.pitch=0.02;return 1})()`);
  await sleep(wait * 1000 + 300); await ev(`(()=>{const w=__ward,b=w.game.fight.keeper.boss.b;w.game.fight.health=100;w.rig.yaw=Math.atan2(w.player.pos.x-b.x,w.player.pos.z-b.z);w.rig.pitch=${st === 'sit' || st === 'court' ? -0.04 : 0.0};return 1})()`); await sleep(160); await g.shot(`swan_${how === 'wide' ? '' : 'tall_'}${n}`);
}
await g.end();
