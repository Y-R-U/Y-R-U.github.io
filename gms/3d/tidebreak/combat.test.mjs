import {createRun,update,petPosition,miniZones,bossZones,vehiclePower,hpBonus,troops,power,goldGain,weaponOffer} from './combat.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {run,lanes,purchases,spend,weaponRoute,allPets,singleWeaponRoute} from './simulate.mjs'

test('stage one rewards loadout and timing even with equal numbers of each gate',()=>{
 const left=run({pattern:lanes.alternateLeft}),right=run({pattern:lanes.alternateRight})
 assert.ok(left.win&&!right.win)
 assert.ok(left.gun===1&&!left.guard&&right.gun===0&&right.guard)
 assert.ok(right.remaining/right.max>.1&&right.remaining/right.max<.2)
 assert.ok(left.life>0&&left.life<60)
 assert.ok(!run({dodge:false}).win)
 for(const pattern of ['L','R'])assert.ok(!run({pattern}).win)
})
test('stage two needs upgrades even on high damage routes',()=>{
 for(const runs of [1,3]){
  const pattern=runs===1?'RRRLLRLLLLLRLRLR':'RRLLRRLRLLRRRRRLLRLLRLLRRRLLLR'
  for(const levels of [[0,0,0],[2,0,0],[1,1,0],[0,2,0],[0,1,1],[0,0,2],[1,0,1]]){
   assert.ok(!run({stage:2,runs,pattern,levels}).win)
  }
 }
 assert.ok(!run({stage:2,levels:[1,1,1]}).win)
 assert.ok(run({stage:2,levels:purchases(2)}).win)
})
test('earlier stages remain beatable after losses switch the course length',()=>{
 for(const hz of [30,60,120])for(let stage=1;stage<=3;stage++){
  const result=run({stage,runs:3,levels:purchases(stage),hz})
  assert.ok(result.win&&result.approach>50)
 }
})
test('wins pay for the next loadout without taxes, then ease off for empire play',()=>{
 for(const hz of [30,60,120]){
  let earned=0,last
  for(let stage=1;stage<=15;stage++){
   const levels=purchases(stage)
   assert.ok(spend(levels)<=earned)
   const r=run({stage,levels,hz,seed:stage})
   assert.ok(r.win,'Stage '+stage+' at '+hz+' Hz')
   assert.ok(r.first-r.approach>=5.8)
   if(stage>=2&&stage<=10){
    assert.ok(!run({stage,levels,hz,dodge:false}).win)
    assert.ok(!run({stage,hz,levels:purchases(stage-1)}).win)
   }
   if(stage>10)assert.ok(r.time<last.time&&r.life>last.life&&r.coins>last.coins)
   last=r;earned+=r.coins
  }
  assert.ok(last.time<60)
 }
})

test('both new attacks hit only the marked lanes and count for the correct checkpoint',()=>{
 for(const [id,index] of [['crab',0],['eel',1]]){
  for(const x of [-4,-2,0,2,4]){
   const a=createRun({stage:9,runs:8,levels:[0,0,0]})
   const m=a.minis[index]
   assert.equal(m.id,id)
   a.minis=[]
   a.mini={...m,attack:.005,z:-10,x:0}
   a.spawn=10
   a.x=a.target=x
   const threatened=miniZones(m).some(zone=>Math.abs(zone.x-x)<zone.width/2)
   const hp=a.hp
   update(a,.01)
   assert.equal(a.hp<hp,threatened)
   assert.equal(threatened,id==='crab'?x!==0:Math.abs(x)<2.45)
   let marker
   a.mini.hp=.1
   a.fire=0
   update(a,.01,{checkpoint:i=>marker=i})
   assert.equal(marker,index)
   assert.equal(a.extra,25)
  }
 }
})
test('harpoons pierce a lock and arcs hit at most three extra troops with one primary tracer',()=>{
 for(const [gun,survivors] of [[2,5],[3,0],[4,2]]){
  const a=createRun({stage:9,runs:8,levels:[9,9,9]})
  a.gun=gun
  a.gates=[{x:-4,at:5,lock:10000}]
  a.foes=Array.from({length:5},(_,i)=>({x:i-2,z:-4}))
  a.spawn=10
  update(a,.01)
  assert.ok(a.gates[0].lock<10000)
  assert.equal(a.foes.length,survivors)
  assert.ok(a.shots.every(s=>s.gun===gun))
  assert.equal(a.shots.filter(s=>s.chain).length,gun===4?1:0)
  if(gun===4)assert.equal(a.shots.find(s=>s.primary).chain.length,3)
 }
})
test('late guns are optional and each can win a real stage 24 run',()=>{
 for(const [harpoon,arc,gun] of [[false,false,2],[true,false,3],[false,true,4],[true,true,4]]){
  const r=run({stage:24,levels:purchases(24),pattern:weaponRoute(harpoon,arc)})
  assert.ok(r.win)
  assert.equal(r.gun,gun)
 }
})

test('each weapon improves with Power and always beats a single normal gold gate',()=>{
 for(const level of [0,1,2,10,35,100]){
  const run=createRun({stage:12,runs:8,levels:[0,0,level]})
  const better=createRun({stage:12,runs:8,levels:[0,0,level+1]})
  if(level===2){
   assert.equal(run.multipliers[1],1.7)
   assert.equal(run.gates[1].add,1.3)
  }
  run.x=run.target=4
  run.spawn=10
  for(const gun of [1,2,3,4,5,6,7,8,9,10]){
   assert.ok(better.multipliers[gun]>run.multipliers[gun])
   const before=power(run),gold=goldGain(run,run.gates[1])
   const offer=weaponOffer(run,gun)
   const gate={at:0,x:4,gun}
   run.gates=[gate,{x:4,at:50,add:run.gatePower}]
   update(run,.01)
   assert.ok(power(run)-before>=gold*1.1-1e-8)
   assert.ok(Math.abs(power(run)-before-offer.gain)<1e-8)
  }
 }
})
test('base and Empire upgrades boost gates as well as starting stats',()=>{
 const island={academy:10,infirmary:10,arsenal:10}
 const run=createRun({stage:12,runs:8,levels:[1,1,2],island})
 assert.deepEqual([run.count,run.hp,run.power],[2.2,137.5,2.2])
 assert.equal(run.gates[1].add,1.43)
 assert.ok(Math.abs(hpBonus(run,'armour')-45*1.05*1.1)<1e-8)
 assert.ok(Math.abs(vehiclePower(run,'bike')-1.16)<1e-8)
 run.gates=[{at:0,x:-4,add:8}]
 update(run,.01)
 assert.equal(troops(run),11)
})

test('owned shop pets start one at most and only roll gates in open power slots',()=>{
 const save={stage:5,runs:4,levels:[2,1,3],mods:{wisp:'on',turtle:'off'}}
 const run=roll=>createRun(save,undefined,()=>roll)
 const bonus=run(.39)
 assert.deepEqual(bonus.pets,['wisp'])
 assert.equal(bonus.gates.filter(g=>g.item==='turtle').length,1)
 const regular=run(.4)
 assert.ok(!regular.gates.some(g=>g.item==='turtle'))
 assert.ok(regular.gates.every((g,i)=>!g.gun&&!g.item||g.item===bonus.gates[i].item&&g.gun===bonus.gates[i].gun))
 save.mods.wisp='off'
 const both=run(0)
 assert.deepEqual(both.pets,[])
 assert.deepEqual(both.gates.filter(g=>['wisp','turtle'].includes(g.item)).map(g=>g.item),['wisp','turtle'])
 save.stage=200
 assert.equal(run(0).gates.filter(g=>g.item==='wisp').length,1)
 save.mods={wisp:'on',turtle:'on'}
 assert.equal(run(0).pets.length,1)
})
test('event loan route stays on the old stage 9 unlocks without starter pets',()=>{
 const loan=createRun({event:true,stage:9,runs:3,levels:[10,10,11],mods:{wisp:'on',turtle:'off'}},undefined,()=>0)
 assert.deepEqual(loan.pets,[])
 assert.deepEqual(loan.gates.filter(g=>g.item).map(g=>g.item),['armour','bike','dragon','jeep','tank','dragon','dozer'])
 assert.deepEqual(loan.gates.filter(g=>g.gun).map(g=>g.gun),[1,2,3,4])
 assert.equal(loan.maxBoss,1330000)
 assert.ok(run({event:true,stage:9,runs:3,levels:[10,10,11]}).win)
})
test('all seven pets coexist, support the squad, and upgrades keep the original pets',()=>{
 const a=createRun({stage:200,runs:205,levels:[10,10,10]})
 const pets=['dragon','angel','phoenix','leech','viper','wisp','turtle']
 a.gates=pets.map(item=>({x:-4,at:0,item}))
 const hp=a.hp
 update(a,.01)
 assert.deepEqual(a.pets,pets)
 assert.ok(a.dragon&&a.burn>0&&a.freeze>0&&a.poison>0&&a.shield>0&&a.hp>hp)
 assert.equal(new Set(pets.map(id=>JSON.stringify(petPosition(a,id)))).size,pets.length)
 assert.deepEqual(a.shots.filter(s=>s.pet).map(s=>s.pet),pets.slice(1))
 a.gates=[{x:-4,at:0,item:'dragon'},{x:-4,at:0,item:'rockets'}]
 update(a,.01)
 assert.deepEqual(a.pets,pets)
 assert.equal(a.mount,'rockets')
 for(let i=0;i<80;i++)update(a,1/60)
 assert.ok(a.shots.some(s=>s.pet==='rockets'))
})
test('frost stalls infantry, road fire kills it, shields halve strikes and poison increases damage',()=>{
 const fresh=()=>{
  const a=createRun({stage:200,runs:205,levels:[0,0,0]})
  a.gates=[];a.minis=[];a.spawn=5;a.fire=1
  a.foes=[{x:0,z:-5}]
  return a
 }
 const a=fresh()
 a.freeze=1.2
 update(a,.1)
 assert.equal(a.foes[0].z,-5)
 a.burn=1
 update(a,.1)
 assert.equal(a.foes.length,0)
 a.d=a.end;a.strike=.05;a.aim=a.x;a.shield=1
 update(a,.1)
 assert.equal(a.hp,88)
 for(const [pet,scale] of [['viper',1.2],['wisp',2.5]]){
  const b=fresh()
  b.fire=0;b.pets=[pet];b.gates=[{x:-4,at:3,lock:20}]
  update(b,.01)
  assert.ok(Math.abs(20-b.gates[0].lock-.68*scale)<1e-8)
 }
})
test('farming routes remain playable through the last unlock and beyond',()=>{
 for(const stage of [16,20,24,30,35,50,60,75,90,100,125,150,200,250]){
  const result=run({stage,levels:purchases(stage)})
  assert.ok(result.win&&result.coins>1000,'Stage '+stage)
 }
})

test('a full pet collection can be earned on course with only stage 10 upgrades',()=>{
 const levels=purchases(10)
 assert.equal(spend(levels),4630)
 for(const hz of [30,60,120]){
  const r=run({stage:200,levels,pattern:allPets,hz})
  assert.ok(r.win&&r.time<60)
  assert.deepEqual(r.pets,['wisp','turtle','angel','dragon','phoenix','leech','viper'])
  assert.equal(r.kit,'rockets')
  assert.equal(r.coins,9590)
 }
})

test('legacy harpoon owners retain the gate before stage 16 even with the variant disabled',()=>{
 const profile={stage:8,runs:9,levels:[4,4,6]}
 const hasGate=mods=>createRun({...profile,mods}).gates.some(g=>g.gun===3)
 assert.equal(hasGate({}),false)
 for(const harpoon of ['on','off'])assert.equal(hasGate({harpoon}),true)
})

function arena(stage){
 const a=createRun({stage,runs:stage,levels:[0,0,0]})
 Object.assign(a,{gates:[],minis:[],d:a.end,finalTime:6,wait:0,fire:100})
 update(a,.01)
 return a
}
function impact(a){
 a.strike=.005
 update(a,.01)
}
test('Kraken hits alternating halves and Storm Dragon sweeps both directions',()=>{
 const k=arena(10)
 assert.equal(k.aim,2.2)
 impact(k)
 assert.equal(k.hp,100)
 k.wait=0;update(k,.01)
 assert.equal(k.aim,-2.2)
 impact(k)
 assert.equal(k.hp,64)
 const d=arena(30)
 for(const direction of [1,-1]){
  assert.equal(d.aim,3.35*direction)
  impact(d)
  assert.equal(d.aim,0)
  assert.equal(d.strikeDuration,.65)
  impact(d)
  assert.equal(d.aim,-3.35*direction)
  impact(d)
  assert.ok(d.strike<=0)
  d.wait=0;update(d,.01)
 }
 assert.equal(d.hp,64)
})
test('Colossus armour absorbs damage, breaks and weakens hammer attacks',()=>{
 const a=arena(20)
 impact(a)
 assert.equal(a.hp,62)
 a.count=1000
 a.fire=0;update(a,.01)
 assert.equal(a.boss,a.maxBoss-408)
 assert.equal(a.armour,a.maxArmour-408)
 a.count=1e8
 for(let i=0;i<6;i++){a.fire=0;update(a,.01)}
 assert.equal(a.armour,0)
 assert.ok(a.boss>0)
 a.wait=0;update(a,.01)
 assert.equal(a.strikeWidth,3.2)
 impact(a)
 assert.equal(a.hp,44)
})
test('Necromancer summons guards that rise, advance and can be shot',()=>{
 const a=arena(40)
 impact(a)
 assert.equal(a.foes.length,9)
 assert.ok(a.summonFlash>0&&a.foes.every(f=>f.summoned))
 const z=a.foes[0].z
 for(let i=0;i<40;i++)update(a,1/60)
 assert.ok(a.foes[0].z>z)
 a.count=1e8;a.fire=0
 update(a,.01)
 assert.equal(a.foes.length,0)
})
test('campaign lab boosts gate power only and leaves event gear unchanged',()=>{
 const profile={stage:4,runs:4,levels:[0,0,2],island:{lab:25}}
 const a=createRun(profile)
 assert.equal(a.power,2)
 assert.equal(a.gatePower,1.625)
 assert.equal(a.gates[1].add,a.gatePower)
 const event=createRun({...profile,stage:10,event:true})
 assert.equal(event.gatePower,1.3)
 assert.equal(event.bossId,'king')
 assert.equal(event.milestone,false)
})

function volley(gun,shotNo=0){
 const a=createRun({stage:250,runs:249,levels:[0,0,0]})
 a.spawn=10;a.gun=gun;a.shotNo=shotNo
 a.gates=[{x:-4,at:4,lock:10000}]
 a.foes=Array.from({length:5},(_,i)=>({x:i-2,z:-5,hp:1000}))
 update(a,.01)
 return a
}
test('flames keep burning between shots and gravity draws enemies into the well',()=>{
 const flame=volley(5)
 assert.ok(flame.burn>0)
 flame.gun=0
 update(flame,.05)
 assert.equal(flame.foes.length,0)
 const gravity=volley(9)
 const f=gravity.foes[0],distance=()=>Math.hypot(f.x,f.z+6)
 const start=distance()
 update(gravity,.1)
 assert.ok(distance()<start)
})
test('railgun retains full force through a gate and multiple armoured guards',()=>{
 const a=volley(6)
 const damage=10000-a.gates[0].lock
 assert.ok(damage>0)
 assert.ok(a.foes.every(f=>Math.abs(1000-f.hp-damage)<.00001))
})
test('plasma has a finite splash radius and only the primary tracer carries missile targets',()=>{
 const plasma=volley(7)
 assert.deepEqual(plasma.foes.map(f=>f.hp<1000),[true,true,true,false,false])
 const missiles=volley(8)
 assert.deepEqual(missiles.foes.map(f=>f.hp<1000),[true,true,true,true,false])
 const shot=missiles.shots.find(s=>s.primary)
 assert.equal(shot.targets.length,4)
 assert.equal(new Set(shot.targets.map(t=>t.x)).size,4)
})
test('orbital laser fires on every eighth volley and quadruples its damage',()=>{
 const base=10000-volley(10).gates[0].lock
 for(let n=1;n<=16;n++){
  const a=volley(10,n-1)
  assert.equal(a.shots[0].laser,n%8===0)
  assert.ok(Math.abs(10000-a.gates[0].lock-base*(n%8?1:4))<1e-8)
 }
})
test('all six advanced weapons can carry the squad through the stage 250 milestone',()=>{
 for(const gun of [5,6,7,8,9,10]){
  const r=run({stage:250,levels:purchases(250),pattern:singleWeaponRoute(gun)})
  assert.ok(r.win&&r.gun===gun)
 }
})

test('regional kings warn on the same lanes that take damage and leave milestone bosses intact',()=>{
 for(const stage of [17,21,31,41,51]){
  const a=createRun({stage,runs:stage,levels:[0,0,0]})
  assert.equal(a.bossId,'king')
  assert.ok(a.regent)
  Object.assign(a,{d:a.end,finalTime:6,wait:0,minis:[],gates:[],fire:8})
  update(a,1/60)
  assert.ok(a.strike>0&&a.strikeWidth>0)
  a.target=a.x=a.aim
  a.strike=.001
  update(a,1/60)
  assert.equal(a.hp,76)
  a.x=a.target=a.aim>0?-4:4
  a.strike=.001
  update(a,1/60)
  assert.equal(a.hp,76)
 }
 assert.equal(createRun({stage:20,runs:20,levels:[0,0,0]}).regent,null)
})

function enrage(stage){
 const a=arena(stage)
 a.boss=a.maxBoss/2+1
 a.armour=0
 a.count=100
 a.fire=0
 update(a,.01)
 return a
}
test('phase two replaces a pending strike at half health and uses the marked lanes',()=>{
 for(const stage of [16,17,20,22,30]){
  const preview=enrage(stage)
  assert.equal(preview.phase,2)
  assert.equal(preview.boss,preview.maxBoss/2)
  assert.ok(preview.phaseFlash>0&&preview.phaseMove&&preview.strike===1.25)
  const zones=bossZones(preview)
  assert.equal(zones.length,stage===20?1:2)
  let safe=0
  for(const x of [-4,0,4]){
   const a=enrage(stage)
   a.x=a.target=x
   const marked=zones.some(z=>Math.abs(x-z.x)<z.width/2)
   impact(a)
   assert.equal(a.hp<100,marked)
   if(!marked)safe++
   if(stage===22)assert.equal(a.foes.filter(f=>f.summoned).length,18)
   if(stage===20||stage===30){
    assert.equal(a.strikeDuration,.85)
    assert.equal(bossZones(a).length,1)
    assert.equal(a.aim,stage===20?x:0)
   }else assert.deepEqual(bossZones(a),[])
  }
  assert.ok(safe>=1&&safe<3)
 }
})
test('a huge volley cannot skip phase two and events, challenges and early courses stay single phase',()=>{
 for(const mode of ['campaign','early','event','challenge']){
  const a=arena(mode==='early'?15:17)
  a.event=mode==='event'
  a.challenge=mode==='challenge'
  a.count=1e9;a.fire=0
  update(a,.01)
  if(mode!=='campaign'){
   assert.equal(a.phase,1)
   assert.equal(a.boss,0)
   continue
  }
  assert.equal(a.boss,a.maxBoss/2)
  while(a.phaseOpening){assert.ok(a.boss>0);update(a,.01)}
  for(let i=0;i<20&&!a.ending;i++)update(a,.01)
  assert.equal(a.boss,0)
 }
})
test('replays reach and clear both phases across the late boss rotation',()=>{
 for(const hz of [30,60,120])for(const stage of [16,17,20,30,40]){
  const result=run({stage,levels:purchases(stage),hz})
  assert.ok(result.win&&result.phaseTwo>result.first&&result.phaseTwo<result.time)
 }
})

test('Helicopter evades contact, steers quickly and gives way to later mounts',()=>{
 const a=createRun({stage:32,runs:32,levels:[0,0,0]})
 a.gates=[{at:0,x:-4,item:'heli'}]
 a.foes=[{x:-4,z:-.4}]
 a.spawn=5
 update(a,.02)
 assert.equal(a.hp,100)
 assert.equal(a.mount,'heli')
 assert.equal(vehiclePower(a,a.mount),1.55)
 a.target=4
 update(a,.05)
 assert.ok(a.x>1)
 a.gates=[{at:0,x:4,item:'tank'}]
 update(a,.1)
 assert.equal(a.mount,'tank')
})
test('Mech pulses on pickup and clears infantry as the shockwave advances',()=>{
 const a=createRun({stage:80,runs:80,levels:[0,0,0]})
 a.gates=[{at:0,x:-4,item:'mech'}]
 a.foes=[{x:-4,z:-5}]
 a.spawn=5;a.fire=5
 update(a,.01)
 assert.equal(a.stomp,.55)
 assert.equal(a.foes.length,1)
 for(let i=0;i<60;i++)update(a,1/60)
 assert.equal(a.stomp,0)
 assert.equal(a.foes.length,0)
 for(let i=0;i<70;i++)update(a,1/60)
 assert.ok(a.stomp>0)
})
test('Sky Destroyer recharges its shield and never shortens an active pet shield',()=>{
 const a=createRun({stage:175,runs:175,levels:[0,0,0]})
 a.gates=[{at:0,x:-4,item:'hover'}]
 a.shield=2
 update(a,.01)
 assert.equal(a.mount,'hover')
 assert.equal(a.shield,1.99)
 for(let i=0;i<180;i++)update(a,1/60)
 assert.ok(a.shield<=0)
 for(let i=0;i<65;i++)update(a,1/60)
 assert.ok(a.shield>1&&a.shield<=1.5)
})
