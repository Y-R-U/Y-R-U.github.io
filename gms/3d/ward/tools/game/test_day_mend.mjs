// node tools/game/test_day_mend.mjs PORT OUT [WxH]
import { player, sleep } from './lib.mjs';
const [port='9244',out='.',size='384x692'] = process.argv.slice(2);
const g = await player({port,out,size:size.split('x').map(Number),query:'fresh=1&story=off&place=home&npc=off&at=yard'});
const {ok,ev,until,press} = g;
await until('!!window.__ready && __ward.twin && !!__ward.game',45000);
const setup = await ev(`(()=>{
  const w=__ward,t=w.twin,G=w.game;
  w.setView('first'); G.episode.auto=false;
  window.level=l=>['striking','warding','embercraft','frostcraft','shaping','mending'].forEach(id=>G.skills.set(id,l));
  window.G=G; level(17);
  for(const e of t.sim.list().filter(e=>/^pot|^gardenchair/.test(e.id))){
    t.repairAll('debug');t.hit(e.id,999,{x:0,z:1},'test'); t.settle();
    for(let a=0;a<6.28;a+=.3){
      const x=e.x+3*Math.sin(a),z=e.z+3*Math.cos(a);
      if(!w.world.free(x,z)||G.tidyFrom(e.id,x,z)||G.stage.place.roomAt(x,z)!==G.stage.place.roomAt(e.x,e.z)) continue;
      if(![.2,.4,.6,.8].every(k=>w.world.free(x+(e.x-x)*k,z+(e.z-z)*k,.2)))continue;
      w.pose({x,z,yaw:a,pitch:-.32});
      window.target=e;
      return [e.id,x,z,a];
    }
  }
})()`);
console.log(setup);
ok('preview at 17',await until('G.offer?.mend===target.id && G.offer.locked',3000),await ev('G.offer'));
await press('#bUse');
ok('preview explains both levels and leaves damage',await ev("target.step>0 && /level 20 and Mending 4/.test(document.querySelector('#toast').textContent)"));
await ev('level(16),1'); await sleep(200);
ok('hidden at 16',await ev('!G.offer?.mend'));
await ev("level(22),G.skills.set('mending',3),1"); await sleep(200);
ok('needs Mending 4',await ev('G.offer?.locked'));
await ev('level(20),1'); await sleep(300);
ok('ready at 20',await ev("G.offer?.text==='Mend'"));
await ev(`(()=>{
  const w=__ward,p=w.player.pos;
  const q={x:(target.x+p.x)/2,z:(target.z+p.z)/2,hw:.011,hd:.42,s:0,c:1,tag:'screen'};
  window.screenWall=w.world.add(q);return 1;
})()`);
await sleep(200);
ok('thin obstruction blocks casting',await ev('!G.offer?.mend'));
await ev('__ward.world.remove(screenWall),1');
await until('G.offer?.mend===target.id');
await g.shot('mend_'+size);
// Stand-ins at the same position, with one facing away.
await ev(`(()=>{
  const p=__ward.player.pos,y=Math.atan2(target.x-p.x,target.z-p.z);
  const npc=(label,yaw)=>({label,def:p,o:{visible:true,rotation:{y:yaw}}});
  Object.defineProperty(G.after,'crowd',{configurable:true,value:{list:[npc('Away',y+Math.PI),npc('Watching',y)]}});
  G.on('say',q=>{if(q.group==='daylight')window.witness=q.who});
  return 1;
})()`);
await ev("window.before=G.skills.xp('mending'),window.tidies=0,G.on('tidy',()=>tidies++),1");
await press('#bUse');
ok('tap fixes the target',await until('target.step===0',2000));
ok('only the facing witness comments',await ev("window.witness==='Watching'"));
ok('one XP gain and tidy event',await ev("tidies===1 && G.skills.xp('mending')>before"));
await ev("__ward.twin.hit(target.id,999,{x:0,z:1},'test'),1");await sleep(200);
ok('cooldown survives a new break',await ev('target.step && G.save.data.mendReady>G.save.data.clock && !G.offer?.mend'));
await g.end();
