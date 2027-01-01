import assert from 'node:assert/strict'
import test from 'node:test'
import {area,rank,quote,emptyIsland,balance,collect,invest,income} from './economy.js'

const wallet=()=>({coins:500000,island:emptyIsland()})
const hour=3600000
test('island prices rise, gated projects respect level, and the castle needs a city',()=>{
 const s=wallet(),e=s.island
 assert.equal(invest(s,'forest'),false)
 let cost=0
 for(let l=1;l<=14;l++){
  const next=quote(e,'land').cost
  assert.ok(next>cost);cost=next
  assert.ok(invest(s,'land'))
  if(l>1)assert.ok(Math.abs(area(l)/area(l-1)-1.1)<.002)
  if(l<=8)assert.equal(invest(s,'castle'),false)
  if(l>1)assert.ok(invest(s,'town'))
  if(l===8)assert.ok(invest(s,'castle'))
 }
 assert.equal(rank(e.town),'Metropolis')
 assert.equal(invest(s,'mill'),false)
 assert.ok(invest(s,'forest')&&invest(s,'mill'))
})
test('new income is not backdated, fractions survive collection, and storage caps at eight hours',()=>{
 const s=wallet(),e=s.island
 invest(s,'land',0);invest(s,'forest',hour)
 assert.equal(balance(e,hour),0)
 const rate=income(e)
 invest(s,'land',hour*2);invest(s,'town',hour*2)
 assert.equal(balance(e,hour*2),rate)
 assert.equal(collect(s,hour*2),rate)
 assert.equal(collect(s,hour*2),0)
 const due=income(e)
 assert.equal(collect(s,2.25*hour)+collect(s,3*hour),due)
 assert.equal(collect(s,30*hour),8*due)
})
test('insufficient coins never change the island',()=>{
 const s=wallet();s.coins=599
 assert.equal(invest(s,'land'),false)
 assert.deepEqual(s.island,emptyIsland())
 assert.equal(s.coins,599)
})
