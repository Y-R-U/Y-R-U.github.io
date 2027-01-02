// Offline balance replay. Uses the game's real steering, collision, enemy and auto-fire code.
import {createRun,update,rewardFor,costFor,bossZones} from './combat.js'
import {course,weapons} from './arsenal.js'
import {pathToFileURL} from 'node:url'

export const lanes={
 left:'L',mostlyLeft:'LLLR',alternateLeft:'LR',alternateRight:'RL',mostlyRight:'RRRL',right:'R',
 balanced:'LLRLRRRLLLRLRRLRLLLRRLLLRRRLRR'
}
export const allPets='LLRLRRRRLLRLRRLRLLRRRRLRRRRLLL'
// Only change the two late weapon rows. Both cost a recruitment opportunity.
export function weaponRoute(harpoon,arc){
 const route=[...lanes.balanced]
 if(harpoon)route[16]='R'
 if(arc)route[22]='R'
 return route.join('')
}
// Keep the ordinary and companion choices fixed. Take only one weapon to
// directly exercise its upgrades and preserve it through the last boss.
export function singleWeaponRoute(gun){
 const route=[...lanes.balanced]
 for(const [i,g] of course(249,250).gates.entries()){
  if(g.gun)route[Math.floor(i/2)]=g.gun===gun?'R':'L'
 }
 return route.join('')
}
export function purchases(stage){
 if(stage===1)return [0,0,0]
 if(stage===2)return [2,1,2]
 if(stage===3)return [3,2,3]
 return [Math.min(stage-1,9),Math.min(stage-1,9),Math.min(stage,10)]
}
export function run({stage=1,runs=stage-1,levels=[0,0,0],pattern=lanes.balanced,dodge=true,event=false,hz=60,seed=57}={}){
 const a=createRun({stage,runs,levels,event})
 const effects={random:()=>((seed=seed*16807%2147483647)/2147483647)}
 let gate=0,approach,first,phaseTwo
 while(!a.ending&&a.elapsed<150){
  while(a.gates[2*gate]?.used)gate++
  if(gate*2<a.gates.length)a.target=pattern[gate%pattern.length]==='L'?-4:4
  // React to final-boss warnings after 0.38 seconds. No special mini-boss dodging.
  else if(dodge&&a.strike>0&&a.strike<a.strikeDuration-.38){
   const zones=bossZones(a)
   const away=a.aim>0?-4:4
   a.target=[away,-away,0].find(x=>zones.every(zone=>Math.abs(x-zone.x)>zone.width/2))??0
  }
  update(a,1/hz,effects)
  if(a.finalTime)approach??=a.elapsed
  if(a.boss<a.maxBoss)first??=a.elapsed
  if(a.phase===2)phaseTwo??=a.elapsed
  a.shots.length=0
 }
 if(!a.ending)throw Error('Replay timed out')
 const win=a.boss<=0
 return {win,time:+a.elapsed.toFixed(2),approach,first,phaseTwo,life:Math.max(0,Math.ceil(a.hp)),
  remaining:Math.ceil(a.boss),max:a.maxBoss,coins:rewardFor(a,win),squad:a.count,
  power:+a.power.toFixed(2),kit:a.mount,gun:a.gun,guard:a.guard,dragon:a.dragon,pets:a.pets,mini:a.mini?.id}
}
export function spend(levels){
 return levels.reduce((n,l)=>n+Array.from({length:l},(_,i)=>costFor(i)).reduce((a,b)=>a+b,0),0)
}

// Shuffle exact lane counts. Odd half-pairs at 30 rows round alternately up and down.
export function sample(stage,levels,runs=stage-1,trials=120){
 let seed=123
 const n=runs<3?16:30
 return [.75,.5,.25].map(frac=>{
  let wins=0
  for(let k=0;k<trials;k++){
   const count=Math.floor(n*frac+(k%2?.5:0))
   const lanes=Array.from('L'.repeat(count)+'R'.repeat(n-count))
   for(let i=n-1;i>0;i--){
    const j=Math.floor((seed=seed*16807%2147483647)/2147483647*(i+1))
    ;[lanes[i],lanes[j]]=[lanes[j],lanes[i]]
   }
   wins+=Number(run({pattern:lanes.join(''),stage,levels,runs}).win)
  }
  return wins
 })
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 let earned=0
 const table=[]
 for(let stage=1;stage<=15;stage++){
  const levels=purchases(stage),r=run({stage,levels})
  const row={stage,levels:levels.join('/'),available:earned-spend(levels),seconds:r.time}
  for(const [name,pattern] of Object.entries(lanes)){
   const result=run({stage,levels,pattern})
   row[name]=result.win?result.life+' HP':result.mini||'-'+Math.ceil(result.remaining*100/result.max)+'%'
  }
  table.push(row)
  earned+=r.coins
 }
 console.table(table)
 console.log('Weapon routes at stage 24')
 for(const pattern of [lanes.balanced,weaponRoute(true,false),weaponRoute(false,true),weaponRoute(true,true)]){
  const {time,life,gun,squad}=run({stage:24,levels:purchases(24),pattern})
  console.log({time,life,gun,squad})
 }
 console.log('All pets at stage 200',run({stage:200,levels:purchases(200),pattern:allPets}))
 console.log('Stage 250 single weapon routes')
 for(let gun=5;gun<weapons.length;gun++){
  const {time,life,squad}=run({stage:250,levels:purchases(250),pattern:singleWeaponRoute(gun)})
  console.log(weapons[gun],{time,life,squad})
 }
 console.log('Shuffled wins out of 120 per split (75%, 50%, 25% left)')
 for(const stage of [1,2,3,4,10,15])console.log(stage,sample(stage,purchases(stage)))
}
