import test from 'node:test'
import assert from 'node:assert/strict'
import {cargo,ship,unload} from './commerce.js'
import {visit,redeem} from './honours.js'
import {customise} from './decor.js'
import {emptyIsland,invest} from './economy.js'
const hour=3600000
const legacy=()=>({coins:100000,runs:3,stage:6,island:{...emptyIsland(),land:12,port:1,forest:1,trade:1}})
test('freight persists, consumes stock and pays once per ship',()=>{
 let s=legacy(),e=s.island
 assert.ok(ship(e,'ferry',0))
 assert.equal(e.cargo.stock.timber,0)
 assert.equal(ship(e,'ferry',hour),false)
 s=JSON.parse(JSON.stringify(s))
 assert.equal(unload(s,599999),0)
 assert.equal(unload(s,600000),240)
 assert.equal(unload(s,hour),0)
 assert.equal(s.coins,100240)
})
test('production uses previous rates, preserves fractions and caps at a day',()=>{
 const s=legacy(),e=s.island
 cargo(e,0)
 assert.ok(invest(s,'forest',hour))
 assert.equal(cargo(e,hour).stock.timber,14)
 assert.equal(cargo(e,hour*1.5).stock.timber,26)
 assert.equal(cargo(e,hour*60).stock.timber,24*24)
 assert.equal(ship(e,'royal',hour*60),false)
})
test('daily collection cannot be replayed and missing days carries the track forward',()=>{
 const s=legacy()
 s.runs=2;assert.equal(visit(s,0),0);s.runs=3
 assert.equal(visit(s,0),100)
 assert.equal(visit(s,100),0)
 assert.equal(visit(s,hour*96),150)
 assert.equal(visit(s,hour*24),0)
 assert.equal(redeem(s,'vanguard'),350)
 assert.equal(redeem(s,'vanguard'),0)
 assert.equal(redeem(s,'architect'),0)
})
test('castle projects respect prerequisites and retain paid styles',()=>{
 const s=legacy()
 assert.equal(customise(s,'jade'),false)
 s.island.castle=3
 for(const id of ['jade','ruby','jade','jade','jade'])assert.ok(customise(s,id))
 assert.equal(s.coins,86000)
 assert.equal(s.island.decor.roof,'jade')
})
