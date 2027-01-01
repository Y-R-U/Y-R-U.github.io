export const emptyIsland=()=>({land:0,forest:0,town:0,market:0,mill:0,port:0,forge:0,castle:0,bank:0,stamp:0})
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
 mill:{title:'Sawmill',level:3,town:2,forest:1,price:540,tax:135,people:26,info:'Process local timber and sell lumber.'},
 port:{title:'Shipyard',level:5,town:4,price:980,tax:220,people:48,info:'Launch merchant ships from the south quay.'},
 forge:{title:'Foundry',level:7,town:6,price:1650,tax:320,people:72,info:'Supply the fleet with cast iron and tools.'},
 castle:{title:'Castle',level:8,town:7,price:3600,tax:520,people:120,info:'Build a royal keep above the city.'}
}
export function population(e){
 return Object.entries(sites).reduce((n,[id,s])=>n+(s.people||0)*e[id],0)+Math.round(95*(Math.max(0,e.town-1)**2))
}
export function income(e){
 return Object.entries(sites).reduce((n,[id,s])=>n+(s.tax||0)*e[id],0)+Math.floor(population(e)/10)
}
export function quote(e,id){
 const s=sites[id],n=e[id]
 const cost=id==='land'?(n?Math.ceil(660*1.18**(n-1)):s.price):Math.ceil(s.price*(id==='town'?1.26:1.48)**n)
 const need=[]
 const level=id==='land'?0:s.level+n
 if(e.land<level)need.push('Island Lv '+level)
 if(e.town<(s.town||0))need.push('Settlement Lv '+s.town)
 if(e.forest<(s.forest||0))need.push('Forester')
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
 save.coins-=cost;e[id]++
 return true
}
export function collect(save,now=Date.now()){
 const e=save.island,due=balance(e,now),coins=Math.floor(due)
 if(!coins)return 0
 save.coins+=coins;e.bank=due-coins;e.stamp=now
 return coins
}
