import {sites,rank,format,area,townArea,income,population,invest,balance,collect,quote} from './economy.js?v=7'
import {mapIsland,plots} from './island.js?v=7'
import {empireReady} from './campaign.js?v=7'
import {sound,empireMusic} from './sound.js?v=6'
const $=id=>document.getElementById(id),coin='<i class="coin"></i>'
const number=n=>n>=1000000?new Intl.NumberFormat('en',{notation:'compact',maximumFractionDigits:1}).format(n):format(n)
export function empire(save,persist,change){
 const pins={}
 let selected='land',ticker,scenic=false
 const realm=()=>save.island
 const active=()=>!$('empire').hidden
 function title(id){
  const e=realm()
  return id==='town'&&e.town?rank(e.town):sites[id].title
 }
 function drawMap(){
  if(!active())return
  const e=realm()
  mapIsland(e,$('mapArea').getBoundingClientRect(),pins)
 }
 function refreshBank(){
  const e=realm(),due=Math.floor(balance(e,Date.now()))
  $('collect').disabled=!due
  $('collect').innerHTML='Collect '+coin+number(due)
  $('income').textContent=number(income(e))+' coins / hour'
 }
 function update(){
  const e=realm(),id=selected,l=e[id]||0,s=sites[id],{cost,need}=quote(e,id)
  $('funds').innerHTML=coin+number(save.coins)
  $('realmLevel').textContent=e.land?'ISLAND  •  LV '+e.land:'UNCLAIMED ISLAND'
  $('taxes').hidden=!e.land
  $('viewMap').hidden=!e.land
  $('plots').hidden=!e.land||scenic
  $('land').hidden=!e.land
  $('land').classList.toggle('focus',id==='land')
  for(let [key,pin] of Object.entries(pins)){
   const site=quote(e,key)
   pin.className='pin'+(e[key]?' built':'')+(key===id?' focus':'')+(site.need.length?' locked':save.coins>=site.cost?' ready':'')
   pin.textContent=e[key]?e[key]:site.need.length?'◆':'+'
   pin.setAttribute('aria-label',sites[key].title)
   pin.title=title(key)
  }
  $('project').textContent=id==='land'&&!l?'Suncrest Isle':title(id)+(l?'  •  Lv '+l:'')
  let detail=s.info
  if(id==='land'&&l)detail=format(area(l))+' ha  →  '+format(area(l+1))+' ha  •  +10% land'
  if(id==='town'&&l)detail=format(townArea(l))+' ha  •  +9% area'+(l<13?'  •  '+rank(l+3)+' at Lv '+(4+3*Math.floor((l-1)/3)):'')
  if(id!=='land'){
   if(l&&id!=='town')detail=id==='castle'?'Keep area '+format(1.12**(l-1))+' → '+format(1.12**l)+' ha':'Expand the '+title(id).toLowerCase()+' to Lv '+(l+1)
   if(s.partner){
    if(l)detail=s.upgrades[l-1]||detail+'.'
    detail+=' +20% '+sites[s.partner].title+' tax per paired level'
   }
   const next={...e,[id]:l+1}
   detail+=' • +'+format(income(next)-income(e))+' coins / hour'
  }
  $('projectInfo').textContent=detail
  $('need').textContent=need.length?'Requires '+need.join(' + '):cost>save.coins?number(cost-save.coins)+' more coins needed':''
  $('fund').disabled=!!need.length||cost>save.coins
  const action=id==='land'?(l?'Expand island':'Buy island'):l?(id==='town'?'Expand':'Upgrade'):'Build'
  $('fund').innerHTML=action+' &nbsp; '+coin+number(cost)
  refreshBank()
 }
 function select(id){selected=id;update()}
 $('viewMap').onclick=()=>{
  scenic=!scenic
  $('plots').hidden=scenic
  $('viewMap').textContent=scenic?'Show pins':'Hide pins'
 }
 for(const key in plots){
  const btn=document.createElement('button')
  pins[key]=btn;btn.onclick=()=>select(key)
  $('plots').append(btn)
 }
 $('land').onclick=()=>select('land')
 $('fund').onclick=()=>{
  if(!invest(save,selected))return
  sound(5,.55,1.35);persist()
  if(selected==='land'&&realm().land===1)selected='forest'
  update();drawMap()
 }
 $('collect').onclick=()=>{
  if(collect(save)){sound(5,.63,1.74);persist();update()}
 }
 $('about').onclick=()=>{
  const e=realm(),rows=$('facts')
  rows.replaceChildren()
  for(const [label,value] of [
   ['Island level',e.land||'Unclaimed'],['Land area',format(area(e.land))+' ha'],
   ['Population',format(population(e))],['Tax income',format(income(e))+' / hour'],
   [rank(e.town),format(townArea(e.town))+' ha'],['Castle',e.castle?'Lv '+e.castle+' • '+format(1.12**(e.castle-1))+' ha':e.land>=8&&e.town>=7?'Ready to build':'Locked • Island 8 + City']
  ]){
   const line=document.createElement('div')
   line.innerHTML=label+'<b>'+value+'</b>';rows.append(line)
  }
  const list=$('directory');list.replaceChildren()
  for(const [id,s] of Object.entries(sites)){
   if(id==='land')continue
   const b=document.createElement('button'),n=e[id]
   const info=n?'Lv '+n:quote(e,id).need[0]||'Available'
   b.textContent=s.title+'  •  '+info
   b.disabled=!e.land
   b.onclick=()=>{if(scenic)$('viewMap').click();select(id);$('islandInfo').close()}
   list.append(b)
  }
  $('islandInfo').showModal()
 }
 $('realmBack').onclick=()=>{
  clearInterval(ticker);$('empire').hidden=true;change('home');empireMusic(false)
 }
 $('realmOpen').onclick=()=>{
  if(!empireReady(save))return $('empireLock').showModal()
  change('empire');empireMusic(true);$('empire').hidden=false
  scenic=false;$('viewMap').textContent='Hide pins';select('land');drawMap();ticker=setInterval(refreshBank,1000)
 }
 $('eventsOpen').onclick=()=>$('events').showModal()
 for(const dialog of [$('events'),$('islandInfo')])dialog.querySelector('.dismiss').onclick=()=>dialog.close()
 addEventListener('resize',drawMap)
 if(window.ResizeObserver)new ResizeObserver(drawMap).observe($('mapArea'))
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)drawMap()})
}
