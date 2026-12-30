// node tools/game/test_walk.mjs [port] [out] [places]: touch a place, a thing, a person or a creature and the hero walks there; the stick, a wall and a scene come first
import { player, sleep } from './lib.mjs';
const [port = '9242', out = '.', which = 'ward,home,bush,park,station,unit,road'] = process.argv.slice(2); let bad = 0;
const say = (n, v, x = '') => { if (!v) bad++; console.log(v ? 'ok  ' : 'FAIL', n, typeof x === 'string' ? x : JSON.stringify(x)); };
for (const place of which.split(',')) {
  const g = await player({ port, out, size: [384, 692], query: `fresh=1&story=off&place=${place}` }), { ev, until } = g, W = '__ward';
  await until('window.__ready===true', 60000); await ev(`${W}.game.episode.auto=false;${W}.game.thin.enabled=false;1`);
  const pos = () => ev(`[${W}.player.pos.x,${W}.player.pos.z]`), tap = async (x, y, ms = 60) => { await g.down(5, x, y); await sleep(ms); await g.up(5); }, going = () => ev(`!!${W}.walk.going`);
  const screen = (x, y, z) => ev(`(()=>{const v=${W}.camera.position.clone().set(${x},${y},${z}).project(${W}.camera);return [(v.x+1)/2*innerWidth,(1-v.y)/2*innerHeight,v.z]})()`);
  // free spots on the screen that can be reached, far apart from one another
  const spots = () => ev(`(async()=>{const W=${W},p=W.player.pos,l=[];for(let y=innerHeight*.35;y<innerHeight*.72;y+=24)for(let x=50;x<innerWidth-60;x+=30){if(document.elementFromPoint(x,y)?.id!=='view'&&document.elementFromPoint(x,y)?.tagName!=='CANVAS')continue;const t0=performance.now(),q=W.walk.touched(x,y),ms=performance.now()-t0;if(!q||q.at)continue;const d=Math.hypot(q.x-p.x,q.z-p.z);if(d>1.2&&d<9&&W.world.free(q.x,q.z,-.05))l.push({x,y,q,d,ms})}l.sort((a,b)=>b.d-a.d);return [l[0],l[l.length>>1],l[l.length-1]].filter(Boolean)})()`);
  const worlds = (await ev(`${W}.twin.open`)) ? ['real', 'magic'] : ['real'];
  for (const world of worlds) {
    if (world === 'magic') { await ev(`${W}.game.episode.call('magic',{}).then(()=>1)`); await until(`${W}.twin.world==='magic'&&!${W}.twin.switching`, 15000); await sleep(700); await ev(`window.__none=setInterval(()=>${W}.game.fight.mobs?.clear(),50);1`); }      // nobody about: a touch near a creature means the creature
    for (const view of ['first', 'third']) {
      const n = `${place} ${world} ${view}`; await ev(`${W}.setView('${view}');1`); await sleep(1100); let l = await spots(); for (let k = 1; k < 8 && l.length < 2; k++) { await ev(`${W}.pose({yaw:${W}.rig.yaw+.8${k > 3 ? ',pitch:-.3' : ''}});1`); l = await spots(); } if (!l.length) { say(n + ': something to walk to', false); continue; }
      for (const [i, s] of l.entries()) {
        await ev(`${W}.pose({});1`); const again = i ? (await spots())[i] : s; if (!again) continue; await tap(again.x, again.y); await sleep(150); const on = await going(), aim = await ev(`${W}.walk.going&&[${W}.walk.going.x,${W}.walk.going.z]`); if (i === 0) await g.shot(`walk_${place}_${world}_${view}`);
        await until(`!${W}.walk.going`, 14000); const p = await pos(); say(`${n}: walk ${i}`, on && aim && Math.hypot(aim[0] - p[0], aim[1] - p[1]) < 0.3, { touched: [+again.q.x.toFixed(1), +again.q.z.toFixed(1)], off: +Math.hypot(again.q.x - p[0], again.q.z - p[1]).toFixed(2), ms: +again.ms.toFixed(1) });
      }
    }
    // the stick takes over, a long press and a drag do nothing
    let l = await spots(); if (l[0]) { await tap(l[0].x, l[0].y); await sleep(200); const on = await going(); await g.down(6, 80, 560); await g.move(6, 80, 500); await sleep(150); say(`${place} ${world}: the stick takes over`, on && !await going()); await g.up(6); await sleep(200); await tap(200, 400, 600); say(`${place} ${world}: a long press is no tap`, !await going()); }
  }
  await ev('clearInterval(window.__none);1');
  if (['park', 'station'].includes(place) && !await ev(`${W}.twin.world==='real'`)) { await ev(`${W}.game.episode.call('real',{}).then(()=>1)`); await until(`${W}.twin.world==='real'&&!${W}.twin.switching`, 15000); await sleep(600); }
  // the same walk without fingers and clocks: 30 steps a second, as fast as they can be counted
  const stroll = (from, to, block) => ev(`(async()=>{const W=${W},p=W.player.pos;W.walk.stop();W.pose({x:${from[0]},z:${from[1]},yaw:0,pitch:0});let r=null;const y=()=>{for(let a=0;a<64;a++)for(const b of [-.25,-.5,-.12,-.8]){W.pose({yaw:a*.1,pitch:b});const v=W.camera.position.clone().set(${to[0]},0,${to[1]}).project(W.camera),x=(v.x+1)/2*innerWidth,q=(1-v.y)/2*innerHeight;if(v.z>1||x<20||x>innerWidth-20||q<20||q>innerHeight-20||document.elementFromPoint(x,q)?.id!=='c')continue;const t=W.walk.touched(x,q);if(t&&!t.at&&Math.hypot(t.x-${to[0]},t.z-${to[1]})<.4)return [x,q]}return null},s=y();if(!s)return {none:1};for(const t of ['pointerdown','pointerup'])document.elementFromPoint(s[0],s[1]).dispatchEvent(new PointerEvent(t,{pointerId:55,pointerType:'touch',isPrimary:true,clientX:s[0],clientY:s[1],bubbles:true}));const on=!!W.walk.going;${block ? `const n=W.stage.folk.crew.of('constable');if(n.still)W.stage.folk.crew.pose(n,'stand');W.stage.folk.crew.place(n,${block});n.next=1e9;for(let i=0;i<4;i++)W.step(1/30);r=n.rect;if(!r||r.x>900)return {solid:0};` : ''}let t=0;while(W.walk.going&&t<30){W.step(1/30);t+=1/30}return {on,t:+t.toFixed(1),off:+Math.hypot(p.x-${to[0]},p.z-${to[1]}).toFixed(2),at:[+p.x.toFixed(2),+p.z.toFixed(2)],again:!r||(()=>{for(let i=0;i<20;i++)W.step(1/30);return Math.abs(r.x-(${block ? block[0] : 0}))<.01})()}})()`);
  if (place === 'park') { await ev(`${W}.setView('first');1`); await sleep(900); for (const to of [[1.6, 25.8], [2.6, 21.1]]) { const r = await stroll([-3.135, 19.848], to); say(`out from between the rose and the hedge to ${to}`, r?.on && r.off < 0.5, r || g.errors.at(-1)); } }
  if (place === 'station') { await ev(`${W}.setView('first');1`); await sleep(900); for (const [a, b, who] of [[[-1.4, 4.2], [1.7, 4.3], [0.68, 4.3]]]) { const r = await stroll(a, b, who); say(`past somebody who stands in the only way ${who}`, r?.on && r.off < 0.5, r || g.errors.at(-1)); } }
  if (place === 'ward') {
    const m = 'window.mob', dist = o => ev(`Math.hypot(${o}.x-${W}.player.pos.x,${o}.z-${W}.player.pos.z)`);
    for (const view of ['first', 'third']) {      // a creature: chosen first, walked up to when touched again
      await ev(`${W}.setView('${view}');${W}.pose({x:0,z:3.4,yaw:0,pitch:-.12});${W}.game.fight.mobs.clear();1`); await sleep(1000); await ev(`${W}.pose({x:0,z:3.4,yaw:0,pitch:-.12});${m}=${W}.game.fight.mobs.spawn('mouse',{x:.2,z:-1.4,level:1});${m}.stats&&1`); await until(`${W}.game.fight.target===${m}`, 4000); const d0 = await dist(m), at = await screen(`${m}.x`, .3, `${m}.z`); await tap(at[0], at[1]); await sleep(120); say(`creature ${view}: walks up to it`, await going() && await ev(`!!${W}.walk.going.follow`), +d0.toFixed(2)); await until(`!${W}.walk.going`, 8000); say(`creature ${view}: near it`, await dist(m) < 1.7, +(await dist(m)).toFixed(2));
    }
    await ev(`${W}.game.fight.mobs.clear();${W}.game.episode.call('real',{}).then(()=>1)`); await until(`${W}.twin.world==='real'&&!${W}.twin.switching`, 15000); await sleep(600);
    for (const view of ['first', 'third']) for (const what of ['person', 'thing']) {
      await ev(`${W}.setView('${view}');1`); await sleep(1000);
      const t = await ev(`(async()=>{const W=${W};for(let k=0;k<16;k++){W.pose({x:0,z:${view === 'third' ? 1 : 3},yaw:k*.4,pitch:-.15});const l=${what === 'person'} ? W.npcs.list.filter(n=>n.here&&!n.still).map(n=>({x:n.def.x,z:n.def.z,h:1.2})) : W.twin.sim.list().filter(e=>e.footprint?.length).map(e=>({x:e.x,z:e.z,h:.5}));for(const o of l){const v=W.camera.position.clone().set(o.x,o.h,o.z).project(W.camera),x=(v.x+1)/2*innerWidth,y=(1-v.y)/2*innerHeight;if(v.z>1||x<30||x>innerWidth-30||y<120||y>innerHeight*.75||document.elementFromPoint(x,y)?.id!=='c')continue;const q=W.walk.touched(x,y);if(q?.at&&Math.hypot(q.at.x-o.x,q.at.z-o.z)<.5&&Math.hypot(o.x-W.player.pos.x,o.z-W.player.pos.z)>2)return {x,y,o}}}return null})()`);
      if (!t) { say(`${what} ${view}: one in the picture`, false); continue; } await tap(t.x, t.y); await sleep(120); const on = await going(); await until(`!${W}.walk.going`, 12000); await sleep(900); const p = await pos(), d = Math.hypot(t.o.x - p[0], t.o.z - p[1]), face = await ev(`Math.abs(Math.atan2(Math.sin(${W}.player.heading-Math.atan2(${t.o.x}-${W}.player.pos.x,${t.o.z}-${W}.player.pos.z)),Math.cos(${W}.player.heading-Math.atan2(${t.o.x}-${W}.player.pos.x,${t.o.z}-${W}.player.pos.z))))`); say(`${what} ${view}: walks there and faces it`, on && d < 1.9 && face < 0.6, { d: +d.toFixed(2), face: +face.toFixed(2) });
    }
    await ev(`${W}.pose({x:0,z:3,yaw:0,pitch:0});document.documentElement.classList.add('scene');1`); await tap(200, 420); await sleep(120); say('a scene: no walking', !await going()); await ev(`document.documentElement.classList.remove('scene');1`); await tap(200, 100); await sleep(100);
    const q = await ev(`__ward.walk.touched(200,130)`); say('a wall stops the touch inside the room', !q || Math.abs(q.x) < 4.7 && Math.abs(q.z) < 4.9, q);
  }
  say(`${place}: no errors`, !g.errors.length, g.errors.slice(0, 3)); await g.close();
}
console.log(bad ? 'FAILED ' + bad : 'ALL PASSED'); process.exit(bad ? 1 : 0);
