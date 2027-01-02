const day=86400000
const bonuses=[100,150,200,300,400,500,1000]
export function calendar(s,now=Date.now()){
 const today=Math.floor(now/day),count=s.honours?.visits||0
 const ready=s.runs>=3&&(s.honours?.last??-1)<today
 const index=(count+(ready||!count?0:-1))%7
 return {today,count,index,ready,pay:bonuses[index],bonuses}
}
export function visit(s,now=Date.now()){
 const c=calendar(s,now)
 if(!c.ready)return 0
 const log=s.honours??={}
 log.last=c.today;log.visits=c.count+1
 s.coins+=c.pay
 return c.pay
}
const awards=[
 ['vanguard','Vanguard','Campaign wins',5,350,s=>s.stage-1],
 ['captain','Sea captain','Reach stage',25,1000,s=>s.stage],
 ['founder','Founding charter','Island level',10,1500,s=>s.island.land],
 ['voyager','Merchant prince','Ships unloaded',12,2500,s=>s.island.cargo?.completed],
 ['architect','Royal architect','Castle level',4,4000,s=>s.island.castle],
 ['keeper','Beast keeper','Legendary pets',3,6000,s=>Object.values(s.training||{}).filter(n=>n>=10).length],
 ['veteran','Centurion','Reach stage',100,7500,s=>s.stage],
 ['collector','Storm collector','Stormtide prizes',9,8500,s=>Object.values(s.events?.stormtide||{}).flat().length],
 ['admiral','High admiral','Reach stage',250,25000,s=>s.stage]
]
export function medals(s){
 return awards.map(([id,title,goal,target,coins,read])=>{
  const progress=Math.min(target,read(s)||0),owned=!!s.honours?.[id]
  return {id,title,goal,target,coins,progress,owned,ready:!owned&&progress>=target}
 })
}
export function redeem(s,id){
 const prize=medals(s).find(m=>m.id===id&&m.ready)
 if(!prize)return 0
 const log=s.honours??={}
 log[id]=true
 s.coins+=prize.coins
 return prize.coins
}
export function honoursPanel(s,persist){
 const panel=document.getElementById('honours')
 function refresh(){
  const c=calendar(s),all=medals(s)
  const claimed=all.filter(m=>m.owned).length
  panel.innerHTML='<h3>Daily supply • '+c.count+' collected</h3><div class="days">'+c.bonuses.map((n,i)=>'<span class="'+(i===c.index?'current':'')+'">'+(i<c.index||i===c.index&&!c.ready&&c.count?'✓':'D'+(i+1))+'<b>'+n+'</b></span>').join('')+'</div><p>One claim per UTC day after practice. Missed days keep your place. The seven rewards repeat.</p>'
  function button(label,disabled,action){
   const b=document.createElement('button')
   b.disabled=disabled
   b.innerHTML=label
   b.onclick=()=>{if(action())persist();refresh()}
   panel.append(b)
  }
  button('<i class="coin"></i><strong>'+(c.ready?'Collect '+c.pay:s.runs<3?'Finish practice':'Collected today')+'</strong>',!c.ready,()=>visit(s))
  panel.insertAdjacentHTML('beforeend','<h3>Medal cabinet • '+claimed+' / '+all.length+'</h3>')
  for(const [i,m] of all.entries()){
   const medal='<svg viewBox="0 0 44 52"><path fill="'+(i%2?'#19a79b':'#ea475d')+'" d="M3 1h13l6 14 6-14h13L29 24H15Z"/><circle cx="22" cy="31" r="19" fill="'+(m.owned?'#ffbc22':m.ready?'#5de4ee':'#5a7494')+'"/><path fill="#173359" d="m22 16 4 10 11 1-8 7 2 10-9-5-9 5 2-10-8-7 11-1Z"/></svg>'
   button(medal+'<strong>'+m.title+'</strong><span>'+m.goal+' '+m.progress+'/'+m.target+'</span><b>'+(m.owned?'Earned':(m.ready?'Claim ':'')+'+'+m.coins)+'</b>',!m.ready,()=>redeem(s,m.id))
  }
 }
 return refresh
}
