// Challenges use the live combat loop with a fixed loan squad. No campaign
// equipment or island bonuses cross the boundary in either direction.
import {createRun,update} from './combat.js?v=19'
import {roster} from './arsenal.js?v=19'

export const modes={
 rush:{title:'Boss Rush',goal:'Defeat five bosses in a row. Dodge their strikes and recover 12 HP between fights.'},
 endless:{title:'Endless Survival',goal:'Clear waves of gates and mini-bosses. HP carries over. Rebuild your squad each wave.'}
}
const lineup=['king','kraken','colossus','stormdragon','necromancer']
const elites=['ram','mortar','crab','eel']
const waveGuns=[2,3,4,6]
const noMarker=()=>{}

function startRound(a){
 const rush=a.challenge==='rush'
 const run=createRun({stage:1,runs:0,levels:[7,1,4]})
 // Keep steering, total time and health. Replacing the arrays bounds memory
 // and prevents effects or shots from the previous wave hitting a new enemy.
 const hp=a.hp===undefined?125:Math.min(125,a.hp+(rush?12:0))
 const {x=-4,target=-4,elapsed=0}=a
 Object.assign(a,run,{hp,peakHP:125,x,target,elapsed,ending:0,until:elapsed+1.4})
 if(rush){
  const bossId=lineup[a.score]
  const boss=18000+a.score*2000
  const armour=bossId==='colossus'?boss/4:0
  Object.assign(a,{bossId,boss,maxBoss:boss,armour,maxArmour:armour,
   count:20,power:11,gun:2,gates:[],d:1,end:1,finalTime:6,wait:.75,
   notice:roster[bossId][0].toUpperCase()})
 }else{
  const id=elites[a.score%elites.length]
  const health=1500+300*a.score+45*a.score**2
  // A stalled player faces contact damage. Winning a wave requires both
  // beating the elite and reaching the last gate.
  const gates=[]
  for(let i=0;i<6;i++){
   const at=5+i*6
   gates.push({x:-4,at,add:i===2?4:2,gun:0,item:null,lock:0})
   const gun=i===1?1:i===4?waveGuns[a.score%waveGuns.length]:0
   gates.push({x:4,at,add:i<3?1.5:2,gun,item:null,lock:gun===1?12:gun?42:0})
  }
  Object.assign(a,{gates,end:40,speed:Math.min(5.8,3.35+a.score*.15),
   difficulty:2+a.score*2,minis:[{id,index:0,at:12,hp:health,maxHit:Math.ceil(health/10)}],
   notice:'WAVE '+(a.score+1)+' • '+roster[id][0].toUpperCase()})
 }
}
export function createChallenge(id){
 if(!Object.hasOwn(modes,id))throw new RangeError('Unknown challenge')
 // Keep infantry positions reproducible for each attempt.
 let seed=57
 const a={challenge:id,score:0,random:()=>((seed=seed*16807%2147483647)/2147483647)}
 startRound(a)
 return a
}

export function updateChallenge(a,dt,effects){
 if(a.ending||a.settled)return
 const rush=a.challenge==='rush'
 // Endless waves have no final boss. Stay short of the trigger even as a
 // high-health mini catches up, then roll straight into the next wave.
 if(!rush)a.speed=Math.min(a.speed,Math.max(0,a.end-.01-a.d)/Math.max(dt,.00001))
 if(!a.challengeFx||effects!==a.fxSource){
  a.fxSource=effects
  a.challengeFx={...effects,random:a.random,checkpoint:noMarker}
 }
 update(a,dt,a.challengeFx)
 if(a.hp<=0){
  // A simultaneous knockout ends the streak.
  a.boss=Math.max(1,a.boss)
  return
 }
 if(rush?a.boss>0:a.d<a.end-.02||a.mini||a.minis.length)return
 a.score++
 if(rush&&a.score===lineup.length)return
 startRound(a)
}

export function challengeHud(a){
 if(a.challenge==='rush'){
  const progress=a.boss<=0?1:(a.score+1-a.boss/a.maxBoss)/lineup.length
  return {label:'BOSS '+Math.min(a.score+1,lineup.length)+' / '+lineup.length,progress}
 }
 return {label:'WAVE '+(a.score+1),progress:a.d/a.end}
}

export function bestScore(save,id){
 return save.challenges?.best?.[id]||0
}
export function finishChallenge(save,a){
 if(!Object.hasOwn(modes,a.challenge)||a.settled||a.hp>0&&a.boss>0)return null
 a.settled=true
 const {challenge:id,score}=a
 const rush=id==='rush'
 const coins=rush?score*100+(score===lineup.length?300:0):score*135
 const previous=bestScore(save,id),best=Math.max(previous,score)
 const state=save.challenges??={}
 state.best??={}
 state.best[id]=best
 save.coins+=coins
 const unlocked=!state.aurora&&state.best.rush>=5&&state.best.endless>=8
 if(unlocked){
  state.aurora=true
  save.mods??={}
  save.mods.dragon??='off'
 }
 return {coins,score,best,unlocked,record:score>previous,
  summary:rush?score+' / 5 bosses defeated':score+(score===1?' wave':' waves')+' cleared'}
}

// Calendar periods use UTC and weeks begin on Monday. Counters are scoped
// to one day and one week, so old saves need no setup or migration.
const tasks=[
 {id:'deploy',period:'Daily',title:'Finish 2 campaign runs',counter:'runs',target:2,coins:150},
 {id:'victory',period:'Daily',title:'Win 1 campaign run',counter:'wins',target:1,coins:200},
 {id:'marathon',period:'Weekly',title:'Finish 10 campaign runs',counter:'runs',target:10,coins:800},
 {id:'champion',period:'Weekly',title:'Win 5 campaign runs',counter:'wins',target:5,coins:1200}
]
function periods(now){
 const Daily=Math.floor(+now/86400000)
 return {Daily,Weekly:Math.floor((Daily+3)/7)}
}
export function missions(save,now=Date.now()){
 const keys=periods(now)
 return tasks.map(({counter,...task})=>{
  const data=save.challenges?.[task.period]
  const active=data?.key===keys[task.period]
  const progress=active?Math.min(data[counter],task.target):0
  const claimed=active&&!!data.claimed[task.id]
  return {...task,progress,claimed,ready:progress===task.target&&!claimed}
 })
}
export function recordRun(save,a,won,now=Date.now()){
 if(a.challenge||a.event||a.recorded)return
 a.recorded=true
 const state=save.challenges??={}
 for(const [period,key] of Object.entries(periods(now))){
  if(state[period]?.key!==key)state[period]={key,runs:0,wins:0,claimed:{}}
  state[period].runs++
  if(won)state[period].wins++
 }
}
export function claimMission(save,id,now=Date.now()){
 const task=missions(save,now).find(t=>t.id===id)
 if(!task?.ready)return 0
 save.challenges[task.period].claimed[id]=true
 save.coins+=task.coins
 return task.coins
}
