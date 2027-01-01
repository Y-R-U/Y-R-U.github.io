export const emptyIsland=()=>Object.fromEntries([...Object.keys(sites),'bank','stamp'].map(k=>[k,0]))
export const names=['Village','Town','City','Capital','Metropolis']
export const rank=n=>n?names[Math.min(4,Math.floor((n-1)/3))]:'Unsettled'
export const area=n=>n?+(100*1.1**(n-1)).toFixed(1):0
export const townArea=n=>n?+(8*1.09**(n-1)).toFixed(1):0
export const format=n=>n.toLocaleString('en-AU',{maximumFractionDigits:1})
export const sites={
 land:{title:'Island',price:600,info:'Claim the island to start your empire.'},
 forest:{title:'Forester',level:1,price:180,tax:36,people:6,info:'Plant coastal pines and fund a logging camp.'},
 town:{title:'Settlement',level:2,price:320,tax:54,people:60,info:'Found a village to open trade sites.'},
 market:{title:'Market',level:2,town:1,price:290,tax:90,people:16,info:'Fund shopkeepers in the market square.'},
 bakery:{title:'Bakery',level:3,partner:'market',price:380,tax:72,people:24,info:'Open a village bakehouse.',upgrades:['Add a bread cart.','Build a second oven.']},
 mill:{title:'Sawmill',level:3,town:2,forest:1,price:540,tax:135,people:26,info:'Process local timber and sell lumber.'},
 smith:{title:'Blacksmith',level:4,partner:'mill',price:760,tax:144,people:30,info:'Craft axes for the sawmill.',upgrades:['Add a covered anvil.','Build a second furnace.']},
 port:{title:'Shipyard',level:5,town:4,price:980,tax:220,people:48,info:'Launch merchant ships from the south quay.'},
 forge:{title:'Foundry',level:7,town:6,price:1650,tax:320,people:72,info:'Supply the fleet with cast iron and tools.'},
 castle:{title:'Castle',level:8,town:7,price:3600,tax:520,people:120,info:'Build a royal keep above the city.'}
}
export function population(e){
 return Object.entries(sites).reduce((n,[id,s])=>n+(s.people||0)*(e[id]||0),0)+Math.round(95*(Math.max(0,e.town-1)**2))
}
export function income(e){
 // Old island saves omit newer workshops. Each level pairs with at most one partner level.
 let total=Math.floor(population(e)/10)
 for(const [id,s] of Object.entries(sites)){
  const level=e[id]||0
  total+=(s.tax||0)*level
  if(s.partner)total+=Math.min(level,e[s.partner]||0)*sites[s.partner].tax/5
 }
 return total
}
export function quote(e,id){
 const s=sites[id],n=e[id]||0
 const cost=id==='land'?(n?Math.ceil(660*1.18**(n-1)):s.price):Math.ceil(s.price*(id==='town'?1.26:1.48)**n)
 const need=[]
 const level=id==='land'?0:s.level+n
 if(e.land<level)need.push('Island Lv '+level)
 if(e.town<(s.town||0))need.push('Settlement Lv '+s.town)
 if(e.forest<(s.forest||0))need.push('Forester')
 if(s.partner&&!e[s.partner])need.push(sites[s.partner].title)
 return {cost,need}
}
const hour=3600000
export function balance(e,now){
 const rate=income(e)
 return Math.min(rate*8,e.bank+rate*Math.max(0,now-e.stamp)/hour)
}
// Settle elapsed time at the previous rate so new purchases never earn retroactively.
export function invest(save,id,now=Date.now()){
 const e=save.island,{cost,need}=quote(e,id)
 if(need.length||cost>save.coins||!Number.isSafeInteger(cost))return false
 e.bank=balance(e,now);e.stamp=now
 save.coins-=cost;e[id]=(e[id]||0)+1
 return true
}
export function collect(save,now=Date.now()){
 const e=save.island,due=balance(e,now),coins=Math.floor(due)
 if(!coins)return 0
 save.coins+=coins;e.bank=due-coins;e.stamp=now
 return coins
}
