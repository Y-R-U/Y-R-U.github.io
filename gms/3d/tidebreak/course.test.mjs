import test from 'node:test'
import assert from 'node:assert/strict'
import {course,roster,unlocks} from './arsenal.js'

test('course length depends on completions, independent of wins',()=>{
 for(const stage of [1,4,15])for(const runs of [0,1,2,3,4,10,100]){
  const c=course(runs,stage)
  assert.equal(c.end,runs<3?92:168)
  assert.equal(c.gates.length,runs<3?32:60)
  assert.deepEqual(c.minis.map(m=>m.id),runs<3?[]:['ram','mortar'])
  for(const m of c.minis){
   assert.ok(m.at<c.end&&m.hp>0)
   assert.ok(m.maxHit*10>=m.hp)
  }
 }
})
test('every pickup has a model and both lanes are reachable',()=>{
 const {gates,end}=course(3,12)
 for(const [i,g] of gates.entries()){
  assert.ok(g.at>0&&g.at<end)
  assert.equal(g.x,i%2?4:-4)
  if(i%2)assert.equal(g.at,gates[i-1].at)
  if(g.item)assert.ok(roster[g.item])
  if(g.gun)assert.ok(g.lock>0)
 }
 assert.deepEqual([...new Set(gates.map(g=>g.item).filter(Boolean))].sort(),
  ['armour','bike','digger','dozer','dragon','jeep','jet','tank'])
 assert.deepEqual(gates.filter(g=>g.gun).map(g=>g.gun),[1,2])
})

test('every unavailable special becomes a regular gate until its stage unlock',()=>{
 const expected={armour:1,repeater:1,bike:2,cannon:3,jeep:4,dragon:5,tank:6,dozer:8,digger:10,jet:12}
 assert.deepEqual(unlocks,expected)
 const id=g=>g.item||[null,'repeater','cannon'][g.gun]
 for(const runs of [0,3]){
  const full=course(runs,12).gates
  for(let stage=1;stage<=12;stage++){
   const gates=course(runs,stage).gates
   assert.equal(gates.length,full.length)
   for(const [i,g] of gates.entries()){
    const item=id(full[i])
    if(!item||stage>=expected[item])assert.deepEqual(g,full[i])
    else assert.deepEqual(g,{...full[i],gun:0,item:null,lock:0})
   }
  }
 }
})
