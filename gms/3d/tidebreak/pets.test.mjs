import test from 'node:test'
import assert from 'node:assert/strict'
import {train,breed,equipPet,capacity,buildFacility,rank,tuition,hatchCost} from './pets.js'
const save=()=>({stage:35,coins:2000000,mods:{},island:{land:22,petstore:3}})
test('sanctuary requirements and training ceiling hold across existing saves',()=>{
 const s=save()
 assert.equal(train(s,'angel'),false)
 assert.equal(buildFacility(s,'tower'),false)
 assert.ok(buildFacility(s,'sanctuary'))
 assert.equal(train(s,'phoenix'),false)
 for(let i=0;i<10;i++){
  const before=s.coins
  assert.ok(train(s,'dragon'))
  assert.equal(before-s.coins,tuition(i))
 }
 assert.equal(rank(s.training.dragon),'Legendary')
 assert.equal(train(s,'dragon'),false)
})
test('hatching needs a unique pair, keeps both parents and never double charges',()=>{
 const s=save()
 buildFacility(s,'sanctuary')
 buildFacility(s,'nursery')
 for(let i=0;i<3;i++)for(const id of ['dragon','angel'])train(s,id)
 const before=s.coins
 assert.equal(breed(s,'dragon','dragon'),false)
 assert.ok(breed(s,'dragon','angel'))
 assert.equal(breed(s,'dragon','angel'),false)
 assert.equal(s.coins,before-hatchCost)
 assert.equal(s.training.angel,3)
 assert.ok(equipPet(s,'dragon'))
 assert.ok(breed(s,'angel','dragon'))
 assert.ok(buildFacility(s,'lodge'))
 assert.ok(equipPet(s,'angel'))
 assert.deepEqual(s.mods,{dragon:'on',angel:'on'})
 assert.ok(buildFacility(s,'tower'))
 assert.equal(capacity(s),3)
})

import {createRun,update} from './combat.js'
test('lodges and skills carry into a full run and stay out of the loan squad',()=>{
 const s={...save(),levels:[0,0,0],runs:6,training:{angel:10},mods:{angel:'on',dragon:'on'}}
 s.island.lodge=1
 const a=createRun(s)
 assert.deepEqual(a.pets,['dragon','angel'])
 assert.ok(a.dragon)
 update(a,1/60)
 assert.ok(Math.abs(a.freeze-1.68)<.001)
 const loan=createRun({...s,event:true})
 assert.deepEqual(loan.pets,[])
 assert.deepEqual(loan.training,{})
})
