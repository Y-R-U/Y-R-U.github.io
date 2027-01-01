import {createRun,update,miniZones,vehiclePower,hpBonus,troops,power,goldGain,weaponOffer} from './combat.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {run,lanes,purchases,spend,weaponRoute} from './simulate.mjs'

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
test('late guns are optional and each can win a real stage 9 run',()=>{
 for(const [harpoon,arc,gun] of [[false,false,2],[true,false,3],[false,true,4],[true,true,4]]){
  const r=run({stage:9,levels:purchases(9),pattern:weaponRoute(harpoon,arc)})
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
  for(const gun of [1,2,3,4]){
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
