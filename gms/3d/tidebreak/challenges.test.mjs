import test from 'node:test'
import assert from 'node:assert/strict'
import {createChallenge,updateChallenge,challengeHud,finishChallenge,bestScore,missions,recordRun,claimMission} from './challenges.js'

function play(id,hz,dodge=true){
 const a=createChallenge(id)
 const foes=new Set()
 const effects={checkpoint:()=>assert.fail('Unexpected campaign checkpoint')}
 while(!a.ending&&a.elapsed<180){
  const gate=a.gates.findIndex(g=>!g.used)/2
  if(gate>=0)a.target='LRLRRL'[gate]==='R'?4:-4
  if(dodge&&a.strike>0&&a.strike<a.strikeDuration-.38)a.target=a.aim>0?-4:4
  if(dodge&&a.mini?.attack<.32){
   const m=a.mini
   a.target=m.id==='crab'||m.id==='mortar'?0:m.id==='eel'?4:m.aim>0?-4:4
  }
  if(id==='rush')foes.add(a.bossId)
  else if(a.mini)foes.add(a.mini.id)
  updateChallenge(a,1/hz,effects)
  const {label,progress}=challengeHud(a)
  assert.ok(label&&progress>=0&&progress<=1)
  assert.ok(a.gates.length<=12&&a.foes.length<160)
  a.shots.length=0
 }
 assert.ok(a.ending)
 return {a,foes:[...foes]}
}
test('Boss Rush rewards five consecutive victories and failed attempts preserve a better score',()=>{
 const save={stage:7,runs:11,fullWins:3,coins:20,levels:[2,3,6]}
 const before=structuredClone(save)
 for(const hz of [30,60,120]){
  const {a,foes}=play('rush',hz)
  assert.deepEqual(foes,['king','kraken','colossus','stormdragon','necromancer'])
  assert.ok(a.boss===0&&a.score===5)
  const result=finishChallenge(save,a)
  assert.equal(result.coins,800)
  assert.equal(result.record,hz===30)
  assert.equal(finishChallenge(save,a),null)
 }
 const failed=play('rush',60,false).a
 assert.ok(failed.hp<=0&&failed.score<5)
 assert.equal(finishChallenge(save,failed).coins,failed.score*100)
 assert.equal(save.coins,20+3*800+failed.score*100)
 assert.equal(bestScore(JSON.parse(JSON.stringify(save)),'rush'),5)
 assert.deepEqual({...save,coins:20,challenges:undefined},{...before,challenges:undefined})
})
test('survival carries HP across waves, rotates all four enemies and ends only on defeat',()=>{
 for(const hz of [30,60,120]){
  const {a,foes}=play('endless',hz)
  assert.deepEqual(foes,['ram','mortar','crab','eel'])
  assert.ok(a.hp<=0&&a.boss>0&&a.score>=5)
  const save={coins:0}
  assert.equal(finishChallenge(save,a).coins,135*a.score)
  assert.equal(bestScore(save,'endless'),a.score)
  assert.equal(bestScore(save,'rush'),0)
 }
})
test('quitting early cannot earn a score or coins',()=>{
 const save={coins:0}
 assert.equal(finishChallenge(save,createChallenge('rush')),null)
 assert.deepEqual(save,{coins:0})
 assert.throws(()=>createChallenge('campaign'),RangeError)
})
test('daily and weekly missions count campaign completions once and ignore special modes',()=>{
 const save={coins:0},now=Date.UTC(2027,0,2,18)
 const victory={}
 for(const run of [{event:true},createChallenge('rush'),createChallenge('endless'),victory,victory])recordRun(save,run,true,now)
 assert.deepEqual(missions(save,now).map(t=>t.progress),[1,1,1,1])
 assert.equal(claimMission(save,'deploy',now),0)
 assert.equal(claimMission(save,'unknown',now),0)
 assert.equal(claimMission(save,'victory',now),200)
 const restored=JSON.parse(JSON.stringify(save))
 assert.equal(claimMission(restored,'victory',now),0)
 for(let i=1;i<10;i++)recordRun(restored,{},i%2===0,now)
 assert.deepEqual(missions(restored,now).map(t=>t.ready),[true,false,true,true])
 assert.equal(claimMission(restored,'deploy',now),150)
 assert.equal(claimMission(restored,'marathon',now),800)
 assert.equal(claimMission(restored,'champion',now),1200)
 assert.equal(restored.coins,2350)
})
test('UTC day resets separately from the Monday week boundary',()=>{
 const save={coins:0},sat=Date.UTC(2027,0,2,23,59,59,999),sun=sat+1,mon=sun+86400000
 recordRun(save,{},true,sat)
 assert.deepEqual(missions(save,sun).map(t=>t.progress),[0,0,1,1])
 assert.equal(claimMission(save,'victory',sun),0)
 recordRun(save,{},false,sun)
 assert.deepEqual(missions(save,sun).map(t=>t.progress),[1,0,2,1])
 assert.deepEqual(missions(save,mon).map(t=>t.progress),[0,0,0,0])
 recordRun(save,{},true,mon)
 assert.deepEqual(missions(save,mon).map(t=>t.progress),[1,1,1,1])
})

test('the combined record grants a starter without disturbing the active loadout',()=>{
 const save={coins:0,mods:{turtle:'on'}}
 const cleared=play('rush',60).a
 finishChallenge(save,cleared)
 assert.equal(save.mods.dragon,undefined)
 const run=play('endless',60).a
 assert.ok(finishChallenge(save,run).unlocked)
 assert.deepEqual(save.mods,{turtle:'on',dragon:'off'})
 assert.equal(save.challenges.aurora,true)
})
