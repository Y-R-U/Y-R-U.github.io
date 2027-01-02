import {cargo} from './commerce.js?v=19'
export const emptyIsland=()=>Object.fromEntries([...Object.keys(sites),'bank','stamp','beacon'].map(k=>[k,0]))
export const names=['Village','Town','City','Capital','Metropolis']
export const rank=n=>n?names[Math.min(4,Math.floor((n-1)/3))]:'Unsettled'
export const area=n=>n?+(100*1.1**(n-1)).toFixed(1):0
export const townArea=n=>n?+(8*1.09**(n-1)).toFixed(1):0
export const format=n=>n.toLocaleString('en-AU',{maximumFractionDigits:1})
export const sites={
 land:{title:'Island',price:600,info:'Claim the island to start your empire.'},
 forest:{title:'Forester',level:1,price:180,tax:36,people:6,info:'Plant coastal pines and fund a logging camp.'},
 quarry:{title:'Quarry',district:'forest',level:6,price:1480,tax:250,people:38,info:'Cut stone in the coastal hills.',upgrades:['Build a stone hoist.','Lay a marble yard.']},
 mine:{title:'Gold mine',district:'forest',level:8,partner:'quarry',price:3600,tax:490,people:58,info:'Work the gold seam.',upgrades:['Add an ore cart.','Open a deeper shaft.']},
 town:{title:'Settlement',level:2,price:320,tax:54,people:60,info:'Found a village to open trade sites.'},
 vault:{title:'Bank',district:'town',level:9,town:7,price:5200,info:'Extend offline tax storage.'},
 market:{title:'Market',level:2,town:1,price:290,tax:90,people:16,info:'Fund shopkeepers in the market square.'},
 stall:{title:'Trading stall',district:'market',level:3,price:430,tax:94,people:12,info:'Set up a fruit stall.',upgrades:['Hang a silk canopy.','Stock exotic spices.']},
 petstore:{title:'Exotic Pet Store',district:'market',level:10,town:7,market:3,step:2,price:6000,tax:390,people:24,info:'Unlock Volt Wisp in the Armoury shop.',upgrades:['Build a habitat for Shield Turtle. Purchase unlocks at Lv 3.','Unlock Shield Turtle in the Armoury shop.']},
 bakery:{title:'Bakery',level:3,partner:'market',price:380,tax:72,people:24,info:'Open a village bakehouse.',upgrades:['Add a bread cart.','Build a second oven.']},
 miller:{title:'Miller',district:'bakery',level:4,price:620,tax:126,people:22,info:'Grind flour in a windmill.',upgrades:['Fill a grain silo.','Add a second silo.']},
 mill:{title:'Sawmill',level:3,town:2,forest:1,price:540,tax:135,people:26,info:'Process local timber and sell lumber.'},
 smith:{title:'Blacksmith',level:4,partner:'mill',price:760,tax:144,people:30,info:'Craft axes for the sawmill.',upgrades:['Add a covered anvil.','Build a second furnace.']},
 jeweller:{title:'Jewel cutter',district:'smith',level:11,partner:'mine',price:8400,tax:790,people:42,info:'Cut and set gemstones.',upgrades:['Open the ruby studio.','Add a sapphire gallery.']},
 port:{title:'Shipyard',level:5,town:4,price:980,tax:220,people:48,info:'Build the south quay.',upgrades:['Extend the dock.','Add a freight crane.']},
 farm:{title:'Farm',isle:'Harvest Key',level:6,price:2400,tax:340,people:45,info:'Plant cornfields and build a bridge.',upgrades:['Add a grain silo.','Plant a pumpkin patch.']},
 ranch:{title:'Livestock',isle:'Clover Cay',level:8,price:3800,tax:490,people:38,info:'Raise dairy cows in fenced pastures.',upgrades:['Buy a second cow.','Build a hay store.']},
 fishery:{title:'Fishery',isle:'Reef Point',level:10,price:5200,tax:640,people:56,info:'Launch a fishing boat.',upgrades:['Add a second fishing boat.','Set lobster traps.']},
 restaurant:{title:'Restaurants',isle:'Spice Bay',level:12,price:9600,tax:950,people:92,info:'Serve fresh produce by the sea.',upgrades:['Open the terrace.','Add a beach café.']},
 trade:{title:'Trade fleet',district:'port',level:5,price:1090,tax:240,people:34,info:'Launch a merchant ship.',upgrades:['Launch a second ship.','Launch a third ship.']},
 forge:{title:'Foundry',level:7,town:6,price:1650,tax:320,people:72,info:'Supply the fleet with cast iron and tools.'},
 castle:{title:'Castle',level:8,town:7,price:3600,tax:520,people:120,info:'Build a royal keep above the city.'},
 treasury:{title:'Treasury',district:'castle',level:8,price:2100,tax:440,people:12,info:'Mint coins in a golden tower.'},
 garden:{title:'Gardens',district:'castle',level:8,price:1350,tax:245,people:140,info:'Open the palace gardens.'},
 academy:{title:'Academy',district:'town',level:9,price:9000,bonus:'Starting squad'},
 infirmary:{title:'Infirmary',district:'town',level:10,price:10000,bonus:'Starting HP'},
 lab:{title:'Research lab',district:'forge',level:14,price:15500,bonus:'Gold gate power'},
 arsenal:{title:'Arsenal',district:'forge',level:11,price:11000,bonus:'Weapon power'},
 exchange:{title:'Exchange',district:'market',level:12,price:12000,bonus:'Taxes'},
 customs:{title:'Customs',district:'port',level:13,price:13000,bonus:'Taxes'}
}
export function population(e){
 return Object.entries(sites).reduce((n,[id,s])=>n+(s.people||0)*(e[id]||0),0)+Math.round(95*(Math.max(0,e.town-1)**2))
}
export const suppliers=['farm','ranch','fishery']
export const foodBonus=e=>suppliers.reduce((sum,id)=>sum+Math.min(e.restaurant||0,e[id]||0)*sites.restaurant.tax/5,0)
export const taxBonus=e=>(e.exchange||0)+(e.customs||0)
export function income(e){
 // Old island saves omit newer workshops. Each level pairs with at most one partner level.
 let total=Math.floor(population(e)/10)
 for(const [id,s] of Object.entries(sites)){
  const level=e[id]||0
  total+=(s.tax||0)*level
  if(s.partner)total+=Math.min(level,e[s.partner]||0)*sites[s.partner].tax/5
 }
 // The event lighthouse earns separately. Keep fractional hourly taxes until collection.
 return (total+foodBonus(e))*(100+taxBonus(e))/100+(e.land?(e.beacon||0)+(e.halloween||0)+(e.christmas||0):0)
}
export function quote(e,id){
 const s=sites[id],n=e[id]||0
 // Bonus projects unlock once. Quadratic costs keep growing without a level cap.
 const cost=s.bonus?s.price/100*(100+12*n+n*n):id==='land'?(n?Math.ceil(660*1.18**(n-1)):s.price):Math.ceil(s.price*(id==='town'?1.26:1.48)**n)
 const need=[]
 const level=id==='land'?0:s.level+(s.bonus?0:n*(s.step||1))
 if(e.land<level)need.push('Island Lv '+level)
 if(e.town<(s.town||0))need.push('Settlement Lv '+s.town)
 if(s.market&&(e.market||0)<s.market)need.push('Market Lv '+s.market)
 if(e.forest<(s.forest||0))need.push('Forester')
 if(s.isle&&!e.port)need.push('Shipyard')
 if(id==='restaurant')for(const source of suppliers)if(!e[source])need.push(sites[source].title)
 if(s.partner&&!e[s.partner])need.push(sites[s.partner].title)
 if(s.district==='castle'){
  // One new wing per keep level. Players can build the other one on the next expansion.
  const wings=(e.garden||0)+(e.treasury||0)
  if(e.castle<=wings)need.push('Castle Lv '+(wings+1))
 }else if(s.district&&!s.market&&!e[s.district])need.push(sites[s.district].title)
 return {cost,need}
}
const hour=3600000
export const storageHours=e=>8+2*(e.vault||0)
export function balance(e,now){
 const rate=income(e)
 return Math.min(rate*storageHours(e),e.bank+rate*Math.max(0,now-e.stamp)/hour)
}
// Settle elapsed time at the previous rate so new purchases never earn retroactively.
export function invest(save,id,now=Date.now()){
 const e=save.island,{cost,need}=quote(e,id)
 if(need.length||cost>save.coins||!Number.isSafeInteger(cost))return false
 e.bank=balance(e,now);e.stamp=now
 if(e.trade)cargo(e,now)
 save.coins-=cost;e[id]=(e[id]||0)+1
 if(id==='trade'&&e.trade===1)cargo(e,now)
 return true
}
export function collect(save,now=Date.now()){
 const e=save.island,due=balance(e,now),coins=Math.floor(due)
 if(!coins)return 0
 save.coins+=coins;e.bank=due-coins;e.stamp=now
 return coins
}
