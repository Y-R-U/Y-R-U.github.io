import * as THREE from 'three';
import { propBuilder } from '../kit.js';
import { defineKinds } from '../real.js';
import { setupRoadLight } from '../road/light.js';
import { enter,leave,U } from '../road/shading.js';
import { BOUNDS,MAP,SUN,GATE,SPAWNS,EDGE } from './plan.js';
import { PLACEMENTS,AFTERMATH,MOBS } from './layout.js';
import { KINDS_DOCKS } from './kinds.js';
import { PROPS } from './props.js';
import { buildShell } from './shell.js';

const buildProp=propBuilder(PROPS,KINDS_DOCKS),box=[-17,-12,17,12],flat=()=>0;
export default {
  id:'docks',title:'Shipping docks',seed:93,bounds:BOUNDS,map:MAP,sun:SUN,sky:null,light:{},relight:false,
  rooms:{pier:{box,cell:box,host:'pier',surface:'concrete',open:true}},roomAt:()=>'pier',groundAt:flat,
  walls:[],openings:[],portals:[],floorAreas:[],wallMounted:new Set(),
  placements:PLACEMENTS,mobs:MOBS,buildProp,spawns:SPAWNS,states:{tidy:[],aftermath:AFTERMATH},
  doors:[{id:'gate',to:'site',at:'start',back:true,text:'Back to the flats',way:'Back to the flats',...GATE,w:3.2,open:true}],
  rival:true, lair:{id:'harbour', marker:{x:0,z:-8.4}},
  async keeper(o){return (await import('../../mobs/harbour/index.js')).createMaster(o);},
  skin:async()=>(await import('../../skins/magic/docks/index.js')).skin,
  folk:async o=>(await import('./folk.js')).createFolk(o),
  build({renderer}={}){
    if(renderer)renderer.domElement.style.background='#000';
    enter();defineKinds(KINDS_DOCKS,PROPS);
    // Flat, open land uses a single texel in the shared outdoor lighting pass.
    const land=new THREE.DataTexture(new Uint8Array([0,255,0,40]),1,1);
    land.needsUpdate=true;U.bLand.value=land;
    const shell=buildShell(),pier=new THREE.Group();pier.name='pier';pier.userData.region='pier';
    return {...shell,ceiling:new THREE.Group(),hosts:{pier},hostOf:()=>pier,merge:[pier],solids:EDGE,
      cutWalls:[],groundAt:flat,buildProp,light:o=>setupRoadLight({...o,built:{atlas:null,flora:{sets:[],fill(){},stale(){}}}}),
      cutaway:()=>({parts:[],refresh(){},update(){},setFree(){},addTrack:()=>({}),allVariants(){},whole:f=>f(),state:()=>({})}),
      dispose:leave};
  }
};
