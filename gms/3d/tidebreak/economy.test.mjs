import assert from 'node:assert/strict'
import test from 'node:test'
import {area,rank,quote,emptyIsland,balance,collect,invest,income,storageHours,foodBonus} from './economy.js'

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
test('saves from before workshops keep their existing income and can build both shops',()=>{
 const s=wallet()
 s.island={land:4,town:2,forest:1,mill:1,market:1,forge:0,port:0,castle:0,stamp:0,bank:23}
 const old=36+108+135+90+Math.floor((120+6+26+16+95)/10)
 assert.equal(income(s.island),old)
 assert.equal(invest(s,'bakery',hour),true)
 assert.equal(s.island.bakery,1)
 assert.equal(s.island.bank,old+23)
 assert.equal(invest(s,'smith',hour),true)
 assert.equal(s.island.smith,1)
 assert.equal(income(s.island),old+72+18+144+27+5)
 assert.equal(collect(s,hour),old+23)
})
test('workshops unlock in stages and only matched levels boost partner taxes',()=>{
 for(const [shop,partner,level,tax,bonus] of [['bakery','market',3,72,18],['smith','mill',4,144,27]]){
  const s=wallet(),e=s.island
  Object.assign(e,{land:level,town:2,forest:1})
  assert.equal(invest(s,shop,0),false)
  assert.ok(invest(s,partner,0))
  e.land--
  assert.equal(invest(s,shop,0),false)
  e.land++
  const initial=income(e)
  assert.ok(invest(s,shop,0))
  const first=income(e)
  assert.ok(first-initial>=tax+bonus)
  assert.equal(invest(s,shop,0),false)
  assert.ok(invest(s,'land',0)&&invest(s,shop,0))
  assert.ok(income(e)-first<tax+bonus)
  const before=income(e)
  assert.ok(invest(s,partner,0))
  assert.equal(income(e)-before,bonus*6+(partner==='market'?2:3))
 }
})
test('district projects require their parent site and settle earlier income first',()=>{
 for(const [child,parent,level] of [['trade','port',5],['miller','bakery',4],['stall','market',3]]){
  const s=wallet(),e=s.island
  delete e[child]
  e.land=level
  assert.equal(invest(s,child,0),false)
  e[parent]=1
  const old=income(e)
  assert.ok(invest(s,child,hour))
  assert.equal(e.bank,old)
  assert.equal(e[child],1)
  assert.ok(income(e)>old)
  assert.equal(invest(s,child,hour),false)
  assert.ok(invest(s,'land',hour)&&invest(s,child,hour))
 }
})
test('castle grants a choice of wing per level without a permanent lockout',()=>{
 const s=wallet(),e=s.island
 Object.assign(e,{land:9,town:7})
 assert.equal(invest(s,'treasury'),false)
 assert.ok(invest(s,'castle')&&invest(s,'garden'))
 assert.deepEqual(quote(e,'treasury').need,['Castle Lv 2'])
 assert.equal(invest(s,'garden'),false)
 assert.ok(invest(s,'castle')&&invest(s,'treasury'))
 assert.equal(invest(s,'treasury'),false)
})
test('a banked beacon starts earning on claiming land, with the bonus scoped to it',()=>{
 const s=wallet(),e=s.island
 e.beacon=100
 assert.equal(income(e),0)
 assert.ok(invest(s,'land',hour)&&invest(s,'forest',hour))
 assert.equal(e.bank,0)
 assert.equal(income(e),136)
 e.beacon=110
 assert.equal(income(e),146)
})
test('uncapped upgrades need their parent and island milestone only, even after 1000 levels',()=>{
 for(const [id,district,level] of [['academy','town',9],['infirmary','town',10],['arsenal','forge',11],['exchange','market',12],['customs','port',13],['lab','forge',14]]){
  const s=wallet(),e=s.island
  delete e[id]
  s.coins=1e14
  e.land=level
  assert.equal(invest(s,id,0),false)
  e[district]=1
  e.land--
  assert.equal(invest(s,id,0),false)
  e.land++
  let last=0
  for(let i=0;i<=1000;i++){
   const {cost,need}=quote(e,id)
   assert.ok(cost>last&&Number.isSafeInteger(cost))
   assert.equal(need.length,0)
   const balance=s.coins
   assert.ok(invest(s,id,0))
   assert.equal(s.coins,balance-cost)
   last=cost
  }
  assert.equal(e[id],1001)
  assert.equal(e.land,level)
 }
})
test('tax bonuses add without compounding or boosting lighthouse income on old saves',()=>{
 const s=wallet(),e=s.island
 for(const key of ['exchange','customs','academy','infirmary','arsenal'])delete e[key]
 Object.assign(e,{land:13,town:5,market:1,port:1,forge:1})
 const normal=income(e)
 e.beacon=110
 const base=normal+110
 for(const id of ['academy','infirmary','arsenal'])assert.ok(invest(s,id,0))
 assert.equal(income(e),base)
 assert.ok(invest(s,'exchange',hour))
 assert.equal(e.bank,base)
 assert.equal(income(e),normal*101/100+110)
 assert.ok(invest(s,'customs',hour)&&invest(s,'exchange',hour))
 assert.equal(income(e),normal*103/100+110)
 assert.equal(collect(s,2*hour),Math.floor(base+normal*103/100+110))
})
test('Exotic Pet Store requires a developed market, city and two more island levels per expansion',()=>{
 const save=wallet(),e=save.island
 Object.assign(e,{land:9,market:2,town:6})
 assert.deepEqual(quote(e,'petstore').need,['Island Lv 10','Settlement Lv 7','Market Lv 3'])
 assert.equal(invest(save,'petstore'),false)
 Object.assign(e,{market:3,town:7})
 for(const level of [10,12,14]){
  e.land=level-1
  assert.equal(invest(save,'petstore'),false)
  e.land=level
  const before=income(e)
  assert.ok(invest(save,'petstore'))
  assert.ok(income(e)>=before+390)
 }
 assert.equal(e.petstore,3)
})

test('extracting stone, gold and jewels requires the previous industry and gives matched tax bonuses',()=>{
 const s=wallet(),e=s.island
 Object.assign(e,{land:11,forest:1,smith:1})
 assert.deepEqual(quote(e,'mine').need,['Quarry'])
 assert.deepEqual(quote(e,'jeweller').need,['Gold mine'])
 assert.ok(invest(s,'quarry',0))
 const initial=income(e)
 assert.ok(invest(s,'mine',0))
 assert.ok(income(e)>=initial+490+50)
 const mined=income(e)
 assert.ok(invest(s,'jeweller',0))
 assert.ok(income(e)>=mined+790+98)
 assert.deepEqual(quote(e,'jeweller').need,['Island Lv 12'])
})
test('bank extends offline storage without paying for time beyond the old cap',()=>{
 const s=wallet(),e=s.island
 Object.assign(e,{land:10,town:7})
 delete e.vault
 const rate=income(e)
 assert.equal(storageHours(e),8)
 assert.ok(invest(s,'vault',24*hour))
 assert.equal(balance(e,24*hour),8*rate)
 assert.equal(storageHours(e),10)
 assert.equal(balance(e,48*hour),10*rate)
 assert.ok(invest(s,'vault',48*hour))
 assert.equal(storageHours(e),12)
 assert.equal(collect(s,49*hour),11*rate)
 assert.equal(collect(s,72*hour),12*rate)
})

test('outer islands need a shipyard, matching milestones and all suppliers for dining',()=>{
 const s=wallet(),e=s.island
 for(const key of ['farm','ranch','fishery','restaurant'])delete e[key]
 e.land=12
 const old=income(e)
 assert.deepEqual(quote(e,'farm').need,['Shipyard'])
 assert.equal(foodBonus(e),0)
 assert.equal(income(e),old)
 e.port=1
 assert.deepEqual(quote(e,'restaurant').need,['Farm','Livestock','Fishery'])
 for(const [id,level] of [['farm',6],['ranch',8],['fishery',10],['restaurant',12]]){
  e.land=level-1
  assert.equal(invest(s,id,hour),false)
  e.land=level
  const before=income(e)
  assert.ok(invest(s,id,hour))
  assert.ok(income(e)>before)
 }
 assert.equal(foodBonus(e),570)
 assert.equal(invest(s,'restaurant',hour),false)
 e.land=13
 assert.ok(invest(s,'restaurant',hour))
 assert.equal(foodBonus(e),570)
 for(const source of ['farm','ranch','fishery'])assert.ok(invest(s,source,hour))
 assert.equal(foodBonus(e),1140)
 assert.ok(invest(s,'fishery',hour))
 assert.equal(foodBonus(e),1140)
})
