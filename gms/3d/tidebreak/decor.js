export const styles={
 jade:{title:'Jade pagodas',cost:4500,roof:'#058271',level:1},
 ruby:{title:'Ruby citadel',cost:9500,roof:'#be235b',level:2},
 dusk:{title:'Amethyst spires',cost:22000,roof:'#6939ce',level:3},
 lights:{title:'Lantern walk',cost:2400,land:4},
 monument:{title:'Guardian of the bay',cost:14500,land:10},
 petals:{title:'Cherry orchard',cost:7800,land:7}
}
export function customise(save,id){
 const s=styles[id],e=save.island
 if(!Object.hasOwn(styles,id)||(s.level&&!(e.castle>=s.level))||(s.land&&!(e.land>=s.land)))return false
 const d=e.decor??={}
 if(!d[id]){
  if(save.coins<s.cost)return false
  save.coins-=s.cost
 }
 if(s.roof){
  d[id]=true
  d.roof=d.roof===id?'':id
 }else d[id]=d[id]==='on'?'off':'on'
 return true
}
export function decorate(e,B,R,add){
 const d=e.decor
 if(!d)return
 const gold='#ffbd36',ink='#29355c'
 if(d.lights==='on'){
  for(const k of [-1,1])for(const z of [-1.2,1.3,2.68]){
   const x=1.12*k
   R(ink,x,.38,z,.04,.061,.76,6)
   R('#ffdf68',x,.84,z,.12,.104,.238,6)
   R('#da2849',x,1.02,z,0,.18,.15,6)
  }
 }
 if(d.petals==='on'){
  for(const side of [-1,1])for(let i=0;i<3;i++){
   const x=side*(3.47+i*.32),z=-2.45+i*.47
   R('#7c432b',x,.32,z,.042,.105,.74,6)
   R(i%2?'#ff94c1':'#f8609a',x,.82,z,.26,.43,.47,7)
   R('#ffddec',x,.942,z,.115,.35,.324,7)
  }
 }
 if(d.monument==='on'){
  const x=4.91,z=1.9
  R(ink,x,-.27,z,.5,.81,1.55,8)
  R(gold,x,.53,z,.55,.55,.16,8)
  R('#28b8a2',x,1.09,z,.24,.46,1.04,7)
  R(gold,x,1.64,z,.22,.2,.37,8)
  R('#147960',x,1.93,z,0,.32,.37,7)
  for(const side of [-1,1])B('#38d3bb',x+side*.57,1.58,z,.92,.25,.27,0,0,side*.72)
  R(gold,x+.94,1.58,z,.044,.044,2.06,5)
  for(let i=-1;i<=1;i++)R(gold,x+.94+i*.135,2.589,z,.006,.092,.43,5)
  B(gold,x+.94,2.4,z,.44,.07,.09)
 }
 const roof=styles[d.roof]?.roof
 if(roof&&e.castle){
  const w=Math.min(1.24,.91+e.castle*.069)
  for(const i of [-1,1])for(const j of [-1,1]){
   const x=.821*i*w,z=-2.99+j*.486*w
   if(d.roof==='jade')for(let k=0;k<2;k++)R(roof,x,(1.42+k*.32)*w,z,.115*w,(.475-.065*k)*w,.253*w,4)
   if(d.roof==='ruby')for(let k=0;k<6;k++)B(gold,x+.26*w*Math.sin(k*1.047),1.38*w,z+.26*w*Math.cos(k*1.047),.105,.346,.105)
   if(d.roof==='dusk')R(roof,x,1.926*w,z,.012,.29*w,.98*w,6)
   R(gold,x,(d.roof==='dusk'?2.42:1.953)*w,z,.057,.077,.16,5)
  }
 }
}
