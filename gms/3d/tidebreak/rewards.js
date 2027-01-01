import {balance} from './economy.js?v=8'

export const prizes={
 guard:['Storm Guard','Guard gates grant 60 HP'],
 cannon:['Tempest cannon','Sun cannon gates give ×2.7 power'],
 beacon:['Storm lighthouse','100 coins/hour once you own land']
}
export const stock={
 bike:{title:'Rescue bike',stage:4,price:520,description:'Adds 30 HP when you ride through a Motorbike gate.'},
 harpoon:{title:'Barbed harpoon',stage:8,price:1250,description:'Adds 8% to Harpoon damage while equipped.'}
}
export function shop(save,id){
 const item=stock[id]
 if(!Object.hasOwn(stock,id)||save.stage<item.stage)return false
 const owned=save.mods??={}
 if(!owned[id]){
  if(save.coins<item.price)return false
  save.coins-=item.price
 }
 owned[id]=owned[id]==='on'?'off':'on'
 return true
}
// Track individual copies by event family and edition. Partial sets carry over.
export const edition=(now=Date.now())=>new Date(now).toISOString().slice(0,7)
export function collection(save,family='stormtide'){
 const editions=save.events?.[family]||{}
 const copies={guard:0,cannon:0,beacon:0}
 for(const items of Object.values(editions)){
  for(const id of Object.keys(copies))if(items.includes(id))copies[id]++
 }
 const set=10*Math.min(...Object.values(copies))
 const bonus=id=>copies[id]?set+2*(copies[id]-1):0
 return {copies,set,bonus}
}
export function eventState(save,now=Date.now()){
 const month=save.pendingStorm||edition(now)
 const claimed=save.events?.stormtide?.[month]||[]
 return {month,claimed,canPlay:save.runs>=3&&!save.pendingStorm&&claimed.length<3}
}
export function claim(save,id,now=Date.now()){
 const {month,claimed}=eventState(save,now)
 if(!save.pendingStorm||!Object.hasOwn(prizes,id)||claimed.includes(id))return false
 const events=save.events??={}
 const storm=events.stormtide??={}
 storm[month]=[...claimed,id]
 save.pendingStorm=null
 const {copies,bonus}=collection(save)
 const e=save.island
 if(copies.beacon&&e.beacon!==100+bonus('beacon')){
  e.bank=balance(e,now)
  e.stamp=now
  e.beacon=100+bonus('beacon')
 }
 return true
}
export function loadout(save){
 const {copies,bonus}=collection(save)
 return {
  guard:copies.guard?60*(1+bonus('guard')/100):45,
  cannon:copies.cannon?2.7*(1+bonus('cannon')/100):2.5,
  bike:save.mods?.bike==='on',harpoon:save.mods?.harpoon==='on'
 }
}
