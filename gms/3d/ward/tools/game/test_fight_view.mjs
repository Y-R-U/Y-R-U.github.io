// node tools/game/test_fight_view.mjs [port] [out] [places] [portrait|landscape] [seconds] [third|first] [log|-] [runs, each with other dice; the worst moment of all counts]: fights seen from outside, the thumbs only on stick and sword, never on the view. How much of the time are the enemy and the hero where they can be seen?
import { player, sleep } from './lib.mjs';
const [port = '9244', out = '.', which = 'ward,home,park,bush,road', way = 'portrait', secs = '90', eyes = 'third', log = '', runs = 1] = process.argv.slice(2), size = way === 'portrait' ? [384, 692] : [844, 390], rows = []; let bad = 0;
const say = (n, v, x = '') => { if (!v) bad++; console.log(v ? 'ok  ' : 'FAIL', n, x); };
// Plays inside the page, step by step: goes to the nearest one, hits, runs past it, steps aside, turns its back. Same dice every time
const PLAY = `window.__fv=(secs,opt={})=>{
  const W=__ward,G=W.game,F=G.fight,p=W.player.pos,cam=W.camera,w=innerWidth,h=innerHeight,V=cam.position.clone(),D=1/60; let seed=opt.seed||7; const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
  const boxes=[...document.querySelectorAll('#stick,#bRun,#bHit,#bSp0,#bSp1,#bSp2,#bSp3,#bView,#bBook,#life,#topbar button')].filter(e=>!e.closest('[hidden]')&&e.offsetWidth).map(e=>e.getBoundingClientRect()).filter(r=>r.width&&r.width<260);
  const spot=(x,y,z)=>{V.set(x,y,z).project(cam);return V.z>1?null:[(V.x+1)/2*w,(1-V.y)/2*h]},clear=q=>!!q&&q[0]>12&&q[0]<w-12&&q[1]>24&&q[1]<h-16&&!boxes.some(r=>q[0]>r.left-2&&q[0]<r.right+2&&q[1]>r.top-2&&q[1]<r.bottom+2);
  const ground=(x,z)=>W.rig.groundAt?W.rig.groundAt(x,z):0,seen=(x,z,tall)=>clear(spot(x,ground(x,z)+tall*.5,z))&&clear(spot(x,ground(x,z)+Math.min(tall*.9,2.6),z)),tall=m=>(m.stage===2?1.35:m.def.height)*m.size;
  const foes=()=>[...F.mobs.list,...(F.keeper&&F.keeper.awake?[F.keeper.mob]:[])].filter(m=>m.up&&m.state!=='gone'&&m.state!=='defeat'&&m.state!=='arrive'&&m.state!=='return'&&Math.hypot(m.x-p.x,m.z-p.z)<8);
  const o={n:0,foe:0,hero:0,both:0,all:0,allN:0,mark:0,out:0,cover:0,dist:0,distMax:0,lost:0,yaw:[],flips:0,where:{},far:0,worst:0,kills:0}; let mode='go',t=0,side=1,hit=0,wait=0,y0=W.rig.yaw,s0=0,run=0,cx=0,cz=0,cy=0,gl=[];
  for(let i=0;i<secs*60;i++){
    F.fill(); let l=foes(),near=l.slice().sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z))[0],m=F.target||near;
    for(const q of F.mobs.list)if(q.up){q.__s=(q.__s||0)+D;if(q.__s<12){q.health=q.max;q.hp=1}}
    if(!F.mobs.list.some(q=>q.up)&&!opt.duel&&(wait+=D)>1){wait=0;o.kills++;W.twin.repairAll();F.populate({})}
    if((t-=D)<=0){const r=rnd();mode=r<.5?'go':r<.7?'past':r<.85?'back':'side';t=mode==='go'?2.4:mode==='past'?1.3:.9;side=rnd()<.5?-1:1;run=rnd()*.8-.4}
    if(!near){const q=F.mobs.list.find(m=>m.up);if(q)near=q}
    if(near){let a=Math.atan2(near.x-p.x,near.z-p.z),d=Math.hypot(near.x-p.x,near.z-p.z),go=1;if(mode==='go'&&d<1.25+near.radius)go=0;if(mode==='past'){a=o.pa??=a+run;}else o.pa=undefined;if(mode==='back')a+=Math.PI+run;if(mode==='side')a+=side*1.4;
      const S=Math.sin(W.rig.yaw),C=Math.cos(W.rig.yaw),x=Math.sin(a)*go,z=Math.cos(a)*go;W.input.drive(go?{x:x*C-z*S,y:-x*S-z*C}:null);
      if((hit-=D)<=0&&d<2.6&&mode!=='back'){F.attack();hit=.28}}
    if(opt.look&&i%240<30)W.input.addLook(opt.look,0);
    W.step(D); if(i%2)continue; {const x=cam.position.x-p.x,y=cam.position.y,z=cam.position.z-p.z;if(i)gl.push(Math.hypot(x-cx,y-cy,z-cz)*30);cx=x;cy=y;cz=z} const yr=wrap(W.rig.yaw-y0)/(2*D),sg=Math.abs(yr)>.15?Math.sign(yr):0;y0=W.rig.yaw;o.yaw.push(Math.abs(yr)*57.3);if(sg&&s0&&sg!==s0)o.flips++;if(sg)s0=sg;
    l=foes();m=F.target||l.filter(q=>q.aware).sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z))[0];if(!m||!F.engaged)continue; o.n++;
    const a=seen(m.x,m.z,tall(m)),b=W.rig.view==='first'||seen(p.x,p.z,1.7);o.foe+=a;o.hero+=b;o.both+=a&&b;for(const q of l){o.allN++;o.all+=seen(q.x,q.z,tall(q))}
    if(!F.target)o.lost++; const c=spot(m.x,ground(m.x,m.z)+tall(m)*.5,m.z),e=!c?'behind':c[1]>h-16?'below':c[1]<24?'above':c[0]<12||c[0]>w-12?'aside':a?'':'button or edge';if(!a){if(opt.log)(o.log||=[]).push([i,e,+Math.hypot(m.x-p.x,m.z-p.z).toFixed(1),F.play===m,!!F.target,mode,+W.rig.dist.toFixed(1)].join(' '));o.where[e]=(o.where[e]||0)+1;o.far++;o.worst=Math.max(o.worst,o.far)}else o.far=0;
    if(!a&&e!=='button or edge'&&m.aware&&o.far>9){o.out++;o.mark+=!!document.querySelector('#hud .toward.on')}
    if(a&&b&&W.rig.view==='third'){const u=spot(p.x,ground(p.x,p.z)+1.7,p.z),f=spot(p.x,ground(p.x,p.z),p.z),tl=f[1]-u[1];if(c[1]<f[1]&&c[1]>u[1]&&Math.abs(c[0]-(f[0]+u[0])/2)<tl*.1)o.cover++}
    const far=Math.hypot(cam.position.x-p.x,cam.position.z-p.z,cam.position.y-ground(p.x,p.z));o.dist+=far;o.distMax=Math.max(o.distMax,far)
  }
  W.input.drive(null);gl.sort((a,b)=>a-b);const r=o.yaw.sort((a,b)=>a-b),pc=x=>Math.round(100*x/Math.max(1,o.n));for(const k in o.where)o.where[k]=pc(o.where[k]);
  return JSON.stringify({log:o.log,s:+(o.n/30).toFixed(0),foe:pc(o.foe),hero:pc(o.hero),both:pc(o.both),every:Math.round(100*o.all/Math.max(1,o.allN)),where:o.where,noTarget:pc(o.lost),longest:+(o.worst/30).toFixed(1),glide95:+gl[Math.floor(gl.length*.95)].toFixed(1),glideMax:+gl.at(-1).toFixed(1),yaw95:Math.round(r[Math.floor(r.length*.95)]),yawMax:Math.round(r.at(-1)),turnsBack:+(o.flips/secs*60).toFixed(0),marked:o.out?Math.round(100*o.mark/o.out):100,out:pc(o.out),behindHero:pc(o.cover),dist:+(o.dist/Math.max(1,o.n)).toFixed(1),distMax:+o.distMax.toFixed(1),fights:o.kills});
};1`;
for (const place of which.split(',')) {
  const g = await player({ port, out, size, query: `fresh=1&story=off&npc=mobs&place=${place}` }), { ev, until } = g; await until('window.__ready===true&&__ward.twin.open', 60000); await ev(`__ward.game.episode.auto=false;__ward.game.thin.enabled=false;1`); await ev(PLAY);
  await ev(`__ward.game.episode.call('magic',{}).then(()=>1)`); await until(`__ward.twin.world==='magic'&&!__ward.twin.switching`, 15000); await ev(`__ward.setView('${eyes}');1`); await sleep(1200);
  // the finger wins: what it turns stays turned, and help comes back later. Nothing at all happens once nobody is there
  if (eyes === 'third' && place === which.split(',')[0]) {
    const q = JSON.parse(await ev(`(()=>{const W=__ward,F=W.game.fight,p=W.player.pos,run=n=>{for(let i=0;i<n;i++){F.fill();W.step(1/60)}};let m;for(let i=0;i<1200&&!m;i++){run(1);m=F.engaged&&F.mobs.list.find(q=>q.up&&q.aware&&Math.hypot(q.x-p.x,q.z-p.z)<4)}if(!m)return '{"none":1}';run(90);const a=W.rig.yaw;for(let i=0;i<20;i++){W.input.addLook(16,0);W.step(1/60)}const b=W.rig.yaw;run(40);const c=W.rig.yaw;run(200);const d=W.rig.yaw;F.mobs.clear();run(240);const e=W.rig.yaw,x=W.camera.position.x;run(120);return JSON.stringify({drag:b-a,kept:c-b,later:d-c,alone:W.rig.yaw-e,still:Math.abs(W.camera.position.x-x)})})()`));
    say('the finger turns the view as far as ever', Math.abs(q.drag + 320 * 0.0046) < 0.35, JSON.stringify(q)); say('and nobody turns it back at once', Math.abs(q.kept) < 0.12); say('help comes back afterwards', Math.abs(q.later) > 0.2); say('nothing moves when nobody is there', Math.abs(q.alone) < 1e-6 && q.still < 0.01); await ev(`__ward.twin.repairAll();__ward.game.fight.populate({});1`);
  }
  const all = []; for (let i = 0; i < +runs; i++) { if (i) { await ev(`(async()=>{const W=__ward,G=W.game,s=W.stage.place.spawns.start;if(W.twin.world!=='magic')await G.episode.call('magic',{});W.twin.repairAll();W.setView('${eyes}');W.player.teleport(s.x,s.z);G.fight.fill();G.fight.populate({});for(let i=0;i<60;i++)W.step(1/60)})().then(()=>1)`); await until(`__ward.twin.world==='magic'&&!__ward.twin.switching&&__ward.game.fight.active`, 9000); } all.push(JSON.parse(await ev(`__fv(${+secs},{log:${log === 'log'},seed:${7 + i * 12}})`))); } const r = all[0], mean = k => Math.round(all.reduce((s, q) => s + q[k], 0) / all.length);
  if (runs > 1) { Object.assign(r, { longest: Math.max(...all.map(q => q.longest)), each: all.map(q => q.longest).join(' '), log: all.flatMap(q => q.log || []) }); for (const k of ['foe', 'hero', 'both', 'marked', 'yaw95', 'every', 'turnsBack', 'behindHero']) r[k] = mean(k); r.yawMax = Math.max(...all.map(q => q.yawMax)); r.dist = +(all.reduce((s, q) => s + q.dist, 0) / all.length).toFixed(1); } rows.push([place, r]); await g.shot(`fight_${way}_${eyes}_${place}`);
  if (eyes === 'third') { say(`${place}: the enemy is in the clear picture`, r.foe >= 86, r.foe + '%'); say(`${place}: so is the hero`, r.hero >= 95, r.hero + '%'); say(`${place}: both at once`, r.both >= 85, r.both + '%'); say(`${place}: the view does not swing about`, r.yaw95 <= 75, `${r.yaw95} degrees a second, at most ${r.yawMax}`); say(`${place}: never lost for long`, r.longest <= (way === 'landscape' ? 1.5 : 3), r.longest + ' s'); }
  say(`${place}: whoever is outside is pointed at`, r.marked >= 85 || r.out < 1, r.marked + '%'); say(`${place}: no errors`, !g.errors.length, JSON.stringify(g.errors.slice(0, 3))); await g.close();
}
for (const [p, r] of rows) console.log(p.padEnd(8), JSON.stringify(r));
console.log(bad ? 'FAILED ' + bad : 'ALL PASSED'); process.exit(bad ? 1 : 0);
