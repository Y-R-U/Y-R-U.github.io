import * as T from '../../lib/three/0.160.0/three.module.js'
export const colours=['#1272ff','#ed1746','#00c1a4','#9346ff','#ff891b']
export const weapons=['Carbine','Repeater','Sun cannon']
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
  for(let i of gun===1?[-1,1]:[0]){
   let x=-.245+i*.083,r=gun===2?.169:.076
   R(ink,x,.696,.908,r,r,.373,8,Math.PI/2)
   R(gun?gold:light,x,.696,1.051,r*1.19,r*1.19,.123,8,Math.PI/2)
   R(ink,x,.696,1.121,r*.91,r*.91,.023,8,Math.PI/2)
   R(gun?'#ff6500':glow,x,.696,1.136,r*.53,r*.53,.012,8,Math.PI/2)
  }
 }
 return finish()
}

// Vehicles share a chassis, wheel hubs, paint scheme and optics. Each is baked once.
export function machine(id,paint){
 const {box:B,ring:R,add,finish}=build(),cyan='#50ffff',glass='#103458',tyre='#101a31'
 const side=Math.PI/2
 const enemy=id==='ram'||id==='mortar'
 function wheel(x,y,z,r){
  const sign=Math.sign(x)||1
  R(tyre,x,y,z,r,r,.19,10,0,0,side)
  R(steel,x+sign*.1,y,z,r*.68,r*.68,.02,8,0,0,side)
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
