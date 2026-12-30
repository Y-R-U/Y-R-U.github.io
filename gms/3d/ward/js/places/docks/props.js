import { box } from '../../props/geo.js';
import { PROPS as site } from '../site/props.js';
import { shared } from './kinds.js';
const iron='#373e41', trim='#afbbaf', pine='#c99b65';
const freight = {
  build(k,v) {
    const c=['#a64531','#1c6572','#be842d','#394e65'][v-1];
    k.solid(box(2.36,2.46,5.97),c,[0,1.30,0]);
    for(const s of [-1,1]){
      for (let i=0;i<21;i++) k.solid(box(0.048,2.26,0.12),c,[s*1.193,1.3,-2.7+i*0.27]);
      for(const y of [0.095,2.5]) k.solid(box(0.095,0.18,6.06),c,[s*1.17,y,0]);
      for(const z of [-2.96,2.96]) k.solid(box(0.13,2.59,0.14),iron,[s*1.15,1.295,z]);
      k.solid(box(0.016,0.32,0.32),'#edd5a8',[s*1.227,1.58,1.95],[Math.PI/4,0,0]);
      k.solid(box(0.012,0.16,0.16),iron,[s*1.238,1.58,1.95],[Math.PI/4,0,0]);
      k.part(s>0?'right':'left',{pivot:[s*1.1,0,3]},()=>{
        k.solid(box(1.08,2.3,0.06),c,[s*0.55,1.3,3.02]);
        for(const x of [0.21,0.89]) {
          k.metal(box(0.042,2.36,0.05),trim,[s*x,1.3,3.09]);
          k.metal(box(0.22,0.07,0.08),iron,[s*x,0.87,3.12]);
        }
      });
    }
  },
  poses:s=>({left:{r:[0,-s*0.32,0]},right:{r:[0,Math.max(0,s-1)*0.38,0]}})
};
const freightbox = {
  build(k,v) {
    k.solid(box(1,0.88,0.88),v===3?'#8b3023':v===1?'#996b43':'#73573d',[0,0.45,0]);
    for(const s of [-1,1]) {
      for(const y of [0.09,0.82]) k.solid(box(1.08,0.12,0.06),pine,[0,y,s*0.45]);
      for(const x of [-0.46,0.46]) k.solid(box(0.1,0.86,0.07),pine,[x,0.45,s*0.45]);
      k.solid(box(1,0.09,0.055),pine,[0,0.45,s*0.47],[0,0,s*0.53]);
      if(v===3) k.solid(box(.38,.38,.025),'#f6c75e',[0,.46,s*.52],[0,0,Math.PI/4]);
      k.part('slat'+s,{loose:s<0?1:2,flat:true,size:0.08},()=>k.solid(box(1.08,0.08,0.41),pine,[0,0.93,s*0.22]));
    }
  },poses:()=>({})
};
export const PROPS={...Object.fromEntries(shared.map(k=>[k,site[k]])),freight,freightbox};
