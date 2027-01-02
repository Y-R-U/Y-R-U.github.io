import * as T from '../../lib/three/0.160.0/three.module.js'
import {build} from './models.js?v=19'

// Every character, prop and particle uses the same three draw calls. The
// number of routes is bounded by landmarks, never by settlement population.
export function islandLife(scene,material,lab){
 const wood='#874429',cream='#fff6da',navy='#172c53',gold='#ffbf22',red='#f43045'
 const teal='#00c8c9',blue='#1155ce',silver='#bccde0',lime='#8bea30',aqua='#75f9ff'
 const sides=[-1,1],half=Math.PI/2,turn=2*Math.PI
 const {sin,cos,atan2,abs,min,max}=Math
 const colours=new Map()
 const actor=new T.Object3D(),part=new T.Object3D()
 const batches=[]
 function batch(shape,n){
  // White geometry keeps the baked seam shading under the instance tint.
  const g=build()
  shape(g)
  const geometry=g.finish()
  geometry.deleteAttribute('stride')
  const m=new T.InstancedMesh(geometry,material,n)
  m.frustumCulled=false
  m.instanceMatrix.setUsage(T.DynamicDrawUsage)
  m.setColorAt(0,new T.Color())
  m.instanceColor.setUsage(T.DynamicDrawUsage)
  scene.add(m);batches.push(m)
  return (c,x,y,z,w,h,d,rx=0,ry=0,rz=0)=>{
   if(!colours.has(c))colours.set(c,new T.Color(c))
   part.position.set(x,y,z);part.rotation.set(rx,ry,rz);part.scale.set(w,h,d)
   part.updateMatrix();part.matrix.premultiply(actor.matrix)
   m.setMatrixAt(m.count,part.matrix)
   m.setColorAt(m.count++,colours.get(c))
  }
 }
 const box=batch(g=>g.box('#fff',0,0,0,1,1,1),320)
 const drum=batch(g=>g.ring('#fff',0,0,0,1,1,1,7),144)
 const point=batch(g=>g.ring('#fff',0,0,0,0,1,1,7),48)
 function pose(x=0,y=0,z=0,yaw=0,roll=0,pitch=0){
  actor.position.set(x,y,z)
  actor.rotation.set(pitch,yaw,roll,'YXZ')
  actor.updateMatrix()
 }
 function flush(){
  for(const b of batches){
   b.visible=b.count>0
   if(!b.visible)continue
   for(const a of [b.instanceMatrix,b.instanceColor]){
    a.clearUpdateRanges()
    a.addUpdateRange(0,b.count*a.itemSize)
    a.needsUpdate=true
   }
  }
 }
 function villager(x,z,yaw,coat,pace=0,hat='',carry=false,bend=0,floor=.067){
  pose(x,floor+.027*abs(pace),z,yaw)
  const skin=coat===red||coat===teal?'#b76b44':'#ffc481'
  for(const s of sides){
   box(navy,s*.066,.098,.056*s*pace,.095,.193,.111,-s*pace*.58)
   box(wood,s*.066,.043,.025+.093*s*pace,.099,.067,.135)
  }
  const chest=.319-.047*bend
  box(coat,0,chest,.029*bend,.235,.248,.18,bend*.319)
  box(wood,0,chest-.083,0,.245,.047,.191)
  for(const s of sides){
   const a=carry?-1.14:s*.6*pace-.56*bend
   box(coat,s*.141,chest-.019,.043*bend-.063*sin(a),.074,.163,.101,a)
   box(skin,s*.139,chest-.147*cos(a),.042*bend-.154*sin(a),.079,.082,.084)
  }
  const y=chest+.209-.025*bend,d=.121*bend
  box(skin,0,y,d,.223,.203,.211,.22*bend)
  box(wood,0,y+.032,d-.08,.226,.157,.082)
  for(const s of sides)box(navy,s*.057,y+.017,d+.109,.026,.043,.019)
  const tint=hat==='straw'?gold:hat==='baker'?cream:hat==='smith'?navy:coat
  const brim=hat==='straw'?.21:.153
  drum(tint,0,y+.099,d,brim,.048,brim)
  drum(tint,0,y+.149,d,.114,.08,.114)
  if(hat==='baker')drum(cream,0,y+.224,d,.148,.086,.148)
  if(hat==='smith')box(wood,0,chest,.102,.172,.249,.04)
 }
 function fish(x,y,z,a){
  drum('#1c94bf',x,y,z,.069,.207,.059,0,0,a)
  point(aqua,x+.124*sin(a),y-.124*cos(a),z,.084,.114,.059,0,0,a)
  box(cream,x-.061*sin(a),y+.061*cos(a),z+.053,.039,.039,.027)
 }
 function basket(kind,x,y,z){
  box(wood,x,y,z,.319,.116,.217)
  box('#efac4c',x,y+.045,z,.34,.041,.238)
  if(kind==='fishery')fish(x,y+.112,z,1.23)
  else for(let i=-1;i<=1;i++){
   const colour=kind==='ranch'?cream:kind==='fruit'?(i===0?lime:red):kind==='wood'?'#be7133':gold
   drum(colour,x+i*.101,y+.116,z,.047,kind==='fruit'?.095:.169,.052,0,0,i*.164)
  }
 }
 // The middle 16% of each trip is a counter stop. Exchange the parcel
 // while facing the seller, then turn around and walk back with the goods.
 function errand(t,period,x1,z1,x2,z2,coat,kind='',delivery=false,hat=''){
  const p=t%period/period
  const u=min(1,max(0,min(p,1-p)*2.5))
  const moving=u<1&&u>.005
  const loaded=kind&&(delivery?p<.486:p>.51)
  const yaw=atan2(x2-x1,z2-z1)+Math.PI*(min(1,max(0,(p-.54)/.06))+max(0,(p-.94)/.06))
  const x=x1+(x2-x1)*u,z=z1+(z2-z1)*u
  villager(x,z,yaw,coat,moving?sin(u*turn*3):0,hat,loaded)
  if(loaded)basket(kind,0,.321,.211)
  if(!kind||u!==1)return
  if(p>.486&&p<.51)basket(kind,0,.386,.319)
  const q=(p-.4)*5
  drum(gold,0,.606+.211*sin(Math.PI*q),.234+.229*(delivery?1-q:q),.075,.034,.075,half,0,q*turn)
 }
 function blacksmith(t){
  const cycle=t*1.17%1
  // Slow lift, brief hold, quick downstroke. Hammer face meets the anvil
  // at (2.257,.41,-1.121), including when the awning is built.
  const lift=min(1,cycle/.53,max(0,(.823-cycle)/.203))
  const a=.124+1.152*lift
  villager(1.758,-1.121,half,red,0,'smith',true,1-lift)
  pose(1.834,.461,-1.121)
  box(wood,.203*cos(a),.203*sin(a),0,.414,.049,.058,0,0,a)
  box(silver,.416*cos(a),.416*sin(a),0,.172,.182,.159,0,0,a)
  box('#ff7729',.433,-.039,0,.345,.026,.098)
  if(cycle>.821){
   const q=(cycle-.821)/.179
   for(let i=-2;i<=2;i++){
    const h=.091+(.39-.027*i*i)*sin(q*Math.PI*.93)
    box(i%2?gold:cream,.419+.208*i*q,h,.178*q*(i%2?1:-1),.047,.115*(1-q),.05,0,0,-i*.55)
   }
  }
 }
 function fishAtPier(x,z,t){
  const p=t/5%1,haul=min(1,max(0,(p-.562)*4.9)),cast=min(1,max(0,(p-.87)/.13))
  const lift=haul-cast,a=.208+1.129*lift
  villager(x,z,-half,blue,0,'straw',true,.23*(1-lift),.093)
  const tip=.189+.789*cos(a),height=.418+.789*sin(a)
  box(wood,0,.418+.393*sin(a),.189+.393*cos(a),.041,.043,.792,-a)
  const hook=-.713+(1.37*lift)+.04*sin(13*t)
  box(cream,0,(height+hook)/2,tip,.016,height-hook,.016)
  drum(red,0,hook+.056,tip,.054,.085,.054)
  if(p>.566&&p<.863)fish(0,hook-.117,tip,.38*sin(29*t))
  if(p>.558&&p<.682){
   const q=(p-.558)/.124
   for(let i=-2;i<=2;i++)box(aqua,i*q*.176,-.74+.427*sin(q*Math.PI),.945+.036*i,.049,.122,.062,0,0,-i*.49)
  }
 }
 function fields(x,z,t){
  const cycle=t*.41%6,j=Math.floor(cycle),p=cycle-j
  const moving=min(1,max(0,(p-.676)/.324))
  const plot=k=>k<3?k:5-k
  const dx=(1-moving)*plot(j)+moving*plot(j+1)
  const cut=sin(Math.PI*min(1,p/.66))
  villager(x-1.225+dx*.531,z+1.151,Math.PI,gold,sin(moving*turn),'straw',true,cut)
  const a=.39+1.39*cut
  box(wood,.114,.36+.243*cos(a),.162+.243*sin(a),.033,.528,.037,a)
  box(silver,.114,.36+.478*cos(a),.162+.478*sin(a),.237,.057,.085,a)
  if(p>.42&&p<.877)drum(gold,-.133,.49+.105*sin(11*t),.183,.083,.254,.069,0,0,.33)
 }
 function offshore(e,t,routes){
  if(e.farm)fields(...routes.farm,t)
  if(e.fishery)fishAtPier(routes.fishery[0]-2.158,routes.fishery[1]+.313,t)
  if(e.ranch){
   const [x,z]=routes.ranch,a=t*.67%1
   villager(x+.172,z+1.271,Math.PI,teal,0,'straw',true,sin(a*Math.PI))
   for(const i of sides)box(gold,.089*i,.42+.23*sin(a*Math.PI)-.31*a,.146+.628*a,.092,.072,.082)
  }
  if(e.restaurant){
   const [x,z]=routes.restaurant
   errand(t,5.4,x-.99,z-.134,x+.108,z+.49,cream,'fruit',true,'baker')
   villager(x+1.015,z+.904,-half,red,0,'',true,.381+.38*sin(t*2.2))
  }
  let j=0
  for(const id in routes){
   const [x,z]=routes[id]
   if(e[id])errand(t+j*2.211,8.84,x*.651,z*.651,x*.184,z*.184,
    id==='farm'?gold:id==='fishery'?blue:id==='ranch'?teal:red,id,id!=='restaurant')
   j++
  }
 }
 function harbor(t,count,orders){
  for(let i=0;i<min(3,count);i++){
   const order=orders?.[i]
   if(order&&order.due>Date.now())continue
   const a=t*.19+2.094*i
   pose(6.38*sin(a),-.88+.027*sin(3*t+i),5.94*cos(a),atan2(6.38*cos(a),-5.94*sin(a)),.081*sin(4*t+i))
   drum(wood,0,0,0,.362,.218,.497)
   if(order)box(gold,0,.25,.21,.35,.31,.26)
   box(cream,0,.441,0,.049,1.093,.05)
   point(cream,-.171,.558,0,.267,.724,.094)
   box(i===0?red:i===1?blue:'#9638c7',.164,.532,0,.266,.586,.044)
   box(gold,.1,.917,0,.205,.131,.039)
   for(const s of sides)box('#92fff4',.338*s,-.073,-.384,.049,.029,.651+.109*sin(8*t),0,-s*.29)
  }
 }
 function island(e,t){
  if(e.town)errand(t+1.3,8.2,-.86,1.57,e.market?2.12:.85,1.57,'#ff4491',e.market?'fruit':'')
  if(e.bakery)errand(t,9.6,-1.51,2.09,1.38,2.09,cream,'bread',true,'baker')
  if(e.market){
   villager(1.401,1.864,-half,teal,0,'',true,.168+.142*sin(3*t))
   if(e.town>=4)errand(t+1,6.27,.948,.808,2.775,.863,gold,e.stall?'fruit':'')
  }
  if(e.stall)errand(t+.41,6.7,2.87,1.773,3.49,1.808,blue,'fruit')
  if(e.miller){
   errand(t,5.63,-3.089,1.634,-2.036,1.403,teal,'grain',true,'straw')
   pose(-3.49,1.06,1.69,0,-t*1.6)
   for(let j=0;j<4;j++){
    const a=j*half
    box(cream,.32*sin(a),.32*cos(a),0,.144,.59,.068,0,0,-a)
   }
   drum(gold,0,0,.063,.096,.098,.096,half)
  }
  if(e.smith)blacksmith(t)
  if(e.port)errand(t+1,8.3,.097,3.54,.097,5.216,blue,'fishery',false,'straw')
  if(e.mill)errand(t,8.91,-2.889,-.613,-1.919,-1.55,red,'wood')
  if(e.castle)errand(t+3.5,7.692,-.715,-1.368,.721,-1.368,navy)
  if(e.trade)harbor(t,e.trade,e.cargo?.ships)
  if(e.lab){
   pose(lab[0],1.274,lab[1],t*1.63)
   drum('#fcf552',0,0,0,.164,.236,.164)
   for(const s of sides)for(let j=0;j<11;j++){
    const a=j*turn/11
    box(aqua,.359*sin(a),.232*cos(a),s*.286*cos(a),.066,.068,.076)
   }
  }
 }
 return (e,t,routes)=>{
  for(const b of batches)b.count=0
  if(routes)offshore(e,t,routes)
  else island(e,t)
  flush()
 }
}
