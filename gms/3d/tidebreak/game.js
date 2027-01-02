import {calendar,medals} from './honours.js?v=19'
import {guild} from './guild.js?v=19'
import {trials} from './trials.js?v=19'
import {seasonName,seasonBoost,applySeason,winSeason} from './seasonal.js?v=19'
import {createChallenge,updateChallenge,challengeHud,finishChallenge,missions,recordRun,modes} from './challenges.js?v=19'
import {reserves} from './crowd.js?v=19'
import {regionFor} from './biomes.js?v=19'
import {petPanel} from './sanctuary.js?v=19'
import {loadout,eventState} from './rewards.js?v=19'
import {rewardsUI} from './prizes.js?v=19'
import {resumeCampaign,empireReady,completeRun} from './campaign.js?v=7'
import {empire} from './empire.js?v=19'
import {emptyIsland} from './economy.js?v=19'
import {advancedShot,gravityWell} from "./weaponfx.js?v=19"
import {phaseMoves,gunIds,bossFor,roster,weapons,unlocks,petIds} from './arsenal.js?v=19'
import {bossZones,regent,weaponTiers,weaponOffer,goldGain,hpBonus,vehiclePower,troops,miniZones,createRun,update,stats,power,frontLine,petPosition,costFor,rewardFor} from './combat.js?v=19'
import {enable,sound} from "./sound.js?v=6"
import {crest,restoreGraphics,wave,glow,begin,draw,unit,gate,fx,place,renderer} from './scene.js?v=19'
import {colours} from './models.js?v=19'
import {Color} from '../../lib/three/0.160.0/three.module.js'
const $=id=>document.getElementById(id),coin='<i class="coin"></i>',key='tidebreak.v1'
const fresh=()=>({honours:{},training:{},challenges:{},seasons:{},pendingSeason:null,events:{},pendingStorm:null,mods:{},island:emptyIsland(),coins:0,stage:1,levels:[0,0,0]})
const save=fresh()
try{Object.assign(save,JSON.parse(localStorage.getItem(key)))}catch{}
save.island={...emptyIsland(),...save.island}
resumeCampaign(save)
function persist(){try{localStorage.setItem(key,JSON.stringify(save))}catch{$('who').textContent='Device save unavailable'}}
const icons=['M9 11a3 3 0 1 1 6 0 3 3 0 0 1-6 0M6 21v-2q0-4 6-4t6 4v2M1 18v-3q0-4 6-3l2 2q-4 0-4 4M19 18q0-4-4-4l2-2q6-1 6 3v3M3 8a2.5 2.5 0 1 1 5 0 2.5 2.5 0 0 1-5 0M16 8a2.5 2.5 0 1 1 5 0 2.5 2.5 0 0 1-5 0','M12 22L3 13C-4 5 6-1 12 6C18-1 28 5 21 13Z','M13 1L3 14H10L8 23L21 9H14L17 1Z']
const checkpoints=[...$('route').querySelectorAll('i')]
const progress=$('route').querySelector('progress')
function write(id,text){
 const el=$(id)
 if(el.textContent!==text)el.textContent=text
}
let mode='home',prior,paused=false,time=0,last=0,r,zoom=1,rotation=-.52,qty=1,tint=0
function change(next){
 mode=next
 for(let id of ['home','run','lab'])$(id).hidden=mode!==id
 $('shade').hidden=mode!=='home';$('cog').hidden=mode==='lab'||mode==='result'||mode==='empire'
 $('result').hidden=mode!=='result'
 if(next==='home'&&!preview)base()
}
const abilities=['','','','Pierces locks','Chains to three troops','Ignites the road','Pierces formations','Explodes on impact','Targets several enemies','Pulls troops together','Orbital strike every eighth volley']
const shortGun=['','','','','','Flame','Rail','Plasma','Missiles','Gravity','Orbital']
const rounded=v=>Number(v.toFixed(2))
const gearName=id=>gunIds[id]?weapons[gunIds[id]]:roster[id][0]
const groundPet=id=>id==='turtle'||id==='viper'
const flies=id=>id==='hover'||id==='jet'||id==='heli'||id==='stealth'||(petIds.includes(id)&&!groundPet(id))
const petLabels={dragon:'DRAGON',angel:'ICE',phoenix:'FIRE',leech:'DRAIN',viper:'ACID',wisp:'VOLT',turtle:'SHIELD'}
const vehicleLabels={heli:'HELI',mech:'MECH',hover:'SKYSHIP'}
const equipment=Object.keys(unlocks).sort((a,b)=>unlocks[a]-unlocks[b])
let preview=null
function inspect(b,id,gun=0){
 preview={button:b.id,top:$('gear').scrollTop}
 prior='home';$('gear').close()
 rotation=-.52
 $('qty').value='1';$('qty').onchange()
 $('gun').selectedIndex=gun
 $('model').value=gun?'soldier':id;$('model').onchange()
 change('lab')
}
$('bossTab').onclick=()=>{
 $('petPanel').hidden=true
 for(const tab of ['bossTab','listTab','shopTab','petTab'])$(tab).setAttribute('aria-pressed',tab==='bossTab')
 $('gatePanel').hidden=$('store').hidden=true
 const panel=$('bossPanel'),current=bossFor(save.stage)
 panel.hidden=false
 panel.replaceChildren()
 const intro=document.createElement('p')
 intro.textContent='Stage '+save.stage+' • '+(current==='king'&&regent(save.stage)?.name||roster[current][0])
 panel.append(intro)
 for(const [n,id] of ['king','kraken','colossus','stormdragon','necromancer'].entries()){
  const b=document.createElement('button')
  b.id='scout-'+id
  b.classList.toggle('active',current===id)
  b.innerHTML='<small>'+(n?'STAGE '+n*10+' + EVERY 40':'FIRST OPPONENT')+'</small><strong>'+roster[id][0]+'</strong><span>Preview</span><em>'+roster[id][1]+'</em>'
  if(id==='king'&&regent(save.stage)){
   b.querySelector('strong').textContent=regent(save.stage).name
   b.querySelector('em').textContent=regent(save.stage).hint
  }
  b.querySelector('em').textContent+=' • Phase II from stage 16 • '+phaseMoves[id]
  b.onclick=()=>inspect(b,id)
  panel.append(b)
 }
}
function armoury(){
 const tiers=weaponTiers(save.levels[2],loadout(save))
 tiers[1]*=seasonBoost(save).repeater
 const available=id=>unlocks[id]<=save.stage||!!(id==='harpoon'&&save.mods.harpoon)
 const next=equipment.find(id=>!available(id))
 const count=equipment.filter(available).length
 $('gearOpen').querySelector('span').textContent=count+' / '+equipment.length
 $('gearProgress').max=equipment.length
 $('gearProgress').value=count
 $('gearStatus').textContent='Stage '+save.stage+'  •  '+(next?'Next up: '+gearName(next):'All gates unlocked')
 $('gearList').replaceChildren()
 for(const id of equipment){
  const gun=gunIds[id]||0,b=document.createElement('button')
  const ready=available(id)
  const pet=petIds.includes(id)
  const lane=gun||pet?'Right':'Left'
  b.id='preview-'+id
  b.className=ready?'ready':id===next?'upcoming':''
  b.innerHTML='<span>'+ (ready?'✓':unlocks[id])+'</span><strong>'+gearName(id)+'</strong><small>'+lane+(pet?' • Pet':' gate')+(gun?' ×'+rounded(tiers[gun]):'')+'</small><b>'+(ready?'Unlocked':pet&&save.mods[id]?'Bonus gate':'Stage '+unlocks[id])+'</b><span class="previewBadge">Preview</span>'
  b.onclick=()=>inspect(b,id,gun)
  $('gearList').append(b)
 }
}
$('gearOpen').onclick=()=>{$('listTab').click();$('gear').showModal()}
$('gearClose').onclick=()=>$('gear').close()
function base(){
 $('eventsOpen').querySelector('span').textContent=save.pendingStorm||save.pendingSeason||missions(save).some(t=>t.ready)||calendar(save).ready||medals(save).some(m=>m.ready)?'Claim':'Live'
 armoury()
 const lock=$('realmOpen').querySelector('span')
 lock.hidden=empireReady(save)
 $('practiceCount').textContent=Math.min(3,save.runs)+' / 3'
 $('victoryCount').textContent=Math.min(3,save.fullWins)+' / 3'
 lock.textContent=save.runs<3?save.runs+'/3 done':'Wins '+save.fullWins+'/3'
 $('wallet').innerHTML=coin+save.coins
 $('play').textContent=save.runs<3?'Practice '+(save.runs+1)+'/3  ›  Deploy':'Deploy  ›  Stage '+save.stage
 if(save.stage%10===0)$('play').textContent='Stage '+save.stage+'  ›  '+roster[bossFor(save.stage)][0]
 $('upgrades').replaceChildren()
 stats(save.levels,save.island).forEach((v,i)=>{
  const next=[...save.levels]
  next[i]++
  const after=stats(next,save.island)[i]
  const gain=Number((after-v).toFixed(3))
  if(i===1)v+=seasonBoost(save).hp
  v=Number(v.toFixed(3))
  const b=document.createElement('button'),cost=costFor(save.levels[i])
  b.innerHTML='<svg viewBox="0 0 24 24"><path d="'+icons[i]+'"/></svg>'+['SQUAD','BASE HP','POWER'][i]+'<em>'+v+'</em><span class="gain">+'+gain+[' squad',' HP',' power'][i]+'</span><b>'+coin+cost+'</b>'
  b.setAttribute('aria-label',['Squad','Base HP','Power'][i]+' '+v+', add '+gain+' for '+cost+' coins')
  b.disabled=save.coins<cost
  b.onclick=()=>{save.coins-=cost;save.levels[i]++;persist();base()}
  $('upgrades').append(b)
 })
}
function menu(show){
 paused=show;$('modal').hidden=!show;$('quit').hidden=mode!=='run'
 $('full').textContent=document.fullscreenElement?'Exit fullscreen':'Enter fullscreen'
}
$('reset').onclick=()=>$('warning').showModal()
$('cancel').onclick=()=>$('warning').close()
$('erase').onclick=()=>{
 $('warning').close()
 Object.assign(save,fresh(),{runs:0,fullWins:0});persist()
 r=null;menu(false);change('home')
}
$('cog').onclick=()=>menu(true)
$('close').onclick=()=>menu(false)
$('quit').onclick=()=>{menu(false);change('home')}
$('modal').onclick=e=>{if(e.target===$('modal'))menu(false)}
$('full').onclick=async()=>{
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
 catch{$('full').textContent='Fullscreen unavailable in this browser'}
}
document.onfullscreenchange=()=>{if(paused)menu(true)}
const guest='<svg viewBox="0 0 24 24"><circle cx="12" cy="7" r="5"/><path d="M2 22q0-9 10-9t10 9z"/></svg>'
function avatar(u){
 for(let el of [$('mini'),$('account')]){
  el.innerHTML=guest
  if(!u)continue
  const initial=(u.name||u.email||'G')[0].toUpperCase()
  el.textContent=initial
  if(u.photo?.startsWith('https://')){
   let img=new Image();img.referrerPolicy='no-referrer';img.alt=''
   img.onerror=()=>{if(img.isConnected)el.textContent=initial}
   img.src=u.photo;el.replaceChildren(img)
  }
 }
 $('who').textContent=u?u.name||u.email||'Signed in':'Guest • Tap the profile to sign in'
}
avatar(null)
$('account').onclick=()=>$('who').textContent='Connecting…'
async function account(){
 try{
  const {auth,syncLocalKeys}=await import('/lib/auth/localsync.js')
  syncLocalKeys({gameId:'tidebreak',keys:[key],describe:s=>['Stage '+(s[key]?.stage||1),(s[key]?.coins||0)+' coins','Island Lv '+(s[key]?.island?.land||0)]})
  const host=$('br8t-account'),fab=host.shadowRoot.querySelector('.fab')
  fab.style.display='none'
  host.onkeydown=e=>e.stopPropagation()
  $('account').onclick=()=>fab.click()
  auth.onChange(u=>avatar(u&&!u.anon?u:null))
 }catch{
  $('account').onclick=account;$('who').textContent='Offline • Tap profile to retry'
 }
}
account()
$('lockClose').onclick=()=>$('empireLock').close()
const {drawMap:refreshIsland,openPetStore,refresh:refreshRealm}=empire(save,persist,change)
guild(save,persist,refreshRealm)
petPanel(save,()=>{persist();base();sound(5,.45)},inspect)
const commitPrize=()=>{persist();base();sound(5,.45)}
const openEvent=trials(save,commitPrize,start,rewardsUI(save,commitPrize,start,openPetStore))
$('viewer').onclick=()=>{prior=mode;menu(false);change('lab')}
$('back').onclick=()=>{change(prior);render(0)
 if(preview){
  const gear=$('gear')
  gear.showModal()
  $(preview.button).focus({preventScroll:true})
  gear.scrollTop=preview.top
  preview=null
 }
 else menu(true)
}
for(const name of weapons)$('gun').add(new Option(name))
for(let n of [1,5,10,50,100,500,1000,2000])$('qty').add(new Option(n+' ×',n))
$('qty').onchange=()=>{qty=+$('qty').value;zoom=1}
for(const [id,[title]] of Object.entries(roster))$('model').add(new Option(title,id))
$('model').onchange=()=>{
 const id=$('model').value,boss=!['soldier','armour'].includes(id)
 const gun=$('gun').selectedIndex
 const ability=abilities[gun]?' • '+abilities[gun]:''
 const kit=applySeason(save,createRun(save,loadout(save),()=>1))
 const mount=roster[id][2]
 const extra=hpBonus(kit,id)
 $('details').textContent=mount?roster[id][0]+' • ×'+rounded(vehiclePower(kit,id))+' power'+(extra?' • +'+rounded(extra)+' HP':'')+(id==='stealth'?' • Evades infantry':id==='rockets'?' • Rocket barrage':id==='heli'?' • Fast steering and flight':id==='mech'?' • Stomp every 2.04s':id==='hover'?' • Flight and pulse shield':''):boss?roster[id][1]:roster[id][0]+' • '+kit.labels[gun]+' ×'+rounded(kit.multipliers[gun])+ability+(id==='armour'?' • +'+rounded(extra)+' HP and 25% resistance':'')
 if(id==='dragon'&&save.challenges.aurora)$('details').textContent='Aurora Emberwing • +10% fireball damage before training'
 if(id==='king'&&regent(save.stage))$('details').textContent=regent(save.stage).hint
 zoom=1
 $('gun').disabled=boss;$('gun').hidden=boss
 for(let o of $('qty').options)o.disabled=id!=='soldier'&&+o.value>100
 if(id!=='soldier'&&qty>100){$('qty').value=100;$('qty').onchange()}
}
$('gun').onchange=()=>$('model').onchange()
$('model').onchange()
colours.forEach((color,i)=>{
 const b=document.createElement('button');b.style.background=color;b.ariaLabel=['Blue','Red','Teal','Violet','Orange'][i]
 b.onclick=()=>{tint=i;for(let a of $('swatches').children)a.classList.toggle('selected',a===b)}
 $('swatches').append(b);if(!i)b.click()
})
const clamp=(x,l,h)=>Math.max(l,Math.min(h,x))
const pointers=new Map(),canvas=$('world')
canvas.onpointerdown=e=>{
 if(paused)return
 canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,e.clientX)
 if(mode==='run')r.target=clamp((e.clientX-innerWidth/2)*12/Math.min(innerWidth,innerHeight*.51),-4,4)
}
canvas.onpointermove=e=>{
 if(!pointers.has(e.pointerId)||paused)return
 let x=e.clientX,prev=pointers.get(e.pointerId),dx=x-prev
 pointers.set(e.pointerId,x)
 if(mode==='run')r.target=clamp(r.target+dx*14/Math.min(innerWidth,innerHeight*.51),-4,4)
 if(mode==='lab'){
  if(pointers.size===1)rotation+=dx*.014
  else for(let [id,v] of pointers)if(e.pointerId!==id)zoom=clamp(zoom+(Math.abs(prev-v)-Math.abs(x-v))*.008,.48,2.4)
 }
}
canvas.onpointerup=canvas.onpointercancel=e=>pointers.delete(e.pointerId)
canvas.onwheel=e=>{if(mode==='lab')zoom=clamp(zoom+e.deltaY*.001,.48,2.4)}
addEventListener('keydown',e=>{
 if(document.querySelector('dialog[open]')||e.target.matches('select,input'))return
 if(mode==='empire'){if(e.key==='Escape')$('realmBack').click();return}
 if(e.key==='Escape'&&mode==='lab')$('back').click()
 else if(e.key==='Escape'&&mode!=='result')menu(!paused)
 if(mode==='run'&&!paused&&['ArrowDown','s',' '].includes(e.key))r.target=0
 if(mode==='run'&&!paused&&['ArrowLeft','ArrowRight','a','d'].includes(e.key))r.target=['ArrowLeft','a'].includes(e.key)?-4:4
})
let lost=false,refresh=0
function suspendGame(){
 pointers.clear()
 if(mode==='run')menu(true)
}
function refreshScreen(){
 cancelAnimationFrame(refresh)
 refresh=requestAnimationFrame(()=>{
  if(lost||document.hidden||renderer.getContext().isContextLost())return
  restoreGraphics()
  if(mode==='empire')refreshIsland()
  else render(0)
 })
}
canvas.addEventListener('webglcontextlost',e=>{
 e.preventDefault()
 lost=true
 suspendGame()
})
canvas.addEventListener('webglcontextrestored',()=>{
 lost=false
 refreshScreen()
})
document.addEventListener('visibilitychange',()=>document.hidden?suspendGame():refreshScreen())
addEventListener('pageshow',e=>{if(e.persisted)refreshScreen()})
const flash=new Color('#fffca1'),blue=new Color('#43e9ff'),red=new Color('#ff3547'),amber=new Color('#ffb216')

const white=new Color('#ffffff'),fire=new Color('#ff640d')
function blast(x,z,size,color){
 const b=r.blasts[r.cursor++%r.blasts.length]
 Object.assign(b,{x,z,size,color,duration:.19+size*.04})
 b.life=b.duration
}
function start(month,challenge){
 enable()
 // Identical loan equipment for every competitor. Event results never advance the campaign.
 const season=seasonName(month)
 r=challenge?createChallenge(challenge):month?createRun({stage:9,runs:3,event:true,levels:[10,10,11]}):applySeason(save,createRun(save,loadout(save)))
 if(season)r.bossId=season==='Halloween'?'necromancer':'stormdragon'
 r.event=month
 r.peakHP=r.hp
 checkpoints.forEach((el,i)=>{
  el.hidden=!r.long
  el.classList.remove('cleared')
  if(r.long)el.style.left=r.minis[i].at/r.end*100+'%'
 })
 if(!month&&!challenge&&save.stage>10)r.notice=regionFor(save.stage).name.toUpperCase()
 $('level').textContent=challenge?challengeHud(r).label:month?(season||'Stormtide').toUpperCase():'STAGE '+save.stage
 change('run')
}
$('play').onclick=()=>start()
function resultTip(won){
 if(won){
  const prize=equipment.filter(id=>unlocks[id]===save.stage+1).map(gearName)
  return prize.length?'New gate unlocked • '+prize.join(' & '):''
 }
 if(save.stage>=unlocks.cannon&&r.gun<2&&r.d>70)return 'Break the second purple gate for the Sun cannon.'
 if(!r.guard)return 'Take the green Guard gate to absorb more damage.'
 if(!r.gun)return 'Shoot the purple Repeater gate on the right.'
 if(save.stage>=unlocks.dragon&&!r.dragon&&r.d>58)return 'Emberwing adds a fireball every second.'
 return 'Upgrade at base and dodge the red zones.'
}
function finish(won){
 sound(won?3:4,.89,.89)
 const reward=rewardFor(r,won)
 $('report').textContent=(r.event?(seasonName(r.event)||'Stormtide').toUpperCase():'STAGE '+save.stage)+'  /  '+(r.mini?roster[r.mini.id][0].toUpperCase():r.d<r.end?'CAUSEWAY':(r.regent?.name||roster[r.bossId][0]).toUpperCase())
 document.querySelector('#result h2').textContent=won?'Victory':'Overrun'
 $('prize').innerHTML=coin+'+'+reward+' coins'
 const remaining=r.mini?Math.ceil(r.mini.hp)+' HP left':r.d<r.end?Math.floor(100*r.d/r.end)+'% of course':Math.ceil(100*r.boss/r.maxBoss)+'% boss HP left'
 $('margin').textContent=r.elapsed.toFixed(1)+' s  •  '+(won?Math.ceil(r.hp)+' HP left':remaining)
 $('loadout').textContent=troops(r)+' troops  •  '+r.labels[r.gun]+' '+Number(power(r).toFixed(1))
 $('return').textContent='Back to base'
 if(r.challenge){
  const result=finishChallenge(save,r)
  $('report').textContent=modes[r.challenge].title
  document.querySelector('#result h2').textContent=won?'Victory':'Run complete'
  $('prize').innerHTML=coin+'+'+result.coins+' coins'
  $('margin').textContent=r.elapsed.toFixed(1)+' s • '+result.summary
  $('advice').textContent=result.unlocked?'Aurora Emberwing unlocked!':result.record?'New personal best!':'Best • '+result.best
  $('breakdown').textContent='Campaign progress unchanged'
  $('return').textContent='Challenges'
  persist();change('result');return
 }
 if(r.event){
  const family=seasonName(r.event)
  if(won){
   if(family)winSeason(save,r.event)
   else save.pendingStorm=r.event
  }
  $('prize').textContent=won?'Prize earned':'Try again'
  $('advice').textContent=won?'Choose one '+(family||'Stormtide')+' reward.':'Take the Harpoon and Arc rifle on the right.'
  $('breakdown').textContent='Campaign progress unchanged'
  $('return').textContent=won?'Choose prize':'Back to event'
  persist();change('result');return
 }
 $('advice').textContent=resultTip(won)
 recordRun(save,r,won)
 const opened=completeRun(save,won)
 const milestone=opened?'Build Empire unlocked':save.runs===3?'Practice complete • Long course unlocked':save.runs>3&&!empireReady(save)?'Empire • '+save.fullWins+'/3 full wins':''
 $('breakdown').textContent=[r.extra?'Includes '+r.extra+' bonus coins':'',milestone].filter(Boolean).join(' · ')
 save.coins+=reward
 persist();change('result')
}
$('return').onclick=()=>{change('home');if(r.challenge)openEvent('quests');else if(r.event)openEvent(seasonName(r.event)?'seasonal':'stormPanel')}
function burst(x,z,color,n=9){
 for(let i=0;i<n&&r.particles.length<220;i++)r.particles.push({x,z,y:.58,dx:Math.random()*5-2.5,dz:Math.random()*5-2.5,dy:Math.random()*4,life:.38,color})
}
const effects={burst,blast,sound,red,fire,blue,amber,flash,checkpoint:i=>checkpoints[i].classList.add('cleared')}
export function visible(n){return n<=10?n:Math.min(240,10+Math.round(35*Math.log10(n/10)))}
function squadBadge(a,x){
 const badge=$('army')
 a.peakHP=Math.max(a.peakHP,a.hp)
 const ratio=Math.max(0,a.hp/a.peakHP)
 const hp=String(Math.max(0,Math.ceil(a.hp))),count=String(troops(a))
 write('armyCount',count)
 write('armyHP',hp)
 write('health',hp+' HP')
 $('hpFill').style.transform='scaleX('+ratio.toFixed(3)+')'
 const status=ratio<=.25?'low':ratio<=.5?'mid':'high'
 if(badge.dataset.health!==status)badge.dataset.health=status
 place(badge,x,flies(a.mount)?1.75:1.15,0)
 const inset=36+5*(hp.length+count.length)
 badge.style.left='clamp('+inset+'px,'+badge.style.left+',calc(100% - '+inset+'px))'
}
function battle(dt){
 const a=r,boss=a.d>=a.end,enemy=a.event?1:regionFor(a.stage).enemy
 // Dense ranks feed the active fighters. The distant ranks share a cheaper mesh.
 if(a.finalTime<5.9){
  const front=frontLine(a)
  const tail=-47+a.finalTime*7.02
  const leader=a.mini||(boss?{x:0,z:a.z}:null)
  const hits=a.blasts.filter(b=>b.life>0&&b.z<front+2)
  reserves(front,tail,a.d+a.finalTime*5,time,leader,boss,hits,unit,enemy)
 }
 for(let f of a.foes){
  unit(f.x,f.z,.43,0,f.summoned?3:enemy)
  if(f.summoned)glow(f.x,.51,f.z,.92,acid)
 }
 for(let g of a.gates){
  if(g.used||g.at-a.d>=37)continue
  const type=g.item?3:g.gun>=3?g.gun+1:g.gun?2:g.x<0?0:1
  let value,caption=''
  if(g.gun){
   const offer=weaponOffer(a,g.gun)
   value='+'+rounded(offer.gain)
   const label=shortGun[g.gun]||a.labels[g.gun].replace('Tempest cannon','Tempest').replace('Barbed harpoon','Barbed')
   caption=label.toUpperCase()+' ×'+rounded(offer.tier)
  }else if(g.item){
   value=petLabels[g.item]||vehicleLabels[g.item]||({stealth:'STEALTH',rockets:'ROCKETS',bike:a.gear.bike?'RESCUE':'BIKE',dozer:'DOZER'}[g.item]||roster[g.item][0].toUpperCase())
   const health=hpBonus(a,g.item)
   caption=health?'+'+rounded(health)+' HP':petIds.includes(g.item)?'PET':'×'+rounded(vehiclePower(a,g.item))
   if(health&&roster[g.item][2])caption+=' ×'+rounded(vehiclePower(a,g.item))
  }else if(g.x<0){
   value='+'+(Math.floor(a.count+g.add*a.recruitScale+1e-8)-troops(a))
  }else value='+'+rounded(goldGain(a,g))
  if(g.lock>0){
   caption='LOCK • '+(g.gun?(shortGun[g.gun]||a.labels[g.gun]).toUpperCase():value)
   value=String(Math.ceil(g.lock))
  }
  gate(g.x,a.d-g.at,value,type,caption)
 }
 let n=a.hp<=0?0:visible(troops(a)),cols=Math.max(1,Math.ceil(Math.sqrt(n))),scale=Math.min(.67,(2.45+.67*Math.max(0,Math.log10(a.count/10)))/cols)
 let x=clamp(a.x,-5.22+cols*scale*.52,5.22-cols*scale*.52)
 for(let i=0;i<n;i++){
  let row=Math.floor(i/cols),width=Math.min(cols,n-row*cols)
  const id=a.mount==='soldier'&&a.guard?'armour':a.mount
  const size=id==='soldier'||id==='armour'?1:id==='bike'?.67:id==='jet'||id==='heli'||id==='stealth'?.455:.54
  const y=flies(id)?.68+.06*Math.sin(time*4+i):0
  unit(x+(i%cols-(width-1)/2)*scale*1.02,row*scale*(size<1?1.28:1.06),scale*size,Math.PI,id==='bike'&&a.gear.bike?3:a.guard?(a.gear.guard>45?4:2):0,a.gun,id,false,y)
 }
 drawPets(a,x)
 if(a.gravity>0)gravityWell(time)
 write('kit',[a.guard?(a.gear.guard>45?'Storm Guard':'Guard'):'',a.mount==='soldier'?'':a.mount==='bike'&&a.gear.bike?'Rescue bike':roster[a.mount][0],a.pets.length>1?a.pets.length+' pets':a.pets.length?roster[a.pets[0]][0]:''].filter(Boolean).join('  •  '))
 squadBadge(a,x)
 $('king').hidden=!boss||a.boss<=0
 if(a.mini){
  const m=a.mini
  unit(m.x,m.z,1.83,0,1,0,m.id)
  const ram=m.id==='ram'
  if(m.attack<1.55){
   const t=1-m.attack/1.55
   for(const {x:lane,width} of miniZones(m)){
    for(let j=0;j<10;j++)fx(lane,.044,3-j*.44,width,.03,.139,0,j/10>t?red:amber)
    const px=m.x+(lane-m.x)*t,pz=m.z*(1-t),py=ram?.45:1.8*(1-t)+Math.sin(t*Math.PI)*3
    if(m.id==='eel'){
     bolt(m.x,m.z,lane,0,.82,12,t*18,red)
     glow(lane,.44,0,1+t*2,red)
     continue
    }
    if(m.id==='crab'){
     for(const side of [-1,1]){
      const tip=lane+side*(1.5-t*1.4)
      fx(tip,.23,.1,.24,.44,2.6,side*.24,fire)
      glow(tip,.38,0,1.1,red)
     }
     continue
    }
    glow(px,py,pz,1.42,red)
    fx(px,py,pz,ram?1.68:.32,.31,ram?.35:.32,0,ram?fire:amber)
   }
  }
  $('king').hidden=false
  place($('king'),m.x,4.12,m.z)
  write('king',roster[m.id][0]+' '+Math.ceil(m.hp))
 }
 if(boss&&a.boss>0){
  const id=a.bossId
  if(id==='king'){
   glow(0,1.86,a.z+1.61,1.39+Math.sin(time*7)*.33,fire)
   for(const side of [-1,1])glow(side*1.42,1.66,a.z+2.12,a.strike>0?1.96:.84,red)
  }else bossEffects(a)
  if(a.phaseFlash>0){
   wave(0,a.z,9*(1-a.phaseFlash/.85),violet)
   glow(0,2.14,a.z,4*a.phaseFlash,violet)
  }
  if(a.strike>0){
   const t=clamp(1-a.strike/a.strikeDuration,0,1)
   for(const zone of bossZones(a))drawStrike(id,a.z,zone.x,zone.width,t)
  }
  unit(0,a.z,(id==='stormdragon'?2.22:2.58)+(a.hit>0?.07:0),Math.sin(time*3)*.09,a.regent?.colour??1,0,id)
  place($('king'),0,5.95,a.z)
  write('king',(a.phase===2?'♛ II  ':'♛ ')+Math.ceil(a.boss)+(a.armour>0?'  •  ◆ '+Math.ceil(100*a.armour/a.maxArmour)+'%':''))
 }
 for(let p of a.particles){
  p.life-=dt;p.x+=p.dx*dt;p.y+=p.dy*dt;p.z+=p.dz*dt;p.dy-=12*dt
  fx(p.x,p.y,p.z,.102,.093,.12,p.life*10,p.color)
 }
 // Reuse a fixed pool for blast rings, sparks and light. Scale with weapon tier.
 for(let b of a.blasts){
  if(b.life<=0)continue
  b.life-=dt
  const u=Math.max(0,b.life/b.duration),d=b.size
  wave(b.x,b.z,d*Math.sqrt(1-u),b.color)
  glow(b.x,.87,b.z,d*u,b.color)
  if(u>.48)glow(b.x,.74,b.z,d*u*.47,white)
  for(let j=0;j<10;j++){
   let angle=j*2.4,x=Math.sin(angle)*d*.39,z=Math.cos(angle)*d*.39
   fx(b.x+x*(1-u),.3+Math.sin(u*Math.PI)*(.2+j%4*.15)*d,b.z+z*(1-u),.072*u,.093,d*u*.24,angle,j%2?b.color:flash)
  }
 }
 for(let s of a.shots){
  s.life-=dt
  if(s.pet){petShot(s);continue}
  if(s.dragon){
   const q=1-Math.max(0,s.life)/.32
   for(let j=0;j<8;j++){
    const t=Math.max(0,q-j*.027)
    glow(s.x+(s.tx-s.x)*t,s.y+.55-t+Math.sin(t*Math.PI),s.z+(s.tz-s.z)*t,1.37-j*.14,a.aurora?(j?violet:aqua):j?fire:flash)
   }
   if(s.life<=0)blast(s.tx,s.tz,4.7,a.aurora?violet:fire)
   continue
  }
  let q=1-Math.max(0,s.life)/.16,dx=s.tx-s.x,dz=s.tz
  const angle=Math.atan2(dx,dz),big=s.gun===2,mid=s.gun===1
  const c=big?(a.gear.cannon>2.5?violet:fire):mid?blue:amber,w=big?.14:mid?.084:.054
  let x=s.x+dx*q,y=.54+(boss?1.3*q:0),z=dz*q
  if(s.gun>=5){
   advancedShot(s,x,y,z,q,angle,time,blast)
   continue
  }
  if(s.gun>=3){
   specialShot(s,x,y,z,q,angle)
   continue
  }
  fx(x,y,z,w,w,big?2.15:1.18,angle,white)
  glow(x,y,z,big?1.33:mid?.84:.46,c)
  if(q<.45)glow(s.x,.52,-.48,big?1.84:mid?1.12:.76,c)
  if(big||mid){
   if(s.primary){
    for(let j=1;j<10;j++){
     let t=q-j*.031
     if(t<0)break
     glow(s.x+dx*t,.54+(boss?1.3*t:0),dz*t,(big?1.6:.76)*(1-j*.09),c)
    }
   }
   for(let i of [-1,1]){
    const k=i*(big?.196:.104)
    fx(x+k*Math.cos(angle),y,z-k*Math.sin(angle),w*.6,w*.6,big?1.49:.86,angle,c)
   }
  }
  if(s.primary&&s.life<=0){
   blast(s.tx,s.tz,big?4.36:mid?2.45:1.31,c)
   if(big&&a.shotNo%3===0)sound(4,.23,1.33)
  }
 }
 a.particles=a.particles.filter(p=>p.life>0);a.shots=a.shots.filter(s=>s.life>0)
 if(a.challenge){
  const hud=challengeHud(a)
  write('level',hud.label)
  progress.value=hud.progress
 }else progress.value=a.d/a.end
 write('size','Squad '+troops(a))
 write('power',(shortGun[a.gun]||a.labels[a.gun])+' '+ +power(a).toFixed(1))
 write('hint',a.mini?.attack<1.55?(a.mini.id==='crab'?'MOVE TO THE CENTRE':a.mini.id==='eel'?'MOVE TO EITHER EDGE':'DODGE THE RED ZONE'):a.elapsed<a.until?a.notice:boss?(a.finalTime<5.9?'CLEAR THE GUARD':(a.regent?.name||roster[a.bossId][0]).toUpperCase()):'')
}
let sampleStart=0, frames=0, fps=0
function frame(now){
 if(mode==='lab'){
  frames++
  if(now-sampleStart>=750){
   fps=Math.round(frames*1000/(now-sampleStart))
   sampleStart=now;frames=0
  }
 }else{sampleStart=now;frames=0;fps=0}
 let dt=Math.min(.06,(now-last)/1000);last=now
 requestAnimationFrame(frame)
 if(lost||document.hidden||paused||mode==='result'||mode==='empire')return
 // A static background is enough behind a modal menu.
 if(mode==='home'&&($('events').open||$('gear').open||$('empireLock').open))return
 time+=dt
 if(mode==='run'){
  if(r.ending){r.ending-=dt;if(r.ending<=0){finish(r.boss<=0);return}}
  else if(r.challenge)updateChallenge(r,dt,effects)
  else update(r,dt,effects)
 }
 render(dt)
}
function render(dt){
 begin(mode==='result'?'run':mode,time,r?.d||0,zoom,qty,(mode==='run'||mode==='result')&&!!r?.event,r?.stage||1)
 if(mode==='run'||mode==='result')battle(dt)
 if(mode==='home'){
  homePets()
  unit(0,0,petIds.some(id=>save.mods[id])?.9:1,-.44+Math.sin(time*.65)*.11,0,0,false,false,.05+Math.sin(time*3)*.012)
 }else if(mode==='lab'){
  let cols=Math.ceil(Math.sqrt(qty)),id=$('model').value,tris=0,hero=0
  const scale=['soldier','armour'].includes(id)?1:id==='dragon'?.57:id==='stormdragon'?.63:['angel','phoenix','leech'].includes(id)?.65:.8
  const spacing=qty===1?1:Math.min(1,1.32/(scale*(petIds.includes(id)?3.2:2.65)))
  const flying=flies(id)
  const skin=id==='king'&&regent(save.stage)?regent(save.stage).colour:id==='dragon'&&save.challenges.aurora?3:tint
  const gun=$('gun').selectedIndex
  const y=flying?.39+Math.sin(time*3)*.051:.055
  for(let i=0;i<qty;i++){
   const row=Math.floor(i/cols),len=Math.min(cols,qty-row*cols)
   const count=unit((i%cols-(len-1)/2)*1.36,((cols-1)/2-row)*1.32,scale*spacing,rotation,skin,gun,id,i>=100,y)
   if(qty===1&&petIds.includes(id))evolution(save.training[id],0,.055+(flying?.335:0),0,scale)
   if(!i)hero=count
   tris+=count
  }
  write('metrics',hero+' tris / model · '+tris.toLocaleString()+' total'+(qty>100?' (LOD)':'')+(fps?' · '+fps+' fps':''))
 }
 draw()
}
addEventListener('resize',()=>{
 if(paused||mode==='result')render(0)
})


// Bolt segments reuse the scene's instanced boxes. Only the central tracer branches.
const violet=new Color('#a974ff'),aqua=new Color('#36ffd6')
function bolt(x,z,tx,tz,y,steps,seed,c){
 let px=x,pz=z
 for(let i=1;i<=steps;i++){
  const t=i/steps
  const u=i===steps?0:Math.sin(seed+i*8.71)*.29
  const nx=x+(tx-x)*t+u,nz=z+(tz-z)*t
  const length=Math.hypot(nx-px,nz-pz)+.045,angle=Math.atan2(nx-px,nz-pz)
  fx((nx+px)/2,y,(nz+pz)/2,.15,.1,length,angle,c)
  fx((nx+px)/2,y+.06,(nz+pz)/2,.052,.035,length,angle,white)
  px=nx;pz=nz
 }
}
function specialShot(s,x,y,z,t,angle){
 if(s.gun===4){
  if(s.primary){
   const seed=Math.floor(t*6)*3
   bolt(s.x,0,s.tx,s.tz,.63,11,seed,violet)
   let px=s.tx,pz=s.tz
   if(s.chain)for(const f of s.chain){
    bolt(px,pz,f.x,f.z,.63,5,seed+1,blue)
    glow(f.x,.7,f.z,1.23,violet)
    px=f.x;pz=f.z
   }
   glow(s.tx,.65,s.tz,2.4,blue)
  }else fx(x,y,z,.092,.09,1.36,angle,violet)
  glow(x,y,z,.93,blue)
 }else{
  const w=s.primary?.145:.068
  fx(x,y,z,w,w,2.04,angle,white)
  const dx=Math.sin(angle),dz=Math.cos(angle)
  for(const side of [-1,1]){
   fx(x+.53*dx+.13*side*dz,y,z+.53*dz-.13*side*dx,w,w,.75,angle-side*.48,aqua)
  }
  glow(x,y,z,s.primary?1.7:.84,aqua)
  if(s.primary)for(let i=1;i<7;i++)glow(x-dx*i*.38,y,z-dz*i*.38,1.1-i*.12,blue)
 }
 if(s.primary&&s.life<=0)blast(s.tx,s.tz,s.gun===4?4.1:3.6,s.gun===4?violet:aqua)
}

const ice=new Color('#99efff'),acid=new Color('#99ff25'),ruby=new Color('#ff2767')
const petColour={angel:ice,phoenix:fire,leech:ruby,turtle:aqua,viper:acid,wisp:violet,rockets:amber}
function evolution(level,x,y,z,size){
 if(!(level>=3))return
 const c=level>=10?amber:level>=6?violet:blue
 const height=y+size*1.49
 crest(level,x,height,z,size)
 glow(x,height+.12*size,z,1.15*size,c)
}
function homePets(){
 const owned=petIds.filter(id=>save.mods[id])
 for(const [i,id] of owned.entries()){
  const ground=groundPet(id),t=time*.83+i*2.4
  const size=owned.length>3?.195:.26
  const x=ground?.6*Math.sin(t):.72*Math.cos(t)
  const z=ground?.64+.09*Math.cos(t):.36+.45*Math.sin(t)
  const y=ground?.055:.76+.18*Math.sin(t*2)
  unit(x,z,size,ground?1.38*Math.cos(t):-.35+.36*Math.cos(t),id==='wisp'||id==='dragon'&&save.challenges.aurora?3:2,0,id,false,y)
  evolution(save.training[id],x,y,z,size)
  if(save.mods[id]==='on')wave(x,z,size*3,aqua)
 }
}
function drawPets(a,x){
 for(const id of a.pets){
  const p=petPosition(a,id),size=a.pets.length>3?.46:.58
  const ground=groundPet(id)
  evolution(a.training[id],p.x,p.y,p.z,ground?size*.85:size)
  unit(p.x,p.z,ground?size*.85:size,Math.PI+.14*Math.sin(time*4+p.x),id==='dragon'?(a.aurora?3:4):2,0,id,false,p.y+(ground?.02*Math.abs(Math.sin(time*9)):0))
 }
 if(a.stomp>0){
  const t=1-a.stomp/.55
  wave(x,0,10*t,amber)
  for(let j=0;j<14;j++){
   const theta=j*.449
   fx(x+Math.cos(theta)*t*4,.1+.4*Math.sin(t*Math.PI),Math.sin(theta)*t*4,.14,.19,.25,theta,fire)
  }
 }
 if(a.shield>0){
  const radius=1.36+.08*Math.cos(time*5)
  wave(x,.65,radius*2,aqua)
  for(let j=0;j<8;j++){
   const t=time*2+j*.7854
   glow(x+radius*Math.sin(t),.65+.22*Math.sin(t*2),.65+radius*Math.cos(t),.8,aqua)
  }
 }
 if(a.freeze>0||a.burn>0){
  for(let i=0;i<36;i++){
   const px=(i%6-2.5)*1.46+.49*Math.sin(7*i),pz=-.93-1.48*Math.floor(i/6)+.59*Math.cos(5*i)
   if(a.freeze>0){
    fx(px,.07,pz,.86,.045,.1,.64*i,ice)
    if(i%3===0)glow(px,.35,pz,1.7,ice)
   }
   if(a.burn>0){
    const h=.23+.48*Math.abs(Math.sin(time*9+1.6*i))
    fx(px,h*.5,pz,.115,h,.13,i,fire)
    fx(px+.08,h*.34,pz,.094,h*.64,.15,i,amber)
    glow(px,h*.32,pz,1.12,fire)
   }
  }
 }
 if(a.poison>0){
  const target=a.mini||a.foes[0]
  const px=target?.x??0,pz=target?.z??(a.finalTime?a.z:-9)
  for(let i=0;i<9;i++){
   const t=time*2+i*2.4
   glow(px+Math.sin(t)*1.18,.45+(i%3)*.29,pz+Math.cos(t),1.31,acid)
  }
 }
}
function petShot(s){
 const t=clamp(1-s.life/.32,0,1),id=s.pet,col=petColour[id]
 const x=s.x+(s.tx-s.x)*t,z=s.z+(s.tz-s.z)*t,y=s.y*(1-t)+.5*t
 if(id==='wisp')bolt(s.x,s.z,s.tx,s.tz,.78,9,Math.floor(t*6)*7,violet)
 else if(id==='turtle'||id==='angel'){
  wave(s.x,s.z,1+t*5,col)
  glow(s.x,s.y+.5,s.z,2.6*(1-t),col)
 }else if(id==='rockets'){
  for(const side of [-1,0,1]){
   const arc=Math.sin(t*Math.PI),px=x+side*arc*1.65,py=y+arc*2.35
   fx(px,py,z,.133,.14,.86,Math.atan2(s.tx-s.x,s.tz-s.z),white)
   glow(px,py,z+.5,1.53,fire)
  }
 }else{
  for(let i=0;i<6;i++){
   const q=Math.max(0,(id==='leech'?1-t:t)-.036*i)
   glow(s.x+(s.tx-s.x)*q,s.y*(1-q)+.48*q+Math.sin(q*Math.PI)*1.35,s.z+(s.tz-s.z)*q,1.46-i*.16,col)
  }
 }
 if(s.life<=0&&id!=='turtle'&&id!=='angel'){
  if(id==='leech')wave(s.x,s.z,2.4,aqua)
  else blast(s.tx,s.tz,id==='rockets'?5:2.6,col)
 }
}

change('home');requestAnimationFrame(frame)

// The hazard overlay and damage calculation share the same lane and countdown.
function bossEffects(a){
 const id=a.bossId,z=a.z
 if(id==='necromancer'){
  if(a.summonFlash>0){
   const t=1-a.summonFlash/.7
   wave(0,z+1,1+9*t,acid)
   for(const f of a.foes)if(f.summoned){
    wave(f.x,f.z,1.7*(1-t),violet)
    glow(f.x,t+.35,f.z,2*(1-t),acid)
   }
  }
  glow(0,2.2,z+1,1.6+.6*Math.sin(time*8),acid)
 }
 if(id==='colossus'&&a.armour>0){
  const plates=Math.ceil(a.armour/a.maxArmour*6)
  for(let i=0;i<plates;i++){
   const theta=(i%2?-1:1)*(.18+.38*Math.floor(i/2))
   const x=Math.sin(theta)*2.65,pz=z+Math.cos(theta)*2.65
   fx(x,1.55,pz,.9,2.35,.2,theta,violet)
   fx(x,1.55,pz+.07,.78,2.21,.22,theta,blue)
   fx(x,1.55,pz+.11,.64,2.05,.24,theta,ice)
  }
 }
}
function drawStrike(id,z,x,w,t){
 for(const side of [-1,1])fx(x+side*w*.5,.06,1,.094,.05,5,0,red)
 for(let i=0;i<12;i++)fx(x,.05,3.35-i*.42,w,.04,.14,0,i/12<t?amber:red)
 if(id==='king'){
  for(const side of [-1,1]){
   const q=t*t,px=side*1.42*(1-q)+x*q,pz=(z+2.12)*(1-q)
   const py=1.66*(1-q)+Math.sin(t*Math.PI)*2.4
   glow(px,py,pz,1.85,red)
   fx(px,py,pz,.26,.26,.39,t*10,amber)
  }
 }else if(id==='kraken'){
  const side=Math.sign(x)||1
  for(let i=0;i<18;i++){
   const q=i/17,px=x+side*(6-Math.abs(x))*(1-q)
   const y=.28+Math.sin(q*2.45)*4*(1-t**4),size=.95-q*.48
   fx(px,y,.8,size,size,size,side*q,violet)
   fx(px,y+.06,.8+size*.5,.17,.17,.09,0,aqua)
  }
  glow(x,.35,1,t*3,red)
 }else if(id==='stormdragon'){
  bolt(0,z+.8,x,0,.85,14,Math.floor(time*16),violet)
  fx(x,4,0,.09+t*.24,8,.14,0,ice)
  glow(x,.8,0,t*3,blue)
 }else{
  const c=id==='colossus'?amber:acid
  const y=.4+(1-t*t)*6
  fx(x,y,0,.8,.8,.8,time*6,c)
  glow(x,y,0,2.6,c)
  wave(x,0,w*(1-t),red)
 }
}
