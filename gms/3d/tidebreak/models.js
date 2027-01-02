import * as T from '../../lib/three/0.160.0/three.module.js'
export {weapons} from './arsenal.js?v=19'
export const colours=['#1272ff','#ed1746','#00c1a4','#9346ff','#ff891b']
const ink='#13203b',steel='#425574',light='#a8c6dc',gold='#ffad29',cream='#fff4ce'
// Bake the kit into one non-indexed mesh. Local height shading keeps seams dark.
export function build(){
 const p=[],n=[],c=[],stride=[]
 function add(g,color,x,y,z,rx=0,ry=0,rz=0,leg=0){
  if(g.index)g=g.toNonIndexed()
  g.rotateX(rx).rotateY(ry).rotateZ(rz)
  let {position:a,normal:b}=g.attributes,col=new T.Color(color)
  g.computeBoundingBox()
  for(let i=0;i<a.count;i++){
   p.push(a.getX(i)+x,a.getY(i)+y,a.getZ(i)+z)
   n.push(b.getX(i),b.getY(i),b.getZ(i))
   let k=.69+.31*(a.getY(i)-g.boundingBox.min.y)/(g.boundingBox.max.y-g.boundingBox.min.y||1)
   c.push(col.r*k,col.g*k,col.b*k)
   stride.push(leg)
  }
 }
 function box(color,x,y,z,w,h,d,...r){add(new T.BoxGeometry(w,h,d),color,x,y,z,...r)}
 function ring(color,x,y,z,t,b,h,s=8,...r){add(new T.CylinderGeometry(t,b,h,s,1,false,Math.PI/s),color,x,y,z,...r)}
 function finish(){
  let g=new T.BufferGeometry()
  for(let [name,v,size] of [['position',p,3],['normal',n,3],['color',c,3],['stride',stride,1]])g.setAttribute(name,new T.Float32BufferAttribute(v,size))
  return g
 }
 return {box,ring,add,finish}
}
export function soldier(suit,gun=0,boss=false,lite=false,guard=false){
 const {box:B,ring:R,finish}=build(),trim=boss?gold:cream,glow=boss?'#ff5200':'#50ffff'
 const dark='#202940'
 if(lite){
  // A six-sided helmet and colour blocks read at less than 12 pixels.
  B(ink,0,.22,0,.49,.43,.32)
  B(suit,0,.63,0,.91,.48,.55)
  R(ink,0,1.08,0,.48,.44,.4,6)
  R(suit,0,1.365,0,.28,.53,.31,6)
  B(glow,0,1.12,.42,.46,.075,.045)
  return finish()
 }
 for(let i of [-1,1]){
  B(ink,i*.151,.18,0,.245,.36,.29,0,0,0,i)
  {
   B(steel,i*.151,.103,.052,.26,.15,.36,0,0,0,i)
   B(suit,i*.151,.249,.14,.2,.145,.08,0,0,0,i)
   B(gold,i*.151,.139,.222,.14,.039,.03,0,0,0,i)
  }
 }
 R(suit,0,.598,0,.406,.298,.51,8)
 B(ink,0,.406,0,.61,.108,.47)
 B(gold,0,.41,.25,.15,.096,.05)
 R(ink,0,.858,0,.36,.401,.135)
 // Layered helmet with a recessed glass faceplate and raised central stripe
 R(ink,0,1.148,0,.464,.42,.438,10)
 R(suit,0,1.347,0,.386,.51,.225,10)
 R(suit,0,1.489,0,.229,.39,.09,10)
 R(gold,0,1.241,0,.513,.51,.048,10)
 B(glow,0,1.135,.426,.46,.064,.055)

 // Brow, cheek bolts and a stepped gorget
 R(steel,0,.899,0,.374,.421,.065)
 for(let i of [-1,1]){
  B(light,i*.313,1.083,.362,.04,.043,.039,0,i*.63)
  B(steel,i*.253,.53,.231,.155,.088,.101)
  B(ink,i*.47,.589,.245,.148,.157,.18)
 }
 B(cream,0,1.148,.456,.368,.02,.01)
 B(dark,0,1.015,.396,.247,.127,.122)
 for(let i of [-1,0,1])B(ink,.057*i,1.018,.463,.023,.075,.018)
 B(trim,0,1.537,0,.104,.015,.42)
 for(let i of [-1,1]){
  B(trim,0,1.482,.29*i,.105,.035,.19,.47*i)
  B(trim,0,1.349,.418*i,.104,.248,.029,.47*i)
  B(suit,i*.31,1.051,.271,.17,.238,.135,-.15,i*.63)
  R(steel,i*.456,1.102,0,.143,.143,.072,8,0,0,Math.PI/2)
  R(gold,i*.499,1.102,0,.084,.084,.026,8,0,0,Math.PI/2)
  B(ink,i*.412,.637,0,.23,.335,.285)
  R(suit,i*.45,.79,0,.16,.246,.207)
  R(gold,i*.45,.683,0,.246,.244,.051)
  B(cream,i*.451,.81,.177,.114,.045,.036)
  B(suit,i*.408,.578,.196,.239,.22,.34,.18,-i*.32)
  B(ink,i*.34,.604,.366,.199,.198,.2)
  B(steel,i*.234,.434,.251,.115,.141,.082)
  B(gold,i*.155,.757,.342,.28,.064,.047,0,0,i*.39)
 }
 B(ink,0,.65,-.328,.49,.46,.24)
 B(steel,0,.66,-.447,.421,.367,.08)
 for(let i of [-1,1])B(gold,i*.142,.669,-.49,.049,.367,.024)
 B(glow,0,.713,-.498,.173,.066,.031)
 if(guard){
  for(let i of [-1,1]){
   R(gold,i*.47,.9,0,.16,.265,.185)
   R(suit,i*.47,.985,0,.117,.162,.09)
   B(gold,i*.275,.307,.126,.098,.273,.195)
  }
  B(gold,0,1.592,-.03,.099,.156,.622)
  B(suit,0,1.656,-.03,.077,.083,.532)
 }
 if(boss){
  for(let i of [-1,1]){
   R(gold,i*.55,1.387,0,.089,.148,.35,6,0,0,-i*1.02)
   R(cream,i*.715,1.624,0,.008,.101,.387,6,0,0,-i*.15)
   R(dark,i*.535,.529,.295,.32,.282,.434)
   R(gold,i*.535,.605,.295,.324,.321,.082)
   R(suit,i*.535,.36,.295,.303,.257,.24)
   R(gold,i*.49,.989,0,.009,.104,.308,5,0,0,-i*.38)
   B(gold,i*.145,1.195,.46,.34,.068,.075,0,0,i*.28)
  }
  R(gold,0,1.522,0,.34,.293,.131)
  for(let j=0;j<6;j++)R(gold,.28*Math.sin(j*1.047),1.674,.28*Math.cos(j*1.047),0,.093,.224,4)
  B(glow,0,1.51,.333,.119,.119,.053,0,0,.785)
  // The regent's sunburst mantle, furnace core and paired siege fists.
  const bronze='#c86516', ruby='#ff3509', ivory='#fff1b3'
  R(ink,0,.711,.369,.218,.212,.145,12,Math.PI/2)
  R(gold,0,.711,.457,.19,.211,.055,12,Math.PI/2)
  R(bronze,0,.711,.502,.157,.168,.043,12,Math.PI/2)
  R(ruby,0,.711,.539,.119,.15,.047,12,Math.PI/2)
  R(ivory,0,.711,.57,.066,.106,.046,8,Math.PI/2)
  for(let j=0;j<10;j++){
   const a=j*Math.PI/5
   B(ivory,Math.sin(a)*.179,.711+Math.cos(a)*.179,.492,.024,.037,.015,0,0,-a)
  }
  for(let i of [-1,1]){
   // Laminated shoulder plates with gold edging and a line of spikes
   for(let j=0;j<3;j++){
    const x=i*(.653-j*.026),y=.782+j*.106,w=.377-j*.042
    R(j===2?suit:dark,x,y,.035,w*.89,w,.143,10,0,0,-.14*i)
    R(gold,x,y-.057,.035,w,w+.012,.036,10,0,0,-.14*i)
    R(cream,i*(.82-j*.036),y+.014,.292-j*.025,.023,.026,.028,6,Math.PI/2)
   }
   for(let j=0;j<3;j++){
    const x=i*(.872-j*.123),y=.968+j*.078,z=-.07+j*.098
    R(bronze,x,y,z,.108,.123,.091,8,0,0,-i*.61)
    R(ivory,x+i*.096,y+.136,z,.002,.093,.301,8,0,0,-i*.61)
   }
   for(let j=0;j<4;j++){
    const x=i*(.32+j*.14)
    B(dark,x,.334,.577,.133,.228,.141,.15)
    B(bronze,x,.364,.655,.119,.144,.063,.15)
    B(gold,x,.412,.681,.097,.064,.029,.15)
   }
   R(ink,i*.551,.634,.61,.158,.158,.165,10,Math.PI/2)
   R(gold,i*.551,.634,.712,.134,.148,.059,10,Math.PI/2)
   R(ruby,i*.551,.634,.751,.108,.111,.036,10,Math.PI/2)
   R(ivory,i*.551,.634,.782,.056,.094,.043,10,Math.PI/2)
   B(suit,i*.21,.177,.079,.326,.263,.438)
   B(gold,i*.21,.221,.294,.329,.095,.043)
   B(ink,i*.21,.066,.125,.351,.108,.487)
   for(let j=0;j<3;j++){
    B(bronze,i*(.224+.031*j),1.043-.062*j,.383,.155,.058,.08,0,i*.48,i*.38)
   }
   R(gold,i*.267,1.432,.255,.053,.068,.124,6,Math.PI/2)
   R(ruby,i*.267,1.432,.332,.034,.047,.042,6,Math.PI/2)
  }
  for(let j=-5;j<=5;j++){
   const a=j*.236
   B(bronze,Math.sin(a)*.718,.878+Math.cos(a)*.718,-.357,.111,.547,.089,0,0,-a)
   R(gold,Math.sin(a)*.969,.878+Math.cos(a)*.969,-.357,.002,.114,.27,5,0,0,-a)
  }
 }else{
  // Offset stock and a second grip
  B(ink,-.156,.624,.443,.51,.127,.142)
  B(steel,-.245,.695,.545,.24,.211,.539)
  B(gun?gold:suit,-.245,.724,.55,.253,.102,.384)
  B(ink,-.245,.812,.576,.144,.077,.26)
  B(glow,-.245,.823,.663,.079,.061,.092)
  if(gun>=5)advancedGun(gun,B,R)
  else if(gun===3){
   // Spear launcher with an exposed bolt, swept barbs and split guide rails.
   const aqua='#00dfd4'
   for(const i of [-1,1]){
    B(ink,-.245+i*.099,.705,.891,.08,.146,.472)
    B(aqua,-.245+i*.103,.78,.91,.075,.033,.376)
    B(gold,-.245+i*.128,.689,1.077,.057,.125,.073)
    B(aqua,-.245+i*.097,.712,1.231,.078,.062,.275,0,-i*.55)
   }
   R(cream,-.245,.712,1.02,.044,.044,.445,6,Math.PI/2)
   R(light,-.245,.712,1.31,.001,.114,.281,5,Math.PI/2)
  }else if(gun===4){
   // Violet induction stack, insulated fork and electric tips.
   const violet='#9d49ff'
   R(ink,-.245,.696,.906,.118,.118,.462,6,Math.PI/2)
   for(let j=0;j<5;j++)R(j%2?glow:violet,-.245,.696,.788+j*.075,.151,.151,.048,5,Math.PI/2)
   for(const i of [-1,1]){
    B(light,-.245+i*.16,.696,1.038,.079,.134,.395,0,-.13*i)
    B(ink,-.245+i*.145,.696,1.167,.095,.152,.117)
    B(glow,-.245+i*.127,.696,1.249,.089,.094,.116,0,-.32*i)
   }
  }else for(let i of gun===1?[-1,1]:[0]){
   let x=-.245+i*.083,r=gun===2?.169:.076,sides=gun===1?6:8
   R(ink,x,.696,.908,r,r,.373,sides,Math.PI/2)
   R(gun?gold:light,x,.696,1.051,r*1.19,r*1.19,.123,sides,Math.PI/2)
   R(ink,x,.696,1.121,r*.91,r*.91,.023,sides,Math.PI/2)
   R(gun?'#ff6500':glow,x,.696,1.136,r*.53,r*.53,.012,sides,Math.PI/2)
  }
 }
 return finish()
}

// Keep the special weapon assemblies under 220 triangles including optics.
// Faces forward along +Z with the receiver centred over the hand.
function advancedGun(gun,B,R){
 const x=-.245,y=.696,face=Math.PI/2
 const sleeve=(c,z,r,h,t=r)=>R(c,x,y,z,t,r,h,6,face)
 const sides=[-1,1]
 if(gun===5){
  // Fuel tanks, flared heat shield and amber pilot flame.
  for(const i of sides){
   R('#ff4111',i*.226,.689,-.513,.104,.104,.451,6)
   R(steel,i*.226,.926,-.513,.068,.094,.055,6)
  }
  sleeve(ink,.936,.094,.399)
  sleeve('#ff701b',1.051,.111,.176,.17)
  sleeve(ink,1.141,.157,.037)
  sleeve('#ffd01b',1.202,.092,.143,0)
 }else if(gun===6){
  // Extra-long linear accelerator with two exposed turquoise rails.
  for(const i of sides){
   B(steel,x+i*.097,y,1.127,.082,.191,.784)
   B('#28fff7',x+i*.096,y+.102,1.119,.061,.03,.694)
   B(ink,x+i*.114,y,1.46,.102,.213,.097)
   B(light,x+i*.113,y,1.521,.094,.145,.041)
  }
  for(let j=0;j<4;j++)B(gold,x,y,.799+j*.144,.297,.062,.041)
  B('#aaffff',x,y,1.053,.043,.077,.57)
 }else if(gun===7){
  // Green plasma bottle inside an open four-rib cage.
  sleeve(ink,.832,.161,.165)
  sleeve('#70ff23',1.018,.135,.314)
  for(const a of sides)for(const b of sides)B(steel,x+a*.117,y+b*.117,1.018,.058,.058,.359)
  sleeve(ink,1.194,.195,.117)
  sleeve('#a3ff1b',1.271,.151,.053,.124)
  sleeve(cream,1.31,.094,.034)
 }else if(gun===8){
  // Four red-tipped micro-rockets in a box pod.
  B(ink,x,y,.931,.421,.416,.421)
  for(const i of sides){
   B('#e02953',x,y+i*.201,.93,.429,.051,.25)
   for(const j of sides){
    R(light,x+i*.103,y+j*.101,1.179,.094,.094,.109,6,face)
    R('#ff2046',x+i*.103,y+j*.101,1.31,0,.095,.171,5,face)
   }
  }
 }else if(gun===9){
  // A suspended black core surrounded by two pairs of magnet claws.
  sleeve(ink,.843,.173,.215)
  sleeve('#dd55ff',1.064,.107,.165,.14)
  sleeve(ink,1.166,.141,.111,.083)
  for(let j=0;j<4;j++){
   const a=j*face,dx=Math.sin(a),dy=Math.cos(a)
   B('#7630c9',x+dx*.197,y+dy*.197,1.028,.098,.101,.407,0,0,-a)
   B('#ff65ff',x+dx*.172,y+dy*.172,1.238,.086,.141,.079,0,0,-a)
  }
 }else{
  // Solar lens and three folded white reflectors.
  sleeve(gold,.982,.115,.451)
  sleeve(ink,1.211,.168,.097)
  sleeve('#fff65c',1.279,.136,.053)
  R('#ffffff',x,y,1.324,.069,.069,.055,5,face)
  for(let j=0;j<3;j++){
   const a=j*2*Math.PI/3,dx=Math.sin(a),dy=Math.cos(a)
   B(cream,x+dx*.155,y+dy*.155,1.052,.144,.068,.571,-.254,0,-a)
   B(gold,x+dx*.229,y+dy*.229,1.329,.15,.083,.075,-.254,0,-a)
   B('#ff7f00',x+dx*.198,y+dy*.198,1.091,.067,.02,.265,-.254,0,-a)
  }
 }
}

// Vehicles share a chassis, wheel hubs, paint scheme and optics. Each is baked once.
export function machine(id,paint){
 if(id==='heli'||id==='mech'||id==='hover')return heavy(id,paint)
 if(id==='kraken'||id==='colossus'||id==='stormdragon'||id==='necromancer')return titan(id)
 if(id==='stealth')return stealth(paint)
 if(['angel','phoenix','leech','wisp','viper','turtle'].includes(id))return familiar(id,paint)
 if(id==='crab')return ironclaw()
 if(id==='eel')return stormcoil()
 const {box:B,ring:R,add,finish}=build(),cyan='#50ffff',glass='#103458',tyre='#101a31'
 const side=Math.PI/2
 const enemy=id==='ram'||id==='mortar'
 function wheel(x,y,z,r){
  const sign=Math.sign(x)||1
  const segments=id==='rockets'?7:10
  R(tyre,x,y,z,r,r,.19,segments,0,0,side)
  R(steel,x+sign*.1,y,z,r*.68,r*.68,.02,segments-2,0,0,side)
  R(gold,x+sign*.118,y,z,r*.35,r*.35,.03,6,0,0,side)
 }
 function barrel(x,y,z,r,l){
  R(steel,x,y,z,r,r,l,8,side)
  R(gold,x,y,z+l*.42,r*1.24,r*1.24,l*.18,8,side)
  R(ink,x,y,z+l*.52,r,r,.04,8,side)
  R(enemy?'#ff4618':cyan,x,y,z+l*.55,r*.54,r*.54,.029,8,side)
 }
 if(id==='dragon'){
  R(paint,0,.68,-.08,.34,.17,.99,8,side)
  R(gold,0,.56,.13,.23,.15,.59,7,side)
  R(paint,0,.91,.44,.35,.29,.37,8)
  B(paint,0,.8,.783,.43,.17,.36)
  B(ink,0,.71,.76,.41,.052,.33)
  B(gold,0,.65,.74,.4,.073,.34)
  R(paint,0,.74,-.9,.17,.025,.93,7,1.84)
  for(let j=0;j<6;j++)R(gold,0,1.02-j*.032,.26-j*.22,.004,.095,.24,5,-.48)
  for(let i of [-1,1]){
   B(cyan,.188*i,.965,.688,.128,.069,.07,0,i*.41,i*.32)
   B(ink,.13*i,.881,.867,.052,.036,.09)
   R(cream,.218*i,1.197,.31,.006,.096,.514,6,-.71,0,-i*.36)
   for(let j of [0,1]){
    B(paint,.235*i,.463,.26-j*.57,.145,.27,.195,-.59)
    for(let k of [-1,1])R(cream,.235*i+.044*k,.33,.394-j*.57,0,.049,.153,4,side)
   }
   for(let j=0;j<4;j++){
    const a=new T.Vector3(.18*i,.84,.14)
    const b=new T.Vector3(i*(1.54-.175*j),1.16-.126*j,.25-.348*j)
    const c=new T.Vector3(i*(1.365-.175*j),1.034-.126*j,-.098-.348*j)
    const mid=b.clone().lerp(c,.5).lerp(a,.14)
    for(const pair of [[b,mid],[mid,c]]){
     const geo=new T.BufferGeometry().setFromPoints([a,...pair,a,...pair.reverse()])
     geo.computeVertexNormals()
     add(geo,j%2?paint:'#e94921',0,0,0,0,0,0,2) // membrane
    }
    const shaft=b.clone().sub(a),midpoint=a.clone().lerp(b,.5)
    const bone=new T.CylinderGeometry(.016,.049,shaft.length(),5)
    bone.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),shaft.normalize()))
    add(bone,gold,...midpoint.toArray(),0,0,0,2)
   }
  }
 }else if(id==='rockets'){
  // Six-wheel missile carrier, stabilised launch rack and armoured cab.
  B(ink,0,.347,0,1.13,.318,1.83)
  B(paint,0,.555,0,1.234,.202,1.94)
  B(steel,0,.358,.964,1.18,.132,.128)
  B(glass,0,.75,.688,1.047,.38,.54,.134)
  B(paint,0,.954,.66,1.151,.086,.605)
  B(gold,0,.772,.967,.061,.283,.047,.134)
  B(ink,0,.747,-.254,.774,.256,1.069)
  const pitch=1.107
  // Adjacent sleeves share a radius, so interior end caps stay invisible.
  function sleeve(color,x,y,z,len){
   add(new T.CylinderGeometry(.19,.19,len,6,1,true,Math.PI/6),color,x,y,z,pitch)
  }
  for(const i of [-1,1]){
   for(const z of [-.68,-.087,.592])wheel(i*.568,.264,z,.264)
   B(gold,i*.559,.603,0,.133,.079,1.947)
   B(cream,i*.415,.551,.984,.172,.081,.037)
   B(paint,i*.515,.775,.48,.089,.339,.169)
   B(steel,i*.441,.895,-.328,.11,.498,.398)
   R(gold,i*.517,.926,-.328,.143,.143,.092,6,0,0,side)
   // Each launcher carries three rockets. White tips and scarlet collars
   // show between the rails, with individual exhausts visible from behind.
   for(const j of [-1,0,1]){
    const x=.37*j,y=1.197+i*.176,z=-.229-i*.088
    sleeve(ink,x,y-.236,z-.472,.175)
    sleeve(paint,x,y,z,.884)
    sleeve(gold,x,y+.213,z+.426,.077)
    sleeve(ink,x,y+.25,z+.5,.096)
    R('#ef2841',x,y+.279,z+.558,.146,.193,.145,6,pitch)
    R(cream,x,y+.368,z+.736,0,.146,.267,6,pitch)
    R(steel,x,y-.279,z-.558,.191,.15,.063,6,pitch)
    R('#ff5b18',x,y-.296,z-.592,.079,.079,.024,5,pitch)
   }
  }
 }else if(id==='jet'){
  R(paint,0,.52,0,.16,.27,1.79,8,side)
  R(cream,0,.52,1.143,.004,.16,.51,8,side)
  R(glass,0,.679,.237,.045,.163,.757,8,1.75)
  for(const i of [-1,1]){
   B(paint,i*.61,.48,-.09,1.27,.085,.53,0,i*.56)
   B(gold,i*1.085,.489,-.39,.126,.1,.53,0,i*.56)
   B(paint,i*.349,.53,-.84,.76,.065,.345,0,i*.32)
   B(paint,i*.245,.779,-.81,.07,.52,.337,-.39,0,-i*.24)
   B(gold,i*.297,.986,-.889,.08,.083,.332,-.39,0,-i*.24)
   R(ink,i*.193,.489,-.741,.149,.14,.577,8,side)
   R(cyan,i*.193,.489,-1.042,.105,.101,.038,8,side)
   barrel(i*.62,.405,.043,.061,.685)
  }
 }else if(id==='bike'){
  for(const z of [-.53,.53])wheel(0,.25,z,.25)
  B(steel,0,.394,0,.32,.28,1.02)
  B(paint,0,.561,.107,.403,.279,.963,-.12)
  B(cyan,0,.632,.609,.206,.079,.05)
  B(ink,0,.694,-.19,.337,.147,.435)
  B(paint,0,.951,-.095,.449,.494,.361,.36)
  R(ink,0,1.256,.075,.295,.274,.31)
  R(paint,0,1.43,.075,.217,.32,.146)
  B(cyan,0,1.277,.341,.344,.067,.04)
  for(const i of [-1,1]){
   B(ink,i*.249,.653,-.084,.166,.533,.316,-.47)
   B(paint,i*.255,.968,.236,.141,.172,.52,.48)
   barrel(i*.23,.58,.29,.066,.73)
  }
 }else{
  const jeep=id==='jeep'
  B(ink,0,.288,0,1.14,.371,1.44)
  B(paint,0,.52,0,1.231,.254,1.52)
  for(const i of [-1,1]){
   if(!jeep){
    B(tyre,i*.563,.25,0,.31,.48,1.67)
    for(let j=0;j<10;j++)B(steel,i*.563,.271,j*.171-.77,.33,.525,.05)
    B(paint,i*.57,.554,0,.35,.129,1.68)
   }
   for(const z of jeep?[-.507,.507]:[-.594,-.2,.2,.594])wheel(i*.613,.257,z,jeep?.261:.201)
   B(cream,i*.466,.534,.772,.176,.092,.04)
   B('#ff411a',i*.466,.534,-.772,.17,.085,.048)
   B(gold,i*.419,.656,.04,.074,.02,1.41)
  }
  if(jeep||id==='digger'||id==='dozer'){
   B(glass,0,.87,-.149,.882,.469,.694)
   B(paint,0,1.13,-.149,.999,.096,.827)
   for(const i of [-1,1])for(const z of [-.469,.172])B(steel,.43*i,.89,z,.064,.487,.076)
   for(let j=-2;j<=2;j++)B(ink,j*.12,.485,.769,.05,.217,.051)
   if(jeep){
    R(ink,0,1.23,-.21,.193,.243,.134)
    barrel(0,1.326,.187,.082,.881)
   }
  }else{
   R(steel,0,.693,0,.498,.526,.123)
   R(paint,0,.907,-.05,.446,.578,.37)
   R(gold,0,1.089,-.05,.441,.457,.048)
   R(ink,0,1.158,-.153,.237,.258,.104)
   B(enemy?'#ff4b1c':cyan,0,1.17,.086,.255,.055,.047)
   if(id==='ram'){
    // Tall crest, armoured jaw and forward tusks distinguish the ram from above.
    R(paint,0,1.219,0,.272,.419,.302,10)
    B(ink,0,1.13,.352,.68,.295,.26)
    for(const i of [-1,1]){
     B('#ff6a00',i*.159,1.191,.489,.245,.075,.037,0,0,i*.28)
     R(gold,i*.409,1.096,.071,.141,.177,.369,7,0,0,-i*.679)
     R(cream,i*.543,1.395,.144,.005,.141,.442,7,.38,0,-i*.194)
     R(gold,i*.654,.643,.991,.022,.18,.831,6,1.12)
    }
    for(let j=-2;j<=2;j++){
     B(cream,j*.101,.976,.481,.057,.138,.052)
     B(gold,0,1.378,j*.137,.104,.135,.124)
    }
   }else if(id==='mortar'){
    for(const i of [-1,1]){
     B(steel,i*.641,.961,-.278,.413,.534,.851)
     B(gold,i*.641,1.137,-.278,.446,.068,.882)
     for(const j of [-1,1]){
      R(ink,i*.641,1.26,-.288+j*.204,.175,.175,.118)
      R('#ff4509',i*.641,1.328,-.288+j*.204,.096,.096,.034)
     }
     barrel(i*.261,.913,.869,.203,1.39)
     R(gold,i*.261,.913,1.193,.219,.219,.097,8,side)
    }
   }
   else barrel(0,.922,.835,.12,1.22)
  }
  if(id==='dozer'||id==='ram'){
   B(steel,0,.356,.966,1.874,.579,.163,-.16)
   B(gold,0,.651,.916,1.925,.096,.187,-.16)
   for(let j=-4;j<=4;j++){
    B(j%2?ink:gold,j*.191,.398,1.052,.138,.289,.035,-.16,0,-.28)
    R(cream,j*.203,.147,1.165,.006,.107,enemy?.571:.272,4,side)
   }
  }
  if(id==='digger'){
   B(paint,.325,1.373,.219,.232,.224,1.24,-.69)
   B(gold,.325,1.282,.972,.197,1.112,.179,-.545)
   B(steel,.325,.726,1.216,.657,.469,.273,.35)
   for(let j=-2;j<=2;j++)B(cream,.325+j*.132,.47,1.173,.072,.231,.117,.51)
  }
 }
 return finish()
}

// Tapered links share endpoints, including where a limb changes direction.
function link(add,color,from,to,r0,r1,sides=6,part=0){
 const a=new T.Vector3(...from),b=new T.Vector3(...to)
 const dir=b.clone().sub(a)
 const g=new T.CylinderGeometry(r1,r0,dir.length(),sides)
 g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize()))
 add(g,color,...a.lerp(b,.5).toArray(),0,0,0,part)
}

function ironclaw(){
 const {box:B,ring:R,add,finish}=build()
 const red='#fa3029',ruby='#a11032',ember='#ff7015',sun='#ffef72',dark='#241331'
 // Nested carapace with a turbine and cooling fins.
 for(const [color,y,r,t,h] of [[dark,.57,.48,.59,.31],[ruby,.766,.59,.673,.137],[gold,.86,.68,.68,.064],[red,1.007,.68,.535,.241],[ruby,1.155,.535,.365,.092]]){
  add(new T.CylinderGeometry(t,r,h,10).scale(1.14,1,.94),color,0,y,-.135)
 }
 R(dark,0,1.22,-.13,.317,.34,.109,10)
 R(gold,0,1.282,-.13,.253,.262,.046,10)
 R(ember,0,1.315,-.13,.211,.212,.043,10)
 R(cream,0,1.35,-.13,.114,.166,.031,8)
 for(let j=-2;j<=2;j++)B(ink,0,.9+j*.055,-.722,.43,.03,.1,-.34)
 B(dark,0,.853,.435,.966,.398,.252)
 B(steel,0,.63,.461,.655,.213,.22)
 for(let j=-2;j<=2;j++)B(ink,j*.107,.64,.579,.066,.147,.055)
 for(const i of [-1,1]){
  // Six articulated legs with armoured knees and pointed tarsal claws.
  for(let j=0;j<3;j++){
   const knee=[i*(1.07-.08*j),.71+.053*j,.18-.443*j]
   const ankle=[i*(1.34-.073*j),.22,.34-.594*j]
   link(add,steel,[i*.42,.558,.06-.24*j],knee,.085,.132)
   link(add,red,knee,ankle,.14,.089)
   link(add,dark,ankle,[ankle[0]+i*.067,.006,ankle[2]+.061],.104,0)
   R(ruby,...knee,.141,.132,.183,7)
   R(gold,knee[0],knee[1]+.11,knee[2],.09,.1,.067,6)
   R(ink,...ankle,.103,.084,.083,6)
  }
  // Angry recessed optics, brow horns and jaw hooks.
  B(ember,i*.228,.914,.562,.375,.153,.085,0,0,i*.29)
  B(sun,i*.196,.913,.606,.226,.086,.02,0,0,i*.29)
  B(red,i*.254,1.075,.48,.57,.139,.33,0,0,i*.27)
  R(cream,i*.493,1.283,.371,0,.125,.394,6,-.37,0,-i*.46)
  link(add,gold,[i*.384,.739,.478],[i*.264,.495,.765],.099,0)
  for(let j=0;j<3;j++)R(gold,i*.575,1.102,-.345+j*.176,.043,.059,.063,6,0,0,-i*.55)
  // All vertices on the articulated arm carry stride tag 3.
  const claw=(c,a,b,r,t)=>link(add,c,a,b,r,t,7,3)
  const pivot=[i*.78,.777,.23],palm=[i*.979,.879,.723]
  claw(steel,pivot,palm,.13,.17)
  R(dark,...pivot,.202,.21,.307,8,0,0,0,3)
  R(gold,pivot[0],.932,pivot[2],.138,.156,.052,8,0,0,0,3)
  R(ruby,...palm,.349,.279,.31,9,0,0,0,3)
  R(red,i*.979,1.091,.723,.247,.352,.173,9,0,0,0,3)
  R(gold,i*.979,1.183,.723,.123,.129,.066,8,0,0,0,3)
  R(ink,i*.979,1.223,.723,.079,.085,.028,6,0,0,0,3)
  for(const side of [-1,1]){
   const bend=[i*(.968+side*.26),1.038+side*.157,1.101+side*.053]
   claw(red,[i*(.959+side*.11),.91,.782],bend,.192,.146)
   claw(ember,bend,[i*(.956+side*.198),1.129+side*.192,1.252+side*.069],.15,.103)
   claw(cream,[i*(.956+side*.198),1.129+side*.192,1.252+side*.069],[i*(.923+side*.054),1.248+side*.082,1.401+side*.039],.109,0)
   claw(gold,bend,[i*(.967+side*.122),1.054+side*.093,bend[2]+.055],.057,0)
  }
 }
 return finish()
}

function stormcoil(){
 const {box:B,ring:R,add,finish}=build()
 const deep='#251163',indigo='#5338c9',purple='#a256ff',aqua='#00c9ff',white='#a9ffff'
 const spine=new T.CatmullRomCurve3([
  [-1.04,.13,-.63],[-.97,.15,.04],[-.62,.16,.552],[.15,.18,.68],
  [.778,.214,.433],[.856,.222,-.214],[.29,.253,-.674],[-.412,.289,-.527],
  [-.567,.397,.035],[-.218,.574,.384],[.337,.706,.211],[.46,.88,-.201],
  [.058,1.152,-.434],[-.329,1.331,-.254],[-.188,1.448,.014],[0,1.515,.214]
 ].map(p=>new T.Vector3(...p)))
 // Concentric taper and luminous bands beneath overlapping scales.
 const n=38
 const radius=u=>.04+.203*(1-Math.pow(1-u,4))
 const shaft=(color,p,q,r,t,sides=7)=>link(add,color,p,q,r,t,sides,4)
 for(let j=0;j<n;j++){
  const a=j/n,b=(j+1)/n,r=radius(a)
  const p=spine.getPointAt(a),q=spine.getPointAt(b),v=q.clone().sub(p).normalize()
  const behind=p.clone().addScaledVector(v,-r*.36)
  shaft(j%3===0?indigo:deep,behind.toArray(),q.toArray(),r*.88,radius(b)*1.1)
  if(j%2===0){
   shaft(a<.5?purple:aqua,q.clone().addScaledVector(v,-.035).toArray(),q.toArray(),r*1.108,r*1.126)
   const out=new T.Vector3(p.x,.2,-.24+p.z).normalize()
   shaft(a<.47?aqua:white,p.clone().addScaledVector(out,r*.66).toArray(),p.clone().addScaledVector(out,r*1.73).addScaledVector(v,-.115).toArray(),r*.49,0,4)
  }
 }
 // Forked tail, flared cheek fins and swept horns.
 for(const i of [-1,1]){
  shaft(aqua,[-1.04,.13,-.61],[-1.059+i*.232,.267,-.973],.121,0,4)
  for(let j=0;j<4;j++){
   const root=[i*.225,1.535-.068*j,.221],tip=[i*(.898-.063*j),1.972-j*.21,-.217]
   shaft(j%2?indigo:purple,root,tip,.187,0,4)
   shaft(aqua,[i*.281,root[1]+.072,.319],tip,.053,0,5)
  }
  shaft(gold,[i*.201,1.643,.153],[i*.427,1.881,-.106],.114,.072)
  shaft(white,[i*.427,1.881,-.106],[i*.581,2.064,-.366],.074,0)
 }
 // Flattened skull and open fanged jaws.
 const skull=(color,x,y,z,w,h,d,tilt=0)=>add(new T.SphereGeometry(1,10,6).scale(w,h,d),color,x,y,z,tilt,0,0,4)
 skull(indigo,0,1.519,.26,.416,.342,.466)
 skull(deep,0,1.322,.592,.31,.148,.354)
 skull(purple,0,1.2,.626,.278,.088,.359,.25)
 skull('#ff4889',0,1.264,.699,.189,.04,.257,.25)
 skull(indigo,0,1.506,.674,.31,.166,.337)
 for(const i of [-1,1]){
  B(deep,i*.233,1.642,.584,.28,.165,.138,0,i*.54,i*.305,4)
  B(white,i*.24,1.642,.637,.179,.091,.083,0,i*.54,i*.305,4)
  B(aqua,i*.217,1.746,.528,.362,.058,.183,0,i*.56,i*.306,4)
  B(deep,i*.094,1.599,.91,.058,.047,.073,0,0,0,4)
  shaft(cream,[i*.163,1.43,.854],[i*.169,1.193,.903],.051,0)
  for(let j=0;j<3;j++)shaft(cream,[i*.24,1.247,.54+j*.09],[i*.242,1.343,.544+j*.09],.039,0,5)
 }
 R(gold,0,1.825,.292,.108,.159,.121,6,.29,0,0,4)
 R(white,0,1.919,.31,.002,.095,.117,5,.29,0,0,4)
 return finish()
}

// Two-sided facets for folded airfoils and flexible wing membranes.
function facet(add,color,p,q,r,part=0){
 const [a,b,c]=[p,q,r].map(point=>new T.Vector3(...point))
 const g=new T.BufferGeometry().setFromPoints([a,b,c,c,b,a])
 g.computeVertexNormals()
 add(g,color,0,0,0,0,0,0,part)
}
function stealth(paint){
 const {box:B,ring:R,add,finish}=build()
 const night='#18273e',slate='#34425c',aqua='#38faff'
 const nose=[0,.49,1.345],ridge=[0,.747,.02],keel=[0,.366,-.012],stern=[0,.49,-.982]
 for(const i of [-1,1]){
  const shoulder=[i*.394,.52,.373],intake=[i*.406,.521,-.845]
  const tip=[i*1.284,.54,-.586],wing=[i*1.091,.505,-.723],notch=[i*.765,.52,-.49]
  for(const [a,b,c,col] of [
   [nose,shoulder,ridge,slate],[nose,shoulder,keel,night],[ridge,shoulder,intake,night],
   [ridge,intake,stern,slate],[keel,shoulder,intake,ink],[keel,intake,stern,night],
   [shoulder,tip,notch,slate],[tip,wing,notch,paint],[shoulder,notch,intake,night]
  ])facet(add,col,a,b,c)
  // Dark trapezoidal nacelles, blue plasma slots and canted stabilisers.
  B(night,i*.337,.534,-.429,.338,.243,1.179)
  B(steel,i*.336,.552,-1.031,.347,.174,.109)
  B(ink,i*.337,.557,-1.1,.306,.122,.052)
  B(aqua,i*.337,.557,-1.135,.237,.051,.033)
  B(ink,i*.349,.601,.159,.235,.094,.062,.09)
  const a=[i*.407,.621,-.329],b=[i*.681,.996,-.904],c=[i*.654,.956,-1.11],d=[i*.412,.607,-.953]
  facet(add,night,a,b,d)
  facet(add,paint,b,c,d)
  link(add,paint,[i*.342,.544,.414],[i*1.24,.541,-.566],.035,.012,4)
  link(add,aqua,[i*.391,.555,.34],[i*.68,.555,.027],.016,.015,4)
  R(steel,i*.638,.438,-.239,.052,.062,.64,6,Math.PI/2)
  R(cream,i*.638,.437,.158,.001,.054,.175,6,Math.PI/2)
 }
 add(new T.SphereGeometry(1,8,5).scale(.184,.135,.443),'#13acda',0,.684,.322,.194)
 B(ink,0,.63,-.46,.176,.104,.617,.243)
 for(let j=0;j<3;j++)B(steel,0,.727-j*.039,-.348-j*.147,.203,.03,.066,.243)
 return finish()
}

// Companions keep one mesh per skin. Wing feathers and bat membranes use
// the same shoulder hinge as Emberwing, and diagonal feet share the walk cycle.
function familiar(id,paint){
 const {box:B,ring:R,add,finish}=build()
 const ice='#50ffff',snow='#e3fbff',blue='#1988eb',night='#1c1747'
 function orb(c,x,y,z,w,h,d,part=0){
  const small=Math.max(w,h,d)<.119
  add(new T.SphereGeometry(1,small?6:8,small?4:5).scale(w,h,d),c,x,y,z,0,0,0,part)
 }
 const rod=(c,a,b,r,s,part=0)=>link(add,c,a,b,r,s,5,part)
 const halo=(c,x,y,z,r,w,rx=0,ry=0,rz=0)=>add(new T.TorusGeometry(r,w,4,14),c,x,y,z,rx,ry,rz)
 function eyes(x,y,z,r,c=ink){
  for(const i of [-1,1]){
   orb(c,i*x,y,z,r,r*1.23,r*.77)
   B(snow,i*x-.012,y+r*.5,z+r*.659,r*.52,r*.57,r*.28)
  }
 }
 const sides=[-1,1]
 if(id==='angel'||id==='phoenix'){
  const bird=id==='phoenix',red='#ea1938',amber='#ff650b',sun='#ffef63'
  for(const i of sides){
   // Overlapping, tapered rows of pinions fan out from a bent wing.
   const root=[i*.18,.84,-.096],bend=[i*.74,1.127,-.181]
   rod(bird?red:blue,root,bend,.11,.171,2)
   for(let j=0;j<6;j++){
    const x=1.555-.139*j,y=1.532-.203*j,z=-.202-.097*j
    const base=[i*(.704-j*.082),1.095-j*.055,-.156]
    const mid=[i*(x-.216),y-.138+j*.048,z+.038]
    rod(bird?red:blue,base,mid,.146,.105,2)
    rod(bird?amber:ice,mid,[i*x,y,z],.112,0,2)
    rod(bird?sun:snow,[base[0],base[1],-.068],[mid[0],mid[1],mid[2]+.073],.103,0,2)
   }
   rod(gold,root,[i*.783,1.24,-.039],.061,.094,2)
  }
  if(bird){
   orb(red,0,.695,.033,.293,.291,.535)
   orb(amber,0,.753,.331,.243,.273,.307)
   orb(red,0,1.038,.462,.268,.271,.275)
   for(let j=-2;j<=2;j++){
    const x=j*.244,y=.633+.135*Math.abs(j),z=-1.406+.174*Math.abs(j)
    rod(amber,[0,.64,-.166],[x,y,z],.133,0)
    rod(sun,[0,.726,-.166],[x,y+.024,z+.187],.084,0)
   }
   for(const i of sides){
    rod(red,[i*.066,1.153,.412],[i*.156,1.502,.105],.099,0)
    rod(gold,[i*.049,1.166,.644],[i*.266,1.21,.514],.061,.019)
    rod(gold,[i*.124,.551,.126],[i*.166,.301,-.056],.061,.043)
    for(const j of sides)rod(cream,[i*.166,.301,-.056],[i*.166+j*.039,.26,.088],.041,0)
   }
   rod(sun,[0,1.194,.45],[0,1.615,.282],.088,0)
   eyes(.127,1.086,.664,.053)
   rod(gold,[0,.986,.643],[0,.89,.929],.122,.011)
  }else{
   // Hooded ice guardian with a gilded robe and a faceted crystal pendant.
   R(blue,0,.424,0,.178,.376,.491)
   R(snow,0,.473,0,.169,.372,.445)
   R(gold,0,.239,0,.358,.377,.047)
   R(paint,0,.75,0,.267,.175,.293)
   R(gold,0,.64,0,.206,.188,.072)
   orb(snow,0,1.168,0,.362,.383,.333)
   orb('#182860',0,1.139,.146,.302,.305,.269)
   eyes(.11,1.162,.39,.045,ice)
   for(const i of sides){
    rod(snow,[i*.193,.839,0],[i*.441,.631,.148],.103,.137)
    orb(gold,i*.453,.607,.171,.085,.086,.086)
    rod(gold,[i*.24,.882,.132],[0,.749,.265],.04,.037)
    rod(ice,[i*.248,1.04,.21],[i*.337,.635,.293],.095,0)
   }
   B(ice,0,.741,.282,.124,.124,.096,0,0,.785)
   B(gold,0,1.169,-.324,.136,.136,.043,0,0,.785)
   B(blue,0,1.169,-.349,.086,.086,.032,0,0,.785)
   halo(gold,0,1.676,0,.299,.037,Math.PI/2)
   R(ice,0,1.763,0,0,.077,.117,4)
  }
 }else if(id==='leech'){
  const wine='#921d66',lilac='#8b52dd',ruby='#ff1960'
  orb(night,0,.658,0,.254,.341,.268)
  orb(wine,0,.645,.103,.199,.274,.207)
  orb(night,0,.989,.071,.39,.325,.313)
  for(const i of sides){
   rod(lilac,[i*.24,1.129,.061],[i*.349,1.609,-.029],.166,.006)
   rod(ruby,[i*.225,1.195,.191],[i*.334,1.529,.032],.085,.001)
   B(ruby,i*.149,1.052,.357,.154,.074,.051,0,i*.229,i*.267)
   rod(cream,[i*.091,.892,.383],[i*.092,.714,.415],.048,0)
   rod(lilac,[i*.11,.449,.106],[i*.171,.298,-.055],.068,0)
   const wrist=[i*.731,1.262,-.046],root=[i*.18,.84,-.031]
   rod(lilac,root,wrist,.096,.069,2)
   rod(cream,wrist,[i*.825,1.443,.003],.058,0,2)
   const rays=[[1.51,.834],[1.221,.496],[.81,.365],[.431,.386],[.18,.84]].map(([x,y])=>[i*x,y,-.162])
   for(let j=0;j<rays.length-1;j++){
    const a=rays[j],b=rays[j+1],notch=[(a[0]+b[0])/2,(a[1]+b[1])/2+.137,-.157]
    facet(add,wine,wrist,a,notch,2)
    facet(add,'#c83279',wrist,notch,b,2)
    rod(lilac,wrist,a,j===0?.068:.031,.015,2)
   }
  }
  orb(lilac,0,.939,.363,.111,.06,.063)
  B(ruby,0,.594,.312,.161,.161,.065,0,0,.785)
  for(const i of sides)B(ruby,i*.064,.731,-.239,.085,.215,.036,0,0,-i*.62)
 }else if(id==='wisp'){
  orb(blue,0,.808,0,.397,.409,.382)
  orb(ice,0,.821,.086,.353,.371,.347)
  orb(ink,0,.813,.31,.288,.196,.14)
  eyes(.116,.823,.439,.048,ice)
  halo(gold,0,.8,0,.494,.029,1.14,0,.48)
  halo(ice,0,.8,0,.586,.014,1.231,0,-.774)
  for(const i of sides){
   const a=[i*.294,.852,.093],b=[i*.666,1.26,.076],c=[i*.584,.968,.045],d=[i*.91,1.003,.014]
   facet(add,'#ffed47',a,b,c)
   facet(add,gold,a,c,[i*.489,.769,.058])
   facet(add,'#ffff86',c,d,[i*.489,.769,.058])
   rod(blue,[i*.074,.946,-.15],[i*.348,1.316,-.619],.138,0)
   orb(ice,i*.52,.526,-.076,.056,.056,.056)
  }
  rod(blue,[0,.855,-.175],[0,1.296,-.716],.267,.137)
  rod(ice,[0,1.296,-.716],[0,1.554,-.709],.138,0)
 }else{
  const lizard=id==='viper',green=lizard?'#7ccf21':'#91b345',lime='#d5ff45',jade='#006665'
  const neck=lizard?.678:.746
  orb(green,0,.345,0,lizard?.332:.589,.237,.615)
  orb(green,0,.458,neck,.306,.269,.317)
  orb(lizard?lime:'#f0dd8b',0,.354,neck+.091,.281,.097,.306)
  eyes(.193,.545,neck+.185,.074)
  for(const i of sides){
   B(ink,i*.081,.427,neck+.302,.048,.031,.03)
   for(const j of sides){
    const w=lizard?.407:.464,z=j*.333
    rod(green,[i*.196,.325,z],[i*w,.192,z-.031],.114,.097,i*j)
    orb(green,i*w,.124,z,.137,.113,.177,i*j)
    for(let k=-1;k<=1;k++)rod(cream,[i*w+k*.062,.076,z+.072],[i*w+k*.084,.025,z+.231],.043,0,i*j)
   }
  }
  if(lizard){
   rod(green,[0,.354,-.328],[.202,.233,-.899],.224,.122,5)
   rod(green,[.201,.234,-.89],[.08,.154,-1.231],.123,.085,5)
   rod(lime,[.08,.154,-1.231],[-.251,.219,-1.45],.086,0,5)
   for(let j=0;j<8;j++){
    const y=j<2?.644:.554-.017*(j-2)
    rod(j%2?jade:lime,[0,y-.112,.602-j*.159],[0,y+.212,.458-j*.162],.11,0)
   }
   for(const i of sides){
    rod(jade,[i*.15,.62,.808],[i*.311,.691,.642],.069,.037)
    rod('#ff2d70',[0,.378,.994],[i*.062,.327,1.177],.019,0)
    for(let k=0;k<3;k++)orb(lime,i*.302,.406,k*.178-.168,.052,.061,.071)
   }
  }else{
   // Tide shield with a raised brass lip, tessellated shell and crest.
   R(gold,0,.428,-.086,.682,.652,.139,10)
   R(jade,0,.61,-.086,.457,.672,.296,10)
   for(let j=0;j<6;j++){
    const a=j*Math.PI/3
    const g=new T.CylinderGeometry(.199,.243,.118,6).rotateZ(-.411).rotateY(a)
    add(g,j%2?'#10be98':'#129589',.393*Math.cos(a),.726,-.086-.393*Math.sin(a))
   }
   R(gold,0,.832,-.086,.227,.281,.167,6)
   R(ice,0,.954,-.086,.091,.19,.139,6)
   rod(green,[0,.264,-.561],[0,.226,-.919],.124,0)
  }
 }
 return finish()
}

// Bosses stay in a single draw batch. Propagate the animation tag through
// the whole limb, including its jewellery and contrasting tip.
function titan(id){
 const {box:B,ring:R,add,finish}=build()
 const rod=(c,a,b,r,s,part=0)=>link(add,c,a,b,r,s,6,part)
 function oval(c,x,y,z,w,h,d,part=0){
  add(new T.SphereGeometry(1,10,6).scale(w,h,d),c,x,y,z,0,0,0,part)
 }
 const sides=[-1,1],face=Math.PI/2,black='#111428',cyan='#4affff'
 if(id==='kraken'){
  const teal='#008889',surf='#14d4b4',deep='#123157',coral='#ff518a'
  oval(teal,0,1.048,-.115,.718,.865,.64)
  oval(deep,0,.664,.035,.673,.382,.649)
  R(gold,0,1.66,-.125,.478,.561,.096,10)
  for(let j=-2;j<=2;j++){
   const a=j*.68
   R(gold,.491*Math.sin(a),1.746,-.125+.49*Math.cos(a),0,.087,.301,5)
   R(coral,j*.115,1.203,.525,.042,.01,.096,6,face)
  }
  for(const i of sides){
   oval(black,i*.276,1.001,.483,.236,.229,.161)
   oval('#ffac14',i*.268,.992,.531,.182,.173,.146)
   B(black,i*.253,.992,.675,.056,.242,.033)
   B(cream,i*.286,1.035,.698,.044,.043,.011)
   B(surf,i*.297,1.172,.545,.554,.151,.155,0,i*.19,i*.35)
   rod(gold,[i*.12,.795,.631],[0,.506,.903],.117,.002)
   // Four different curls per side. The outside tentacles lift overhead.
   for(const [j,path] of [
    [[.45,.547,.056],[.968,.44,.218],[1.287,.78,.113],[1.289,1.363,-.004],[1.124,1.574,.166],[.961,1.482,.233],[1.017,1.304,.253]],
    [[.412,.378,.22],[.588,.211,.776],[.986,.174,.926],[1.232,.341,.689],[1.138,.641,.622],[.96,.575,.731]],
    [[.107,.577,.418],[.256,.359,.838],[.139,.213,1.05],[.307,.164,1.213],[.515,.216,1.175],[.468,.317,1.052]],
    [[.218,.464,-.275],[.694,.248,-.488],[.984,.137,-.815],[.629,.155,-1.041],[.412,.29,-.795],[.592,.44,-.731]]
   ].entries()){
    const curve=new T.CatmullRomCurve3(path.map(([x,y,z])=>new T.Vector3(i*x,y,z)))
    // A continuous six-sided tube keeps the curved limbs watertight.
    const count=j===0?19:14
    const arm=new T.TubeGeometry(curve,count,1,6,false)
    const pos=arm.attributes.position
    for(let k=0;k<=count;k++){
     const t=k/count,a=curve.getPointAt(t),r=.21*(1-t)
     for(let q=0;q<=6;q++){
      const ix=k*7+q
      const p=new T.Vector3().fromBufferAttribute(pos,ix).sub(a).multiplyScalar(r).add(a)
      pos.setXYZ(ix,p.x,p.y,p.z)
     }
     if(k%2===1&&k>1&&k<count-1)R(coral,a.x,a.y,a.z+r*.879,r*.529,r*.58,r*.46,5,face,0,0,6)
    }
    add(arm,j===2?deep:teal,0,0,0,0,0,0,6)
   }
  }
 }else if(id==='colossus'){
  const rock='#38304a',slate='#634960',lava='#ff4a00',flare='#fff654'
  R(black,0,.866,0,.726,.441,.842,8)
  R(lava,0,.606,0,.57,.525,.093,8)
  R(rock,0,1.201,0,.66,.707,.315,8)
  R(black,0,1.476,0,.453,.378,.455,6)
  R(rock,0,1.744,0,.342,.494,.165,6)
  for(const [c,z,r] of [[gold,.61,.361],[black,.65,.308],[lava,.711,.25],[flare,.753,.131]]){
   R(c,0,1.026,z,r*.857,r,.1,8,face)
  }
  for(const i of sides){
   const x=.912*i
   B(rock,i*.276,.394,-.017,.395,.678,.476,0,0,-i*.118,i)
   B(black,i*.316,.141,.098,.526,.268,.679,0,0,0,i)
   B(lava,i*.311,.284,.239,.463,.05,.212,0,0,0,i)
   B(flare,i*.178,1.544,.388,.285,.078,.092,0,0,i*.265)
   B(slate,i*.223,1.657,.368,.485,.142,.174,0,0,i*.242)
   for(let j=0;j<3;j++){
    const a=[i*(.586+j*.227),1.254-j*.063,-.061]
    rod(slate,a,[a[0]+i*.192,2.031-j*.181,-.213],.211,.013)
    B(rock,i*(.505+j*.207),1.309-j*.071,.144,.296,.439,.636,.03,i*.085,-i*.25)
    B(lava,i*(.505+j*.207),1.233-j*.071,.464,.249,.057,.039,0,0,-i*.25)
   }
   B(black,x,.98,0,.395,.642,.402)
   R(rock,x,.629,.286,.329,.446,.699,8,0,0,0,7)
   R(lava,x,.745,.286,.386,.403,.093,8,0,0,0,7)
   R(slate,x,.893,.286,.339,.417,.166,8,0,0,0,7)
   B(lava,x,.482,.639,.633,.383,.141,0,0,0,7)
   for(let j=-1;j<=1;j++){
    B(rock,x+j*.218,.514,.714,.191,.414,.189,.111,0,0,7)
    B(gold,x+j*.218,.607,.825,.122,.123,.059,0,0,.785,7)
    B(steel,i*(.206-.045*j),1.331+j*.043,.394,.111,.167,.124,0,0,i*.298)
   }
  }
 }else if(id==='stormdragon'){
  const indigo='#3e2398',blue='#165fec',sky='#55d4ff'
  oval(indigo,0,.758,-.058,.428,.484,.663)
  rod(blue,[0,.787,.155],[0,1.366,.456],.379,.294)
  for(let j=0;j<4;j++)R(sky,0,.568+j*.139,.372+j*.077,.218,.205,.152,8,-.083)
  oval(blue,0,1.437,.496,.429,.343,.418)
  B(indigo,0,1.182,.891,.47,.141,.501,.089)
  B(black,0,1.276,.884,.49,.112,.486)
  B(blue,0,1.39,.863,.565,.177,.592)
  rod(blue,[0,.693,-.479],[0,.364,-1.414],.225,.014,5)
  rod(gold,[0,.435,-1.241],[0,.731,-1.544],.111,0,5)
  for(const i of sides){
   for(const j of [-1,1]){
    B(indigo,i*.296,.387,j*.359,.221,.542,.265,-.27,0,0,i*j)
    B(blue,i*.32,.149,j*.359+.136,.271,.251,.342,0,0,0,i*j)
    for(const k of sides)rod(cream,[i*.312+k*.066,.139,j*.359+.26],[i*.312+k*.066,.033,j*.359+.455],.067,0,i*j)
   }
   rod(indigo,[i*.283,1.574,.342],[i*.604,1.952,-.093],.158,.006)
   rod(gold,[i*.368,1.681,.215],[i*.526,2.047,.13],.079,0)
   B(black,i*.232,1.527,.824,.285,.158,.114,0,i*.309,i*.296)
   B(cyan,i*.231,1.541,.872,.209,.09,.079,0,i*.309,i*.296)
   B(sky,i*.212,1.673,.724,.49,.083,.184,0,i*.297,i*.33)
   B(black,i*.119,1.451,1.162,.077,.051,.033)
   rod(cream,[i*.173,1.337,1.085],[i*.19,1.129,1.168],.056,0)
   const root=[i*.316,1,-.021],joint=[i*.982,1.546,-.251]
   rod(blue,root,joint,.117,.081,9)
   rod(cyan,joint,[i*1.128,1.873,-.245],.087,0,9)
   const fan=[[1.742,1.358,-.55],[1.513,.967,-.749],[1.241,.714,-.979],[.861,.582,-1.067],[.344,.935,-.187]].map(([x,y,z])=>[i*x,y,z])
   for(let k=0;k<4;k++){
    const p=fan[k],q=fan[k+1],v=[(p[0]+q[0])/2,(p[1]+q[1])/2+.114,(p[2]+q[2])/2+.061]
    facet(add,indigo,joint,p,v,9)
    facet(add,blue,joint,v,q,9)
    rod(k===0?gold:sky,joint,p,.063,.014,9)
    rod(cyan,p,v,.018,.024,9)
   }
  }
 }else{
  const plum='#5f176f',amethyst='#ad39ed',ghost='#51ff91'
  R(black,0,.604,0,.266,.534,1.124,10)
  R(plum,0,.872,0,.517,.306,.561,10)
  R(gold,0,.677,0,.406,.394,.064,10)
  oval(plum,0,1.467,-.048,.51,.519,.437)
  oval(black,0,1.439,.153,.457,.435,.364)
  oval(cream,0,1.455,.374,.341,.31,.248)
  B(cream,0,1.237,.493,.39,.204,.157)
  B(black,0,1.328,.619,.064,.073,.036,0,0,.785)
  for(let j=-2;j<=2;j++)B(black,.066*j,1.177,.57,.026,.091,.036)
  for(const i of sides){
   B(black,i*.143,1.46,.589,.206,.149,.067,0,i*.276,i*.289)
   B(ghost,i*.141,1.449,.629,.109,.077,.045,0,i*.276,i*.289)
   rod(gold,[i*.24,1.705,.302],[i*.566,2.069,.072],.112,0)
   rod(plum,[i*.343,1.03,.033],[i*.875,.922,.452],.146,.209)
   R(gold,i*.888,.93,.478,.217,.236,.072,8,1.237)
   oval(cream,i*.917,.947,.579,.146,.123,.132)
   for(let k=0;k<3;k++){
    const x=i*(.406+.104*k)
    B(amethyst,x,1.144-.09*k,.04,.272,.129,.563,0,0,-i*.23)
    R(gold,x,1.227-.09*k,.078,0,.085,.316,6,0,0,-i*.715)
    rod(ghost,[i*(.264+.125*k),.104,-.19],[i*(.433+.151*k),.655+k*.145,-.449],.096,0,8)
   }
   rod(gold,[i*.321,.125,.353],[i*.101,.926,.38],.039,.033)
   rod(gold,[i*.344,1.103,.273],[0,.886,.433],.041,.047)
  }
  B(ghost,0,.887,.459,.183,.183,.051,0,0,.785)
  R(gold,.946,.831,.634,.053,.046,1.597,7)
  add(new T.TorusGeometry(.259,.052,5,14),gold,.946,1.718,.634)
  oval(ghost,.946,1.722,.64,.131,.15,.137,8)
  oval(ghost,-.919,1.285,.594,.204,.205,.204,8)
  for(let j=-1;j<=1;j++)rod(ghost,[-.931+.105*j,1.363,.592],[-.831+j*.194,1.784-.169*Math.abs(j),.556],.106,0,8)
 }
 return finish()
}

// One baked mesh per vehicle. On the helicopter only the two rotor assemblies
// spin, on the walker the articulated stride tags move the plated legs.
function heavy(id,paint){
 const {box:B,ring:R,add,finish}=build()
 const cyan='#46fbff',glass='#11638a',night='#142541',flame='#ff5729',side=Math.PI/2
 function cannon(x,y,z,r,len,part=0){
  const tip=z+len*.5
  R(ink,x,y,z,r,r,len,6,side,0,0,part)
  R(gold,x,y,tip-.056,r*1.286,r*1.286,.143,6,side,0,0,part)
  R(cyan,x,y,tip+.023,r*.761,r*.761,.035,6,side,0,0,part)
 }
 if(id==='heli'){
  add(new T.SphereGeometry(1,10,7).scale(.378,.374,.709),paint,0,.616,.206)
  add(new T.SphereGeometry(1,8,5).scale(.341,.322,.381),glass,0,.733,.551)
  B(night,0,.747,.836,.052,.491,.075,.389)
  B(cyan,0,.513,.908,.168,.063,.057)
  R(paint,0,.79,-.747,.203,.071,1.083,7,1.808)
  B(paint,0,.996,-1.171,.083,.526,.215,-.32)
  B(gold,0,1.204,-1.244,.089,.097,.216,-.32)
  B(ink,0,.877,-.981,.801,.047,.184)
  R(steel,0,.952,0,.206,.301,.194)
  R(gold,0,1.109,0,.057,.075,.219,6)
  R(ink,0,1.221,0,.137,.154,.115,7)
  for(const i of [-1,1]){
   // Skids, sponsons, three-tube rocket pods and turbine outlets.
   B(steel,i*.293,.226,.056,.062,.366,.123,0,0,i*.319)
   B(ink,i*.325,.069,.079,.083,.095,1.153)
   B(ink,i*.325,.124,.734,.077,.085,.236,-.562)
   B(paint,i*.429,.563,.134,.616,.086,.369,0,i*.154)
   R(night,i*.633,.481,.206,.183,.177,.605,8,side)
   R(gold,i*.633,.481,.443,.186,.186,.047,8,side)
   for(let j=0;j<3;j++){
    const a=j*2*Math.PI/3
    R(flame,i*.633+.083*Math.sin(a),.481+.082*Math.cos(a),.555,0,.061,.141,6,side)
   }
   R(steel,i*.22,.841,-.176,.113,.142,.589,7,side)
   R(ink,i*.22,.841,-.486,.102,.102,.066,7,side)
   R(flame,i*.22,.841,-.522,.071,.071,.034,6,side)
  }
  cannon(0,.307,.674,.079,.526)
  for(let k=0;k<4;k++){
   const a=k*side
   B(night,.621*Math.sin(a),1.226,.621*Math.cos(a),.103,.026,1.112,0,a,0,12)
   B(gold,1.164*Math.sin(a),1.226,1.164*Math.cos(a),.114,.029,.148,0,a,0,12)
   B(cream,-.099,.94+.112*Math.cos(a),-1.193+.112*Math.sin(a),.037,.247,.065,a,0,0,13)
  }
  R(gold,-.106,.94,-1.193,.063,.062,.155,6,0,0,side)
 }else if(id==='mech'){
  R(ink,0,.757,0,.339,.263,.221,8)
  B(paint,0,1.033,0,.813,.463,.529)
  B(steel,0,.961,.26,.501,.211,.085)
  R(ink,0,1.418,0,.374,.308,.377,8)
  R(paint,0,1.642,0,.204,.399,.188,8)
  B(gold,0,1.49,.324,.519,.117,.057)
  B('#ffffa4',0,1.487,.359,.365,.049,.019)
  for(let k=-1;k<=1;k++)B(ink,k*.093,1.318,.305,.058,.119,.039)
  for(const i of [-1,1]){
   const x=i*.253,leg=i<0?10:11
   B(ink,x,.552,-.038,.258,.446,.275,.32,0,0,leg)
   B(steel,x,.295,.03,.279,.349,.295,-.29,0,0,leg)
   B(paint,x,.343,.203,.314,.276,.129,-.183,0,0,leg)
   B(gold,x,.345,.279,.198,.066,.041,0,0,0,leg)
   B(night,x,.089,.127,.341,.178,.561,0,0,0,leg)
   B(cyan,x,.088,.405,.177,.049,.026,0,0,0,leg)
   B(ink,i*.516,1.049,0,.264,.472,.303)
   B(paint,i*.549,1.303,0,.431,.356,.56,0,0,-i*.215)
   B(gold,i*.558,1.333,.29,.314,.068,.033,0,0,-i*.213)
   for(let k=-1;k<2;k++)B(night,i*.551,1.489,k*.134,.243,.043,.073,0,0,-i*.215)
   B(steel,i*.612,.826,.223,.379,.331,.491,0,0,0,7)
   cannon(i*.619,.826,.513,.142,.437,7)
   B(night,x,1.097,-.33,.238,.643,.284)
   B(cyan,x,1.074,-.484,.144,.323,.045)
   B(gold,i*.195,1.107,.283,.349,.074,.042,0,0,i*.421)
  }
 }else{
  // A twin-hulled destroyer, layered armour belts and a forward battery.
  R(night,0,.543,.018,.162,.383,1.814,7,side)
  B(paint,0,.742,-.121,.765,.216,1.218)
  B(gold,0,.836,.065,.819,.063,.642)
  B(glass,0,.958,-.326,.498,.268,.63,-.268)
  B(light,0,1.101,-.398,.563,.089,.534)
  B(cyan,0,1.001,-.017,.479,.07,.084)
  B(ink,0,1.217,-.541,.044,.238,.046)
  B(gold,0,1.345,-.541,.357,.067,.072)
  R(ink,0,.972,.359,.187,.256,.246,8)
  for(const i of [-1,1]){
   const x=i*.627
   cannon(i*.101,.997,.716,.064,.666)
   B(steel,x*.788,.558,-.197,.517,.264,1.462)
   R(paint,x,.486,.103,.199,.305,1.679,6,side)
   R(light,x,.486,1.083,.021,.201,.323,6,side)
   B(cyan,x,.717,-.021,.112,.059,1.367)
   B(night,i*.778,.442,-.047,.127,.106,1.432)
   B(cyan,i*.845,.448,-.186,.044,.037,1.021)
   B(paint,i*.647,.796,-.724,.102,.607,.304,-.38,0,-i*.29)
   B(gold,i*.715,1.032,-.82,.108,.101,.305,-.38,0,-i*.29)
   R(ink,x,.486,-.756,.291,.291,.149,7,side)
   R(cyan,x,.486,-.854,.216,.192,.089,7,side)
   R('#9ffbff',x,.486,-.973,.137,.01,.325,6,side,0,0,14)
   for(let j=0;j<4;j++)B(night,i*.375,.845,-.241-j*.118,.14,.059,.055)
  }
 }
 return finish()
}
