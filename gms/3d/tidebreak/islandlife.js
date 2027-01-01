import * as T from '../../lib/three/0.160.0/three.module.js'
import {build} from './models.js?v=16'

// Reuse one small cast. A growing population never adds more animated objects.
export function islandLife(scene,material,lab){
 const brown='#803e25',ivory='#fff6d3',ink='#172c53',gold='#ffc035'
 function part(paint,parent=scene){
  const shape=build()
  paint(shape.box,shape.ring)
  const mesh=new T.Mesh(shape.finish(),material)
  parent.add(mesh)
  return mesh
 }
 const people=['#effaff','#ee3573','#00d3db',gold,'#e94820'].map((colour,i)=>{
  const body=part((b,r)=>{
   r(colour,0,.258,0,.104,.136,.23,6)
   b(i%2?'#c87943':'#faba74',0,.451,0,.181,.19,.18)
   r(i===0?ivory:i===4?ink:colour,0,.554,0,.105,.162,.095,7)
   if(i===0)r(ivory,0,.636,0,.115,.134,.117,7)
  })
  const legs=part(b=>{
   for(const side of [-1,1])b(ink,.058*side,-.057,.042*side,.083,.177,.107)
  },body)
  legs.position.y=.15
  return {body,legs}
 })
 const bread=part((b,r)=>{
  b(brown,0,.263,.169,.339,.095,.202)
  for(let i=-1;i<=1;i++)r(gold,.105*i,.38,.17,.042,.052,.229,6,.27)
 },people[0].body)
 const hammer=part(b=>{
  b(brown,.187,0,0,.403,.065,.066)
  b('#cfeaff',.351,0,0,.152,.262,.139)
 },people[4].body)
 hammer.position.set(.071,.356,.098)
 const sparks=part(b=>{
  for(let i=-1;i<=1;i++)b(gold,i*.113,.15-Math.abs(i)*.05,0,.048,.167,.047,0,0,-i*.78)
 })
 sparks.position.set(2.23,.39,-1.13)
 const rotor=part((b,r)=>{
  for(let i=0;i<4;i++){
   const angle=i*Math.PI/2
   b(ivory,.32*Math.sin(angle),.32*Math.cos(angle),0,.144,.59,.068,0,0,-angle)
  }
  r(gold,0,0,.063,.096,.096,.098,7,Math.PI/2)
 })
 rotor.position.set(-3.49,1.06,1.69)
 // A research core and two crossed orbits share one animated mesh.
 const atom=build()
 for(const sign of [-1,1])atom.add(new T.TorusGeometry(.38,.031,4,17),'#62ffff',0,0,0,.84,sign*.91,0)
 atom.ring('#fcf552',0,0,0,.164,.164,.236,7)
 const core=new T.Mesh(atom.finish(),material)
 core.position.set(lab[0],1.274,lab[1])
 scene.add(core)
 const ships=['#ff4f33','#0d80e9','#9638c7'].map(colour=>part((b,r)=>{
  r(brown,0,0,0,.383,.233,.223,7)
  b(brown,0,.441,0,.049,1.093,.05)
  r(ivory,-.17,.558,0,.012,.333,.724,3)
  b(colour,.164,.532,0,.266,.586,.044)
  b(gold,.1,.917,0,.205,.131,.039)
  for(const i of [-1,1])b('#92fff4',.34*i,-.094,-.324,.047,.028,.58,0,-i*.29)
 }))
 // Loops include a pause at the counter. The baker returns without the bread.
 function walk(i,visible,x1,z1,x2,z2,period,t){
  const {body,legs}=people[i]
  body.visible=!!visible
  if(!visible)return
  const phase=(t/period)%2,out=phase<1
  const f=Math.min(1,(phase%1)*1.35),progress=out?f:1-f
  const pace=f<1?Math.sin(12*t+i):0
  body.position.set(x1+(x2-x1)*progress,.072+Math.abs(pace)*.04,z1+(z2-z1)*progress)
  body.rotation.y=Math.atan2(x2-x1,z2-z1)+(out?0:Math.PI)
  legs.rotation.x=.67*pace
  if(!i)bread.visible=out
 }
 return (e,t,routes)=>{
  if(routes){
   people[4].body.visible=sparks.visible=core.visible=rotor.visible=false
   for(const ship of ships)ship.visible=false
   let i=0
   for(const id in routes){
    const [x,z]=routes[id]
    walk(i,e[id],x*.813,z*.813,x*.173,z*.173,4.3+i*.21,t+i*1.34)
    i++
   }
   return
  }
  walk(0,e.bakery,-1.51,2.09,1.45,2.09,4.8,t)
  walk(1,e.town,-.86,1.57,e.market?2.12:.85,1.57,4,t+1.3)
  walk(2,e.stall,1.24,1.86,3.07,1.83,3.5,t+.2)
  walk(3,e.miller,-3.02,1.62,-2.01,1.39,2.8,t+.91)
  const smith=people[4].body
  smith.visible=!!e.smith
  smith.position.set(1.81,.079,-1.23)
  const impact=Math.max(0,Math.cos(t*6))**3
  hammer.rotation.z=1.34-1.23*impact
  sparks.visible=!!e.smith&&impact>.66
  core.visible=!!e.lab
  core.rotation.y=t*1.63
  rotor.visible=!!e.miller
  rotor.rotation.z=-t*1.6
  ships.forEach((ship,i)=>{
   ship.visible=e.trade>i
   if(!ship.visible)return
   const a=t*.19+2.094*i
   ship.position.set(6.38*Math.sin(a),-.88+.027*Math.sin(3*t+i),5.94*Math.cos(a))
   ship.rotation.set(.15,.55*Math.cos(a),.1*Math.sin(4*t+i))
  })
 }
}
