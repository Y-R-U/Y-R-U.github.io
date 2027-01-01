import {course,roster,multiplier,weapons} from './arsenal.js?v=8'

export const stats=levels=>[1+levels[0],100+25*levels[1],1+levels[2]*.5]
export const costFor=level=>40+level*30
export const rewardFor=(r,won)=>(won?(r.long?540:300)+r.stage*45:r.long?160:100)+r.extra

// Set by course length, not by the player's purchases. The longer course has
// larger squads and, at later stages, more vehicles and a second dragon gate.
const shortBoss=[6400,13600,25400]
const longBoss=[65000,123000,216000,308000,442000,610000,725000,845000,970000,1120000]
export function bossHealth(stage,long){
 if(!long)return shortBoss[Math.min(stage,shortBoss.length)-1]
 if(stage<=10)return longBoss[stage-1]
 return Math.max(570000,longBoss.at(-1)-110000*(stage-10))
}
export function createRun(save,gear={guard:45,cannon:2.5}){
 const multipliers=[...multiplier]
 multipliers[2]=gear.cannon
 if(gear.harpoon)multipliers[3]=+(multipliers[3]*1.08).toFixed(3)
 const labels=[...weapons]
 if(gear.harpoon)labels[3]='Barbed harpoon'
 if(gear.cannon>2.5)labels[2]='Tempest cannon'
 const [count,hp,power]=stats(save.levels)
 const route=course(save.runs,save.stage)
 const boss=bossHealth(save.stage,route.long)
 // Flat starting power alone gets diluted by the 30-row course.
 const gatePower=1+save.levels[2]*.15
 for(const gate of route.gates)if(gate.x>0&&!gate.item&&!gate.gun)gate.add=+(gate.add*gatePower).toFixed(2)
 return {...route,gear,multipliers,labels,stage:save.stage,boss,maxBoss:boss,mount:'soldier',guard:false,dragon:false,extra:0,breath:0,finalTime:0,mini:null,
 blasts:Array.from({length:12},()=>({life:0})),cursor:0,shotNo:0,count,hp,power,x:-4,target:-4,d:0,gun:0,fire:0,foes:[],particles:[],shots:[],spawn:0,elapsed:0,
 strike:0,aim:0,wait:1,z:-24,notice:'‹  DRAG TO STEER  ›',until:3,hit:0}
}
function notify(a,s){a.notice=s;a.until=a.elapsed+1.1}
function equip(a,id){
 if(id==='armour'){a.guard=true;a.hp+=a.gear.guard}
 else if(id==='dragon'){
  if(a.dragon){a.hp+=30;notify(a,'Emberwing • +30 HP');return}
  a.dragon=true
 }else{
  a.mount=id
  if(id==='bike'&&a.gear.bike){a.hp+=30;notify(a,'Rescue bike • +30 HP');return}
  if(id==='jeep')a.hp+=30
  if(id==='tank')a.hp+=55
  if(id==='digger')a.extra+=25
 }
 notify(a,(id==='armour'&&a.gear.guard>45?'Storm Guard':roster[id][0])+'  •  '+(id==='dragon'?'Fire support':id==='armour'? '+'+Number(a.gear.guard.toFixed(1))+' HP':'×'+roster[id][2]))
}
export const power=a=>a.power*a.multipliers[a.gun]*(roster[a.mount][2]||1)
const hurt=(a,amount)=>{a.hp-=amount*(a.guard?.75:1)}
export const frontLine=a=>-10.4+Math.min(4.7,a.finalTime*2)
// Rendering and damage use identical boundaries, including the edges of the road.
export function miniZones(m){
 if(m.id==='crab')return [{x:-3.3,width:3.4},{x:3.3,width:3.4}]
 if(m.id==='eel')return [{x:0,width:4.9}]
 const lanes=m.id==='ram'?[m.aim]:[m.aim,-m.aim]
 return lanes.map(x=>({x,width:2.52}))
}
const shotPitch=[1.06,1.06,1.32,.82,1.81]
const miniDamage={ram:17,mortar:10,crab:20,eel:24}
const noop=()=>{}
export function update(a,dt,fx={}){
 const {sound=noop,burst=noop,blast=noop,checkpoint=noop,red,fire,blue,amber,flash,random=Math.random}=fx
 a.elapsed+=dt;a.x+=(a.target-a.x)*(1-Math.exp(-(a.mount==='bike'?21:13)*dt));a.hit-=dt
 if(!a.mini||a.mini.z< -3.1)a.d=Math.min(a.end,a.d+a.speed*dt)
 const boss=a.d>=a.end
 if(boss)a.finalTime+=dt
 if(a.minis.length&&a.d>=a.minis[0].at&&!a.mini){
  a.mini={...a.minis.shift(),z:-22,x:0,aim:a.x,attack:1.65}
  notify(a,roster[a.mini.id][0].toUpperCase())
 }
 const mini=a.mini
 if(mini){
  mini.attack-=dt
  const ram=mini.id==='ram'
  mini.z=Math.min(-3,mini.z+(ram&&mini.attack<.5?6.8:2.76)*dt)
  mini.x=Math.sin(a.elapsed*1.6)*1.04
  if(mini.attack<=0){
   for(const {x:lane,width} of miniZones(mini)){
    if(Math.abs(a.x-lane)<width/2)hurt(a,miniDamage[mini.id])
    blast(lane,0,3.7,red);burst(lane,0,red,16)
   }
   sound(4,.43);mini.attack=ram?3.8:2.85
  }else if(mini.attack>1.55)mini.aim=a.x
  if(mini.z>=-3.1)hurt(a,19*dt)
 }
 let lock=null
 for(const g of a.gates){
  const z=a.d-g.at
  if(g.used)continue
  const aligned=Math.abs(a.x-g.x)<1.55
  if(z>=-.3){
   g.used=true
   if(!aligned)continue
   if(g.lock>0){notify(a,'LOCKED');continue}
   if(g.gun){a.gun=g.gun;notify(a,a.labels[g.gun]+' ×'+Number(a.multipliers[g.gun].toFixed(2)))}
   else if(g.item)equip(a,g.item)
   else if(g.x<0)a.count+=g.add
   else a.power+=g.add
   sound(5,.61,g.gun?1:1.72);blast(g.x,0,g.gun?6:2.8,g.x<0?blue:amber)
   burst(g.x,0,g.x<0?blue:amber,24)
  }else if(aligned&&g.lock>0&&z>-7.5&&!lock)lock=g
 }
 // Soldiers move faster than the King. His reinforcement column has a finite tail.
 if(a.finalTime<5.6){
  a.spawn-=dt
  if(a.spawn<=0){
   a.spawn+=boss?.31:.39
   const n=Math.min(9,2+Math.floor(a.d/13))
   for(let i=0;i<n;i++)a.foes.push({x:(i-(n-1)/2)*.59,z:frontLine(a)-random()*.4})
  }
 }
 for(let f of a.foes){
  f.z+=4*dt;f.x+=(a.x-f.x)*dt*.64
  if(f.z>=-.35){
   if(a.mount!=='dozer'&&a.mount!=='jet')hurt(a,4)
   f.dead=true;burst(f.x,f.z,red)
  }
 }
 if(boss){
  a.z=Math.min(-2.6,a.z+1.72*dt)
  if(a.z>=-2.61)hurt(a,32*dt)
  if(a.strike>0){
   a.strike-=dt
   if(a.strike<=0){
    if(Math.abs(a.x-a.aim)<1.6){hurt(a,24);notify(a,a.guard?'−18 HP':'−24 HP')}
    else notify(a,'DODGED')
    sound(3,.8);blast(a.aim,0,5.38,red);burst(a.aim,0,red,42);a.wait=1.85
   }
  }else if((a.wait-=dt)<=0){
   a.aim=a.x;a.strike=1.22;notify(a,'MOVE OUT OF RED')
  }
 }
 a.fire-=dt;a.breath-=dt
 if(a.fire<=0){
  a.fire+=.17
  a.shotNo++
  sound(a.gun>=3?2:a.gun,a.gun>=3?.27:.39,shotPitch[a.gun])
  if(a.gun===2&&a.shotNo%5===0)sound(3,.39,1.68)
  const volley=a.count*power(a)*.68,dragon=a.dragon&&a.breath<=0
  let damage=volley*(dragon?2.8:1),target,chain
  if(lock){
   lock.lock=Math.max(0,lock.lock-damage);target={x:lock.x,z:a.d-lock.at}
   burst(target.x,target.z,amber);sound(6,.32)
  }
  // The Arc rifle can clear three extra troops even when targeting a gate.
  // Keep these positions for the primary tracer after the soldiers despawn.
  if(a.gun===4){
   for(const f of a.foes){
    if(f.dead)continue
    chain??=[]
    chain.push({x:f.x,z:f.z})
    f.dead=true;burst(f.x,f.z,blue,5)
    if(chain.length===3)break
   }
  }
  // A harpoon passes straight through a lock without using up its volley.
  if(!lock||a.gun===3){
   for(let f of a.foes){
    if(f.dead)continue
    target=f;f.hp=(f.hp??(1+.15*(a.difficulty-1)))-damage
    if(f.hp>0){damage=0;break}
    damage=-f.hp;f.dead=true;burst(f.x,f.z,red,5)
    if(damage<.01)break
   }
   if(damage>0&&mini&&mini.z>=-18){
    target=mini;mini.hp-=Math.min(damage,mini.maxHit)
    burst(mini.x,mini.z,amber)
    if(mini.hp<=0){
     checkpoint(mini.index)
     a.mini=null;if(!a.event)a.extra+=25
     sound(4,.62)
     notify(a,roster[mini.id][0]+(a.event?' defeated':'  •  +25 coins'));blast(mini.x,mini.z,5,fire)
    }
   }else if(damage>0&&boss&&a.finalTime>=5.9){
    a.boss=Math.max(0,a.boss-damage);a.hit=.075;target={x:0,z:a.z+1}
    burst(0,a.z+1,amber)
   }
  }
  target??={x:a.x*.4+Math.sin(a.shotNo)*.55,z:frontLine(a)}
  if(dragon){
   a.breath=.99
   a.shots.push({primary:true,dragon:true,x:dragonX(a),tx:target.x,tz:target.z,life:.32})
  }
  const tracers=Math.min(7,a.count)
  for(let i=0;i<tracers;i++){
   const spread=(i-(tracers-1)/2)
   const x=a.x+spread*Math.min(.53,2.19/tracers)
   const primary=i===Math.floor(tracers/2)
   a.shots.push({primary,gun:a.gun,chain:primary?chain:undefined,x,tx:target.x+spread*(lock?.08:.26),tz:target.z,life:.16})
   burst(x,-.39,flash,2)
  }
 }
 a.foes=a.foes.filter(f=>!f.dead)
 if(a.hp<=0||a.boss<=0){
  a.ending=.76
  const x=a.hp<=0?a.x:0,z=a.hp<=0?0:a.z
  sound(3,.78);burst(x,z,amber,110)
  for(let i=0;i<6;i++)blast(x+Math.sin(i)*1.3,z+Math.cos(i),3+i,i%2?fire:amber)
 }
}
export function dragonX(a){return a.x*.62+1.18*Math.sin(a.elapsed*2)}
