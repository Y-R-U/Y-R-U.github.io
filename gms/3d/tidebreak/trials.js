import {honoursPanel,calendar,medals} from './honours.js?v=19'
import {modes,bestScore,missions,claimMission} from './challenges.js?v=19'
import {seasonalUI} from './seasonal.js?v=19'

const $=id=>document.getElementById(id)
export function trials(save,commit,start,storm){
 const dialog=$('events')
 const tabs=['stormPanel','quests','seasonal','honours']
 const awards=honoursPanel(save,commit)
 seasonalUI(save,commit,start)
 function draw(){
  const panel=$('quests')
  panel.replaceChildren()
  for(const [id,mode] of Object.entries(modes)){
   const b=document.createElement('button')
   b.id=id
   b.disabled=save.runs<3
   b.innerHTML='<b>'+mode.title+'</b><strong>Best '+bestScore(save,id)+'</strong><span>'+mode.goal+'</span><em>'+(b.disabled?'Finish practice first':'Deploy  ›')+'</em>'
   b.onclick=()=>{dialog.close();start(null,id)}
   panel.append(b)
  }
  const prize=document.createElement('p')
  prize.className='aurora'
  prize.textContent=save.challenges.aurora?'Aurora Emberwing earned • Equip in Armoury → Pets':'Win Boss Rush and clear 8 survival waves to earn Aurora Emberwing as a starter with +10% fireball damage.'
  panel.append(prize)
  const info=document.createElement('p')
  info.textContent='Loan squads keep campaign progress separate. Earn mission rewards on campaign runs. Resets at midnight UTC, weekly on Mondays.'
  panel.append(info)
  for(const task of missions(save)){
   const b=document.createElement('button')
   b.disabled=!task.ready
   b.innerHTML='<b>'+task.period+' • '+task.progress+'/'+task.target+'</b><strong>'+(task.claimed?'Claimed':(task.ready?'Claim ':'')+'+'+task.coins)+'</strong><span>'+task.title+'</span>'
   b.onclick=()=>{if(claimMission(save,task.id))commit();draw()}
   panel.append(b)
  }
 }
 function show(id){
  for(const key of tabs){
   $(key).hidden=key!==id
   $(key+'Tab').setAttribute('aria-pressed',key===id)
  }
  if(id==='quests')draw()
  if(id==='honours')awards()
  dialog.scrollTop=0
 }
 for(const id of tabs)$(id+'Tab').onclick=()=>show(id)
 function open(id){
  show(id||(save.pendingSeason?'seasonal':save.pendingStorm?'stormPanel':missions(save).some(t=>t.ready)?'quests':calendar(save).ready||medals(save).some(m=>m.ready)?'honours':'stormPanel'))
  storm()
  dialog.scrollTop=0
 }
 $('eventsOpen').onclick=()=>open()
 return open
}
