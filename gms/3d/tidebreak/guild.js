import {goods,routes,cargo,capacity,ship,unload} from './commerce.js?v=19'
import {styles,customise} from './decor.js?v=19'
const $=id=>document.getElementById(id)
const format=n=>n.toLocaleString('en-AU')
const colours={timber:'#fbaa56',stone:'#b2dbfa',food:'#ffdd69',gems:'#68ffdb'}
const paths={
 timber:'M4 9 22 2l6 6-18 8Zm0 6 6 5 18-8v9l-18 9-6-6Z',
 stone:'M2 19 8 6l12-3 10 12-5 11-17 2Zm6-10 6 7 11-1-6-9Zm1 15 4-6-6-5-2 6Z',
 food:'M14 30V17Q3 17 3 7q8 0 11 6Q9 7 16 1q7 6 2 12 3-6 11-6 0 10-11 10v5q3-6 11-6 0 10-11 10v4ZM3 16q10 0 10 10Q3 26 3 16',
 gems:'M1 12 8 3h16l7 9-15 18ZM6 12l9 12-4-12Zm9-3h6l-5-4Zm4 14 8-11h-5Z'
}
const icon=id=>'<svg viewBox="0 0 32 32" aria-hidden="true"><path fill-rule="evenodd" fill="'+colours[id]+'" d="'+paths[id]+'"/></svg>'
export function guild(save,persist,refresh){
 const dialog=$('guild'),panel=$('ledger')
 let timer
 function changed(){
  persist()
  refresh()
 }
 function card(id,title,detail,action,disabled,fn,symbol){
  const b=document.createElement('button')
  b.id='order-'+id
  b.innerHTML=symbol+'<strong>'+title+'</strong><span>'+detail+'</span><b>'+action+'</b>'
  b.disabled=disabled
  b.onclick=fn
  panel.append(b)
 }
 function draw(style=false){
  const e=save.island
  $('fleetTab').setAttribute('aria-pressed',!style)
  $('styleTab').setAttribute('aria-pressed',style)
  $('guildGold').textContent=format(save.coins)+' coins'
  clearInterval(timer)
  panel.replaceChildren()
  if(style){
   panel.innerHTML='<p>Choose one roof. Decorations can be switched independently. Purchased designs stay in your collection.</p>'
   for(const [id,s] of Object.entries(styles)){
    const owned=e.decor?.[id],on=s.roof?e.decor?.roof===id:owned==='on'
    const lock=s.level?(e.castle>=s.level?'':'Castle Lv '+s.level):(e.land>=s.land?'':'Island Lv '+s.land)
    const action=lock||(owned?on?'Remove':'Apply':format(s.cost)+' coins')
    const colour=s.roof||({lights:'#ffbc48',petals:'#ff89ce',monument:'#4beac3'})[id]
    const symbol='<svg viewBox="0 0 40 40"><circle fill="'+colour+'" cx="20" cy="20" r="19"/><path fill="#fff" d="'+(s.roof?'M6 22 20 6l14 16h-5v11h-7v-8h-4v8h-7V22Z':'M20 5l4 10 11 1-8 7 2 11-9-6-9 6 2-11-8-7 11-1Z')+'"/></svg>'
    card(id,s.title,on?'On display':owned?'Owned':s.roof?'Castle roof':'Island decoration',action,!!lock||!owned&&save.coins<s.cost,()=>{
     if(customise(save,id)){changed();dialog.close()}
    },symbol)
   }
   return
  }
  const store=cargo(e)
  if(!store){
   panel.innerHTML='<h3>Build your first fleet</h3><p>At island level 5, expand the settlement to level 4 and build the Shipyard. Select Trade fleet at the Shipyard to launch your first vessel.</p>'
   return
  }
  persist()
  panel.innerHTML='<div id="hold"></div><p>Stores hold 24 hours of production. Each fleet level adds one ship, up to three.</p><div id="arrivals"></div><button id="unload" class="gold">Collect freight</button>'
  for(const [id,g] of Object.entries(goods)){
   const n=e[g.source]||0
   $('hold').insertAdjacentHTML('beforeend','<div>'+icon(id)+'<b id="stock-'+id+'"></b>'+g.label+'<span>'+(n?'+'+g.rate*n+'/h':({timber:'Forester',stone:'Quarry',food:'Farm',gems:'Jeweller'})[id])+'</span></div>')
  }
  for(const [id,r] of Object.entries(routes)){
   const detail=Object.entries(r.cargo).map(([k,n])=>n+'&nbsp;'+goods[k].label.toLowerCase()).join(' · ')
   card(id,r.name,detail+'<br>'+r.minutes+' min • '+format(r.pay)+' coins','Send',true,()=>{
    if(ship(e,id)){changed();draw()}
   },icon(Object.keys(r.cargo).at(-1)))
  }
  $('unload').onclick=()=>{if(unload(save)){changed();draw()}}
  function tick(){
   const now=Date.now()
   cargo(e,now)
   for(const k in goods)$('stock-'+k).textContent=Math.floor(store.stock[k]+1e-8)
   let due=0
   const free=capacity(e)-store.ships.length
   const ships=store.ships.map(s=>{
    const secs=Math.max(0,Math.ceil((s.due-now)/1000))
    if(!secs)due+=routes[s.id].pay
    return '<div>'+routes[s.id].name+'<b>'+(secs?Math.floor(secs/60)+'m '+secs%60+'s':'In port')+'</b></div>'
   })
   $('arrivals').innerHTML='<strong>'+free+' / '+capacity(e)+' ships available</strong>'+ships.join('')
   $('unload').hidden=!due
   $('unload').textContent='Unload • +'+format(due)
   for(const [id,r] of Object.entries(routes)){
    const b=$('order-'+id)
    const shortage=Object.entries(r.cargo).find(([k,n])=>store.stock[k]+1e-8<n)
    b.disabled=!free||!!shortage
    b.querySelector('b').textContent=!free?'At sea':shortage?'Need '+goods[shortage[0]].label:'Send ›'
   }
  }
  tick();timer=setInterval(tick,1000)
 }
 $('fleetTab').onclick=()=>draw()
 $('styleTab').onclick=()=>draw(true)
 $('guildOpen').onclick=()=>{draw();dialog.showModal();dialog.scrollTop=0}
 $('guildClose').onclick=()=>dialog.close()
 dialog.addEventListener('close',()=>clearInterval(timer))
}
