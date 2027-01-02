import test from 'node:test'
import assert from 'node:assert/strict'
import {bossFor,course,roster,unlocks,petIds,gunIds,weapons,multiplier} from './arsenal.js'

test('course length depends on completions, independent of wins',()=>{
 for(const stage of [1,4,15])for(const runs of [0,1,2,3,4,10,100]){
  const c=course(runs,stage)
  assert.equal(c.end,runs<3?92:168)
  assert.equal(c.gates.length,runs<3?32:60)
  assert.equal(c.minis.length,runs<3?0:2)
  for(const m of c.minis){
   assert.ok(m.at<c.end&&m.hp>0)
   assert.ok(m.maxHit*10>=m.hp)
  }
 }
})
test('every pickup has a model and both lanes are reachable',()=>{
 const {gates,end}=course(3,250)
 for(const [i,g] of gates.entries()){
  assert.ok(g.at>0&&g.at<end)
  assert.equal(g.x,i%2?4:-4)
  if(i%2)assert.equal(g.at,gates[i-1].at)
  if(g.item)assert.ok(roster[g.item])
  if(g.gun)assert.ok(g.lock>0)
 }
 assert.deepEqual([...new Set(gates.map(g=>g.item).filter(Boolean))].sort(),
  ['armour','bike','digger','dozer','jeep','jet','tank','stealth','rockets','heli','mech','hover',...petIds].sort())
 assert.deepEqual(gates.filter(g=>g.gun).map(g=>g.gun),[1,5,2,6,3,7,4,8,9,10])
})

test('every unavailable special becomes a regular gate until its stage unlock',()=>{
 const expected={armour:1,repeater:1,bike:3,cannon:5,jeep:7,dragon:10,tank:13,harpoon:16,dozer:20,arc:24,digger:30,heli:32,angel:35,flamethrower:40,jet:50,phoenix:60,railgun:65,stealth:75,mech:80,plasma:85,leech:90,rockets:100,missiles:110,viper:125,gravity:150,wisp:150,hover:175,turtle:200,orbital:250}
 assert.deepEqual(unlocks,expected)
 const key=Object.fromEntries(Object.entries(gunIds).map(([name,id])=>[id,name]))
 assert.equal(weapons.length,Object.keys(gunIds).length+1)
 assert.equal(weapons.length,multiplier.length)
 const id=g=>g.item||key[g.gun]
 for(const runs of [0,3]){
  const full=course(runs,250).gates
  if(runs===3)assert.deepEqual([...new Set(full.map(id).filter(Boolean))].sort(),Object.keys(expected).sort())
  for(let stage=1;stage<=250;stage++){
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

test('four encounter pairs rotate only after stage 6, retaining checkpoint positions',()=>{
 const pairs=[['crab','mortar'],['ram','eel'],['crab','eel'],['ram','mortar']]
 for(let stage=1;stage<=18;stage++){
  const {minis}=course(3,stage)
  assert.deepEqual(minis.map(m=>m.id),stage<=6?['ram','mortar']:pairs[(stage-7)%4])
  assert.deepEqual(minis.map(m=>[m.index,m.at]),[[0,43],[1,103]])
  for(const m of minis)assert.ok(roster[m.id])
 }
})
test('milestones rotate every ten stages and all challengers recur in normal stages',()=>{
 const bosses=['kraken','colossus','stormdragon','necromancer']
 for(let n=1;n<=40;n++)assert.equal(bossFor(n*10),bosses[(n-1)%4])
 for(let stage=1;stage<10;stage++)assert.equal(bossFor(stage),'king')
 const ordinary=Array.from({length:20},(_,i)=>16+i).filter(stage=>stage%10)
 for(const id of [...bosses,'king'])assert.ok(roster[id]&&ordinary.some(stage=>bossFor(stage)===id))
})
