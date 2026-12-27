// node tools/game/test_pops.mjs [port] [out]: what flies out of a fight stays in the picture and off the buttons: experience, numbers and words, on a tall and a wide screen, with a notch, in both views, for creatures near, far, beside and behind
import { player, sleep } from './lib.mjs';
const [port = '9261', out = '.'] = process.argv.slice(2), G = '__ward.game';
const g = await player({ port, out, size: [384, 692], query: 'fresh=1&story=off&npc=mobs&quality=low&place=home&at=yard' }), { ok, ev, until } = g;
await ev(`${G}.episode.auto=false,1`); await ev(`${G}.episode.call('magic',{reason:'test'}).then(()=>1)`); await until(`__ward.twin.world==='magic'&&!__ward.twin.switching`, 15000); await sleep(800);
// every moment in which it can be read: all but the way in and the flight to the book
const CHECK = `(async inset=>{const g=${G},c=__ward.rig.camera,w=innerWidth,h=innerHeight,p=__ward.player.pos,yaw=__ward.rig.yaw,bad=[];let n=0;
  const solid=[...document.querySelectorAll('#hud button,#life,#stick')].filter(e=>!e.closest('[hidden],#panel,#book,#dev')&&e.offsetWidth&&getComputedStyle(e).visibility!=='hidden').map(e=>[e.id||e.className,e.getBoundingClientRect()]);
  const look=(what,from,to)=>{for(const e of document.querySelectorAll('#pops span'))for(const a of e.getAnimations()){if(a.seen)continue;a.seen=1;a.pause();for(const t of [.2,.35,.5,.66]){if(t<from||t>to)continue;const T=a.effect.getComputedTiming();a.currentTime=T.delay+T.duration*t;const r=e.getBoundingClientRect();n++;
    if(r.left<inset.left||r.top<inset.top||r.right>w-inset.right||r.bottom>h-inset.bottom)bad.push(what+' off '+[r.left,r.top,r.right,r.bottom].map(Math.round));
    else for(const [id,b] of solid)if(r.left<b.right-1&&b.left<r.right-1&&r.top<b.bottom-1&&b.top<r.bottom-1){bad.push(what+' on '+id);break}}}};
  const mob=(kind,size,d,a)=>({x:p.x-Math.sin(yaw+a)*d,z:p.z-Math.cos(yaw+a)*d,size,def:{height:{rat:.55,mouse:1.05,king:2.2,foreman:2.65}[kind]},kind});
  for(const [kind,size] of [['rat',.9],['mouse',1],['king',1.1],['foreman',1]])for(const d of [.8,1.4,4])for(const a of [0,.5,-.5,1.5,-1.5,3.1]){const m=mob(kind,size,d,a),y=(window.__land?.(m.x,m.z)||0),top=Math.min(1.4,m.def.height*size*.7),id=kind+' '+d+'m '+a;
    for(const l of [[['striking',61],['beastlore',94],['shaping',52],['embercraft',22],['warding',6]],[['striking',1204]]]){g.pops.xp(l,{x:m.x,y:y+top,z:m.z},g.ui.book,c,w,h);look('xp'+l.length+' '+id,.2,.66)}
    g.pops.hurt(m,38,true,c,w,h);look('number '+id,.2,.5);g.pops.word('So close!','miss',{x:m.x,y:y+1.2*size,z:m.z},c,w,h);look('word '+id,.2,.66);g.pops.clear();await new Promise(r=>requestAnimationFrame(()=>setTimeout(r)))}
  return {n,bad:bad.length,first:bad.filter((b,i)=>i%Math.ceil(bad.length/6)===0)}})`;
for (const [w, h] of [[384, 692], [692, 384], [390, 844]]) for (const notch of [0, 1]) {
  const inset = notch ? w < h ? { top: 44, bottom: 24, left: 0, right: 0 } : { top: 0, bottom: 20, left: 44, right: 0 } : { top: 0, bottom: 0, left: 0, right: 0 };
  await g.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 2, mobile: true }); await g.send('Emulation.setSafeAreaInsetsOverride', { insets: inset });
  for (const v of ['first', 'third']) { await ev(`__ward.setView('${v}'),1`); await sleep(900); for (const pitch of [-0.6, 0, 0.5]) { await ev(`__ward.rig.pitch=${pitch},1`); await sleep(120); const r = await ev(`${CHECK}(${JSON.stringify(inset)})`); ok(`${w}x${h}${notch ? ' notch' : ''} ${v} pitch ${pitch}`, r && r.n > 2000 && !r.bad, r); if (v === 'third') break; } }
}
// a real one, beaten close up
await g.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 44, bottom: 24, left: 0, right: 0 } });
for (const [w, h] of [[384, 692], [692, 384]]) {
  await g.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 2, mobile: true }); await ev(`__ward.setView('first'),1`); await sleep(500);
  await ev(`(()=>{const g=${G},f=g.fight,p=__ward.player.pos,y=__ward.rig.yaw;f.mobs.clear();f.fill();g.skills.set('striking',5);window.__m=f.mobs.spawn('thorn',{x:p.x-Math.sin(y)*1.1,z:p.z-Math.cos(y)*1.1,level:3});__m.health=1;return 1})()`); await until(`__m.state!=='arrive'`, 4000);
  await ev(`(()=>{const p=__ward.player.pos;__ward.rig.yaw=Math.atan2(p.x-__m.x,p.z-__m.z);${G}.fight.attack();return 1})()`); await until('!__m.up', 4000); await sleep(620); await g.shot(`pops_${w}x${h}`);
  const r = await ev(`[...document.querySelectorAll('#pops .x')].filter(e=>getComputedStyle(e).opacity>.5).map(e=>{const r=e.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom].map(Math.round)})`); ok(`${w}x${h}: the real thing`, r?.length && r.every(q => q[0] >= 0 && q[1] >= (w < h ? 44 : 0) && q[2] <= w && q[3] <= h), r);
}
await g.end();
