import test from 'node:test'
import assert from 'node:assert/strict'
import {claim,collection,edition,eventState,loadout,shop} from './rewards.js'
import {emptyIsland,income} from './economy.js'
const fresh=()=>({stage:10,runs:9,island:emptyIsland(),coins:2000})
function win(save,id,month){
 const now=Date.UTC(2027,month-1,5)
 assert.ok(eventState(save,now).canPlay)
 save.pendingStorm=edition(now)
 assert.ok(claim(save,id,now))
}
test('set and repeat bonuses are additive, scoped and persistent',()=>{
 let s=fresh()
 for(const key of ['guard','cannon','beacon'])win(s,key,1)
 assert.equal(collection(s).set,10)
 assert.equal(loadout(s).guard,66)
 assert.equal(s.island.beacon,110)
 assert.equal(income(s.island),0)
 assert.ok(!eventState(s,Date.UTC(2027,0,9)).canPlay)
 s=JSON.parse(JSON.stringify(s))
 win(s,'guard',2)
 assert.equal(collection(s).bonus('guard'),12)
 assert.equal(collection(s).bonus('cannon'),10)
 win(s,'beacon',2)
 win(s,'cannon',2)
 assert.equal(collection(s).set,20)
 assert.equal(collection(s).bonus('guard'),22)
 assert.equal(s.island.beacon,122)
 assert.equal(collection(s,'other').set,0)
})
test('one choice per win, no repeated choice within edition, late claims use original edition',()=>{
 const s=fresh()
 assert.ok(!claim(s,'guard'))
 win(s,'beacon',1)
 s.pendingStorm='2027-01'
 assert.ok(!claim(s,'beacon'))
 assert.ok(!claim(s,'bogus'))
 assert.ok(claim(s,'guard',Date.UTC(2027,1,1)))
 assert.deepEqual(s.events.stormtide['2027-01'],['beacon','guard'])
 win(s,'cannon',2)
 assert.equal(collection(s).set,10)
})
test('store checks stage, price and free toggles',()=>{
 const s=fresh()
 s.stage=3
 assert.ok(!shop(s,'bike'))
 s.stage=4
 assert.ok(shop(s,'bike')&&loadout(s).bike)
 assert.ok(shop(s,'bike')&&!loadout(s).bike)
 assert.equal(s.coins,1480)
 s.stage=16
 assert.ok(!shop(s,'harpoon'))
 s.stage=17
 s.coins=1
 assert.ok(!shop(s,'harpoon'))
 assert.ok(shop(s,'bike')&&loadout(s).bike)
})
import {createRun,update,power} from './combat.js'
test('campaign reward effects reach the matching pickups and leave event loan gear alone',()=>{
 const s=fresh()
 for(const month of [1,2])for(const key of ['guard','beacon','cannon'])win(s,key,month)
 s.stage=17
 assert.ok(shop(s,'bike'))
 assert.ok(shop(s,'harpoon'))
 const profile={stage:9,runs:4,levels:[0,0,0]}
 const run=createRun(profile,loadout(s))
 const loan=createRun(profile)
 assert.equal(loan.gear.guard,45)
 assert.equal(loan.multipliers[2],2.5)
 assert.equal(loan.multipliers[3],2.95)
 run.spawn=10
 run.gates=['armour','bike'].map(item=>({item,x:-4,at:0}))
 update(run,.01)
 assert.equal(run.hp,203.2)
 run.gun=2
 assert.ok(Math.abs(power(run)-3.294*1.15)<1e-8)
 run.gun=3
 assert.ok(Math.abs(power(run)-2.95*1.08*1.15)<1e-8)
})

test('pets unlock with store levels and only one starter can be active, independently of variants',()=>{
 let s={...fresh(),coins:60520,fullWins:2}
 assert.ok(!shop(s,'wisp')&&!shop(s,'turtle')&&!shop(s,'bogus'))
 assert.equal(s.coins,60520)
 assert.ok(shop(s,'bike'))
 s.fullWins=3
 assert.ok(!shop(s,'wisp'))
 s.island.petstore=1
 assert.ok(shop(s,'wisp'))
 assert.deepEqual(s.mods,{bike:'on',wisp:'on'})
 assert.equal(s.coins,40000)
 s.island.petstore=2
 assert.ok(!shop(s,'turtle'))
 s.island.petstore=3
 assert.ok(shop(s,'turtle'))
 assert.equal(s.coins,0)
 assert.deepEqual(s.mods,{bike:'on',wisp:'off',turtle:'on'})
 s=JSON.parse(JSON.stringify(s))
 assert.ok(shop(s,'wisp'))
 assert.deepEqual(s.mods,{bike:'on',wisp:'on',turtle:'off'})
 assert.ok(shop(s,'wisp'))
 assert.deepEqual(s.mods,{bike:'on',wisp:'off',turtle:'off'})
 assert.equal(s.coins,0)
})
test('old island saves keep previously purchased pets and harpoon without repaying',()=>{
 const s={...fresh(),coins:39999,mods:{harpoon:'off',wisp:'off'}}
 s.island.land=1
 assert.ok(shop(s,'harpoon')&&loadout(s).harpoon)
 assert.ok(!shop(s,'turtle'))
 assert.equal(s.mods.turtle,undefined)
 assert.ok(shop(s,'wisp'))
 assert.equal(s.coins,39999)
 assert.ok(loadout(s).harpoon)
})
