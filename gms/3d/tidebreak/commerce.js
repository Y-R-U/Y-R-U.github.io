// Stock is credited at the production level in force before each upgrade.
const hour=3600000
export const goods={
 timber:{label:'Timber',source:'forest',rate:12},
 stone:{label:'Stone',source:'quarry',rate:8},
 food:{label:'Grain',source:'farm',rate:10},
 gems:{label:'Gems',source:'jeweller',rate:4}
}
export const routes={
 ferry:{name:'Harbour ferry',minutes:10,pay:240,cargo:{timber:2}},
 mason:{name:'Citadel run',minutes:30,pay:1100,cargo:{timber:4,stone:4}},
 market:{name:'Spice convoy',minutes:60,pay:2900,cargo:{food:10,stone:6}},
 royal:{name:'Crown passage',minutes:120,pay:8100,cargo:{timber:16,food:16,gems:8}}
}
export const capacity=e=>Math.min(e.trade||0,3)
export function cargo(e,now=Date.now()){
 if(!e.trade)return null
 const store=e.cargo??={at:now,stock:{timber:2},ships:[],completed:0}
 const elapsed=Math.max(0,now-store.at)/hour
 for(const [id,g] of Object.entries(goods)){
  const rate=(e[g.source]||0)*g.rate
  store.stock[id]=Math.min(rate*24,(store.stock[id]||0)+elapsed*rate)
 }
 store.at=Math.max(store.at,now)
 return store
}
export function ship(e,id,now=Date.now()){
 const route=routes[id]
 if(!Object.hasOwn(routes,id)||!e.trade)return false
 const store=cargo(e,now)
 if(store.ships.length>=capacity(e)||Object.entries(route.cargo).some(([k,n])=>store.stock[k]+1e-8<n))return false
 for(const [k,n] of Object.entries(route.cargo))store.stock[k]=Math.max(0,store.stock[k]-n)
 store.ships.push({id,due:now+route.minutes*60000})
 return true
}
export function unload(save,now=Date.now()){
 const store=save.island.cargo
 if(!store)return 0
 let coins=0
 store.ships=store.ships.filter(s=>{
  if(s.due>now)return true
  coins+=routes[s.id].pay
  store.completed++
  return false
 })
 save.coins+=coins
 return coins
}
