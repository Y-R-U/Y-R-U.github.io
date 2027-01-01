// Disposable profile. node tools/game/test_harbour.mjs PORT /tmp [wide]
import {player,sleep} from './lib.mjs';
const [port,out,side='tall']=process.argv.slice(2), query='story=off&quality=low&happen=none&place=docks&at=apron';
const g=await player({port,out,size:side==='wide'?[844,390]:side.includes('x')?side.split('x').map(Number):[390,844],query:query+'&fresh=1'});
const {ev,ok,until,press}=g;
const shot=id=>g.shot('harbour_'+side+'_'+id);
const ready=()=>until('window.__ready&&__ward.twin.open&&!!__ward.game.fight.keeper',45000);
const setup=()=>ev(`window.w=__ward;window.G=w.game;G.episode.auto=false;G.thin.enabled=false;
 window.f=G.fight;window.k=f.keeper;window.b=k.boss.b;1`);
if(!ok('ready',await ready(),g.errors.slice(0,2)))await g.end();
await setup();
await ev(`for(const id of ['striking','warding','embercraft','frostcraft','shaping','mending'])G.skills.set(id,24);
  w.pose({x:0,z:-5.4,yaw:0,pitch:0,view:'first'});G.save.write();1`);
ok('hidden in daylight',await ev('!k.boss.object.visible'));
await ev("G.episode.call('magic',{warn:0}).then(()=>1)");
await until("w.twin.world==='magic'&&!w.twin.switching");
await ev("f.mobs.clear();1");
if(!ok('offer',await until("G.offer?.text==='Ring the bell'",6000),await ev('[G.offer?.text,b.state,k.boss.object.visible,w.player.pos.z]'))){
  await shot('fail');await g.end();
}
await sleep(600);await shot('court');
ok('visible hold hint and clear touch target',await ev(`(()=>{
  const button=document.getElementById('bUse'),r=button.getBoundingClientRect();
  return r.width>=72 && r.height>=72 && getComputedStyle(button,'::before').content.includes('HOLD') &&
    document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('button')===button &&
    [...document.querySelectorAll('#bSprint,#bRun,#bView,#bHit,#fight .sp')].every(el=>{
      const t=el.getBoundingClientRect();
      return t.bottom<=r.top || t.top>=r.bottom || t.left>=r.right || t.right<=r.left;
    });
})()`));
await press('#bUse',110);await sleep(300);
ok('tap does not start fight',await ev("!b.up && b.state==='court'"));
const [x,y]=await g.mid('#bUse');
await g.down(7,x,y);await sleep(530);
ok('hold progress',await ev("parseFloat(document.querySelector('#bUse circle').style.strokeDashoffset)<100 && !b.up"));
await sleep(970);await g.up(7);
if(!ok('challenge',await until('b.up',4000)))await g.end();
if(process.argv[5]==='reflect'){
  await ev(`G.bag.add('thorn');G.bag.activate(Object.keys(G.bag.slots).find(key=>G.bag.slots[key].id==='thorn'));
    b.dignity=1;1`);
  ok('thorns equipped',await ev('G.bag.stats.thorns>0'));
  ok('reflected win',await until("G.save.data.lairs.harbour.won===1"));
  ok('one boss reward',await ev("Object.values(G.bag.slots).some(q=>q.id==='tidebell') && G.record.kinds.harbour===1"));
  await g.end();
}
if(process.argv[5]==='duel'){
  const result=await ev(`(()=>{
    const p=w.player.pos, start=b.dignity;let seconds=0, hits=0, casts=0, low=f.health, claw=false;
    const off=G.on('keeper',r=>{if(r.type==='chip')hits++});
    while(seconds<150 && b.up && !f.down){
      const d=Math.hypot(p.x-b.x,p.z-b.z);
      if(b.state==='wind' && b.name==='claw')claw=true;
      const retreat=claw && (b.state==='wind'||b.state==='strike');
      if(!retreat)claw=false;
      w.input.drive({x:0,y:retreat && d<4.1?-1:d>1.84&&!retreat?1:0});
      if(b.state!=='rise' && Math.round(seconds*30)%9===0){
        if(f.health<f.most*.66 && f.cast(3))casts++;
        if(b.state==='wind' && b.u>.25 && f.cast(2))casts++;
        if(b.state==='recover' && f.cast(1))casts++;
        if(d<2.45)f.attack();
      }
      w.step(1/30); seconds+=1/30; low=Math.min(low,f.health);
    }
    w.input.drive(null);off();
    return {start,seconds,hits,casts,low,hp:b.hp,won:G.save.data.lairs.harbour.won};
  })()`);
  ok('full health level 24 duel',result?.won===1 && result.hits>0 && result.casts>0,result);
  await g.end();
}
ok('tide',await until("b.name==='tide'&&b.state==='wind'"));
ok('visible dodge cue',await ev(`(()=>{
  const cue=document.querySelector('#line.warning'),r=cue?.getBoundingClientRect();
  return cue?.textContent.includes('Step sideways') && r.left>=0 && r.right<=innerWidth &&
    r.top>=0 && r.bottom<innerHeight && getComputedStyle(cue).opacity==='1';
})()`));
await shot('tide');
if(process.argv[5]==='touch'){
  const bottom=await ev('innerHeight-80');
  await g.down(6,65,bottom);
  await g.move(6,125,bottom);
  await press('#bSp2',90,8);
  ok('two thumbs move and shield',await until("Math.abs(w.player.pos.x)>0.5 && f.shield>0",3000));
  await g.up(6);
  ok('no stuck stick',await until("!w.input.movement().active"));
  await g.end();
}
ok('hit',await until('f.health<f.most'));
await ev("w.pose({x:0,z:-6.6,yaw:0,pitch:0});f.fill();1");
ok('claw',await until("b.name==='claw'&&b.state==='wind'"));
await shot('claw');
await ev('w.pose({x:0,z:-4,yaw:0});1');
await until("b.state==='recover'");
ok('escaped claw',await ev('f.health===f.most'));
await ev('b.dignity=b.max*.45;1');
ok('half',await until('b.furious'));
ok('triple anchors',await until("b.name==='anchor'&&b.state==='wind'&&b.marks.length===3",13000));
await shot('anchor');
await ev("w.pose({x:0,z:-6.65,yaw:0});f.fill();b.dignity=1;1");
await press('#bHit',300);
ok('defeated',await until("G.save.data.lairs.harbour.won===1",3500));
ok('reward',await ev("Object.values(G.bag.slots).some(q=>q.id==='tidebell')"));
await until("b.state==='fled'");
ok('gone',await ev('!k.boss.object.visible && !b.up'));
await ev("G.episode.call('real',{warn:0}).then(()=>1)");
await until("w.twin.world==='real'&&!w.twin.switching");
await ev('G.save.write();1');
await g.reload(query);
if(ok('reload',await ready())) {
  await setup();await sleep(500);
  ok('cooldown saved',await ev("G.save.data.lairs.harbour.won===1&&b.state==='fled'"));
  await ev('G.save.data.lairs.harbour.back=0;1');
  ok('stronger rematch',await until("b.state==='court'&&b.level===26"));
}
await g.end();
