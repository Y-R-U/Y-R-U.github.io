import {balance} from './economy.js?v=18'

const families={
 halloween:{title:'Halloween',month:'10',opens:'October',items:{
  army:'Pumpkin patrol',weapon:'Hex repeater',building:'Lantern mill'
 }},
 christmas:{title:'Christmas',month:'12',opens:'December',items:{
  army:'Holly guard',weapon:'Frost repeater',building:'Holly lodge'
 }}
}
const keys=['army','weapon','building']
const familyOf=token=>{
 if(typeof token!=='string'||!token.match(/^[a-z]+:\d{4}-\d{2}$/))return null
 const family=token.split(':')[0]
 return Object.hasOwn(families,family)&&token.endsWith('-'+families[family].month)?family:null
}
export const seasonName=token=>families[familyOf(token)]?.title||''
export function seasonAt(now=Date.now()){
 const month=new Date(now).toISOString().slice(0,7)
 for(const [family,s] of Object.entries(families))if(month.endsWith('-'+s.month))return family+':'+month
 return null
}
export function seasonalCollection(save,family){
 const copies={army:0,weapon:0,building:0}
 for(const items of Object.values(save.seasons?.[family]||{})){
  for(const key of keys)if(items.includes(key))copies[key]++
 }
 const set=10*Math.min(...Object.values(copies))
 const bonus=key=>copies[key]?set+2*(copies[key]-1):0
 const value=key=>copies[key]?({army:25,weapon:5,building:100})[key]*(100+bonus(key))/100:0
 return {copies,set,bonus,value}
}
export function seasonalState(save,now=Date.now()){
 const token=save.pendingSeason||seasonAt(now),family=familyOf(token)
 const claimed=family?save.seasons?.[family]?.[token.split(':')[1]]||[]:[]
 return {token,family,claimed,canPlay:!!family&&save.runs>=3&&!save.pendingSeason&&claimed.length<3}
}
// The validated token from launch follows the run across midnight and year boundaries.
export function winSeason(save,token){
 const family=familyOf(token)
 if(!family||save.runs<3||save.pendingSeason)return false
 if(save.seasons?.[family]?.[token.split(':')[1]]?.length>=3)return false
 save.pendingSeason=token
 return true
}
export function claimSeason(save,key,now=Date.now()){
 if(!save.pendingSeason||!keys.includes(key))return false
 const {token,family,claimed}=seasonalState(save,now)
 if(!family||claimed.includes(key))return false
 const editions=(save.seasons??={})[family]??={}
 editions[token.split(':')[1]]=[...claimed,key]
 save.pendingSeason=null
 // A finished set also raises a previously claimed building's rate.
 const rate=seasonalCollection(save,family).value('building')
 const e=save.island
 if(rate&&rate!==e[family]){
  e.bank=balance(e,now)
  e.stamp=now
  e[family]=rate
 }
 return true
}
export function seasonBoost(save){
 let hp=0,power=0
 for(const family of Object.keys(families)){
  const {value}=seasonalCollection(save,family)
  hp+=value('army')
  power+=value('weapon')
 }
 return {hp,repeater:1+power/100}
}
export function applySeason(save,run){
 if(run.event||run.challenge)return run
 const {hp,repeater}=seasonBoost(save)
 run.hp+=hp
 if(repeater!==1)run.multipliers[1]=+(run.multipliers[1]*repeater).toFixed(5)
 return run
}

function medal(family,key){
 const winter=family==='christmas',main=winter?'#42edd5':'#ff9736',light=winter?'#ddfffe':'#ffe466'
 const emblem=winter?
  '<path d="M0-10V10M-9-5 9 5M-9 5 9-5" stroke="#fff" stroke-width="3"/><circle r="3" fill="#79e6ff"/>':
  '<path d="M-1-11 8-1 0 11-8 0Z" fill="#ec5fff"/><path d="M0-6 4 0 0 6-4 0Z" fill="#fff0a6"/>'
 const helm=winter?
  '<path d="M9 31 19 10 38 6 56 17 49 21 42 17 51 29Z" fill="#ea324f"/><circle cx="54" cy="20" r="6" fill="white"/><path fill="#fff" d="M9 26H52V33H9Z"/>':
  '<path d="M13 28Q6 9 27 13L33 9 45 14Q59 16 51 30Z" fill="#ff8020"/><path d="M23 27Q20 9 32 10T41 28Z" fill="#ffb524"/><path fill="#66da6d" d="M30 13 34 3 42 5 35 13Z"/>'
 let art
 if(key==='army')art=`
  <path fill="${main}" d="M9 29H54L50 51 32 60 13 50Z"/>
  <path fill="#18203e" d="M11 31H52L49 43 32 50 14 43Z"/>
  <path fill="${light}" d="M17 33 29 36 28 41 19 39Zm29 0-12 3 1 5 10-2Z"/>
  ${helm}<path d="M26 48H38L32 55Z" fill="#153356"/>`
 else if(key==='weapon')art=`
  <g transform="rotate(-35 32 32)">
   <path d="M1 23H38V42H24L19 53H11L13 39H1Z" fill="#172338" stroke="${main}" stroke-width="2"/>
   <path d="M25 22H57V29H25ZM25 35H57V42H25Z" fill="${light}"/>
   <path d="M34 19H49V45H34Z" fill="${winter?'#0082a9':'#ac46de'}"/>
   <path d="M51 20H58V31H51ZM51 33H58V44H51Z" fill="${main}"/>
   <g transform="translate(21 32)">${emblem}</g>
  </g>`
 else art=`
  <path d="M5 50Q29 42 59 50V55H5Z" fill="${main}"/>
  <path d="M15 25H50V51H15Z" fill="${winter?'#d03543':'#7334b9'}"/>
  <path d="M6 29 31 6 58 29Z" fill="${winter?'#e6fbff':'#ff832e'}"/>
  <path d="M11 28 31 11 53 28Z" fill="${winter?'#157668':'#381356'}"/>
  <path d="M19 33H27V43H19ZM38 33H46V43H38Z" fill="#ffdb57"/>
  <path d="M29 36H36V51H29Z" fill="#261b39"/>
  <g transform="translate(32 21) scale(.76)">${emblem}</g>
  ${winter?'<path fill="#14ca97" d="M10 27 1 45H6L2 51H18L14 45H19Z"/>':'<g transform="translate(15 28) rotate(30)"><path fill="#ffe39a" d="M-3-16H3V16H-3ZM-16-3H16V3H-16Z"/><circle r="4" fill="#ab391f"/></g>'}`
 return `<svg aria-hidden="true" viewBox="0 0 64 64"><rect width="64" height="64" fill="${winter?'#083a62':'#391856'}" rx="12"/>
 <path fill="${light}" d="M6 8 8 13 13 14 8 15 6 20 5 15 1 14 5 13ZM55 41 57 44 61 46 57 47 55 51 54 47 50 46 54 44Z"/>${art}</svg>`
}

const effect=(key,value)=>({
 army:'+'+value+' starting HP',
 weapon:'+'+value+'% Repeater power',
 building:value+' coins/hour with land'
})[key]

// Mounted separately so Stormtide keeps its own prize flow and progress.
export function seasonalUI(save,commit,start){
 const root=document.getElementById('seasonal'),dialog=document.getElementById('events')
 function render(reveal){
  const {family:current,token,claimed,canPlay}=seasonalState(save)
  const pending=!!save.pendingSeason
  root.replaceChildren()
  const familiesByDate=Object.keys(families).sort((a,b)=>Number(b===current)-Number(a===current))
  for(const family of familiesByDate){
   const s=families[family],active=family===current
   const section=document.createElement('details')
   section.className=family
   section.open=active||family===reveal
   const collection=seasonalCollection(save,family)
   const status=active?(pending?'Choose prize':claimed.length+'/3'):s.opens+' UTC'
   section.innerHTML='<summary>'+s.title+'<span>'+status+'</span></summary>'
   const info=document.createElement('p')
   info.textContent=active&&pending?'Choose one reward for '+s.opens+' '+token.slice(-7,-3)+'.':
    'Every '+s.opens+' (UTC). Win with a loan squad to pick one permanent reward per victory.'
   section.append(info)
   for(const [key,title] of Object.entries(s.items)){
    const got=active&&claimed.includes(key),owned=collection.copies[key]
    const base={army:25,weapon:5,building:100}[key]
    const action=got?'Claimed':active&&pending?'Claim ›':owned?'Owned ×'+owned:'New'
    const button=document.createElement('button')
    button.disabled=got||!active||!pending
    button.innerHTML=medal(family,key)+'<strong>'+title+'</strong><span>'+effect(key,collection.value(key)||base)+'</span><b>'+action+'</b>'
    button.onclick=()=>{
     if(save.pendingSeason!==token||!claimSeason(save,key))return
     commit()
     render(family)
    }
    section.append(button)
   }
   const progress=document.createElement('p')
   progress.textContent='Set bonus +'+collection.set+'% • +2% per repeat prize and +10% per full set in this collection.'
   section.append(progress)
   if(active&&!pending){
    const enter=document.createElement('button')
    enter.className='gold'
    enter.textContent=save.runs<3?'Finish practice first':claimed.length===3?'Complete for this year':'Enter '+s.title+' trial'
    enter.disabled=!canPlay
    enter.onclick=()=>{
     const state=seasonalState(save)
     if(!state.canPlay||state.token!==token)return render()
     dialog.close()
     start(token)
    }
    section.append(enter)
   }
   root.append(section)
  }
  if(pending&&dialog.open)root.scrollIntoView({block:'nearest'})
 }
 new MutationObserver(()=>{if(dialog.open)render()}).observe(dialog,{attributes:true,attributeFilter:['open']})
 render()
 return render
}
