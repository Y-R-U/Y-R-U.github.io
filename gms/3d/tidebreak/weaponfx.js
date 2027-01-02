import {Color} from '../../lib/three/0.160.0/three.module.js'
import {fx,glow,wave} from './scene.js?v=19'

const white=new Color('#fffdeb'),ice=new Color('#50eaff'),orange=new Color('#ff5c16')
const violet=new Color('#9948ff'),pink=new Color('#ff2aa8'),gold=new Color('#ffbe25')
const hues=[orange,ice,pink,orange,violet,gold]
const diameters=[3,3.6,5.2,2.4,4,7]

// Draw the full effect once per volley. The other squad members share short tracers.
export function advancedShot(s,x,y,z,t,yaw,time,blast){
 const c=hues[s.gun-5]
 if(!s.primary){
  fx(x,y,z,.066,.072,1.45,yaw,c)
  return
 }
 const dx=s.tx-s.x,dz=s.tz
 if(s.gun===5){
  for(let i=0;i<19;i++){
   const f=i/19,u=time*18+i*2.4,r=.24+f*.86
   const px=s.x+dx*f+Math.cos(u)*r*.46,pz=dz*f,py=.54+Math.sin(u)*r*.36
   glow(px,py,pz,r*2,orange)
   fx(px,py,pz,.31*r,.42*r,1.32,yaw,i%3?orange:gold)
  }
 }else if(s.gun===6){
  const length=Math.hypot(dx,dz)
  const mx=s.x+dx*.7,mz=dz*.7
  fx(mx,.68,mz,.28,.18,length*1.4,yaw,ice)
  fx(mx,.78,mz,.105,.09,length*1.4,yaw,white)
  for(let i=0;i<8;i++)glow(s.x+dx*i*.18,.65,dz*i*.18,1.12,ice)
 }else if(s.gun===7){
  glow(x,y,z,3.4,pink)
  fx(x,y,z,.61,.61,.61,time*13,white)
  for(let i=0;i<12;i++){
   const theta=i*Math.PI/6+time*8
   fx(x+.78*Math.sin(theta),y+.78*Math.cos(theta),z,.18,.18,.44,theta,pink)
  }
 }else if(s.gun===8){
  for(let i=0;i<4;i++){
   const target=s.targets?.[i],tx=target?.x??s.tx+(i-1.5)*.45,tz=target?.z??dz
   const arc=Math.sin(t*Math.PI),offset=i-1.5
   const px=s.x+(tx-s.x)*t+arc*offset*1.4,pz=tz*t,py=.52+arc*(1.18+i*.38)
   const angle=Math.atan2(tx-s.x+Math.cos(t*Math.PI)*offset*4.4,tz)
   fx(px,py,pz,.18,.19,.94,angle,white)
   for(let j=1;j<=4;j++)glow(px-Math.sin(angle)*j*.23,py,pz-Math.cos(angle)*j*.23,1.2-j*.18,j===1?gold:orange)
   if(t>=1)blast(tx,tz,2.4,orange)
  }
  return
 }else if(s.gun===9){
  glow(x,y,z,2.65,violet)
  fx(x,y,z,.37,.42,.37,time*10,ice)
 }else if(s.laser){
  const w=.24+Math.sin(t*Math.PI)*.93
  fx(s.tx,8,dz,w,16,w,time*5,white)
  for(let i=0;i<5;i++){
   const theta=time*12+1.257*i
   fx(s.tx+w*Math.cos(theta),8,dz+w*Math.sin(theta),.13,16,.13,0,gold)
   glow(s.tx,.4+i*1.2,dz,3.4,gold)
  }
  wave(s.tx,dz,1+7*t,gold)
 }else{
  fx(x,y,z,.14,.15,2,yaw,white)
  glow(x,y,z,1.48,gold)
 }
 if(t>=1)blast(s.tx,dz,s.gun===10&&!s.laser?1.8:diameters[s.gun-5],c)
}

export function gravityWell(time){
 for(let i=0;i<24;i++){
  const u=(time+i/24)%1,theta=9*u+(i%2)*Math.PI,r=3.65*(1-u)
  const x=Math.cos(theta)*r,z=-6+Math.sin(theta)*r*.7
  fx(x,.28+u*.67,z,.12,.1,.65,-theta,i%3?violet:ice)
 }
 wave(0,-6,5.8,violet)
 glow(0,.8,-6,3,violet)
}
