// node tools/game/test_loop.mjs [port] [rounds] [out] [place]: the loop with real touches: make right, find the thin place, stand on it, fight, walk back onto it. Only the walking between is shortened
import { player, sleep } from './lib.mjs';
const [port = '9244', rounds = '10', out = '.', place = 'home'] = process.argv.slice(2), N = +rounds, g = await player({ port, out, query: `fresh=1&story=off&npc=mobs&locks=1&quality=low&place=${place}` }), { ok, ev, press, until } = g;
await until('window.__ready===true&&__ward.twin.open', 45000); await ev(`__ward.game.episode.auto=false;__ward.game.will.met();window.__born=[];1`);
await ev(`(()=>{const h=document.querySelector('#hud');new MutationObserver(l=>{for(const m of l)if(m.target.classList?.contains('born')&&!String(m.oldValue).includes('born'))__born.push(m.target.id)}).observe(document,{subtree:true,attributes:true,attributeFilter:['class'],attributeOldValue:true})})()`);
const seen = () => ev(`JSON.stringify([['#bHit','sword'],['#bSp0','spark'],['#bSp1','ice'],['#bSp2','bubble'],['#bSp3','heart'],['#bBook','book']].filter(([s])=>{const e=document.querySelector(s);return e&&!e.hidden&&getComputedStyle(e).display!=='none'}).map(q=>q[1]))`).then(JSON.parse);
const table = [], news = []; let before = [], twice = 0, lastSet = '', bad = 0, most = 0;
const stand = (dx = 0, dz = 0) => ev(`(()=>{const w=__ward,t=w.game.thin.at;w.player.teleport(t.x+${dx},t.z+${dz});w.rig.yaw=Math.atan2(${dx},${dz});return 1})()`);
for (let r = 1; r <= N; r++) {
  const t0 = Date.now(); if (r > 1) {
    ok(`${r}: closed after coming back`, !(await ev('__ward.game.thin.open'))); let taps = 0;
    while (taps < 9 && !(await ev('__ward.game.thin.open'))) {
      const id = await ev(`(()=>{const w=__ward,p=w.player.pos,l=w.twin.sim.list().filter(e=>e.step&&e.state!=='away'&&w.stage.place.roomAt(e.x,e.z)===w.stage.place.roomAt(w.game.thin.at.x,w.game.thin.at.z)).sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z));const e=l[0];if(!e){const q=w.twin.sim.list().filter(e=>!e.step&&w.stage.place.roomAt(e.x,e.z)==='yard')[3];q&&w.twin.hit(q.id,999,{x:0,z:1},'test');return ''}for(let a=0;a<6.3;a+=.4)for(const d of [.6,.9,1.3]){const x=e.x+Math.sin(a)*d,z=e.z+Math.cos(a)*d;if(w.world.free(x,z)&&w.game.tidyFrom(e.id,x,z)){w.player.teleport(x,z);w.rig.yaw=Math.atan2(x-e.x,z-e.z);return e.id}}w.twin.sim.repair(e.id,'player',true);return ''})()`);
      if (!id) { await sleep(300); continue; } const left = `__ward.twin.sim.list().filter(e=>e.step).length`; await until('__ward.game.offer?.id', 1500); const n = await ev(left); await press('#bUse', 60); taps++; if (!(await until(`${left}<${n}`, 2500))) { bad++; if (bad < 3) { console.log('     stuck', id, await ev(`JSON.stringify([__ward.game.offer,__ward.game.aside,__ward.game.busy,__ward.player.pos,__ward.player.hold,(e=>e&&[e.x,e.z,e.step,e.home])(__ward.twin.sim.get('${id}')),(b=>{const r=b.getBoundingClientRect(),t=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return [b.hidden,t?.id,t?.className,t?.parentElement?.id]})(document.querySelector('#bUse'))])`)); await g.shot('stuck' + bad); } }
    }
    ok(`${r}: open again after ${taps} taps`, await ev('__ward.game.thin.open'), await ev('JSON.stringify([__ward.game.thin.at.x,__ward.game.thin.at.z])')); if (r === 2) { await stand(1.5, 2.6); await sleep(1500); await g.shot('loop_open'); }
  }
  await stand(1.2, 1.6); await sleep(400); await stand(0.1, 0.1); const s0 = Date.now(); if (!ok(`${r}: standing there is enough`, await until(`__ward.twin.world==='magic'&&!__ward.twin.switching`, 12000), ((Date.now() - s0) / 1000).toFixed(1) + ' s')) break;
  const who = JSON.parse(await ev(`JSON.stringify(__ward.game.fight.mobs.list.map(m=>[m.kind,m.level]))`)); ok(`${r}: somebody is there`, who.length > 0, who.map(q => q.join('')).join(' ')); const set = who.map(q => q.join('')).sort().join(); if (set === lastSet) twice++; lastSet = set;
  const xp0 = await ev(`__ward.game.skills.xp('striking')`), l0 = await ev(`__ward.game.skills.level('striking')`), hit = await g.mid('#bHit'); let f0 = Date.now(), low = 1, was = await seen();
  // the thumb hits; the feet go to the nearest one
  while (Date.now() - f0 < 45000 && await ev(`__ward.twin.world==='magic'&&!__ward.twin.switching&&__ward.game.fight.mobs.list.some(m=>m.up)`)) {
    await ev(`(()=>{const w=__ward,p=w.player.pos,m=w.game.fight.mobs.list.filter(m=>m.up).sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z))[0];if(!m)return;const d=Math.hypot(m.x-p.x,m.z-p.z);w.rig.yaw=Math.atan2(p.x-m.x,p.z-m.z);if(d>2.2){const q=w.world.nearestFree(m.x+(p.x-m.x)/d*1.2,m.z+(p.z-m.z)/d*1.2);w.player.teleport(q.x,q.z)}})()`);
    await g.down(5, hit[0], hit[1]); await sleep(50); await g.up(5); await sleep(200); low = Math.min(low, await ev('__ward.game.fight.health/__ward.game.fight.most'));
    const now = await seen(); if (now.length > was.length) { news.push([r, now.filter(q => !was.includes(q))]); most = Math.max(most, now.length - was.length); was = now; if (news.length === 2) { await sleep(150); await g.shot('loop_new'); } }
  }
  const secs = (Date.now() - f0) / 1000; let way = 'by the thin place';
  if (await ev(`__ward.twin.world==='magic'&&!__ward.twin.switching`)) { await stand(1.7, 1.2); await sleep(500); await stand(0, 0); } if (!ok(`${r}: and back`, await until(`__ward.twin.world==='real'&&!__ward.twin.switching`, 14000))) break; const now = await seen(); void now;
  table.push([r, who.map(q => q.join('')).join(' '), secs.toFixed(0), Math.round(await ev(`__ward.game.skills.xp('striking')`) - xp0), l0 + '>' + await ev(`__ward.game.skills.level('striking')`), Math.round(low * 100), ((Date.now() - t0) / 1000).toFixed(0), way]); await sleep(300);
}
console.log('| round | creatures | fight s | xp | Striking | lowest health % | round s |'); for (const t of table) console.log('| ' + t.slice(0, 7).join(' | ') + ' |'); console.log('buttons', JSON.stringify(news));
ok('every round came to its end', table.length === N, table.length); ok('every tap put something right', bad === 0, bad); ok('never two new buttons at once', most <= 1, most); ok('seldom the same company', twice <= 1, twice); /* three rounds give 235 to 331, by who comes; level 4 needs about 270 */ ok('every round taught him something', table.every(t => t[3] > 0), table.map(t => t[3])); ok('the hero has grown', await ev(`__ward.game.skills.level('striking')`) >= 3);
await g.end();
