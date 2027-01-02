import * as T from '../../lib/three/0.160.0/three.module.js'
import {build,machine} from './models.js?v=19'
import {available} from './pets.js?v=19'

export const pens={
 sanctuary:[-2.37,-2.61,'Sanctuary'],tower:[2.37,-2.61,'Sky tower'],
 lodge:[-2.37,2.67,'Twin lodges'],nursery:[2.37,2.67,'Hatchery']
}
// Residents use their actual battle meshes and remain in their own habitat.
export const tenants={
 dragon:[-3.86,.36,.47],phoenix:[-2.58,-.32,.408],leech:[-1.62,.61,.386],
 wisp:[.48,.89,.545],angel:[-.36,-.93,.44],
 viper:[2.36,-.18,.625],turtle:[3.914,.33,.64]
}
export function makeHaven(e){
 const {box:B,ring:R,add,finish}=build()
 const cream='#fff3c3',red='#dd354c',violet='#803ec3',gold='#ffbf28',jade='#00897b',wood='#975033',blue='#153d6f'
 function ring(c,x,y,z,r,t){
  add(new T.TorusGeometry(r,t,5,20),c,x,y,z,Math.PI/2)
 }
 function cabin(x,z,c){
  B(wood,x,.148,z,1.19,.268,1.15)
  B(cream,x,.569,z,1.05,.68,1.033)
  B(blue,x,.504,z+.524,.315,.527,.064)
  for(const side of [-1,1]){
   B(jade,x+.34*side,.603,z+.521,.198,.251,.055)
   B(c,x+.335*side,1.056,z,.911,.17,1.286,0,0,-side*.672)
  }
  B(gold,x,1.339,z,.141,.146,1.326)
 }
 for(const [y,h,r,c] of [[-.92,.123,7.92,'#14aacf'],[-.848,.092,6.91,'#26d1cf'],[-.782,.053,6.23,'#94ffef'],[-.483,.72,5.91,'#995941'],[-.092,.177,5.76,'#ffdf92'],[-.04,.101,5.39,'#8ec74c']]){
  R(c,0,y,0,r,r+.056,h,36)
 }
 for(let i=0;i<190;i++){
  const t=i*3.883,r=6.3+i*.052
  B('#7de7ee',r*Math.cos(t),-.724,r*Math.sin(t),.241,.024,.037)
 }
 for(let i=0;i<47;i++){
  const a=i*2.4,x=4.94*Math.cos(a),z=4.94*Math.sin(a)
  if(Math.abs(z)<1.64||Math.abs(x)<1.08)continue
  const h=.479+.352*Math.cos(i*1.75)
  R(wood,x,.156,z,.047,.066,.327)
  R('#14744d',x,.345,z,.121,.297,h,6)
  R('#36b350',x,.391+h*.4,z,.016,.225,h*.63,6)
 }
 for(let i=0;i<108;i++){
  const a=2.38*i,r=1.42+i*.033,x=r*Math.cos(a),z=r*Math.sin(a)
  if(Math.abs(z)<1.12)continue
  B(i%5?'#b7e54f':'#fff5ac',x,.039,z,.091,.09,.095)
 }
 for(const side of [-1,1]){
  const z=side*3.47
  R('#229766',0,.05,z,.812,.84,.06,10)
  for(let i=0;i<6;i++){
   const a=i*1.047,x=.544*Math.cos(a),zz=z+.452*Math.sin(a)
   R(i%2?red:gold,x,.152,zz,.108,.157,.145,6)
  }
  R(cream,0,.137,z,.269,.309,.169)
  R('#57e5de',0,.242,z,.239,.241,.05)
 }
 for(const [key,[x,z]] of Object.entries(pens)){
  B('#ebbe75',x*.5,.029,z*.5,.347,.019,Math.hypot(x,z),0,Math.atan2(x,z))
  R('#5b9b4b',x,.047,z,1.295,1.312,.065,12)
  R(e[key]?'#dabe87':'#cfe884',x,.09,z,1.16,1.177,.041,12)
  if(!e[key]){
   for(const s of [-1,1])B(wood,x+s*.503,.241,z,.076,.326,.076)
   B(cream,x,.277,z,.899,.064,.069)
   continue
  }
  if(key==='sanctuary'){
   R(cream,x,.522,z,.853,.864,.834)
   R(violet,x,1.08,z,.733,1.097,.364,10)
   B(blue,x,.449,z+.798,.449,.737,.11)
   for(const s of [-1,1])R('#f391d0',x+s*.603,1.316,z-.252,.023,.237,.509,5)
   R(gold,x,1.31,z+.166,.312,.322,.159)
   for(let i=-1;i<=1;i++)R(gold,x+i*.307,1.316,z-.25+.087*Math.abs(i),.124,.137,.154,7)
  }else if(key==='nursery'){
   for(let i=0;i<3;i++){
    const xx=x+(i-1)*.662,zz=z+(i===1?-.267:.332)
    const s=i===1?.524:.337
    ring(wood,xx,.231,zz,s,.127)
    add(new T.SphereGeometry(1,9,7).scale(s,s*1.43,s),[gold,'#49e8ec','#ff86cc'][i],xx,.217+s,zz)
    for(let j=0;j<5;j++)R(cream,xx+.61*s*Math.cos(j*1.257),.228+s*1.92,zz+.61*s*Math.sin(j*1.257),s*.117,s*.25,s*.27,6)
   }
  }else if(key==='lodge'){
   cabin(x-.591,z-.221,red)
   cabin(x+.589,z+.121,jade)
  }else{
   R(cream,x,.912,z,.528,.763,1.584)
   for(let i=0;i<3;i++)R(i===1?violet:blue,x,.38+.564*i,z,.795-.064*i,.834-.064*i,.173,8)
   R(violet,x,1.913,z,.081,.863,.94)
   R(gold,x,2.421,z,.013,.163,.51)
   for(const s of [-1,1])B('#6edfff',x+.247*s,1.026,z+.574,.143,.453,.051)
  }
 }
 for(const side of [-1,1]){
  const x=side*3.041
  B(side<0?'#668551':'#79b44d',x,.048,0,3.507,.068,1.938)
  if(side>0)R('#36cad9',x+.642,.092,0,.863,.896,.039,10)
  for(const s of [-1,1]){
   B(cream,x,.242,s*.97,3.564,.079,.048)
   B(cream,x+s*1.753,.242,0,.048,.079,1.941)
   for(let i=-2;i<=2;i++)B(wood,x+i*.876,.229,s*.973,.089,.441,.091)
  }
 }
 R(jade,0,.086,0,1.235,1.283,.11,12)
 R('#47d9db',0,.149,0,1.094,1.114,.051,12)
 ring(cream,0,.168,0,1.101,.063)
 return finish()
}
export function havenLife(group,surface){
 const actors=new Map()
 const clock={value:0},material=surface.clone()
 material.onBeforeCompile=shader=>{
  shader.uniforms.havenTime=clock
  shader.vertexShader='attribute float stride;uniform float havenTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   vec3 transformed=position;
   if(stride>4.5)transformed.x+=sin(havenTime*5.+position.z)*.18;
   else if(stride>1.5){
    float hinge=sign(position.x)*.18,angle=sign(position.x)*.46*sin(havenTime*6.);
    vec2 p=position.xy-vec2(hinge,.84);
    transformed.xy=vec2(hinge,.84)+mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*p;
   }else if(abs(stride)>.5)transformed.z+=.107*stride*sin(havenTime*6.);
  `)
 }
 return (save,t)=>{
  clock.value=t
  for(const [id,[x,z,size]] of Object.entries(tenants)){
   let actor=actors.get(id)
   const show=save.island.sanctuary&&available(save,id)
   if(!show){if(actor)actor.visible=false;continue}
   if(!actor){
    actor=new T.Mesh(machine(id,id==='dragon'?'#eb5122':'#37afff'),material)
    group.add(actor);actors.set(id,actor)
   }
   const ground=id==='viper'||id==='turtle',a=t*1.528+x
   actor.visible=true
   actor.scale.setScalar(size)
   actor.position.set(x+.284*Math.sin(a),ground?.103:.629+.126*Math.sin(a*1.92),z+.138*Math.cos(a))
   actor.rotation.y=(ground?1.23:.47)*Math.cos(a)
  }
 }
}
