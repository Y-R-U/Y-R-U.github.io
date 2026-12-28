// Hardware from the 2K bed study. Reuse the four authored bedding profiles.
import * as T from 'three';
import { box, plate, roundPoly, rect, quad, tube } from './geo.js';
import { once } from './kit.js';
import { region } from './textures.js';
import { C } from './parts.js';
import { soft, makePath, V, PT, HINGE, Z0 } from './bed.js';
const { sin, cos, PI } = Math;
const panel = (outline, depth, holes = []) => plate(outline, depth, 0, {holes});

function hardware(k,variant){
 const block=(w,h,d,x,y,z,c=C.frame,m='plastic',rot)=>k.add(m,box(w,h,d),c,[x,y,z],rot)
 // Square-section members with both ends buried in the surrounding frame.
 function strut(w,h,d,x,y,z,axis,c=C.frame,m='plastic'){
   const g=box(w,h,d)
   g.setIndex([...g.index.array].filter((_,i)=>Math.floor(i/12)!==axis))
   k.add(m,g,c,[x,y,z])
 }
 const label=(key,w,h,p,r)=>k.add('print',quad(w,h,region('print',key)),'#fff',p,r)
 const signs=[-1,1],{back, rails}=V[variant],P=makePath(back)
 for(const s of signs){
   strut(.05,.055,1.61,s*.29,.2,0,2)
   strut(.84,.055,.075,0,.2,s*.79,0)
   strut(.035,.05,1.98,s*.425,.46,0,2)
   block(.86,.05,.04,0,.46,s*.985)
   strut(.16,.16,.12,0,.36,s*.42,1,'#aeb6b9','steel')
   block(.24,.05,.2,0,.3,s*.42,'#8b979b')
   block(.20,.03,.17,0,.43,s*.42,C.dark)
   if(back>.2){
     k.add('steel',tube([[s*.2,.44,-.3],P.pt(s*.2,-.03,Z0-HINGE-.52)],.013,{radial:5,cap:false}),C.steel)
   }
   block(.075,.014,.05,s*.2,.156,.925,s<0?C.green:C.red,'plastic',[.2,0,0])
 }
 block(.5,.075,1.24,0,.252,0,'#dfe4e5')
 block(.2,.08,.3,.12,.42,.02,C.dark)
 k.add('steel',tube([[-.3,.17,.82],[-.3,.145,.915],[.3,.145,.915],[.3,.17,.82]],.008,{radial:4,cap:false}),C.steel)
 for(const [x,z,yaw] of [[-.385,-.79,.3],[.385,-.79,-.4],[-.385,.79,2.7],[.385,.79,3.5]]){
   block(.1,.05,.12,x,.2,z,'#cfd6d8')
   k.at([x,0,z],[0,yaw,0],()=>{
     const n=8
     // Avoid zero-width bevel rings on the tiny wheels.
     k.add('matte',new T.CylinderGeometry(.066,.066,.084,n),'#33383b',[0,.066,.023],[0,0,-PI/2])
     for(const s of signs)k.add('plastic',new T.CircleGeometry(.043,6),'#d5dadb',[s*.0445,.066,.023],[0,s*PI/2,0])
     strut(.027,.11,.045,0,.13,0,1,C.grey)
   })
   k.add('plastic',new T.CylinderGeometry(.042,.042,.028,5),'#98a4a8',[Math.sign(x)*.462,.454,Math.sign(z)*1.045])
 }
 for(const s of signs){
   const top=s<0?1.09:.97,z=s*1.04
   const outline=roundPoly([[-.462,.47],[.462,.47],[.487,top-.16,.2],[.4,top-.012,.09],[0,top+.012,2.5],[-.4,top-.012,.09],[-.487,top-.16,.2]],.05,1)
   const holes=signs.map(q=>rect(.2,.044,.022,1,q*.24,top-.075))
   k.add('plastic',panel(outline,.034,holes),'#f1f3f2',[0,0,z])
   const insert=[[-.4,.52],[.4,.52],[.415,top-.16],[0,top-.135],[-.415,top-.16]]
   // Flush laminate needs only the visible face. Keep the inside foot panel too.
   const laminate=panel(insert,.006)
   for(const dir of s>0?[1,-1]:[1]){
     const g=laminate.clone(),n=insert.length-2
     const end=g.index.count-(dir===1?n*3:0)
     g.setIndex([...g.index.array.slice(end-3*n,end)])
     k.add('wood',g,C.wood,[0,0,z+dir*.017])
   }
   for(const q of signs)strut(.025,.1,.025,q*.3,.445,z*.977,1,C.steel,'steel')
 }
 k.at([.17,.735,1.063],[-.06,0,0],()=>{
   block(.33,.125,.03,0,0,.004,C.dark)
   label('bedpanel',.3,.0985,[0,0,.0198])
   block(.28,.016,.026,0,.068,0,C.dark)
 })
 k.at([-.235,.7,1.064],[-.05,0,0],()=>{
   block(.225,.315,.005,0,0,0,'#b48a5c','wood')
   label('chart',.2,.272,[0,-.012,.0036])
   block(.09,.026,.012,0,.138,.006,C.steel,'steel')
 })
 for(const side of signs)for(const head of [true,false]){
   const up=head&&rails[side<0?0:1],len=head ? .8:.66,h=.37,dip=head ? .05:.03,z=head?-.545:.24,y=up ? .615:.1,x=side*.488
   const pts=[[-len/2+.03,0],[len/2-.03,0],[len/2,h*.62],[len/2-.1,h-dip],[0,h-dip*.25],[-len/2+.07,h],[-len/2,h*.7]]
   const w=(len-.2)/2,holes=signs.map(s=>{
     const a=s*(w/2+.018)
     const path=[[a-w/2+.01,h*.56],[a+w/2-.01,h*.56],[a+w/2-.02,h*.8-(s>0?dip*.8:0)],[a-w/2+.02,h*.8-(s>0?dip*.4:0)]]
     return path
   })
   const draw=()=>{
     k.add('plastic',panel(roundPoly(pts,.055,1),.028,holes),'#eef1f1',[x,y,z],[0,-PI/2,0])
     for(const s of signs){
       const Z=z+s*.22*len/.8
       block(.02,up ? .2:.16,.055,side*.462,up ? .56:.39,Z,'#7d8a8f')
       if(head)label('railpanel',.15,.074,[x+s*.0146,y+.1,z+.1],[0,s*PI/2,0])
     }
     if(!head)block(.012,.03,.11,x+side*.012,y+.075,z,C.orange)
   }
   if(up){
     const hz=Z0-HINGE,c=cos(back),s=sin(back)
     k.at([0,PT-(PT*c-hz*s),hz-(PT*s+hz*c)],[back,0,0],draw)
   }else draw()
 }
 const side=rails[0] ? -1 : rails[1] ? 1 : -1
 const [,hy,hz]=rails.includes(1)?P.pt(0,.34,-.24):[0,.49,-.3]
 k.at([side*.506,hy-.09,hz],[0,side*PI/2,0],()=>{
   block(.062,.15,.024,0,0,.014,C.dark)
   label('call',.05,.119,[0,.002,.0268])
   k.add('matte',tube([[0,-.075,.014],[.008,-.22,.02],[.05,-.27,0]],.003,{radial:3,cap:false}),'#4a5459')
 })
 // Segment at the hinge instead of subdividing the full length of the bed.
 for(const [a,b] of [[0,1.04],[1.04,1.965]]){
   const length=b-a,angle=a?back:0
   k.add('plastic',box(.845,.026,length),'#aeb9bd',P.pt(0,-.014,Z0-(a+b)/2),[angle,0,0])
   k.add('vinyl',box(.844,.119,length-.03),'#4f7d9f',P.pt(0,.06,Z0-(a+b)/2),[angle,0,0])
 }
}

export function compactBed(v) {
  const n = V[v] ? v : 1;
  const baked = once('compact-bed'+n, k => {
    hardware(k,n);
    soft(k,n,true);
  });
  return { baked, colliders: [{x:0,z:0,w:1.02,d:2.15}], interactive:'bed' };
}
