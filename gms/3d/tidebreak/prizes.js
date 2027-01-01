import {prizes,collection,eventState,claim,stock,shop} from './rewards.js?v=9'

const $=id=>document.getElementById(id)
function row(title,detail,tag){
 const button=document.createElement('button')
 for(const [element,text] of [['strong',title],['span',detail],['b',tag]]){
  const el=document.createElement(element)
  el.textContent=text
  button.append(el)
 }
 return button
}
export function rewardsUI(save,commit,start){
 function tabs(store){
  $('gatePanel').hidden=store
  $('store').hidden=!store
  $('listTab').setAttribute('aria-pressed',!store)
  $('shopTab').setAttribute('aria-pressed',store)
  if(!store)return
  const info=document.createElement('p')
  info.textContent=save.coins.toLocaleString()+' coins • Buy once, then switch variants for free. Each replaces its standard gate pickup.'
  $('store').replaceChildren(info)
  for(const [id,item] of Object.entries(stock)){
   const owned=save.mods[id],locked=save.stage<item.stage
   const action=locked?'Stage '+item.stage:owned?owned==='on'?'Unequip':'Equip':'Buy · '+item.price
   const b=row(item.title,item.description,action)
   b.disabled=locked||!owned&&save.coins<item.price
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
  for(const [id,[title,detail]] of Object.entries(prizes)){
   const got=claimed.includes(id)
   const tag=got?'Claimed':pending?copies[id]?'+2% ›':'Claim ›':copies[id]?'Repeat':'New'
   const effective={
    guard:Number((60*(1+bonus(id)/100)).toFixed(1))+' HP at a Guard gate',
    cannon:'×'+Number((2.7*(1+bonus(id)/100)).toFixed(3))+' at a Sun cannon gate',
    beacon:(100+bonus(id))+' coins/hour with land'
   }
   const b=row(title,copies[id]?effective[id]+' • +'+bonus(id)+'% total':detail,tag)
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
