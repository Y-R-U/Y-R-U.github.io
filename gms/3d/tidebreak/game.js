import {empire} from './empire.js'
import {emptyIsland} from './economy.js'
import {course,roster,multiplier} from './arsenal.js'
import {enable,sound} from "./sound.js?v=2"
import {wave,glow,begin,draw,unit,gate,fx,place,renderer} from './scene.js?v=2'
import {colours,weapons} from './models.js?v=2'
import {Color} from '../../lib/three/0.160.0/three.module.js'
const $=id=>document.getElementById(id),coin='<i class="coin"></i>',key='tidebreak.v1'
const fresh=()=>({island:emptyIsland(),coins:0,stage:1,levels:[0,0,0]})
const save=fresh()
try{Object.assign(save,JSON.parse(localStorage.getItem(key)))}catch{}
save.runs??=save.stage-1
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
 if(next==='home')base()
}
const stats=()=>[1+save.levels[0],100+25*save.levels[1],1+save.levels[2]*.5]
function base(){
 $('wallet').innerHTML=coin+save.coins
 $('play').textContent=save.runs<3?'Practice '+(save.runs+1)+'/3  ›  Deploy':'Deploy  ›  Stage '+save.stage
 $('upgrades').replaceChildren()
 stats().forEach((v,i)=>{
  const b=document.createElement('button'),cost=40+save.levels[i]*30
  b.innerHTML='<svg viewBox="0 0 24 24"><path d="'+icons[i]+'"/></svg>'+['SQUAD','BASE HP','POWER'][i]+'<em>'+v+'</em><b>'+coin+cost+'</b>'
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
 Object.assign(save,fresh(),{runs:0});persist()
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
empire(save,persist,change)
$('viewer').onclick=()=>{prior=mode;menu(false);change('lab')}
$('back').onclick=()=>{change(prior);render(0);menu(true)}
for(let n of [1,5,10,50,100,500,1000,2000])$('qty').add(new Option(n+' ×',n))
$('qty').onchange=()=>{qty=+$('qty').value;zoom=1}
for(const [id,[title]] of Object.entries(roster))$('model').add(new Option(title,id))
$('model').onchange=()=>{
 const id=$('model').value,boss=!['soldier','armour'].includes(id)
 $('details').textContent=roster[id][1]
 zoom=1
 $('gun').disabled=boss;$('gun').hidden=boss
 for(let o of $('qty').options)o.disabled=id!=='soldier'&&+o.value>100
 if(id!=='soldier'&&qty>100){$('qty').value=100;$('qty').onchange()}
}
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
document.onvisibilitychange=()=>{if(document.hidden&&mode==='run')menu(true)}
const flash=new Color('#fffca1'),blue=new Color('#43e9ff'),red=new Color('#ff3547'),amber=new Color('#ffb216')

const white=new Color('#ffffff'),fire=new Color('#ff640d')
function blast(x,z,size,color){
 const b=r.blasts[r.cursor++%r.blasts.length]
 Object.assign(b,{x,z,size,color,duration:.19+size*.04})
 b.life=b.duration
}
function start(){
 enable()
 const [count,hp,power]=stats()
 const route=course(save.runs,save.stage)
 r={...route,mount:'soldier',guard:false,dragon:false,extra:0,breath:0,finalTime:0,mini:null,
 blasts:Array.from({length:12},()=>({life:0})),cursor:0,shotNo:0,count,hp,power,x:-4,target:-4,d:0,gun:0,fire:0,foes:[],particles:[],shots:[],spawn:0,elapsed:0,
 strike:0,aim:0,wait:1,boss:Math.round((route.long?24500:3500)*(1+.22*(save.stage-1))**1.45),z:-24,notice:'‹  DRAG TO STEER  ›',until:3,hit:0}
 checkpoints.forEach((el,i)=>{
  el.hidden=!route.long
  el.classList.remove('cleared')
  if(route.long)el.style.left=route.minis[i].at/route.end*100+'%'
 })
 $('level').textContent='STAGE '+save.stage
 change('run')
}
$('play').onclick=start
function finish(won){
 sound(won?3:4,.89,.89)
 const reward=(won?(r.long?540:300)+save.stage*45:r.long?160:100)+r.extra
 $('report').textContent='STAGE '+save.stage+'  /  '+(r.mini?roster[r.mini.id][0].toUpperCase():r.d<r.end?'CAUSEWAY':'TIDE KING')
 document.querySelector('h2').textContent=won?'Victory':'Overrun'
 $('prize').innerHTML=coin+'+'+reward+' coins'
 $('breakdown').textContent=[r.extra?'Includes '+r.extra+' bonus coins':'',save.runs===2?'Practice complete • Long course unlocked':''].filter(Boolean).join(' · ')
 save.coins+=reward;save.runs++;if(won)save.stage++
 persist();change('result')
}
$('return').onclick=()=>change('home')
function burst(x,z,color,n=9){
 for(let i=0;i<n&&r.particles.length<220;i++)r.particles.push({x,z,y:.58,dx:Math.random()*5-2.5,dz:Math.random()*5-2.5,dy:Math.random()*4,life:.38,color})
}
function notify(s){r.notice=s;r.until=r.elapsed+1.1}
function equip(a,id){
 if(id==='armour'){a.guard=true;a.hp+=45}
 else if(id==='dragon'){
  if(a.dragon){a.hp+=30;notify('Emberwing • +30 HP');return}
  a.dragon=true
 }else{
  a.mount=id
  if(id==='jeep')a.hp+=30
  if(id==='tank')a.hp+=55
  if(id==='digger')a.extra+=25
 }
 notify(roster[id][0]+'  •  '+(id==='dragon'?'Fire support':id==='armour'?'+45 HP':'×'+roster[id][2]))
}
const power=a=>a.power*multiplier[a.gun]*(roster[a.mount][2]||1)
const hurt=(a,amount)=>{a.hp-=amount*(a.guard?.75:1)}
const frontLine=a=>-10.4+Math.min(4.7,a.finalTime*2)
function update(dt){
 const a=r
 a.elapsed+=dt;a.x+=(a.target-a.x)*(1-Math.exp(-(a.mount==='bike'?21:13)*dt));a.hit-=dt
 if(!a.mini||a.mini.z< -3.1)a.d=Math.min(a.end,a.d+3.3*dt)
 const boss=a.d>=a.end
 if(boss)a.finalTime+=dt
 if(a.minis.length&&a.d>=a.minis[0].at&&!a.mini){
  a.mini={...a.minis.shift(),z:-22,x:0,aim:a.x,attack:1.65}
  notify(roster[a.mini.id][0].toUpperCase())
 }
 const mini=a.mini
 if(mini){
  mini.attack-=dt
  const ram=mini.id==='ram'
  mini.z=Math.min(-3,mini.z+(ram&&mini.attack<.5?6.8:2.76)*dt)
  mini.x=Math.sin(a.elapsed*1.6)*1.04
  if(mini.attack<=0){
   for(const lane of ram?[mini.aim]:[mini.aim,-mini.aim]){
    if(Math.abs(a.x-lane)<1.26)hurt(a,ram?17:10)
    blast(lane,0,3.7,red);burst(lane,0,red,16)
   }
   sound(4,.43);mini.attack=ram?3.8:2.85
  }else if(mini.attack>1.55)mini.aim=a.x
  if(mini.z>=-3.1)hurt(a,19*dt)
 }
 let lock=null
 for(const g of a.gates){
  const z=a.d-g.at
  if(g.used)continue
  const aligned=Math.abs(a.x-g.x)<1.55
  if(z>=-.3){
   g.used=true
   if(!aligned)continue
   if(g.lock>0){notify('LOCKED');continue}
   if(g.gun){a.gun=g.gun;notify(weapons[g.gun]+' ×'+multiplier[g.gun])}
   else if(g.item)equip(a,g.item)
   else if(g.x<0)a.count+=g.add
   else a.power+=g.add
   sound(5,.61,g.gun?1:1.72);blast(g.x,0,g.gun?6:2.8,g.x<0?blue:amber)
   burst(g.x,0,g.x<0?blue:amber,24)
  }else if(aligned&&g.lock>0&&z>-7.5&&!lock)lock=g
 }
 // Soldiers move faster than the King. His reinforcement column has a finite tail.
 if(a.finalTime<5.6){
  a.spawn-=dt
  if(a.spawn<=0){
   a.spawn+=boss?.31:.39
   const n=Math.min(9,2+Math.floor(a.d/13))
   for(let i=0;i<n;i++)a.foes.push({x:(i-(n-1)/2)*.59,z:frontLine(a)-Math.random()*.4})
  }
 }
 for(let f of a.foes){
  f.z+=4*dt;f.x+=(a.x-f.x)*dt*.64
  if(f.z>=-.35){
   if(a.mount!=='dozer'&&a.mount!=='jet')hurt(a,4)
   f.dead=true;burst(f.x,f.z,red)
  }
 }
 if(boss){
  a.z=Math.min(-2.6,a.z+1.72*dt)
  if(a.z>=-2.61)hurt(a,32*dt)
  if(a.strike>0){
   a.strike-=dt
   if(a.strike<=0){
    if(Math.abs(a.x-a.aim)<1.6){hurt(a,24);notify(a.guard?'−18 HP':'−24 HP')}
    else notify('DODGED')
    sound(3,.8);blast(a.aim,0,5.38,red);burst(a.aim,0,red,42);a.wait=1.85
   }
  }else if((a.wait-=dt)<=0){
   a.aim=a.x;a.strike=1.22;notify('MOVE OUT OF RED')
  }
 }
 a.fire-=dt;a.breath-=dt
 if(a.fire<=0){
  a.fire+=.17
  a.shotNo++
  sound(a.gun,.39,a.gun===2?1.32:1.06)
  if(a.gun===2&&a.shotNo%5===0)sound(3,.39,1.68)
  const volley=a.count*power(a)*.68,dragon=a.dragon&&a.breath<=0
  let damage=volley*(dragon?2.8:1),target
  if(lock){
   lock.lock=Math.max(0,lock.lock-damage);target={x:lock.x,z:a.d-lock.at}
   burst(target.x,target.z,amber);sound(6,.32)
  }else{
   for(let f of a.foes){
    if(f.dead)continue
    target=f;f.hp=(f.hp??(1+.15*(save.stage-1)))-damage
    if(f.hp>0){damage=0;break}
    damage=-f.hp;f.dead=true;burst(f.x,f.z,red,5)
    if(damage<.01)break
   }
   if(damage>0&&mini&&mini.z>=-18){
    target=mini;mini.hp-=Math.min(damage,mini.maxHit)
    burst(mini.x,mini.z,amber)
    if(mini.hp<=0){
     checkpoints[mini.id==='ram'?0:1].classList.add('cleared')
     a.mini=null;a.extra+=25;sound(4,.62)
     notify(roster[mini.id][0]+'  •  +25 coins');blast(mini.x,mini.z,5,fire)
    }
   }else if(damage>0&&boss&&a.finalTime>=5.9){
    a.boss=Math.max(0,a.boss-damage);a.hit=.075;target={x:0,z:a.z+1}
    burst(0,a.z+1,amber)
   }
  }
  target??={x:a.x*.4+Math.sin(a.shotNo)*.55,z:frontLine(a)}
  if(dragon){
   a.breath=.99
   a.shots.push({primary:true,dragon:true,x:dragonX(a),tx:target.x,tz:target.z,life:.32})
  }
  const tracers=Math.min(7,a.count)
  for(let i=0;i<tracers;i++){
   const spread=(i-(tracers-1)/2)
   const x=a.x+spread*Math.min(.53,2.19/tracers)
   a.shots.push({primary:i===Math.floor(tracers/2),x,tx:target.x+spread*(lock?.08:.26),tz:target.z,life:.16})
   burst(x,-.39,flash,2)
  }
 }
 a.foes=a.foes.filter(f=>!f.dead)
 if(a.hp<=0||a.boss<=0){
  a.ending=.76
  const x=a.hp<=0?a.x:0,z=a.hp<=0?0:a.z
  sound(3,.78);burst(x,z,amber,110)
  for(let i=0;i<6;i++)blast(x+Math.sin(i)*1.3,z+Math.cos(i),3+i,i%2?fire:amber)
 }
}
function dragonX(a){return a.x*.62+1.18*Math.sin(a.elapsed*2)}
export function visible(n){return n<=10?n:Math.min(240,10+Math.round(35*Math.log10(n/10)))}
function battle(dt){
 const a=r,boss=a.d>=a.end
 // Dense ranks feed the active fighters. The distant ranks share a cheaper mesh.
 if(a.finalTime<5.9){
  const front=frontLine(a)
  const tail=-47+a.finalTime*7.02
  const leader=a.mini||(boss?{x:0,z:a.z}:null)
  const hits=a.blasts.filter(b=>b.life>0&&b.z<front+2)
  for(let j=0;j<1450;j++){
   let z=front-Math.floor(j/14)*.365+((a.d+a.finalTime*5)%.365)
   if(z<tail)break
   let x=(j%14-6.5)*.356+Math.sin(j*4+time)*.04
   if(leader){
    const gap=Math.max(0,1-Math.abs(z-leader.z)*.23)*(boss?2.08:1.45)
    x+=Math.sign(x-leader.x)*gap*Math.max(0,1-Math.abs(x-leader.x)/3.2)
   }
   let throwHeight=0
   if(j<126)for(const b of hits){
    const d=(x-b.x)**2+(z-b.z)**2
    const u=1-b.life/b.duration
    if(d<b.size*b.size*.23*u)throwHeight=Math.max(throwHeight,Math.sin(u*Math.PI)*b.size*.31)
   }
   unit(x,z-throwHeight*.77,.326,throwHeight*4,1,0,false,j>=42,throwHeight)
  }
 }
 for(let f of a.foes)unit(f.x,f.z,.43,0,1)
 for(let g of a.gates){
  if(g.used||g.at-a.d>=37)continue
  const name=g.item?({dragon:'DRAGON',bike:'BIKE',dozer:'DOZER'}[g.item]||roster[g.item][0].toUpperCase()):''
  const value=g.lock>0?String(Math.ceil(g.lock)):g.item?name:g.gun?'×'+multiplier[g.gun]:'+'+g.add
  gate(g.x,a.d-g.at,value,g.item?3:g.gun?2:g.x<0?0:1,g.item?(g.lock>0?name:g.item==='dragon'?'HELPER':g.item==='armour'?'+45 HP':'×'+roster[g.item][2]):'')
 }
 let n=a.hp<=0?0:visible(a.count),cols=Math.max(1,Math.ceil(Math.sqrt(n))),scale=Math.min(.67,(2.45+.67*Math.max(0,Math.log10(a.count/10)))/cols)
 let x=clamp(a.x,-5.22+cols*scale*.52,5.22-cols*scale*.52)
 for(let i=0;i<n;i++){
  let row=Math.floor(i/cols),width=Math.min(cols,n-row*cols)
  const id=a.mount==='soldier'&&a.guard?'armour':a.mount
  const size=id==='soldier'||id==='armour'?1:id==='bike'?.67:id==='jet'?.455:.54
  const y=id==='jet'?.68+.06*Math.sin(time*4+i):0
  unit(x+(i%cols-(width-1)/2)*scale*1.02,row*scale*(size<1?1.28:1.06),scale*size,Math.PI,a.guard?2:0,a.gun,id,false,y)
 }
 if(a.dragon)unit(dragonX(a),-.76,.68,Math.PI,4,0,'dragon',false,1.31+.15*Math.sin(time*7))
 write('kit',[a.guard?'Guard':'',a.mount==='soldier'?'':roster[a.mount][0],a.dragon?'Emberwing':''].filter(Boolean).join('  •  '))
 $('army').hidden=n<10
 if(n>=10){place($('army'),x,scale*1.6,cols*scale*.54);write('army',String(a.count))}
 $('king').hidden=!boss||a.boss<=0
 if(a.mini){
  const m=a.mini
  unit(m.x,m.z,1.83,0,1,0,m.id)
  const ram=m.id==='ram'
  if(m.attack<1.55){
   const t=1-m.attack/1.55
   for(const lane of ram?[m.aim]:[m.aim,-m.aim]){
    for(let j=0;j<10;j++)fx(lane,.044,3-j*.44,2.52,.03,.139,0,j/10>t?red:amber)
    const px=m.x+(lane-m.x)*t,pz=m.z*(1-t),py=ram?.45:1.8*(1-t)+Math.sin(t*Math.PI)*3
    glow(px,py,pz,1.42,red)
    fx(px,py,pz,ram?1.68:.32,.31,ram?.35:.32,0,ram?fire:amber)
   }
  }
  $('king').hidden=false
  place($('king'),m.x,4.12,m.z)
  write('king',roster[m.id][0]+' '+Math.ceil(m.hp))
 }
 if(boss&&a.boss>0){
  glow(0,1.86,a.z+1.61,1.39+Math.sin(time*7)*.33,fire)
  for(let side of [-1,1])glow(side*1.42,1.66,a.z+2.12,a.strike>0?1.96:.84,red)
  if(a.strike>0){
   let progress=1-a.strike/1.22
   for(let side of [-1,1]){
    const t=progress*progress,px=side*1.42*(1-t)+a.aim*t,pz=(a.z+2.12)*(1-t)
    const py=1.66*(1-t)+Math.sin(progress*Math.PI)*2.4
    glow(px,py,pz,1.85,red)
    fx(px,py,pz,.26,.26,.39,progress*10,amber)
   }
   for(let i=-1;i<=1;i+=2)fx(a.aim+i*1.6,.035,1,.08,.05,5,0,red)
   for(let j=0;j<12;j++)fx(a.aim,.04,3.4-j*.41,3.2,.04,.11,0,j/10<a.strike?red:amber)
  }
  unit(0,a.z,2.58+(a.hit>0?.07:0),Math.sin(time*3)*.09,1,0,true)
  place($('king'),0,5.95,a.z);write('king','♛ '+Math.ceil(a.boss))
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
  if(s.dragon){
   const q=1-Math.max(0,s.life)/.32
   for(let j=0;j<8;j++){
    const t=Math.max(0,q-j*.027)
    glow(s.x+(s.tx-s.x)*t,1.94-t+Math.sin(t*Math.PI),-.76+(s.tz+.76)*t,1.37-j*.14,j?fire:flash)
   }
   if(s.life<=0)blast(s.tx,s.tz,4.7,fire)
   continue
  }
  let q=1-Math.max(0,s.life)/.16,dx=s.tx-s.x,dz=s.tz
  const angle=Math.atan2(dx,dz),big=a.gun===2,mid=a.gun===1
  const c=big?fire:mid?blue:amber,w=big?.14:mid?.084:.054
  let x=s.x+dx*q,y=.54+(boss?1.3*q:0),z=dz*q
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
 progress.value=a.d/a.end
 write('size','Squad '+a.count);write('health',Math.max(0,Math.ceil(a.hp))+' HP')
 write('power',weapons[a.gun]+' '+ +power(a).toFixed(1))
 write('hint',a.mini?.attack<1.35?'DODGE THE RED ZONE':a.elapsed<a.until?a.notice:boss?(a.finalTime<5.9?'CLEAR THE GUARD':'TIDE KING'):'')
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
 if(paused||mode==='result'||mode==='empire')return
 time+=dt
 if(mode==='run'){
  if(r.ending){r.ending-=dt;if(r.ending<=0){finish(r.boss<=0);return}}
  else update(dt)
 }
 render(dt)
}
function render(dt){
 begin(mode==='result'?'run':mode,time,r?.d||0,zoom,qty)
 if(mode==='run'||mode==='result')battle(dt)
 if(mode==='home'){
  unit(0,0,1,-.44+Math.sin(time*.65)*.11,0,0,false,false,.05+Math.sin(time*3)*.012)
 }else if(mode==='lab'){
  let cols=Math.ceil(Math.sqrt(qty)),id=$('model').value,tris=0,hero=0
  for(let i=0;i<qty;i++){
   let row=Math.floor(i/cols),len=Math.min(cols,qty-row*cols)
   const scale=['soldier','armour'].includes(id)?1:id==='dragon'?.57:.8
   const spacing=qty===1?1:Math.min(1,1.32/(scale*(id==='dragon'?3.2:2.65)))
   const flying=id==='dragon'||id==='jet'
   let count=unit((i%cols-(len-1)/2)*1.36,((cols-1)/2-row)*1.32,scale*spacing,rotation,tint,$('gun').selectedIndex,id,i>=100,flying?.39+Math.sin(time*3)*.051:.055)
   if(!i)hero=count
   tris+=count
  }
  $('metrics').textContent=hero+' tris / model · '+tris.toLocaleString()+' total'+(qty>100?' (LOD)':'')+(fps?' · '+fps+' fps':'')
 }
 draw()
}
addEventListener('resize',()=>{
 if(paused||mode==='result')render(0)
})
change('home');requestAnimationFrame(frame)
