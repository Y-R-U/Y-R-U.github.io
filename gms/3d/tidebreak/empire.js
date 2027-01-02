import {projects,requirement,buildFacility,capacity,available} from './pets.js?v=19'
import {pens,tenants} from './haven.js?v=19'
import {sites,rank,format,area,townArea,income,taxBonus,population,invest,balance,collect,quote,storageHours,foodBonus} from './economy.js?v=19'
import {outerPlots} from './outer.js?v=19'
import {mapIsland,plots,stopIsland} from './island.js?v=19'
import {empireReady} from './campaign.js?v=7'
import {sound,empireMusic} from './sound.js?v=6'
const $=id=>document.getElementById(id),coin='<i class="coin"></i>'
const number=n=>n>=1000000?new Intl.NumberFormat('en',{notation:'compact',maximumFractionDigits:1}).format(n):format(n)
export function empire(save,persist,change){
 const pins={}
 const isles=document.createElement('button')
 isles.id='isles'
 $('mapArea').append(isles)
 const haven=document.createElement('button')
 haven.id='havenOpen'
 $('mapArea').append(haven)
 const training=document.createElement('button')
 training.id='trainPets'
 training.textContent='Pets ›'
 training.setAttribute('aria-label','Open pet training and breeding')
 $('land').before(training)
 const facility=id=>Object.hasOwn(projects,id)
 const offshore=()=>!!sites[selected]?.isle
 function openSanctuary(){
  if(!active())$('realmOpen').click()
  if(!active()||!realm().land)return
  if($('islandInfo').open)$('islandInfo').close()
  if(scenic)$('viewMap').click()
  select(Object.keys(projects).find(id=>!realm()[id])||'sanctuary')
 }
 function trainPets(){
  $('realmBack').click()
  $('gearOpen').click()
  $('petTab').click()
  $('gear').scrollTop=0
 }
 training.onclick=trainPets
 haven.onclick=()=>facility(selected)?select('land'):openSanctuary()
 isles.onclick=()=>{
  if(scenic)$('viewMap').click()
  select(offshore()?'land':Object.keys(outerPlots).find(id=>!realm()[id])||'restaurant')
 }
 const upgrades=document.createElement('div')
 upgrades.id='bonusSites'
 $('facts').after(upgrades)
 let selected='land',ticker,scenic=false,preview=false
 const tabs=document.createElement('div'),look=document.createElement('button')
 tabs.id='districtSites'
 $('projectTitle').after(tabs)
 look.id='previewSite'
 $('land').before(look)
 look.onclick=()=>{preview=!preview;update();drawMap()}
 const realm=()=>save.island
 const active=()=>!$('empire').hidden
 function title(id){
  const e=realm()
  if(facility(id))return projects[id].name
  return id==='town'&&e.town?rank(e.town):sites[id].title
 }
 function drawMap(){
  if(!active()||document.hidden||$('islandInfo').open)return
  let e=realm()
  if(preview)e={...e,[selected]:(e[selected]||0)+1}
  mapIsland(e,$('mapArea').getBoundingClientRect(),pins,offshore(),facility(selected)?{...save,island:e}:null)
 }
 function refreshBank(){
  const e=realm(),due=Math.floor(balance(e,Date.now()))
  const ready=!!e.cargo?.ships.some(s=>s.due<=Date.now())
  $('guildOpen').dataset.ready=ready
  $('guildOpen').textContent=ready?'Guild •':'Guild'
  $('collect').disabled=!due
  $('collect').innerHTML='Collect '+coin+number(due)
  $('income').textContent=number(income(e))+' coins / hour'
 }
 function price(e,id){
  if(!facility(id))return quote(e,id)
  const reason=requirement(save,id)
  return {cost:projects[id].cost,need:reason?[reason]:[]}
 }
 function update(){
  const e=realm(),id=selected,l=e[id]||0,s=sites[id],{cost,need}=price(e,id)
  const sanctuary=facility(id)
  haven.hidden=!e.land
  haven.textContent=sanctuary?'‹ Suncrest':'Sanctuary'
  training.hidden=!sanctuary||!!l
  const outer=offshore()
  isles.hidden=!e.land
  isles.textContent=outer?'‹ Suncrest':'Outer Isles ›'
  $('mapArea').classList.toggle('archipelago',outer)
  $('funds').innerHTML=coin+number(save.coins)
  $('realmLevel').textContent=e.land?(outer?'ISLES  •  ':'ISLAND  •  ')+'LV '+e.land:'UNCLAIMED ISLAND'
  $('taxes').hidden=!e.land
  $('taxes').querySelector('span').textContent='Up to '+storageHours(e)+' hours'
  const district=s?.district||id
  tabs.replaceChildren()
  if(!sanctuary&&e[district]&&id!=='land'){
   for(const [key,item] of Object.entries(sites)){
    if(key!==district&&item.district!==district)continue
    const btn=document.createElement('button')
    btn.textContent=({petstore:'Pet Store',town:'Town',lab:'Lab'})[key]||item.title
    btn.setAttribute('aria-pressed',String(key===id))
    btn.onclick=()=>select(key)
    tabs.append(btn)
   }
  }
  tabs.hidden=tabs.childElementCount<2
  look.hidden=!e.land||id==='land'||(sanctuary?!!l:!!need.length)
  look.textContent=preview?'Current':'Preview'
  look.setAttribute('aria-pressed',String(preview))
  $('viewMap').hidden=!e.land||preview
  $('plots').hidden=!e.land||scenic||preview
  $('land').hidden=!e.land
  $('land').classList.toggle('focus',id==='land')
  for(let [key,pin] of Object.entries(pins)){
   pin.hidden=facility(key)!==sanctuary||!!sites[key]?.isle!==outer
   if(pin.hidden)continue
   const site=price(e,key)
   pin.className='pin'+(e[key]?' built':'')+(key===district?' focus':'')+(site.need.length?' locked':save.coins>=site.cost?' ready':'')
   pin.textContent=e[key]?e[key]:site.need.length?'◆':'+'
   if(outer){
    pin.classList.add('islePin')
    pin.textContent=sites[key].title+' '+(e[key]?'· '+e[key]:site.need.length?'◆':'+')
   }
   if(sanctuary){
    pin.classList.add('islePin')
    pin.textContent=pens[key][2]+' '+(e[key]?'✓':site.need.length?'◆':'+')
   }
   pin.setAttribute('aria-label',facility(key)?title(key):sites[key].title)
   pin.title=title(key)
  }
  if(sanctuary){
   const project=projects[id]
   $('project').textContent=project.name
   const count=Object.keys(tenants).filter(pet=>available(save,pet)).length
   $('projectInfo').textContent=(preview?'Preview • ':'')+project.effect
   $('need').textContent=l?count+' species • '+capacity(save)+' starter slots':need[0]|| (cost>save.coins?number(cost-save.coins)+' more coins needed':'')
   $('fund').disabled=!l&&(!!need.length||cost>save.coins)
   $('fund').innerHTML=l?'Training &amp; breeding ›':'Build &nbsp; '+coin+number(cost)
   refreshBank()
   return
  }
  $('project').textContent=id==='land'&&!l?'Suncrest Isle':title(id)+(preview?' → Lv '+(l+1):l?'  •  Lv '+l:'')
  if(outer)$('project').textContent=s.isle+(preview?' → Lv '+(l+1):l?'  •  Lv '+l:'')
  let detail=s.info
  if(id==='land'&&l)detail=format(area(l))+' ha  →  '+format(area(l+1))+' ha  •  +10% land'
  if(id==='town'&&l)detail=format(townArea(l))+' ha  •  +9% area'+(l<13?'  •  '+rank(l+3)+' at Lv '+(4+3*Math.floor((l-1)/3)):'')
  if(s.bonus){
   const tax=s.bonus==='Taxes',current=tax?taxBonus(e):l
   detail=s.bonus+' +'+format(current)+'% → +'+format(current+1)+'% • No level cap'
   if(tax)detail+=' • +'+format(income({...e,[id]:l+1})-income(e))+' / hour excluding lighthouse'
   detail+=' • Following level '+number(quote({...e,[id]:l+1},id).cost)
  }else if(id==='vault'){
   detail='Offline tax storage '+storageHours(e)+' → '+(storageHours(e)+2)+' hours • Up to '+number(income(e)*(storageHours(e)+2))+' coins'
  }else if(id!=='land'){
   if(l&&id!=='town')detail=id==='castle'?'Keep area '+format(1.12**(l-1))+' → '+format(1.12**l)+' ha':'Expand the '+title(id).toLowerCase()+' to Lv '+(l+1)
   if(l&&s.upgrades?.[l-1])detail=s.upgrades[l-1]
   if(outer){
    if(id==='restaurant')detail='Each matching food supplier adds 20% tax per restaurant level.'
    else if(l>=3)detail='Expand '+s.title.toLowerCase()+' supplies for Spice Bay.'
   }
   if(s.partner){
    detail+=' +20% '+sites[s.partner].title+' tax per paired level'
   }
   if(s.district==='castle'||id==='castle')detail+=' • 1 wing per keep level'
   const next={...e,[id]:l+1}
   detail+=' • +'+format(income(next)-income(e))+' coins / hour'
  }
  $('projectInfo').textContent=(preview?'Instant • ':'')+detail
  $('need').textContent=need.length?'Requires '+need.join(' + '):cost>save.coins?number(cost-save.coins)+' more coins needed':''
  $('fund').disabled=!!need.length||cost>save.coins
  const action=outer&&!l?'Buy isle':id==='land'?(l?'Expand island':'Buy island'):l?(id==='town'?'Expand':'Upgrade'):'Build'
  $('fund').innerHTML=action+' &nbsp; '+coin+number(cost)
  refreshBank()
 }
 function select(id){
  const redraw=preview||offshore()!==!!sites[id]?.isle||facility(selected)!==facility(id)
  selected=id;preview=false;update()
  if(redraw)drawMap()
 }
 $('viewMap').onclick=()=>{
  scenic=!scenic
  $('plots').hidden=scenic
  $('viewMap').textContent=scenic?'Show pins':'Hide pins'
 }
 for(const key in {...plots,...outerPlots,...pens}){
  const btn=document.createElement('button')
  pins[key]=btn;btn.onclick=()=>select(key)
  $('plots').append(btn)
 }
 $('land').onclick=()=>select('land')
 $('fund').onclick=()=>{
  if(facility(selected)){
   if(realm()[selected])return trainPets()
   if(!buildFacility(save,selected))return
  }else if(!invest(save,selected))return
  preview=false; sound(5,.55,1.35);persist()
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
   ['Outer Isles',Object.keys(outerPlots).filter(id=>e[id]).length+' / 4'],
   ...(e.restaurant?[['Food deliveries','+'+format(foodBonus(e))+' / hour before bonuses']]:[]),
   ['Island level',e.land||'Unclaimed'],['Land area',format(area(e.land))+' ha'],
   ...(e.halloween?[['Lantern mill',e.land?'+'+format(e.halloween)+' / hour':'Awaiting island']]:[]),
   ...(e.christmas?[['Holly lodge',e.land?'+'+format(e.christmas)+' / hour':'Awaiting island']]:[]),
   ...(e.beacon?[['Lighthouse',e.land?'+'+format(e.beacon)+' / hour':'Awaiting island']]:[]),
   ['Population',format(population(e))],['Tax income',format(income(e))+' / hour'],
   ['Offline storage',storageHours(e)+' hours • '+number(income(e)*storageHours(e))+' coins'],
   [rank(e.town),format(townArea(e.town))+' ha'],['Castle',e.castle?'Lv '+e.castle+' • '+format(1.12**(e.castle-1))+' ha':e.land>=8&&e.town>=7?'Ready to build':'Locked • Island 8 + City']
  ]){
   const line=document.createElement('div')
   line.innerHTML=label+'<b>'+value+'</b>';rows.append(line)
  }
  upgrades.innerHTML='<strong>Unlimited upgrades</strong><span>+1% per level • Taxes +'+format(taxBonus(e))+'%</span>'
  const list=$('directory');list.replaceChildren()
  for(const [id,s] of Object.entries(sites)){
   if(id==='land')continue
   const b=document.createElement('button'),n=e[id]
   const info=n?'Lv '+n:quote(e,id).need[0]||'Available'
   if(s.bonus){
    b.innerHTML='<b>'+s.title+'</b><span>'+s.bonus+' +'+format(n||0)+'%</span><small>'+info+'</small>'
   }else b.textContent=(s.isle?s.isle+' • ':'')+s.title+'  •  '+info
   b.disabled=!e.land
   b.onclick=()=>{if(scenic)$('viewMap').click();select(id);$('islandInfo').close()}
   if(s.bonus)upgrades.append(b)
   else list.append(b)
  }
  stopIsland();$('islandInfo').showModal();$('islandInfo').scrollTop=0
 }
 $('realmBack').onclick=()=>{
  stopIsland();clearInterval(ticker);$('empire').hidden=true;change('home');empireMusic(false)
 }
 $('realmOpen').onclick=()=>{
  if(!empireReady(save))return $('empireLock').showModal()
  change('empire');empireMusic(true);$('empire').hidden=false
  scenic=false;$('viewMap').textContent='Hide pins';select('land');drawMap();ticker=setInterval(refreshBank,1000)
 }
 $('islandInfo').addEventListener('close',drawMap)
 for(const dialog of [$('events'),$('islandInfo')])dialog.querySelector('.dismiss').onclick=()=>dialog.close()
 addEventListener('resize',drawMap)
 if(window.ResizeObserver)new ResizeObserver(drawMap).observe($('mapArea'))
 document.addEventListener('visibilitychange',()=>{
  clearInterval(ticker)
  if(document.hidden)stopIsland()
  else if(active()){refreshBank();ticker=setInterval(refreshBank,1000);drawMap()}
 })
 function openPetStore(){
  $('realmOpen').click()
  if(active()&&realm().land)select('petstore')
 }
 return {drawMap,openPetStore,openSanctuary,refresh:()=>{update();drawMap()}}
}
