// node tools/game/test_story.mjs [port] [out] [win|lose]: one whole round, played with fingers
import { player, sleep } from './lib.mjs';
const [port, out, part = 'win'] = process.argv.slice(2), g = await player({ port, out, query: 'fresh=1&npc=mobs' }), { ev, ok } = g, W = '__ward', G = '__ward.game';
// longest and typical frame, and shaders built, since the last call
await ev(`(()=>{window.fr=[];let l=0;const f=n=>{if(l)fr.push(n-l);l=n;requestAnimationFrame(f)};requestAnimationFrame(f)})()`);
const frames = async name => { const r = await ev(`(()=>{const a=fr.splice(0).sort((x,y)=>x-y);return {n:a.length,typical:+a[a.length>>1]?.toFixed(1),p95:+a[a.length*.95|0]?.toFixed(1),worst:+a.at(-1)?.toFixed(1),over50:a.filter(x=>x>50).length,programs:${W}.stats().programs,ratio:+${W}.stats().pixelRatio.toFixed(2),calls:${W}.stats().calls,tris:${W}.stats().triangles}})()`); console.log('     frames', name, JSON.stringify(r)); return r; };
await sleep(800); await frames('at the bed');
ok('wakes by the bed, in reality', await ev(`${W}.stage.place.id==='ward'&&${W}.twin.world==='real'&&Math.hypot(${W}.player.pos.x+1.62,${W}.player.pos.z-2.05)<.4`));
ok('reality shows no health, attack or spells', !await g.mid('#bHit') && !await g.mid('#life') && !await g.mid('#bSp0')); const p0 = await ev(`${W}.stats().programs`);
await ev(`${G}.episode.auto=false;void ${G}.episode.call('magic',{warn:2.5})`); await sleep(1500); ok('it can be felt coming', await ev(`${W}.twin.unease>0.1&&${W}.twin.world==='real'`)); await g.shot(part + '_sense');
ok('the world changes', await g.until(`${W}.twin.world==='magic'&&!${W}.twin.switching`, 9000)); await frames('sense and switch'); ok('now there is a bar and buttons', await g.mid('#bHit') && await g.mid('#life') && await g.mid('#bSp3'));
ok('no thing is seen beside its creature', await ev(`${G}.fight.mobs.list.every(m=>!m.up||!m.twin||${W}.twin.isVeiled(m.twin))`));
// stand in front of the first mouse
await ev(`(()=>{const m=${G}.fight.mobs.list[0];for(let k=0;k<16;k++){const t=k/16*6.283,x=m.x+Math.sin(t)*1.7,z=m.z+Math.cos(t)*1.7;if(${W}.world.free(x,z)){${W}.pose({x,z,yaw:Math.atan2(x-m.x,z-m.z),pitch:-.2});break}}})()`); await sleep(400);
const st = () => ev(`(()=>{const f=${G}.fight;return {hp:Math.round(f.health),target:f.target?.kind,up:f.mobs.list.filter(m=>m.up).length,down:f.down,world:${W}.twin.world}})()`);
if (part === 'win') {
  await ev('fr.length=0'); const t0 = Date.now(); let blows = 0, casts = 0; const yaw0 = await ev(`${W}.rig.yaw`);
  // move, look and attack with three fingers at once
  await g.down(1, 76, 760); await g.move(1, 76, 735); await g.down(2, 200, 330); const h = await g.mid('#bHit'); await g.down(3, h[0], h[1]); for (let i = 1; i < 7; i++) { await g.move(2, 200 + i * 5, 330); await sleep(30); }
  const three = await ev(`({held:${G}.ui.held,move:${W}.input.movement().active,yaw:${W}.rig.yaw})`); ok('move, look and attack at once', three.held && three.move && Math.abs(three.yaw - yaw0) > 0.02, three); await g.shot('win_three'); await g.up(1); await g.up(2); await g.up(3);
  while (Date.now() - t0 < 60000) { const s = await ev(`(()=>{const f=${G}.fight,m=f.mobs.list[0];return {won:!m||!m.up,t:f.target?.id,hp:f.health,far:m?Math.hypot(m.x-${W}.player.pos.x,m.z-${W}.player.pos.z):0,down:f.down}})()`); if (s.won || s.down) break; if (s.hp < 55 && await g.press('#bSp3')) casts++; if (blows % 5 === 2) { await g.press('#bSp0'); casts++; } await g.press('#bHit', 40); blows++; await sleep(260); if (blows === 4) await g.shot('win_fight'); if (s.far > 2.4) { await ev(`(()=>{const m=${G}.fight.mobs.list[0];${W}.rig.yaw=Math.atan2(${W}.player.pos.x-m.x,${W}.player.pos.z-m.z)})()`); await g.down(1, 76, 760); await g.move(1, 76, 715); await sleep(350); await g.up(1); } }
  const s = await st(); ok('beats the mouse', await ev(`!${G}.fight.mobs.list[0]?.up||${G}.fight.mobs.list[0].kind!=='mouse'`) && !s.down, { ...s, blows, casts, seconds: (Date.now() - t0) / 1000 }); const f = await frames('the fight'); ok('no shader built during play', f.programs === p0, `${p0} -> ${f.programs}`); await g.shot('win_won');
  ok('skills grew', await ev(`${G}.skills.xp('striking')>0&&${G}.skills.xp('beastlore')>0&&${G}.skills.xp('embercraft')>0`), await ev(`JSON.stringify(${G}.skills)`));
  await ev(`(()=>{const f=${G}.fight;for(const m of [...f.mobs.list].slice(1))f.mobs.remove(m);${G}.episode.auto=true})()`);
} else {
  await ev(`${G}.fight.health=9;void 0`); await sleep(100); ok('low health shows', await ev("document.querySelector('#life').className.includes('low')")); ok('is beaten', await g.until(`${G}.fight.down>0`, 25000), await st()); await sleep(500); await g.shot('lose_down'); ok('cannot fight on', await ev(`${G}.fight.attack()===false`));
}
ok('wakes up in reality', await g.until(`${W}.twin.world==='real'&&!${W}.twin.switching`, 25000)); await sleep(2600); await frames('coming back'); await g.shot(part + '_back');
ok('the fight is over for the hands', !await g.mid('#bHit') && await ev(`!${G}.fight.active&&!document.querySelector('#fight:not([hidden])')`));
const mess = await ev(`${W}.twin.sim.list().filter(e=>e.step).map(e=>[e.id,e.step])`); if (part === 'win') ok('the armchair that was a mouse lies there', mess.some(m => m[0] === 'armchair4' && m[1] === 3), mess);
if (part === 'win') ok('nobody sees a record, but there is one', await ev(`${G}.harm.of('ward').owed>0&&${G}.harm.minding().length>0`));
if (part === 'win') ok('faces the damage', await ev(`(()=>{const e=${W}.twin.sim.get('armchair4'),p=${W}.player.pos,l=${W}.twin.sim.list().filter(q=>q.step),d=q=>Math.abs(Math.atan2(Math.sin(Math.atan2(p.x-q.x,p.z-q.z)-${W}.rig.yaw),Math.cos(Math.atan2(p.x-q.x,p.z-q.z)-${W}.rig.yaw)));return l.some(q=>d(q)<.35)})()`));
if (part === 'win') {
  await ev(`(()=>{const e=${W}.twin.sim.get('armchair4'),w=${W}.world;for(let r=.8;r<2;r+=.1)for(let k=0;k<24;k++){const t=k/24*6.283,x=e.x+Math.sin(t)*r,z=e.z+Math.cos(t)*r;if(w.free(x,z)){${W}.pose({x,z,yaw:Math.atan2(x-e.x,z-e.z),pitch:-.6});return}}})()`); await sleep(300);
  ok('it can be tidied', await ev("document.querySelector('#bUse span').textContent==='Tidy up'"), await ev(`${G}.offer`)); const id = await ev(`${G}.offer?.id`), m = await g.mid('#bUse'); if (m) { await g.down(5, m[0], m[1]); await sleep(700); await g.shot('win_tidy'); await g.until(`${W}.twin.sim.get('${id}').step===0`, 6000); await g.up(5); } ok('and is as it was', await ev(`${W}.twin.sim.get('${id}').step===0`), id); await sleep(900); await g.shot('win_tidied');
  await ev(`${W}.twin.hit('plant',999,{x:0,z:-1},'debug');${W}.twin.hit('chair1',40,{x:1,z:0},'debug')`); await sleep(2500);
  const left = await ev(`${W}.twin.sim.list().filter(e=>e.step).map(e=>e.id+e.step).sort().join()`), xp = await ev(`JSON.stringify(${G}.skills)`);
  await ev(`${G}.episode.auto=false;${W}.go('home','frontDoor')`); ok('goes home', await ev(`${W}.stage.place.id==='home'`)); await ev(`${W}.go('ward','door')`); ok('comes back to the same ward', await ev(`${W}.stage.place.id==='ward'`) && await ev(`${W}.twin.sim.list().filter(e=>e.step).map(e=>e.id+e.step).sort().join()`) === left && left.length > 3, left);
  await ev(`${W}.pose({x:.6,z:2.2,yaw:1})`); const was = await ev(`${W}.twin.sim.list().filter(e=>e.step).map(e=>e.id+e.step).sort().join()`); await g.reload('npc=mobs'); await sleep(400);
  ok('a reload finds everything as it was', await ev(`${W}.twin.sim.list().filter(e=>e.step).map(e=>e.id+e.step).sort().join()`) === was && was.length > 3 && await ev(`JSON.stringify(${G}.skills)`) === xp && await ev(`Math.hypot(${W}.player.pos.x-.6,${W}.player.pos.z-2.2)<.3`), { was });
} else {
  const a = await ev(`({x:${W}.player.pos.x,z:${W}.player.pos.z,r:${W}.camera.rotation.z})`); await ev(`(()=>{const w=${W}.world,p=${W}.player.pos;for(let k=0;k<16;k++){const t=k/16*6.283;if([.3,.6,.9,1.2].every(r=>w.free(p.x-Math.sin(t)*r,p.z-Math.cos(t)*r))){${W}.rig.yaw=t;break}}})()`); await g.down(1, 76, 760); await g.move(1, 76, 710); await sleep(900); await g.up(1);
  const b = await ev(`({x:${W}.player.pos.x,z:${W}.player.pos.z,r:${W}.camera.rotation.z})`); ok('gets up and walks again', Math.hypot(a.x - b.x, a.z - b.z) > 0.5 && await ev(`${G}.fight.lying===0`), { a, b });
}
await g.end();
