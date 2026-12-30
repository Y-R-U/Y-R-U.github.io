// The old harbour. Moonlight on wet slate, with amber pools along the quay.
import * as THREE from 'three';
import { MASONS } from '../site/masons.js';
import { form, beam, iron, forget } from '../site/kit.js';
import { shared } from '../../../places/docks/kinds.js';
const forms=Object.fromEntries(shared.filter(k=>MASONS[k]).map(k=>[k,MASONS[k]]));
// Timber storehouses share the hinges and footprint of the steel boxes.
forms.freight=form('freight',{draw(k,v){
  const oak=['#804738','#735539','#876441','#665443'][v-1];
  const plank=(w,h,d,p,c,r)=>k.add(new THREE.BoxGeometry(w,h,d),c,{p,r});
  plank(2.24,2.35,5.91,[0,1.19,0],oak);
  for(const s of [-1,1]){
    plank(1.51,.15,6.26,[s*.64,2.66,0],'#434348',[0,0,-s*.47]);
    for(let i=-2;i<=2;i++)plank(.17,2.46,.16,[s*1.14,1.23,i*1.46],'#443124');
    for(let i=-2;i<2;i++)plank(.1,.13,2.55,[s*1.15,1.21,(i+.5)*1.46],'#977856',[i%2?1:-1,0,0]);
    for(const y of [.2,2.27])plank(.19,.19,6.16,[s*1.14,y,0],'#6e523a');
    for(let j=0;j<4;j++)plank(2.36-j*.56,.16,.13,[0,2.39+j*.15,s*2.97],oak);
    plank(.16,.19,.16,[0,2.54,s*3.1],'#ffb451', [0,0,.785]);
    k.part(s>0?'right':'left',{pivot:[s*1.1,0,3]});
    for(let j=0;j<5;j++)plank(.21,2.27,.07,[s*(.11+j*.22),1.17,3.02],oak);
    for(const y of [.35,1.92])plank(1.09,.12,.05,[s*.55,y,3.08],'#202228');
    k.add(new THREE.TorusGeometry(.117,.022,5,10),'#b78744',{p:[s*.22,1.12,3.13]});
    k.part('main');
  }
},poses:s=>({left:{r:[0,-s*.32,0]},right:{r:[0,Math.max(0,s-1)*.38,0]}})});
forms.freightbox=form('freightbox',{draw(k,v){
  beam(k,1,.78,.84,[0,.43,0]);
  for(const s of [-1,1]){
    beam(k,1.08,.14,.09,[0,.16,0.41*s],null,'#392c20');
    iron(k,[[s*.37,.05,.44],[s*.37,.92,.44],[s*.37,.92,-.44],[s*.37,.05,-.44]],.04);
    k.part('slat'+s,{loose:s<0?1:2,flat:true,size:.08});
    beam(k,1.05,.11,.44,[0,.89,.22*s]);
    k.part('main');
    if (v===3) {
      const brass='#ffbe49';
      k.add(new THREE.CylinderGeometry(.34,.34,.05,20).rotateX(Math.PI/2),brass,{p:[0,.48,.47*s],glow:.7});
      k.add(new THREE.CylinderGeometry(.29,.29,.05,20).rotateX(Math.PI/2),'#19222b',{p:[0,.48,.50*s]});
      for (let i=0;i<12;i++){
        const a=i*Math.PI/6;
        k.add(new THREE.BoxGeometry(.022,.053,.02),brass,{p:[Math.sin(a)*.245,.48+Math.cos(a)*.245,.53*s],r:[0,0,-a],glow:.7});
      }
      for(const [angle,length] of [[-.85,.16],[1.12,.22]]) k.add(new THREE.BoxGeometry(.026,length,.02),brass,{p:[Math.sin(angle)*length/2,.48+Math.cos(angle)*length/2,.55*s],r:[0,0,-angle],glow:.8});
    }
  }
}});
const glsl=`
vec3 twMagic(vec3 light,vec3 base,vec3 P,vec3 N,vec3 G) {
  vec2 uv=P.xz+P.y*vec2(.25,1.);
  float wet=twN(uv*.82),grain=twN(uv*21.);
  float moon=max(0.,dot(N,normalize(vec3(-.48,.7,-.9))));
  vec3 dye=mix(base,vec3(dot(base,vec3(.3,.55,.15))),.64);
  vec3 col=dye*(vec3(.085,.14,.21)+moon*vec3(.25,.43,.61))*(.63+grain*.29+wet*.33);
  col+=light*vec3(.022,.038,.05);
  if(P.y<.04 && G.y>.8){
    vec2 q=P.xz*vec2(.72,1.5); q.x+=.5*mod(floor(q.y),2.);
    vec2 f=abs(fract(q)-.5);
    col*=1.-.65*smoothstep(.453,.5,max(f.x,f.y));
    float shine=pow(max(dot(normalize(cameraPosition-P),reflect(normalize(vec3(.48,-.7,.9)),N)),0.),22.);
    col+=vec3(.24,.46,.56)*shine*smoothstep(.24,.8,wet);
  }
  vec3 d=vec3(abs(P.x)-15.94,P.y-3.65,mod(P.z+5.5,7.)-3.5);
  col+=dye*vec3(9.,4.,1.2)/(1.+dot(d,d))*(.94+.06*sin(twTime*4.+floor(P.z/7.)));
  return mix(col,vec3(.076,.114,.15),smoothstep(12.,46.,distance(P,cameraPosition))*.65);
}`;
export const skin={key:'docks',glsl,forms,leave:forget,
  air:{fixed:[],drips:[],dome:null,motes:130,lamps(){}},
  mobLight:{use:0,sky:[.32,.42,.55],ground:[.19,.16,.15],key:[.75,.88,1.05],dir:[-.48,.7,-.9]}};
