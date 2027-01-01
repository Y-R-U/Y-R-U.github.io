import {petIds,roster,unlocks} from './arsenal.js?v=16'
import {projects,requirement,buildFacility,train,tuition,breed,parents,hatchCost,rank,available,capacity,equipPet} from './pets.js?v=17'

const $=id=>document.getElementById(id)
const amount=n=>n.toLocaleString('en-AU')
const skill={dragon:'Fireball damage',angel:'Freeze time',leech:'Drain and healing',wisp:'Shock damage',turtle:'Shield time',phoenix:'Burn time',viper:'Poison time'}
export function petPanel(save,commit,inspect){
 const panel=$('petPanel')
 function render(){
  const top=$('gear').scrollTop
  panel.replaceChildren()
  const active=petIds.filter(id=>save.mods[id]==='on')
  function block(html){
   const card=document.createElement('div')
   card.innerHTML=html
   panel.append(card)
   return card
  }
  function action(card,label,fn,disabled=false){
   const b=document.createElement('button')
   b.textContent=label
   b.disabled=disabled
   b.onclick=()=>{if(fn()){commit();render()}}
   card.append(b)
   return b
  }
  block('<b>'+amount(save.coins)+' coins</b> • '+active.length+' / '+capacity(save)+' starters<br>Train for +4% per level. Evolve at levels 3, 6 and 10.')
  for(const [id,p] of Object.entries(projects)){
   if(save.island[id])continue
   const need=requirement(save,id)
   const card=block('<strong>'+p.name+'</strong>'+p.effect+'<br>')
   action(card,(need?need+' • ':'Build • ')+amount(p.cost),()=>buildFacility(save,id),!!need||save.coins<p.cost)
  }
  if(save.island.nursery){
   const choices=parents(save)
   const card=block('<strong>Hatchery</strong>Pair two Rare or better pets. Hatch a starter of the first species. Keep both parents.<br>')
   const first=document.createElement('select'),second=document.createElement('select')
   first.ariaLabel='Hatchling species'
   second.ariaLabel='Second parent'
   for(const id of choices)if(!save.mods[id])first.add(new Option(roster[id][0],id))
   if(choices.length>=2&&first.length){
    first.onchange=()=>{
     second.replaceChildren()
     for(const id of choices)if(id!==first.value)second.add(new Option(roster[id][0],id))
    }
    first.onchange()
    card.append(first,second)
    action(card,'Hatch • '+amount(hatchCost),()=>breed(save,first.value,second.value),save.coins<hatchCost)
   }else card.append(document.createElement('br'),first.length?'Train a second pet to Lv 3.':'Train a species you don’t own to Lv 3.')
  }
  for(const id of petIds){
   const n=save.training[id]||0,ready=available(save,id)
   const card=block('<strong>'+(id==='dragon'&&save.challenges.aurora?'Aurora Emberwing':roster[id][0])+' <small>'+rank(n)+' • Lv '+n+'</small></strong>'+(ready?skill[id]+' +'+n*4+'%':('Unlock at stage '+unlocks[id]))+'<br>')
   card.dataset.rank=rank(n)
   const view=action(card,'Preview',()=>inspect(view,id))
   view.id='pet-'+id
   if(save.mods[id])action(card,save.mods[id]==='on'?'Unequip':'Start with',()=>equipPet(save,id))
   if(ready&&save.island.sanctuary&&n<10){
    const label=rank(n+1)!==rank(n)?'Evolve to '+rank(n+1):'Train +4%'
    action(card,label+' • '+amount(tuition(n)),()=>train(save,id),save.coins<tuition(n)).id='train-'+id
   }
  }
  $('gear').scrollTop=top
 }
 $('petTab').onclick=()=>{
  for(const tab of ['bossTab','listTab','shopTab','petTab'])$(tab).setAttribute('aria-pressed',tab==='petTab')
  $('gatePanel').hidden=$('store').hidden=$('bossPanel').hidden=true
  panel.hidden=false
  render()
 }
}
