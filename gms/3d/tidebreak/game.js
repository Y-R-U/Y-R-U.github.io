import {enable,sound} from "./sound.js"
import {wave,glow,begin,draw,unit,gate,fx,place,renderer} from './scene.js'
import {colours,weapons} from './models.js'
import {Color} from '../../lib/three/0.160.0/three.module.js'
const $=id=>document.getElementById(id),coin='<i class="coin"></i>',key='tidebreak.v1'
const save={coins:0,stage:1,levels:[0,0,0]}
try{Object.assign(save,JSON.parse(localStorage.getItem(key)))}catch{}
function persist(){try{localStorage.setItem(key,JSON.stringify(save))}catch{$('who').textContent='Device save unavailable'}}
const icons=['M9 11a3 3 0 1 1 6 0 3 3 0 0 1-6 0M6 21v-2q0-4 6-4t6 4v2M1 18v-3q0-4 6-3l2 2q-4 0-4 4M19 18q0-4-4-4l2-2q6-1 6 3v3M3 8a2.5 2.5 0 1 1 5 0 2.5 2.5 0 0 1-5 0M16 8a2.5 2.5 0 1 1 5 0 2.5 2.5 0 0 1-5 0','M12 22L3 13C-4 5 6-1 12 6C18-1 28 5 21 13Z','M13 1L3 14H10L8 23L21 9H14L17 1Z']
let mode='home',prior,paused=false,time=0,last=0,r,zoom=1,rotation=-.52,qty=1,tint=0
function change(next){
 mode=next
 for(let id of ['home','run','lab'])$(id).hidden=mode!==id
 $('shade').hidden=mode!=='home';$('cog').hidden=mode==='lab'||mode==='result'
 $('result').hidden=mode!=='result'
 if(next==='home')base()
}
const stats=()=>[1+save.levels[0],100+25*save.levels[1],1+save.levels[2]*.5]
function base(){
 $('wallet').innerHTML=coin+save.coins
 $('play').textContent='Deploy  ›  Stage '+save.stage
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
  syncLocalKeys({gameId:'tidebreak',keys:[key],describe:s=>['Stage '+(s[key]?.stage||1),(s[key]?.coins||0)+' coins']})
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
$('viewer').onclick=()=>{prior=mode;menu(false);change('lab')}
$('back').onclick=()=>{change(prior);render(0);menu(true)}
for(let n of [1,5,10,50,100,500,1000,2000])$('qty').add(new Option(n+' ×',n))
$('qty').onchange=()=>{qty=+$('qty').value;zoom=1}
$('model').onchange=()=>{
 const boss=$('model').selectedIndex===1
 $('gun').disabled=boss
 for(let o of $('qty').options)o.disabled=boss&&+o.value>100
 if(boss&&qty>100){$('qty').value=100;$('qty').onchange()}
}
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
 if(e.key==='Escape'&&mode==='lab')$('back').click()
 else if(e.key==='Escape'&&mode!=='result')menu(!paused)
 if(mode==='run'&&!paused&&['ArrowLeft','ArrowRight','a','d'].includes(e.key))r.target=['ArrowLeft','a'].includes(e.key)?-4:4
})
document.onvisibilitychange=()=>{if(document.hidden&&mode==='run')menu(true)}
const flash=new Color('#fffca1'),blue=new Color('#43e9ff'),red=new Color('#ff3547'),amber=new Color('#ffb216')
const end=92, multiplier=[1,1.6,2.5]
const white=new Color('#ffffff'),fire=new Color('#ff640d')
function blast(x,z,size,color){
 const b=r.blasts[r.cursor++%r.blasts.length]
 Object.assign(b,{x,z,size,color,duration:.19+size*.04})
 b.life=b.duration
}
function start(){
 enable()
 const [count,hp,power]=stats()
 r={blasts:Array.from({length:12},()=>({life:0})),cursor:0,shotNo:0,count,hp,power,x:-4,target:-4,d:0,gun:0,fire:0,foes:[],gates:[],particles:[],shots:[],spawn:0,elapsed:0,
 strike:0,aim:0,wait:1,boss:Math.round(3500*(1+.37*(save.stage-1))**1.6),z:-24,notice:'‹  DRAG TO STEER  ›',until:3,hit:0}
 for(let i=0;i<16;i++)for(let side of [-1,1]){
  const gun=side===1?(i===5?1:i===12?2:0):0
  r.gates.push({x:4*side,at:6+i*5.4,gun,lock:gun===1?12:gun===2?42:0,add:i===9||i===15?3:1})
 }
 $('level').textContent='STAGE '+save.stage
 change('run')
}
$('play').onclick=start
function finish(won){
 sound(won?3:4,.89,.89)
 const reward=won?100+save.stage*10:40
 $('report').textContent='STAGE '+save.stage+'  /  TIDE KING'
 document.querySelector('h2').textContent=won?'Victory':'Overrun'
 $('prize').innerHTML=coin+'+'+reward+' coins'
 save.coins+=reward;if(won)save.stage++
 persist();change('result')
}
$('return').onclick=()=>change('home')
function burst(x,z,color,n=9){
 for(let i=0;i<n&&r.particles.length<220;i++)r.particles.push({x,z,y:.58,dx:Math.random()*5-2.5,dz:Math.random()*5-2.5,dy:Math.random()*4,life:.38,color})
}
function notify(s){r.notice=s;r.until=r.elapsed+1.1}
function update(dt){
 const a=r
 a.elapsed+=dt;a.x+=(a.target-a.x)*(1-Math.exp(-13*dt));a.hit-=dt
 a.d=Math.min(end,a.d+3.3*dt)
 let boss=a.d>=end,lock=null
 for(let g of a.gates){
  let z=a.d-g.at
  if(g.used)continue
  const aligned=Math.abs(a.x-g.x)<1.55
  if(z>=-.3){
   g.used=true
   if(!aligned)continue
   if(g.lock>0){notify('LOCKED');continue}
   if(g.gun){a.gun=g.gun;notify(weapons[g.gun]+' ×'+multiplier[g.gun])}
   else if(g.x<0)a.count+=g.add
   else a.power+=g.add
   sound(5,.61,g.gun?1:1.72);blast(g.x,0,g.gun?6:2.8,g.x<0?blue:amber)
   burst(g.x,0,g.x<0?blue:amber,24)
  }else if(aligned&&g.lock>0&&z>-7.5)lock=g
 }
 if(!boss&&a.d<83){
  a.spawn-=dt
  if(a.spawn<=0){
   a.spawn+=.39
   const n=2+Math.floor(a.d/13)
   for(let i=0;i<n;i++)a.foes.push({x:(i-(n-1)/2)*.59,z:-10-Math.random()*.4})
  }
 }
 for(let f of a.foes){
  f.z+=4*dt;f.x+=(a.x-f.x)*dt*.64
  if(f.z>=-.35){a.hp-=4;f.dead=true;burst(f.x,f.z,red)}
 }
 if(boss){
  a.z=Math.min(-2.6,a.z+1.72*dt)
  if(a.z>=-2.61)a.hp-=32*dt
  if(a.strike>0){
   a.strike-=dt
   if(a.strike<=0){
    if(Math.abs(a.x-a.aim)<1.6){a.hp-=24;notify('−24 HP')}
    else notify('DODGED')
    sound(3,.8);blast(a.aim,0,5.38,red);burst(a.aim,0,red,42);a.wait=1.85
   }
  }else if((a.wait-=dt)<=0){
   a.aim=a.x;a.strike=1.22;notify('MOVE OUT OF RED')
  }
 }
 a.fire-=dt
 if(a.fire<=0){
  a.fire+=.17
  a.shotNo++
  sound(a.gun,.39,a.gun===2?1.32:1.06)
  if(a.gun===2&&a.shotNo%5===0)sound(3,.39,1.68)
  let damage=a.count*a.power*multiplier[a.gun]*.68
  let target
  if(lock){
   lock.lock=Math.max(0,lock.lock-damage);target={x:lock.x,z:a.d-lock.at}
   burst(target.x,target.z,amber);sound(6,.32)
  }else if(boss){
   a.boss=Math.max(0,a.boss-damage);a.hit=.075;target={x:0,z:a.z+1}
   burst(0,a.z+1,amber)
  }else{
   for(let f of a.foes){
    if(f.dead)continue
    target=f;f.hp=(f.hp??(1+.25*(save.stage-1)))-damage
    if(f.hp>0)break
    damage=-f.hp;f.dead=true;burst(f.x,f.z,red,5)
    if(damage<.01)break
   }
  }
  target??={x:a.x*.4+Math.sin(a.shotNo)*.55,z:-10.5-Math.max(0,a.d-82)*3}
  const tracers=Math.min(7,a.count)
  for(let i=0;i<tracers;i++){
   const spread=(i-(tracers-1)/2)
   const x=a.x+spread*Math.min(.53,2.19/tracers)
   a.shots.push({primary:i===Math.floor(tracers/2),x,z:0,tx:target.x+spread*(lock?.08:.26),tz:target.z,life:.16})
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
export function visible(n){return n<=10?n:Math.min(240,10+Math.round(35*Math.log10(n/10)))}
function battle(dt){
 const a=r,boss=a.d>=end
 // Dense ranks feed the active fighters. The distant ranks share a cheaper mesh.
 if(!boss){
  const front=-10.4-Math.max(0,a.d-82)*3
  const hits=a.blasts.filter(b=>b.life>0&&b.z<front+2)
  for(let j=0;j<1450;j++){
   let z=front-Math.floor(j/14)*.365+(a.d%.365)
   if(z< -47)break
   const x=(j%14-6.5)*.356+Math.sin(j*4+time)*.04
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
  if(!g.used&&g.at-a.d<37)gate(g.x,a.d-g.at,g.gun?g.lock>0?String(Math.ceil(g.lock)):'×'+(g.gun===1?1.6:2.5):'+'+g.add,g.gun?2:g.x<0?0:1)
 }
 let n=a.hp<=0?0:visible(a.count),cols=Math.max(1,Math.ceil(Math.sqrt(n))),scale=Math.min(.67,(2.45+.67*Math.max(0,Math.log10(a.count/10)))/cols)
 let x=clamp(a.x,-5.22+cols*scale*.52,5.22-cols*scale*.52)
 for(let i=0;i<n;i++){
  let row=Math.floor(i/cols),width=Math.min(cols,n-row*cols)
  unit(x+(i%cols-(width-1)/2)*scale*1.02,row*scale*.99,scale,Math.PI,0,a.gun)
 }
 $('army').hidden=n<10
 if(n>=10){place($('army'),x,scale*1.6,cols*scale*.54);$('army').textContent=a.count}
 $('king').hidden=!boss||a.boss<=0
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
  place($('king'),0,5.95,a.z);$('king').textContent='♛ '+Math.ceil(a.boss)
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
 document.querySelector('progress').value=a.d/end
 $('size').textContent='Squad '+a.count;$('health').textContent=Math.max(0,Math.ceil(a.hp))+' HP'
 $('power').textContent=weapons[a.gun]+' '+ +(a.power*multiplier[a.gun]).toFixed(2)
 $('hint').textContent=a.elapsed<a.until?a.notice:boss?'TIDE KING':''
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
 if(paused||mode==='result')return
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
  let cols=Math.ceil(Math.sqrt(qty)),boss=!!$('model').selectedIndex,tris=0,hero=0
  for(let i=0;i<qty;i++){
   let row=Math.floor(i/cols),len=Math.min(cols,qty-row*cols)
   let count=unit((i%cols-(len-1)/2)*1.36,((cols-1)/2-row)*1.32,1,rotation,tint,$('gun').selectedIndex,boss,i>=100,.055)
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
