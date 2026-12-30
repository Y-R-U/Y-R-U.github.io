import * as THREE from 'three';
import { createFamily } from '../../people/family.js';
import { BOARD } from './plan.js';

const cast = [
  { id:'nell',label:'Nell',x:-4.2,z:8.8,yaw:1.9,young:0.55,who:{sex:'woman',outfit:'visitor',seed:36,skin:'medium',hair:'ponytail01',hairColor:'brown',top:'#d59425',legs:'#283745',build:0.32} },
  { id:'gus',label:'Gus',x:3.5,z:8.85,yaw:-2.3,young:0.4,who:{sex:'man',outfit:'visitor',seed:50,skin:'light',hair:'short02',hairColor:'grey',top:'#d55c2c',legs:'#2a3941',build:0.63} }
];
export async function createFolk({camera,surface,world,player,twin,lighting,quality,labels,turn,prepare,say,busy,data}) {
  const D=data.docks ||= {}, group=new THREE.Group();
  group.name='folk';group.userData.dynamic=true;
  const crew=await createFamily({cast,scene:group,camera,surface,world,player,quality,labels,turn,prepare:null,
    adopt:o=>{twin.paintPerson(o,true);lighting.adopt(o);}});
  await turn(true);await prepare(group);crew.busy=busy;
  let read=false;
  return {group,crew,bodies:()=>crew.bodies(),get quiet(){return crew.quiet;},set quiet(q){crew.quiet=q;},
    offer(p){
      if (read || crew.quiet || D.signed || Math.hypot(p.x-BOARD.x,p.z-BOARD.z)>1.7) return null;
      return {text:'Read the tally',icon:'read',need:0.7,at:BOARD,done(){
        read=true;D.signed=true;
        say('Nine crates of clocks. Eight delivered. One running late. Look for the gold diamond in the west stack.', 'visit',0,'You');
      }};
    },
    update(dt){crew.update(dt);},
    dispose(){crew.dispose();group.removeFromParent();}
  };
}
