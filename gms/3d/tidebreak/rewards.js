import {empireReady} from './campaign.js?v=7'
import {balance} from './economy.js?v=9'

export const prizes={
 guard:['Storm Guard','Guard gates grant 60 HP'],
 cannon:['Tempest cannon','Sun cannon gates give ×2.7 power'],
 beacon:['Storm lighthouse','100 coins/hour once you own land']
}
export const stock={
 bike:{title:'Rescue bike',stage:4,price:520,description:'Motorbike gates give +30 base HP.'},
 harpoon:{title:'Barbed harpoon',stage:17,price:1250,description:'Harpoon gates give 8% more damage.'},
 wisp:{title:'Volt Wisp',pet:true,price:20000,description:'Shocks enemies for 150% of a volley every 1.36 seconds.'},
 turtle:{title:'Shield Turtle',pet:true,price:40000,description:'Halves damage for 2 seconds every 4 seconds.'}
}
export function shopLock(save,id){
 // Keep purchases from older campaigns available when gate unlock levels change.
 if(save.mods?.[id])return ''
 const item=stock[id]
 if(item.pet)return empireReady(save)?'':'Unlock Empire'
 return save.stage>=item.stage?'':'Stage '+item.stage
}
export function shop(save,id){
 if(!Object.hasOwn(stock,id)||shopLock(save,id))return false
 const item=stock[id],price=save.mods?.[id]?0:item.price
 if(save.coins<price)return false
 const owned=save.mods??={}
 save.coins-=price
 owned[id]=owned[id]==='on'?'off':'on'
 if(item.pet&&owned[id]==='on'){
  for(const [other,entry] of Object.entries(stock)){
   if(entry.pet&&other!==id&&owned[other]==='on')owned[other]='off'
  }
 }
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
