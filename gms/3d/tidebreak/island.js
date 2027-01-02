import {makeHaven,pens,havenLife} from './haven.js?v=19'
import {decorate,styles} from './decor.js?v=19'
import * as T from '../../lib/three/0.160.0/three.module.js'
import {build} from './models.js?v=19'
import {islandLife} from './islandlife.js?v=19'
import {outerPlots,makeOuter} from './outer.js?v=19'
import {renderer} from './scene.js?v=19'

// Fixed map coordinates also anchor the interactive pins.
export const plots={
 forest:[-2.36,-2.19],castle:[0,-2.99],smith:[2.36,-2.19],
 mill:[-3.1,.04],town:[0,-.18],forge:[3.1,.04],
 bakery:[-2.36,2.26],port:[0,3.12],market:[2.36,2.26]
}
const scene=new T.Scene(),cam=new T.OrthographicCamera(-6,6,6,-6,.1,100)
const surface=new T.MeshStandardMaterial({vertexColors:true,roughness:.78})
const light=new T.DirectionalLight(0xfff2c4,2.21)
light.position.set(-6,10,4)
scene.add(light,new T.HemisphereLight(0xfffffb,0xabccff,1.68))
scene.background=new T.Color(0x078aba)
cam.position.set(0,16,12);cam.lookAt(0,0,0)
let mesh,signature,timer,life,pets
const workers=new T.Group(),residents=new T.Group()
scene.add(workers,residents)
const landmarks={
 quarry:[-4.34,.03],mine:[-3.85,-1.25],jeweller:[4.34,.07],vault:[.07,.79],lab:[1.98,-3.54],
 petstore:[2.7,3.23],academy:[-1.91,-.25],infirmary:[1.91,-.25],arsenal:[3.83,-1.14],exchange:[1.43,3.47],customs:[-1.38,3.47]}
const sand='#ffe69a',pine='#006b60',wood='#995535',cream='#fff0bd',slate='#445b79',navy='#14509a',gold='#ffc143'
function make(e){
 let seed=4733
 const rnd=()=>((seed=seed*16807%2147483647)/2147483647)
 const {box:B,ring:R,add,finish}=build()
 // The camera pulls back after the initial expansions to keep the full coast visible.
 const size=Math.min(1.08,.85*1.1**(Math.max(0,e.land-1)*.5))
 const rock='#8b6557'
 const built=Object.entries(landmarks).filter(([id])=>e[id])
 const reserved=(x,z)=>built.some(([,p])=>Math.abs(x-p[0])<.68&&Math.abs(z-p[1])<.62)
 // All coastal shelves use the same outline to keep a continuous beach.
 function shelf(r,h,y,c){
  const g=new T.CylinderGeometry(r,r*1.028,h,72)
  const a=g.attributes.position
  for(let i=0;i<a.count;i++){
   const x=a.getX(i),z=a.getZ(i),t=Math.atan2(z,x)
   const k=size*(1+.047*Math.sin(7*t)+.034*Math.sin(4*t)+.018*Math.sin(13*t))
   a.setXYZ(i,k*x,a.getY(i),k*z*.91)
  }
  g.computeVertexNormals();add(g,c,0,y-h/2,0)
 }
 for(const [r,y,c] of [[9,-1.14,'#009ec2'],[7.43,-1.11,'#0bbbd4'],[6.28,-1.07,'#1dd9cf'],[5.73,-1.03,'#aaffed'],[5.54,-.99,'#37e4d2']])shelf(r,.05,y,c)
 shelf(5.29,.67,-.35,rock);shelf(5.23,.14,-.23,'#d79954');shelf(5.12,.19,-.09,sand)
 shelf(4.71,.15,0,'#72c454')
 for(let i=0;i<360;i++){
  const x=rnd()*40-20,z=rnd()*32-16
  if(Math.hypot(x,z)>5.9*size)B(i%4?'#52cadc':'#bcfff7',x,-.969,z,.06+rnd()*.39,.009,.028)
 }
 function tree(x,z,s){
  R('#438850',x,.015,z,.31*s,.31*s,.027,7)
  R(wood,x,.19*s,z,.052*s,.067*s,.39*s,6)
  for(let i=0;i<3;i++)R([pine,'#008e61','#35b865'][i],x,(.444+.219*i)*s,z,.014,.328*s*(1-i*.166),.521*s,7)
 }
 function house(x,z,s,roof=navy){
  B('#43804e',x+.051*s,.022,z-.037*s,1.08*s,.04,1.02*s)
  B(cream,x,.35*s,z,.9*s,.689*s,.82*s)
  R(roof,x,.838*s,z,.259*s,.814*s,.431*s,4)
  B(wood,x,.21*s,z+.422*s,.209*s,.41*s,.033*s)
  for(const i of [-1,1])B(navy,x+.29*i*s,.401*s,z+.42*s,.122*s,.176*s,.037*s)
  B(rock,x+.269*s,.94*s,z-.18*s,.134*s,.413*s,.157*s)
 }
 // Add workshops to the same static mesh as the island, including the roof signs.
 function hearth(x,z,bake){
  const brick=bake?'#c94a2e':'#34405c',trim=bake?sand:'#db7530'
  R(brick,x,.37,z,.29,.4,.69)
  R(brick,x,.92,z,.144,.246,.55)
  R(trim,x,1.22,z,.19,.19,.132)
  R('#342c43',x,1.29,z,.118,.118,.014)
  B('#43192c',x,.27,z+.326,.33,.36,.095)
  B('#ff4a12',x,.235,z+.383,.24,.235,.045)
  B('#ffdf52',x,.18,z+.411,.177,.122,.016)
 }
 function bakery(x,z,l){
  house(x+.1,z,1,'#dc581a')
  hearth(x-.53,z-.12,true)
  // Glazed loaf and diagonal score marks above the striped awning.
  add(new T.SphereGeometry(1,10,6).scale(.42,.185,.21),gold,x+.11,1.17,z)
  for(const i of [-1,0,1])B(cream,x+.11+i*.15,1.33,z,.061,.034,.189,0,.39)
  for(let j=-2;j<=2;j++)B(j%2?'#008681':cream,x+.1+j*.18,.51,z+.574,.18,.112,.42,.34)
  if(l>=2){
   B(wood,x-.44,.243,z+.623,.665,.18,.367)
   for(const i of [-1,1])R('#433034',x-.44+i*.21,.146,z+.804,.129,.129,.08,8,Math.PI/2)
   for(let j=-1;j<=1;j++)B(gold,x-.44+j*.185,.354,z+.62,.121,.1,.282)
  }
  if(l>=3)hearth(x+.71,z-.13,true)
 }
 function smith(x,z,l){
  const iron='#253959',copper='#fa9135'
  B(slate,x,.266,z,1.02,.51,.91)
  R(iron,x,.682,z,.452,.941,.382,4)
  // Cross the dark roof with a bright hammer.
  B(gold,x,.912,z,.132,.09,.746,0,-.55)
  B(cream,x+.127,.938,z-.199,.572,.122,.241,0,-.55)
  hearth(x-.544,z+.085,false)
  if(l>=2){
   for(const i of [-1,1])B(wood,x+.168+i*.392,.342,z+.856,.075,.659,.081)
   B(copper,x+.168,.673,z+.657,.978,.095,.568,.15)

  }
  B(wood,x-.103,.147,z+1.069,.309,.281,.241)
  B(iron,x-.103,.343,z+1.069,.526,.134,.185)
  if(l>=3)hearth(x+.544,z+.085,false)
 }
 function flag(x,y,z){
  R(wood,x,y+.24,z,.024,.027,.59,6)
  B('#fa3547',x+.177,y+.441,z,.348,.178,.035)
 }
 function boat(x,z,s){
  R(wood,x,-.89,z,.572*s,.353*s,.229*s,7)
  B(wood,x,-.36,z,.052,1.33*s,.052)
  R(cream,x-.132*s,-.26,z,.011,.41*s,.86*s,3)
  B('#ff5d38',x+.173*s,-.28,z,.221*s,.603*s,.04)
 }
 if(!e.trade){boat(4.68,3.89,.84);boat(-4.64,-3.29,.66)}
 if(e.beacon&&e.land){
  const x=-4.86,z=1.27
  R(slate,x,-.517,z,.544,.782,1.15)
  for(let i=0;i<4;i++)R(i%2?cream:'#ec3331',x,.206+.327*i,z,.298-.036*i,.334-.036*i,.328)
  R(navy,x,1.414,z,.36,.28,.14)
  R('#ffeb50',x,1.625,z,.218,.218,.305)
  R('#ef3139',x,1.919,z,.04,.333,.28)
 }
 if(e.miller){
  const x=-3.49,z=1.3
  R(cream,x,.546,z,.317,.416,1.1)
  R('#d43b21',x,1.28,z,.056,.458,.471)
  for(let i=1;i<=Math.min(e.miller-1,2);i++){
   R(wood,x+.434*i,.31,z-.17,.19,.19,.61)
   R(gold,x+.434*i,.67,z-.17,.052,.221,.131)
  }
 }
 if(e.stall){
  const x=3.49,z=1.35
  B(wood,x,.206,z,.881,.354,.537)
  for(let i=-2;i<=2;i++)for(let j=0;j<2;j++)R(j?'#72d54c':'#ff7020',x+i*.163,.411,z+j*.18,.077,.077,.156,6)
  if(e.stall>=2){
   for(const i of [-1,1])B(wood,x+i*.391,.455,z-.19,.064,.91,.064)
   for(let j=-2;j<=2;j++)B(j%2?cream:'#9240ea',x+j*.207,.926,z-.075,.208,.086,.578,.18)
  }
  if(e.stall>=3)for(let j=0;j<2;j++)R(j?'#f72e66':gold,x+.53,.212,z+j*.29,.076,.155,.442)
 }
 if(e.bakery)B('#ecc476',0,.051,2.09,3.4,.022,.35)
 if(e.town)B('#ecc476',.628,.05,1.57,3.18,.021,.228)
 for(let i=0;i<54;i++){
  const t=rnd()*6.28,x=Math.cos(t)*size*4.19,z=Math.sin(t)*size*3.87
  if(Math.abs(x)<1.1||Math.abs(z)<.55||reserved(x,z))continue
  if(i%3)tree(x,z,.32+rnd()*.4)
  else R(slate,x,.108,z,.113,.269,.274,6)
 }
 for(let i=0;i<175;i++){
  let x=rnd()*8-4,z=rnd()*7-3.5
  if(Math.hypot(x,z)<3.8*size)B(i%5?'#94d65a':'#ffe078',x,.018,z,.084,.047,.082)
 }
 for(const [id,[x,z]] of Object.entries(plots)){
  const l=e[id]
  if(l&&id!=='town'){
   const n=Math.hypot(x,z)
   B('#eec27b',x/2,.047,z/2,.206,.021,n,0,Math.atan2(x,z))
  }
  if(!l){
   R('#b6dc64',x,.032,z,.572,.571,.06,12)
   for(const i of [-1,1])B(wood,x+.418*i,.144,z+.157,.06,.24,.066)
   continue
  }
  if(id==='bakery'||id==='smith'){
   B('#c59261',x,.042,z,1.64,.065,1.38)
   if(id==='bakery')bakery(x,z,l)
   else smith(x,z,l)
   continue
  }
  if(l>1&&id!=='town'&&id!=='castle'){
   for(let j=0;j<Math.min(7,l-1);j++){
    const t=j*.632+.18
    const xx=x+Math.cos(t)*.824,zz=z-Math.sin(t)*.807
    if(!reserved(xx,zz))house(xx,zz,.313,navy)
   }
  }
  if(id==='forest'){
   for(let i=0;i<Math.min(25,8+l*2);i++){
    const t=i*2.4,r=.9*Math.sqrt(rnd())
    const xx=x+Math.cos(t)*r,zz=z+Math.sin(t)*r
    if(!reserved(xx,zz))tree(xx,zz,.63+rnd()*.72)
   }
   house(x+.334,z+.44,.52,'#cb4935')
  }else if(id==='town'){
   const n=Math.min(52,3+l*3)
   for(let i=0;i<n;i++){
    const t=i*2.397,r=.23+Math.sqrt(i)*.232,xx=x+Math.cos(t)*r,zz=z+Math.sin(t)*r
    if(zz>1.21||zz< -1.27||reserved(xx,zz))continue
    if(l>=7&&i%4===0){
     let h=.54+rnd()*.86
     B(cream,xx,h/2,zz,.32,h,.34)
     for(let j=.19;j<h;j+=.18)B(navy,xx,j,zz+.176,.241,.074,.024)
     R(navy,xx,h+.18,zz,.013,.311,.43,4)
    }else house(xx,zz,.32+rnd()*.142,[navy,'#bf432c','#258697'][i%3])
   }
  }else if(id==='castle'){
   const w=Math.min(1.24,.91+l*.069),roof=styles[e.decor?.roof]?.roof||navy
   B(slate,0,.267,z,2*w,.518,1.24*w)
   house(0,z,.98*w,roof)
   for(const i of [-1,1])for(const j of [-1,1]){
    const xx=.821*i*w,zz=z+j*.486*w
    R(cream,xx,.62*w,zz,.251*w,.317*w,1.28*w)
    R(roof,xx,1.55*w,zz,.012,.353*w,.704*w)
    B(slate,xx,1.034*w,zz+.254*w,.078,.216,.028)
   }
   B(wood,0,.254,z+.64*w,.313,.479,.064)
   for(let k=-2;k<=2;k++)B(cream,k*.28*w,.596,z+.55*w,.142,.22,.185)
   flag(0,1.26*w,z)
   if(e.treasury){
    const h=.842+Math.min(e.treasury,5)*.103
    R(cream,-1.16,h/2,-1.74,.329,.406,h)
    R(gold,-1.16,h+.261,-1.74,.087,.461,.546)
    B(navy,-1.16,h-.28,-1.407,.143,.32,.06)
   }
   if(e.garden){
    B('#20996c',1.08,.073,-1.74,1.13,.126,.72)
    R('#52ddff',1.08,.163,-1.74,.23,.235,.11)
    for(let i=0;i<Math.min(e.garden+1,4);i++){
     const x=1.08+(i%2?-.372:.372),zz=-1.74+(i>1?-.178:.178)
     R('#147650',x,.25,zz,.198,.143,.334)
     R('#ff60a1',x,.454,zz,.145,.19,.184)
    }
   }
  }else if(id==='market'){
   for(let j=-1;j<=1;j++){
    B(wood,x+j*.51,.217,z,.45,.404,.664)
    for(let i=-2;i<3;i++)B(i%2?cream:'#fb4a37',x+j*.51+i*.099,.53,z,.1,.136,.729,.19)
   }
  }else if(id==='port'){
   for(let i=0;i<13;i++)B(wood,x,.025,z+i*.196,.79,.194,.182)
   for(let i of [-1,1])B(wood,x+i*.34,-.305,z+2.36,.107,1.524,.127)
   house(x-.438,z,.627,navy)
   if(!e.trade)boat(1.018,5.28,1)
   if(l>=2)for(let i=0;i<7;i++)B(wood,x+.424+i*.182,.026,z+1.693,.174,.187,.724)
   if(l>=3){
    B(gold,x+1.28,.731,z+1.683,.148,1.388,.139)
    B(gold,x+1.486,1.439,z+1.683,1.31,.134,.138,0,0,.31)
    B(wood,x+2.07,1.16,z+1.683,.054,.889,.053)
    B('#cf573d',x+2.07,.602,z+1.683,.384,.288,.393)
   }
  }else{
   house(x,z,.844,id==='mill'?'#bf432c':slate)
   if(id==='mill'){
    for(let j=0;j<4;j++){
     const t=.61+j*Math.PI/2
     B(cream,x+.416*Math.sin(t),.84+.416*Math.cos(t),z+.411,.146,.78,.062,0,0,-t)
    }
   }else for(let j=0;j<2;j++)R(rock,x+.37+j*.241,.72,z-.137,.11,.153,1.44)
  }
 }
 // One permanent footprint per district, independent of the purchased level.
 for(const [id,[x,z]] of built){
  const h=.48+Math.min(.41,Math.log2(e[id])*.084)
  B(slate,x,.069,z,.951,.137,.848)
  if(id==='quarry'){
   for(let i=0;i<3;i++){
    B(['#8792a9','#b3bac3','#ede5d7'][i],x,.21+i*.157,z-i*.141,.963-i*.076,.17,.846-i*.253)
   }
   if(e.quarry>=2){
    B(wood,x-.31,.644,z,.106,.944,.106)
    B(gold,x,1.12,z,.894,.092,.114)
    B(slate,x+.298,.887,z,.029,.46,.033)
    B(cream,x+.298,.603,z,.263,.186,.25)
   }
   if(e.quarry>=3)for(let i=0;i<3;i++)B(cream,x-.32+i*.27,.363,z+.33,.253,.133,.189)
   continue
  }
  if(id==='mine'){
   R(rock,x,.482,z,.288,.705,.926,7)
   R('#745459',x,.514,z-.027,.066,.692,1.21,5)
   for(let i=0;i<4;i++)R(gold,x+.23*Math.sin(i*2),.919+.134*Math.cos(i*2),z+.158*Math.cos(i*2),.11,.162,.23,5)
   B('#221726',x,.356,z+.51,.477,.452,.121)
   for(const i of [-1,1])B(wood,x+i*.255,.358,z+.586,.098,.483,.088)
   B('#f9a351',x,.624,z+.571,.727,.123,.198)
   if(e.mine>=2){
    B(slate,x+.174,.196,z+.702,.374,.186,.244)
    R(gold,x+.174,.313,z+.702,.071,.179,.14,6)
   }
   if(e.mine>=3)flag(x-.11,1.1,z)
   continue
  }
  if(id==='lab'){
   R(navy,x,.405,z,.421,.484,.643,8)
   R('#45edf2',x,.497,z,.452,.452,.125,8)
   R(cream,x,.746,z,.491,.446,.149,8)
   R('#7d4ccf',x,.853,z,.331,.373,.095,8)
   if(e.lab>=2)for(const i of [-1,1])R(gold,x+.441*i,.693,z,.055,.077,.94,6)
   continue
  }
  B(id==='arsenal'?slate:cream,x,h/2+.1,z,.79,h,.682)
  for(let i=-1;i<=1;i++)B(navy,x+.217*i,.28,z+.353,.115,.224,.044)
  const y=h+.154
  if(id==='vault'){
   B(navy,x,y,z,.994,.125,.915)
   for(let i=-1;i<=1;i++)R(cream,x+i*.291,y/2,z+.416,.056,.061,h+.101,6)
   B(gold,x,y+.081,z,.72,.068,.569)
   R(navy,x,y+.148,z,.244,.244,.091,8)
   B(cream,x,y+.227,z,.103,.116,.17)
   B(cream,x,y+.227,z,.35,.077,.071)
  }else if(id==='jeweller'){
   B('#571889',x,y,z,.95,.131,.812)
   for(let i=0;i<Math.min(3,e.jeweller);i++){
    const r=i?.178:.346,xx=x+(i===1?-.321:i===2?.321:0),zz=z+(i?.186:-.095)
    R(['#0bc0c9','#ee174d','#1560df'][i],xx,y+.094+r*.52,zz,r,.01,r*1.08,6)
    R(['#74f9ff','#ff7095','#658aff'][i],xx,y+.094+r*1.34,zz,r*.572,r,r*.56,6)
   }
  }else if(id==='petstore'){
   // A violet roof with a gold paw, ears and a turquoise habitat.
   B('#743cc1',x,y,z,.98,.14,.87)
   R(gold,x,y+.09,z+.07,.15,.15,.065,7)
   for(let i=-1;i<=1;i++)R(gold,x+.177*i,y+.09,z-.16+.05*Math.abs(i),.066,.066,.065,6)
   if(e.petstore>=2)for(const side of [-1,1])R('#fb96dc',x+.36*side,y+.153,z-.23,.016,.127,.29,4)
   if(e.petstore>=3){
    R('#0db8c7',x,y+.16,z,.215,.389,.25,8)
    R(gold,x,y+.342,z,.151,.171,.13,6)
    R('#82fff5',x,y+.508,z,.016,.116,.221,6)
   }
  }else if(id==='academy'){
   R('#2967db',x,y+.14,z,.193,.716,.34,4)
   flag(x,y+.25,z)
  }else if(id==='infirmary'){
   B('#03776e',x,y,z,.92,.134,.844)
   B(cream,x,y+.079,z,.65,.05,.18)
   B(cream,x,y+.079,z,.18,.05,.651)
  }else if(id==='arsenal'){
   B('#bd3c24',x,y,z,.91,.122,.793)
   for(let i=-1;i<=1;i++){
    R('#1d2946',x+.21*i,y+.2,z,.096,.115,.627,7,.63)
    R(gold,x+.21*i,y+.412,z+.154,.108,.108,.067,7,.63)
   }
  }else if(id==='exchange'){
   R('#8b5aa1',x,y+.058,z,.342,.71,.178,4)
   for(let i=0;i<3;i++)R(gold,x+.083*i,y+.177+.094*i,z,.272,.272,.083,8)
  }else{
   for(let i=-2;i<=2;i++)B(i%2?cream:navy,x+i*.183,y,z,.183,.105,.828,.22)
   R('#eb4426',x+.216,y+.242,z-.224,.091,.091,.376)
  }
 }
 decorate(e,B,R,add)
 return finish()
}
export function stopIsland(){
 clearInterval(timer)
 timer=undefined
}
export function mapIsland(e,rect,pins,outer=false,petSave=null){
 stopIsland()
 // The camera can move when the selection changes. Only rebuild geometry after construction.
 const keys=petSave?Object.keys(pens):outer?Object.keys(outerPlots):['land',...Object.keys(plots),...Object.keys(landmarks),'beacon','garden','treasury','stall','miller','trade','decor']
 const key=(petSave?'haven':outer?'outer':'main')+JSON.stringify(keys.map(id=>e[id]))
 if(key!==signature){
  if(mesh){scene.remove(mesh);mesh.geometry.dispose()}
  mesh=new T.Mesh(petSave?makeHaven(e):outer?makeOuter(e):make(e),surface);scene.add(mesh)
  signature=key
 }
 workers.visible=!petSave
 residents.visible=!!petSave
 if(petSave)pets??=havenLife(residents,surface)
 else life??=islandLife(workers,surface,landmarks.lab)
 const inset=petSave||outer
 const scale=inset?Math.min(rect.width/13.3,Math.max(1,rect.height-55)/10.9):Math.min(rect.width/(e.trade?13.7:12.7),rect.height/(e.trade?11.9:10.9))
 const x=rect.left+rect.width/2,y=rect.top+rect.height/2+(inset?9:0)
 Object.assign(cam,{left:-x/scale,right:(innerWidth-x)/scale,top:y/scale,bottom:(y-innerHeight)/scale})
 cam.updateProjectionMatrix()
 const frame=()=>{
  if(petSave)pets(petSave,performance.now()/1000)
  else life(e,performance.now()/1000,outer?outerPlots:null)
  renderer.render(scene,cam)
 }
 frame()
 const moving=petSave?petSave.island.sanctuary:outer?Object.keys(outerPlots).some(id=>e[id]):e.town||e.smith||e.trade
 if(moving&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
  timer=setInterval(frame,66)
 for(let [id,pin] of Object.entries(pins)){
  if(pin.hidden)continue
  if(petSave){
   const [xx,z]=pens[id]
   pin.style.left=x+xx*scale+'px'
   pin.style.top=y+(z*.8+(z>0?1.44:-2.41))*scale+'px'
   continue
  }
  if(outer){
   const [xx,z]=outerPlots[id]
   pin.style.left=x+xx*scale+'px'
   pin.style.top=y+(z*.8+1.522)*scale+'px'
   continue
  }
  const [xx,z]=plots[id]
  const offset=id==='smith'||id==='bakery'?1.36:.735
  pin.style.left=x+(xx+(e[id]?(Math.sign(xx)||1)*offset:0))*scale+'px'
  pin.style.top=y+(z*.8-(e[id]?.52:.26))*scale+'px'
 }
}
