import {capacity} from './pets.js?v=19'
import {course,roster,multiplier,weapons,petIds,unlocks,bossFor,phaseMoves} from './arsenal.js?v=19'

const boost=(island,id)=>1+(island?.[id]||0)/100
export const stats=(levels,island)=>[
 (1+levels[0])*boost(island,'academy'),
 (100+25*levels[1])*boost(island,'infirmary'),
 (1+levels[2]*.5)*boost(island,'arsenal')
]
export const costFor=level=>40+level*30
export const rewardFor=(r,won)=>(won?(r.long?540:300)+r.stage*45:r.long?160:100)+r.extra

// Set by course length, not by the player's purchases. The longer course has
// larger squads and, at later stages, more vehicles and a second dragon gate.
const shortBoss=[6400,14000,21000]
const longBoss=[65000,116000,169000,206000,375000,465000,650000,790000,945000,1340000]
export function bossHealth(stage,long){
 if(!long)return shortBoss[Math.min(stage,shortBoss.length)-1]
 if(stage<=10)return longBoss[stage-1]
 return Math.round(Math.max(590000,longBoss.at(-1)-150000*(stage-10))*(stage%10===0?1.2:1))
}
export function weaponTiers(level,gear){
 const multipliers=multiplier.map((v,i)=>i?+(v+.05*level).toFixed(3):1)
 multipliers[2]=+(multipliers[2]*gear.cannon/2.5).toFixed(5)
 if(gear.harpoon)multipliers[3]=+(multipliers[3]*1.08).toFixed(5)
 return multipliers
}
// Roll bonus gates once per run. Only ordinary power gates can be replaced.
function shopPets(save,route,random){
 const pets=[]
 if(save.event)return pets
 const owned=petIds.filter(id=>save.mods?.[id]==='on'||save.mods?.[id]==='off')
 pets.push(...owned.filter(id=>save.mods[id]==='on').slice(0,capacity(save)))
 for(const id of owned){
  if(pets.includes(id)||save.stage>=unlocks[id]||random()>=.4)continue
  const options=route.gates.filter((g,i)=>i>=5&&g.x>0&&!g.item&&!g.gun)
  const g=options[Math.floor(random()*options.length)]
  g.item=id;g.lock=12
 }
 return pets
}
const regents=[
 null,
 {name:'Reef King',colour:2,hint:'Reef surge • move to the open half'},
 {name:'Cinder King',colour:4,hint:'Eruption • leave the wide red zone'},
 {name:'Frost King',colour:0,hint:'Ice fault • move to either edge'},
 {name:'Dune King',colour:3,hint:'Sandstorm • dodge the quick shot'},
 {name:'Neon King',colour:3,hint:'Pulse scan • leave the lit lane'}
]
export const regent=stage=>stage>15?regents[Math.floor((stage-1)/10)%6]:null
export function createRun(save,gear={guard:45,cannon:2.5},random=Math.random){
 const [squadLevel,hpLevel,powerLevel]=save.levels
 const multipliers=weaponTiers(powerLevel,gear)
 const hpScale=(1+.05*hpLevel)*boost(save.island,'infirmary')
 const mountBonus=.01*squadLevel
 const recruitScale=boost(save.island,'academy')
 const labels=[...weapons]
 if(gear.harpoon)labels[3]='Barbed harpoon'
 if(gear.cannon>2.5)labels[2]='Tempest cannon'
 const [count,hp,power]=stats(save.levels,save.island)
 const route=course(save.runs,save.stage,save.event,save.mods)
 const pets=shopPets(save,route,random)
 const bossId=save.event?'king':bossFor(save.stage)
 const milestone=!save.event&&save.stage%10===0
 const boss=save.event?1330000:bossHealth(save.stage,route.long)
 const armour=bossId==='colossus'?Math.round(boss*.25):0
 // Flat starting power alone gets diluted by the 30-row course.
 const gatePower=(1+powerLevel*.15)*boost(save.island,'arsenal')*(save.event?1:boost(save.island,'lab'))
 for(const gate of route.gates)if(gate.x>0&&!gate.item&&!gate.gun)gate.add=+(gate.add*gatePower).toFixed(5)
 return {...route,phase:1,phaseFlash:0,phaseMove:'',secondZone:null,phaseOpening:false,followUp:false,
 regent:!save.event&&bossId==='king'?regent(save.stage):null,aurora:!save.event&&!!save.challenges?.aurora,bossId,milestone,armour,maxArmour:armour,summonFlash:0,strikeWidth:3.2,strikeDuration:1.22,side:1,sweep:0,
 pets,stomp:0,vehicleWait:0,freeze:0,burn:0,gravity:0,poison:0,shield:0,event:!!save.event,gear,hpScale,mountBonus,recruitScale,gatePower,multipliers,labels,stage:save.stage,boss,maxBoss:boss,mount:'soldier',guard:false,training:save.event?{}:save.training||{},dragon:pets.includes('dragon'),extra:0,breath:0,finalTime:0,mini:null,
 blasts:Array.from({length:12},()=>({life:0})),cursor:0,shotNo:0,count,hp,power,x:-4,target:-4,d:0,gun:0,fire:0,foes:[],particles:[],shots:[],spawn:0,elapsed:0,
 strike:0,aim:0,wait:1,z:-24,notice:'‹  DRAG TO STEER  ›',until:3,hit:0}
}
function notify(a,s){a.notice=s;a.until=a.elapsed+1.1}
export function hpBonus(a,id){
 const hp=id==='armour'?a.gear.guard:id==='tank'?55:
  id==='jeep'||(id==='bike'&&a.gear.bike)||a.pets.includes(id)?30:0
 return hp*a.hpScale
}
export const vehiclePower=(a,id)=>roster[id][2]?roster[id][2]+a.mountBonus:1
function equip(a,id){
 const gain=hpBonus(a,id)
 a.hp+=gain
 if(id==='armour')a.guard=true
 else if(petIds.includes(id)){
  if(!a.pets.includes(id))a.pets.push(id)
  if(id==='dragon')a.dragon=true
 }
 else{
  a.mount=id
  a.vehicleWait=0
  if(id==='digger')a.extra+=25
 }
 const name=id==='armour'&&a.gear.guard>45?'Storm Guard':id==='bike'&&a.gear.bike?'Rescue bike':roster[id][0]
 notify(a,name+'  •  '+(gain?'+'+Number(gain.toFixed(1))+' HP':petIds.includes(id)?'Companion':'×'+Number(vehiclePower(a,id).toFixed(2))))
}
export const power=a=>a.power*a.multipliers[a.gun]*vehiclePower(a,a.mount)
// A weapon replaces the current tier. Preserve stronger event gear and guarantee
// an immediate gain greater than one upgraded single-value gold pickup.
export function weaponOffer(a,gun){
 const current=a.multipliers[a.gun]
 const tier=Math.max(current,a.multipliers[gun])
 const floor=(a.power+a.gatePower*1.1)*current
 const base=Math.max(a.power,floor/tier)
 return {tier,base,gain:(base*tier-a.power*current)*vehiclePower(a,a.mount)}
}
export const goldGain=(a,g)=>g.add*a.multipliers[a.gun]*vehiclePower(a,a.mount)
export const troops=a=>Math.floor(a.count+1e-8)
const hurt=(a,amount)=>{a.hp-=amount*(a.guard?.75:1)*(a.shield>0?.5:1)}
export const frontLine=a=>-10.4+Math.min(4.7,a.finalTime*2)
// Rendering and damage use identical boundaries, including the edges of the road.
export function miniZones(m){
 if(m.id==='crab')return [{x:-3.3,width:3.4},{x:3.3,width:3.4}]
 if(m.id==='eel')return [{x:0,width:4.9}]
 const lanes=m.id==='ram'?[m.aim]:[m.aim,-m.aim]
 return lanes.map(x=>({x,width:2.52}))
}
const safeFromInfantry=new Set(['dozer','jet','stealth','rockets','heli','hover'])
const shotPitch=[1.06,1.06,1.32,.82,1.81,.75,1.49,.94,.7,.64,1.67]
const miniDamage={ram:17,mortar:10,crab:20,eel:24}
// Space companions in two staggered ranks. Ground helpers use the front row.
export function petPosition(a,id){
 const count=a.pets.length
 if(id==='dragon'&&count<=1)return {x:dragonX(a),y:1.31+.15*Math.sin(a.elapsed*7),z:-.76}
 const index=a.pets.indexOf(id)
 const ground=id==='turtle'||id==='viper'
 const row=Math.floor(index/4),cols=Math.min(4,count-row*4)
 return {x:a.x*.63+(index%4-(cols-1)/2)*1.55,y:ground?.05:1.12+row*.84+.12*Math.sin(a.elapsed*4+index),z:-.72-row*1.45}
}
const cadence={angel:21,phoenix:17,leech:12,viper:18,wisp:8,turtle:24,rockets:7}
function support(a,volley){
 let extra=0
 for(let i=0;i<a.pets.length+(a.mount==='rockets'?1:0);i++){
  const id=a.pets[i]||'rockets'
  if(id==='dragon'||(a.shotNo-1)%cadence[id])continue
  const pos=id==='rockets'?{x:a.x,y:1,z:0}:petPosition(a,id)
  const target=a.foes.find(f=>!f.dead)||a.mini||{x:0,z:a.d>=a.end?a.z:frontLine(a)}
  a.shots.push({...pos,pet:id,tx:target.x,tz:target.z,life:.32})
  const factor=1+.04*(a.training[id]||0)
  if(id==='angel')a.freeze=1.2*factor
  if(id==='phoenix')a.burn=1.7*factor
  if(id==='turtle')a.shield=Math.max(a.shield,2.04*factor)
  if(id==='viper')a.poison=2.04*factor
  if(id==='leech'&&(a.foes.length||a.mini||a.finalTime>=5.9)){
   a.hp+=5*a.hpScale*factor
   extra+=volley*.65*factor
  }
  if(id==='wisp')extra+=volley*1.5*factor
  if(id==='rockets')extra+=volley*2
 }
 return extra
}
// Use one source of truth for the danger strips and impact checks.
function strikeZones(a){
 const main={x:a.aim,width:a.strikeWidth}
 return a.secondZone?[main,a.secondZone]:[main]
}
export const bossZones=a=>a.strike>0?strikeZones(a):[]
function warnPhaseTwo(a){
 const id=a.bossId,side=a.side
 a.side*=-1
 a.strike=a.strikeDuration=1.25
 a.secondZone=null
 let hint
 if(id==='kraken'||id==='stormdragon'){
  a.aim=-3.2
  a.strikeWidth=3.6
  a.secondZone={x:3.2,width:3.6}
  a.followUp=id==='stormdragon'
  hint='MOVE TO CENTRE'
 }else if(id==='colossus'){
  a.aim=0;a.strikeWidth=5.8;a.followUp=true
  hint='MOVE TO AN EDGE'
 }else{
  // The king targets the occupied side. The curse alternates regardless of aim.
  const danger=id==='king'?(a.x>=0?1:-1):side
  a.aim=danger*3.3;a.strikeWidth=3.4
  a.secondZone={x:0,width:3.4}
  hint=danger===1?'MOVE LEFT':'MOVE RIGHT'
 }
 notify(a,'II • '+hint)
}
function warnStrike(a){
 if(a.phase===2)return warnPhaseTwo(a)
 a.strikeDuration=1.22
 a.aim=a.x
 let hint='MOVE OUT OF RED'
 if(a.regent){
  const zone=Math.floor((a.stage-1)/10)%6
  hint=a.regent.hint.toUpperCase()
  if(zone===1){a.aim=a.side*2.45;a.side*=-1;a.strikeWidth=5.1}
  if(zone===2){a.strikeWidth=4.6;a.strikeDuration=1.45}
  if(zone===3){a.aim=0;a.strikeWidth=5.8}
  if(zone===4){a.strikeWidth=2.7;a.strikeDuration=.92}
  if(zone===5){a.aim=a.side*3.2;a.strikeWidth=3.6;a.side=a.side===1?0:a.side===0?-1:1}
 }else if(a.bossId==='kraken'){
  a.aim=2.2*a.side
  a.side*=-1
  a.strikeWidth=5.6
  hint=a.aim>0?'MOVE LEFT':'MOVE RIGHT'
 }else if(a.bossId==='stormdragon'){
  a.sweep=2
  a.aim=3.35*a.side
  a.strikeWidth=3.4
  hint=a.side>0?'LIGHTNING SWEEPS LEFT':'LIGHTNING SWEEPS RIGHT'
 }else if(a.bossId==='colossus'){
  a.strikeWidth=a.armour?4.4:3.2
  hint=a.armour?'DODGE THE HAMMER':'MOVE OUT OF RED'
 }else if(a.bossId==='necromancer')hint='DODGE THE CURSE'
 a.strike=a.strikeDuration
 notify(a,hint)
}
function resolveStrike(a,sound,blast,burst,red){
 const id=a.bossId
 const damage=id==='kraken'?36:id==='stormdragon'?18:id==='colossus'?(a.armour?38:18):24
 const zones=strikeZones(a)
 if(zones.some(({x,width})=>Math.abs(a.x-x)<width/2)){
  const hp=a.hp
  hurt(a,damage)
  notify(a,'−'+Math.round(hp-a.hp)+' HP')
 }else notify(a,'DODGED')
 sound(3,id==='stormdragon'?.45:.8)
 for(const {x,width} of zones){
  blast(x,0,width+2.18,red);burst(x,0,red,zones.length===1?42:21)
 }
 a.phaseOpening=false
 if(a.followUp){
  a.followUp=false
  a.secondZone=null
  a.aim=id==='colossus'?a.x:0
  a.strikeWidth=id==='colossus'?3.6:5.2
  a.strike=a.strikeDuration=.85
  notify(a,id==='colossus'?'HAMMER • DODGE':'LIGHTNING • MOVE OUT')
  return
 }
 if(id==='stormdragon'&&a.phase===1){
  if(a.sweep){
   a.sweep--
   a.aim=a.sweep?0:-3.35*a.side
   a.strike=a.strikeDuration=.65
   notify(a,'LIGHTNING • MOVE OUT OF RED')
   return
  }
  a.side*=-1
 }
 if(id==='necromancer'){
  a.summonFlash=.7
  // A brief rise keeps the summoned guards visible even against a high-level squad.
  const ranks=a.phase===2?2:1
  for(let j=0;j<ranks;j++)for(let i=-4;i<=4;i++){
   a.foes.push({x:i*.85,z:-5.8-Math.abs(i)*.24-j*1.6,hp:a.maxBoss*.002,summoned:true,rise:.55+j*.45})
  }
 }
 a.wait=a.phase===2?1.1:1.85
}
function hitBoss(a,damage,blast,blue){
 // Count the armour inside total HP so a big volley can break it and carry through.
 // Limit only the opening phase-II volley sequence, so a high-level squad
 // sees the first new telegraph and strike even after a huge opening hit.
 if(a.phaseOpening)damage=Math.min(damage,a.maxBoss/18)
 if(a.milestone)damage=Math.min(damage,a.maxBoss/14)
 if(a.armour>0){
  const absorbed=Math.min(a.armour,damage*.6)
  a.armour-=absorbed
  damage-=absorbed*(1/.6-1)
  if(a.armour===0){
   blast(0,a.z+1,6,blue)
   notify(a,'ARMOUR BROKEN')
  }
 }
 a.boss=Math.max(0,a.boss-damage)
 if(a.phase===1&&a.boss<=a.maxBoss/2&&a.stage>15&&!a.challenge&&!a.event){
  a.phase=2
  a.phaseFlash=.85
  a.phaseMove=phaseMoves[a.bossId]
  a.boss=a.maxBoss/2
  a.sweep=0
  a.side=1
  a.phaseOpening=true
  warnPhaseTwo(a)
  blast(0,a.z+1,8,blue)
 }
 a.hit=.075
}
const noop=()=>{}
export function update(a,dt,fx={}){
 const {sound=noop,burst=noop,blast=noop,checkpoint=noop,red,fire,blue,amber,flash,random=Math.random}=fx
 a.elapsed+=dt;a.x+=(a.target-a.x)*(1-Math.exp(-(a.mount==='bike'||a.mount==='heli'?21:13)*dt));a.hit-=dt
 a.freeze-=dt;a.burn-=dt;a.gravity-=dt;a.shield-=dt;a.poison-=dt
 const advance=a.freeze>0?0:dt
 if(!a.mini||a.mini.z< -3.1)a.d=Math.min(a.end,a.d+a.speed*dt)
 const boss=a.d>=a.end
 if(boss)a.finalTime+=dt
 if(a.minis.length&&a.d>=a.minis[0].at&&!a.mini){
  a.mini={...a.minis.shift(),z:-22,x:0,aim:a.x,attack:1.65}
  notify(a,roster[a.mini.id][0].toUpperCase())
 }
 const mini=a.mini
 if(mini){
  mini.attack-=advance
  const ram=mini.id==='ram'
  mini.z=Math.min(-3,mini.z+(ram&&mini.attack<.5?6.8:2.76)*advance)
  if(advance)mini.x=Math.sin(a.elapsed*1.6)*1.04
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
   if(g.gun){
    const {tier,base,gain}=weaponOffer(a,g.gun)
    a.gun=g.gun;a.multipliers[g.gun]=tier;a.power=base
    notify(a,a.labels[g.gun]+' • +'+Number(gain.toFixed(2))+' power')
   }
   else if(g.item)equip(a,g.item)
   else if(g.x<0)a.count+=g.add*a.recruitScale
   else a.power+=g.add
   sound(5,.61,g.gun?1:1.72);blast(g.x,0,g.gun?6:2.8,g.x<0?blue:amber)
   burst(g.x,0,g.x<0?blue:amber,24)
  }else if(aligned&&g.lock>0&&z>-7.5&&!lock)lock=g
 }
 a.stomp=Math.max(0,a.stomp-dt)
 a.vehicleWait-=dt
 if(a.mount==='hover'&&a.vehicleWait<=0){
  a.shield=Math.max(a.shield,1.5)
  a.vehicleWait=4
 }
 if(a.mount==='mech'&&a.vehicleWait<=0){
  a.stomp=.55
  a.vehicleWait=2.04
  blast(a.x,0,7.5,amber)
  sound(3,.3,.84)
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
  if(f.rise>0){f.rise-=dt;continue}
  if(a.stomp>0&&f.z>=-8*(1-a.stomp/.55)){
   f.dead=true;burst(f.x,f.z,amber,4);continue
  }
  if(a.burn>0&&f.z>=-10){f.dead=true;burst(f.x,f.z,fire,3);continue}
  if(a.gravity>0){
   const pull=1-Math.exp(-6*advance)
   f.x-=f.x*pull;f.z+=(-6-f.z)*pull
  }else{
   f.z+=4*advance;f.x+=(a.x-f.x)*advance*.64
  }
  if(f.z>=-.35){
   if(!safeFromInfantry.has(a.mount))hurt(a,4)
   f.dead=true;burst(f.x,f.z,red)
  }
 }
 if(boss){
  a.z=Math.min(-2.6,a.z+1.72*advance)
  if(a.z>=-2.61)hurt(a,32*dt)
  if(a.phaseFlash>0)a.phaseFlash=Math.max(0,a.phaseFlash-dt)
  if(a.summonFlash>0)a.summonFlash=Math.max(0,a.summonFlash-dt)
  if(a.strike>0){
   a.strike-=dt
   if(a.strike<=0)resolveStrike(a,sound,blast,burst,red)
  }else if((a.wait-=dt)<=0)warnStrike(a)
 }
 a.fire-=dt;a.breath-=dt
 if(a.fire<=0){
  a.fire+=.17
  a.shotNo++
  sound(a.gun>=3?2:a.gun,a.gun>=3?.27:.39,shotPitch[a.gun])
  if(a.gun===2&&a.shotNo%5===0)sound(3,.39,1.68)
  const volley=a.count*power(a)*.68,dragon=a.dragon&&a.breath<=0
  const extra=support(a,volley)
  const laser=a.gun===10&&a.shotNo%8===0
  if(a.gun===5)a.burn=Math.max(a.burn,.85)
  if(a.gun===9)a.gravity=.6
  let damage=(volley*(dragon?1+1.8*(a.aurora?1.1:1)*(1+.04*(a.training.dragon||0)):1)+extra)*(a.poison>0?1.2:1)*(laser?4:1),target,chain,targets
  if(lock){
   lock.lock=Math.max(0,lock.lock-damage);target={x:lock.x,z:a.d-lock.at}
   burst(target.x,target.z,amber);sound(6,.32)
  }
  // The Arc rifle can clear three extra troops even when targeting a gate.
  // Keep these positions for the primary tracer after the soldiers despawn.
  if(a.gun===4){
   for(const f of a.foes){
    if(f.dead||f.rise>0)continue
    chain??=[]
    chain.push({x:f.x,z:f.z})
    f.dead=true;burst(f.x,f.z,blue,5)
    if(chain.length===3)break
   }
  }
  // Plasma bursts around the first guard. A missile salvo picks up to four
  // independent targets. Both effects can cover the squad while opening a gate.
  let impact
  if(a.gun===7||a.gun===8){
   for(const f of a.foes){
    if(f.dead||f.rise>0)continue
    impact??={x:f.x,z:f.z}
    if(a.gun===7){
     if((f.x-impact.x)**2+(f.z-impact.z)**2>2.4**2)continue
    }else{
     targets??=[]
     targets.push({x:f.x,z:f.z})
    }
    f.hp=(f.hp??(1+.15*(a.difficulty-1)))-damage*.5
    if(f.hp<=0){f.dead=true;burst(f.x,f.z,fire,5)}
    if(targets?.length===4)break
   }
  }
  // Harpoons bypass the lock. Railgun beams also retain full strength
  // through each guard, even if a guard survives the hit.
  const rail=a.gun===6
  if(!lock||a.gun===3||rail){
   for(let f of a.foes){
    if(f.dead||f.rise>0)continue
    target=f;f.hp=(f.hp??(1+.15*(a.difficulty-1)))-damage
    if(f.hp>0){
     if(rail)continue
     damage=0;break
    }
    if(!rail)damage=-f.hp
    f.dead=true;burst(f.x,f.z,red,5)
    if(damage<.01)break
   }
   if(a.burn>0)damage+=volley*.2
   if(a.stomp>0&&(mini?.z>=-8||boss&&a.z>=-8))damage+=volley*.25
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
    hitBoss(a,damage,blast,blue);target={x:0,z:a.z+1}
    burst(0,a.z+1,amber)
   }
  }
  if(a.gun===7&&impact)target=impact
  target??=impact
  target??={x:a.x*.4+Math.sin(a.shotNo)*.55,z:frontLine(a)}
  if(dragon){
   a.breath=.99
   a.shots.push({primary:true,dragon:true,...petPosition(a,'dragon'),tx:target.x,tz:target.z,life:.32})
  }
  const tracers=Math.min(7,troops(a))
  for(let i=0;i<tracers;i++){
   const spread=(i-(tracers-1)/2)
   const x=a.x+spread*Math.min(.53,2.19/tracers)
   const primary=i===Math.floor(tracers/2)
   a.shots.push({primary,gun:a.gun,chain:primary?chain:undefined,targets:primary?targets:undefined,laser:primary&&laser,x,tx:target.x+spread*(lock?.08:.26),tz:target.z,life:.16})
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
