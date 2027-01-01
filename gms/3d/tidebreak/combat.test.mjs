import test from 'node:test'
import assert from 'node:assert/strict'
import {run,lanes,purchases,spend} from './simulate.mjs'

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
