// node tools/game/test_docks.mjs CDP_PORT OUT [wide|tall] [views|all|cost]
import {player,sleep} from './lib.mjs';
const [port,out,side,part='all']=process.argv.slice(2);
const g=await player({port,out,size:side==='wide'?[844,390]:[390,844],
  query:'story=off&fresh=1&quality=high&happen=none&place='+(part==='all'?'site':'docks')});
const {ev,ok,until,shot,press}=g;
const ready=()=>until('window.__ready&&__ward.twin.open&&!__ward.game.busy',65000);
const pose=async(x,z,yaw=0,pitch=0,view='first')=>{
  await ev(`(__ward.pose(${JSON.stringify({x,z,yaw,pitch,view})}),1)`);
  await sleep(550);
};
const level=l=>ev(`(()=>{const G=__ward.game;for(const k of ['striking','warding','embercraft','frostcraft','shaping','mending'])G.skills.set(k,${l});G.save.write();return G.after.bars({to:'docks'})})()`);
const offer=label=>until(`__ward.game.offer?.text===${JSON.stringify(label)}`,4000);
const over=async world=>{
  await ev(`__ward.game.episode.call('${world}',{warn:0}).then(()=>1)`);
  ok('switch to '+world,await until(`__ward.twin.world==='${world}'&&!__ward.twin.switching`,15000));
  await sleep(800);
};
if(!ok('place ready',await ready(),g.errors.slice(0,2))) await g.end();
else {
  await ev('window.w=__ward;window.G=w.game;G.episode.auto=false;G.thin.enabled=false;1');
  if(part==='all'){
    await pose(-7.15,-13.2,1.57);
    ok('level 19 locked',await level(19)===true);
    ok('level 20 open',await level(20)===false);
    await level(12);ok('Lord victory opens early',await ev("G.save.data.lairs||={};G.save.data.lairs.lord={won:1};!G.after.bars({to:'docks'})"));
    await level(23);ok('two directions',await offer('Go out'));
    await press('#bUse');await sleep(500);
    const n=await ev("[...document.querySelectorAll('#ways button')].findIndex(b=>/hipping docks/.test(b.textContent))");
    ok('listed at gate',n>=0,n);
    if(n>=0)await press('#ways button:nth-of-type('+(n+1)+')');
    ok('arrived by gate',await until("w.stage?.place.id==='docks'&&window.__ready",65000));
    await ready();
  }
  ok('docks active',await ev("w.stage.place.id==='docks'"));
  await ev('G.episode.auto=false;G.thin.enabled=false;1');await level(23);
  ok('crew',await ev("w.stage.folk?.crew?.list?.length===2"));
  ok('free spawns',await ev("Object.values(w.stage.place.spawns).every(p=>w.world.free(p.x,p.z))"));
  const shots=async world=>{
    for(const [name,x,z,a,p,v] of [['gate',0,9.3,-.08,.07,'first'],['sea',-7,-5,-.67,.045,'first'],['cargo',1,1.6,1.25,.02,'third']]){
      await pose(x,z,a,p,v);await shot(world+'-'+name);
    }
  };
  const budget=async world=>{
    const r=await ev(`(()=>{let c=0,t=0;for(const p of Object.values(w.stage.place.spawns))for(const view of ['first','third'])for(let i=0;i<4;i++){w.pose({...p,view,yaw:i*1.57,pitch:0});w.step(.016);w.draw();const s=w.stats();c=Math.max(c,s.calls);t=Math.max(t,s.triangles)}return [c,t]})()`);
    ok(world+' peak calls and triangles',r[0]<=110&&r[1]<=330000,r);
  };
  async function sweep(world){
    await pose(0,6);
    await g.send('Emulation.setCPUThrottlingRate',{rate:4});
    try {
      const times=await ev(`new Promise(resolve=>{
        const samples=[];let last,i=0;
        function frame(t){
          if(i>12)samples.push(t-last);
          w.pose({yaw:i*.04});last=t;
          if(++i<174)requestAnimationFrame(frame);else resolve(samples.sort((a,b)=>a-b));
        }
        requestAnimationFrame(frame);
      })`);
      ok(world+' 4x frame ms p50/p99/max',times.length===161&&times.at(-1)<50.1,[times[80],times[159],times.at(-1)]);
    }finally{await g.send('Emulation.setCPUThrottlingRate',{rate:1});}
  }
  if(part==='cost')await sweep('real');
  if(part!=='cost')await shots('real');
  if(part==='all'){
    await pose(-2.6,9.3,Math.PI,-.1);
    ok('read tally',await offer('Read the tally'));await press('#bUse',1000);
    ok('tally recorded',await ev('!!G.save.data.docks.signed'));
  }
  if(part!=='views')await budget('real');
  await pose(0,6);await over('magic');
  console.log('encounter',await ev('G.fight.mobs.list.map(m=>[m.kind,m.level])'));
  if(part==='all')ok('late encounter',await ev('G.fight.mobs.list.some(m=>m.up&&m.level>=9)'));
  if(part!=='views')await budget('magic');
  if(part==='cost')await sweep('magic');
  await ev('G.fight.mobs.clear();G.fight.fill();1');
  if(part!=='cost')await shots('magic');
  if(part==='all'){
    await pose(-10.3,5.66,0,-.85);
    ok('wind clock',await offer('Wind the clock'),await ev('G.offer?.text'));
    await shot('clock');await press('#bUse',1400);
    ok('wound',await ev('!!G.save.data.docks.wound'));
    await ev("w.twin.hit('freightbox3',999,{x:0,z:-1},'player');1");await sleep(950);
    await over('real');
    ok('same damaged cargo',await ev("w.twin.sim.get('freightbox3').step>0"));
    await pose(-10.3,5.1,0,-.45);
    for(let i=0;i<4&&await ev("w.twin.sim.get('freightbox3').step>0");i++){
      await until('G.offer?.id',3000);await press('#bUse',120);await sleep(1900);
    }
    ok('repaired by hand',await ev("w.twin.sim.get('freightbox3').step===0"));
    await pose(-2.6,9.35,Math.PI,-.12);ok('sign',await offer('Sign the tally'));await press('#bUse',1100);
    ok('paid',await ev('!!G.save.data.docks.paid'));
    await ev('window.beforeDock=w.twin;w.kept.limit=1024;1');
    await pose(0,11,Math.PI);await sleep(900);await press('#bUse');
    ok('back to the flats',await until("w.stage?.place.id==='site'&&window.__ready",60000));
    ok('cached return',await ev("w.go('docks','start').then(()=>w.twin===beforeDock&&!!G.save.data.docks.paid)"));
    await ev('G.save.write();1');
    await g.reload('story=off&quality=high&happen=none');
    ok('reload keeps tally',await ev("__ward.stage.place.id==='docks'&&!!__ward.game.save.data.docks.paid"));
    await ev('window.w=__ward;window.G=w.game;G.after.lively=true;G.episode.auto=false;G.thin.enabled=false;1');
    await ready();await pose(0,7);await over('magic');
    await ev("G.fight.mobs.clear();for(const e of w.twin.sim.list().filter(e=>e.z>2).slice(0,9))w.twin.hit(e.id,999,{x:0,z:1},'player');1");
    await over('real');
    ok('crew reacts to wreckage',await until('w.stage.folk.crew.list.some(n=>n.taken)',3500));
  }
  await g.end();
}
