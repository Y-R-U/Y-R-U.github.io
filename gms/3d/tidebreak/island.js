import * as T from '../../lib/three/0.160.0/three.module.js'
import {build} from './models.js?v=2'
import {renderer} from './scene.js?v=2'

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
let mesh
const sand='#ffe69a',pine='#006b60',wood='#995535',cream='#fff0bd',slate='#445b79',navy='#14509a',gold='#ffc143'
function make(e){
 let seed=4733
 const rnd=()=>((seed=seed*16807%2147483647)/2147483647)
 const {box:B,ring:R,add,finish}=build()
 // The camera pulls back after the initial expansions to keep the full coast visible.
 const size=Math.min(1.08,.85*1.1**(Math.max(0,e.land-1)*.5))
 const rock='#8b6557'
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
   B(wood,x+.168,.147,z+.87,.309,.281,.241)
   B(iron,x+.168,.343,z+.87,.526,.134,.185)
  }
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
 boat(4.68,3.89,.84);boat(-4.64,-3.29,.66)
 for(let i=0;i<54;i++){
  const t=rnd()*6.28,x=Math.cos(t)*size*4.19,z=Math.sin(t)*size*3.87
  if(Math.abs(x)<1.1||Math.abs(z)<.55)continue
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
    house(x+Math.cos(t)*.824,z-Math.sin(t)*.807,.313,navy)
   }
  }
  if(id==='forest'){
   for(let i=0;i<Math.min(25,8+l*2);i++){
    const t=i*2.4,r=.9*Math.sqrt(rnd())
    tree(x+Math.cos(t)*r,z+Math.sin(t)*r,.63+rnd()*.72)
   }
   house(x+.334,z+.44,.52,'#cb4935')
  }else if(id==='town'){
   const n=Math.min(52,3+l*3)
   for(let i=0;i<n;i++){
    const t=i*2.397,r=.23+Math.sqrt(i)*.232,xx=x+Math.cos(t)*r,zz=z+Math.sin(t)*r
    if(l>=7&&i%4===0){
     let h=.54+rnd()*.86
     B(cream,xx,h/2,zz,.32,h,.34)
     for(let j=.19;j<h;j+=.18)B(navy,xx,j,zz+.176,.241,.074,.024)
     R(navy,xx,h+.18,zz,.013,.311,.43,4)
    }else house(xx,zz,.32+rnd()*.142,[navy,'#bf432c','#258697'][i%3])
   }
  }else if(id==='castle'){
   const w=Math.min(1.24,.91+l*.069)
   B(slate,0,.267,z,2*w,.518,1.24*w)
   house(0,z,.98*w,navy)
   for(const i of [-1,1])for(const j of [-1,1]){
    const xx=.821*i*w,zz=z+j*.486*w
    R(cream,xx,.62*w,zz,.251*w,.317*w,1.28*w)
    R(navy,xx,1.55*w,zz,.012,.353*w,.704*w)
    B(slate,xx,1.034*w,zz+.254*w,.078,.216,.028)
   }
   B(wood,0,.254,z+.64*w,.313,.479,.064)
   for(let k=-2;k<=2;k++)B(cream,k*.28*w,.596,z+.55*w,.142,.22,.185)
   flag(0,1.26*w,z)
  }else if(id==='market'){
   for(let j=-1;j<=1;j++){
    B(wood,x+j*.51,.217,z,.45,.404,.664)
    for(let i=-2;i<3;i++)B(i%2?cream:'#fb4a37',x+j*.51+i*.099,.53,z,.1,.136,.729,.19)
   }
  }else if(id==='port'){
   for(let i=0;i<13;i++)B(wood,x,.025,z+i*.196,.79,.194,.182)
   for(let i of [-1,1])B(wood,x+i*.34,-.305,z+2.36,.107,1.524,.127)
   house(x-.438,z,.627,navy);boat(1.018,5.28,1)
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
 return finish()
}
export function mapIsland(e,rect,pins){
 if(mesh){scene.remove(mesh);mesh.geometry.dispose()}
 mesh=new T.Mesh(make(e),surface);scene.add(mesh)
 const scale=Math.min(rect.width/12.7,rect.height/10.9)
 const x=rect.left+rect.width/2,y=rect.top+rect.height/2
 Object.assign(cam,{left:-x/scale,right:(innerWidth-x)/scale,top:y/scale,bottom:(y-innerHeight)/scale})
 cam.updateProjectionMatrix()
 renderer.render(scene,cam)
 for(let [id,pin] of Object.entries(pins)){
  const [xx,z]=plots[id]
  const offset=id==='smith'||id==='bakery'?1.36:.735
  pin.style.left=x+(xx+(e[id]?(Math.sign(xx)||1)*offset:0))*scale+'px'
  pin.style.top=y+(z*.8-(e[id]?.52:.26))*scale+'px'
 }
}
