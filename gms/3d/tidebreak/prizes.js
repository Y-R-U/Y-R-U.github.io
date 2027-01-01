import {capacity} from './pets.js?v=17'
import {prizes,collection,eventState,claim,stock,shop,shopLock,loadout} from './rewards.js?v=18'
import {createRun,hpBonus} from './combat.js?v=18'
import {sites} from './economy.js?v=18'
import {unlocks} from './arsenal.js?v=16'
import {itemIcon} from './icons.js?v=12'

const $=id=>document.getElementById(id)
function row(id,title,detail,tag,power){
 const button=document.createElement('button')
 button.innerHTML=itemIcon(id,power)
 for(const [element,text] of [['strong',title],['span',detail],['b',tag]]){
  const el=document.createElement(element)
  el.textContent=text
  button.append(el)
 }
 return button
}
export function rewardsUI(save,commit,start,openPetStore){
 function tabs(store){
  $('petPanel').hidden=true
  $('petTab').setAttribute('aria-pressed',false)
  $('bossPanel').hidden=true
  $('bossTab').setAttribute('aria-pressed',false)
  $('gatePanel').hidden=store
  $('store').hidden=!store
  $('listTab').setAttribute('aria-pressed',!store)
  $('shopTab').setAttribute('aria-pressed',store)
  if(!store)return
  const info=document.createElement('p')
  info.textContent=save.coins.toLocaleString('en-AU')+' coins • Buy once. Switch for free.'
  $('store').replaceChildren(info)
  for(const [id,item] of Object.entries(stock)){
   if(id==='wisp'){
    const note=document.createElement('p')
    note.innerHTML='<strong>Starter pets</strong>Starter slots • '+capacity(save)+'. Each unequipped pet you own has a 40% chance per run of a bonus gate until its regular gate unlocks.'
    $('store').append(note)
    const link=document.createElement('button')
    link.id='petStoreLink'
    const site=sites.petstore
    link.textContent='Exotic Pet Store • Lv '+(save.island.petstore||0)+'  ›'
    const requirements=document.createElement('span')
    requirements.innerHTML='Market Lv '+site.market+' • Settlement Lv '+site.town+'<br>Island levels '+site.level+', '+(site.level+site.step)+' and '+(site.level+2*site.step)
    link.append(requirements)
    link.onclick=()=>{$('gear').close();openPetStore()}
    $('store').append(link)
   }
   const owned=save.mods?.[id],lock=shopLock(save,id)
   const action=lock||(owned?owned==='on'?'Unequip':item.pet?'Start with':'Equip':'Buy '+item.price.toLocaleString('en-AU'))
   const detail=(lock&&item.pet?item.price.toLocaleString('en-AU')+' coins • ':'')+item.description+(item.pet?' Gate at stage '+unlocks[id]+'.':'')
   const b=row(id,item.title,detail,action)
   b.disabled=!!lock||!owned&&save.coins<item.price
   b.setAttribute('aria-pressed',String(owned==='on'))
   b.classList.toggle('active',owned==='on')
   b.onclick=()=>{if(shop(save,id)){commit();tabs(true)}}
   $('store').append(b)
  }
 }
 $('listTab').onclick=()=>tabs(false)
 $('shopTab').onclick=()=>tabs(true)
 function render(message){
  const {claimed,month,canPlay}=eventState(save)
  const {copies,bonus,set}=collection(save)
  const pending=save.pendingStorm
  const date=new Date(month+'-01T00:00:00Z')
  $('season').textContent=date.toLocaleDateString('en-AU',{month:'long',year:'numeric',timeZone:'UTC'}).toUpperCase()+' • '+claimed.length+'/3'
  $('eventInfo').textContent=message||(pending?'Choose your prize. This choice is permanent.':'Beat Ironclaw, Stormcoil and the Tide King with a loan squad. Event wins are separate from campaign wins.')
  $('rewards').replaceChildren()
  // Show each item's base stats and how it would perform with this campaign's upgrades.
  const gear={...loadout(save),guard:60*(1+bonus('guard')/100),cannon:2.7*(1+bonus('cannon')/100)}
  const preview=createRun(save,gear,()=>1)
  const cannon=Number(preview.multipliers[2].toFixed(3))
  const guard=Number(hpBonus(preview,'armour').toFixed(1))
  const effective={
   guard:'Guard gates • +60 HP base'+(guard!==60?' → +'+guard+' HP':''),
   cannon:'Sun cannon gates • ×2.7 base'+(cannon!==2.7?' → ×'+cannon:''),
   beacon:(100+bonus('beacon'))+' coins/hour once you own land'
  }
  for(const [id,[title]] of Object.entries(prizes)){
   const got=claimed.includes(id)
   const tag=got?'Claimed':pending?copies[id]?'+2% ›':'Claim ›':copies[id]?'Repeat':'New'
   const b=row(id,title,effective[id]+(bonus(id)?' • +'+bonus(id)+'% event bonus':''),tag,cannon)
   b.disabled=got||!pending
   b.classList.toggle('active',got)
   b.onclick=()=>{
    if(!claim(save,id))return
    commit()
    render(title+' claimed. '+(collection(save).set>set?'Set complete! All three prizes gained another 10%.':''))
   }
   $('rewards').append(b)
  }
  $('setTotal').textContent='Set bonus  +'+set+'%   •   '+claimed.length+' / 3 this month'
  $('challenge').disabled=!canPlay
  $('challenge').hidden=!!pending
  $('challenge').textContent=save.runs<3?'Finish practice first':claimed.length===3?'Returns next month':'Enter event'
 }
 function open(){
  render()
  $('events').showModal()
 }
 $('eventsOpen').onclick=open
 $('challenge').onclick=()=>{
  const state=eventState(save)
  if(!state.canPlay)return render()
  $('events').close()
  start(state.month)
 }
 return open
}
