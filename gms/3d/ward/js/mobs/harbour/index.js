import * as THREE from 'three';
import { T } from '../../twin/look.js';
import { K, createMotes } from '../motes.js';
import { createBrain, levelOf, MASTER } from './brain.js';
import { createModel } from './model.js';

export function createMaster({scene,world,hooks}) {
  const view=createModel(), motes=createMotes(scene);
  scene.add(view.object);
  const brain=createBrain({...hooks,onEvent(e) {
    if(e.type==='chip') view.chip();
    if(e.type==='bare'||e.type==='strike') motes.throw(K.dust,b.x,.5,b.z,{
      size:.32,n:20,color:e.type==='bare'?'#ffbd45':'#8afcff',spread:3,v:[0,2,0],life:.8
    });
    hooks.onEvent(e);
  }});
  const {b}=brain, empty=[], body=[{x:b.x,z:b.z,r:MASTER.radius}], targets=[b];
  const distance=p=>Math.hypot(p.x-b.x,p.z-b.z);
  const centre=new THREE.Vector3(b.x,1.34,b.z), ray=new THREE.Ray(), sphere=new THREE.Sphere(centre,1);
  const boss={
    ...brain,object:view.object,motes,levelOf,span:{r:2.8,h:2.8},
    as:{kind:'harbour',offer:'Ring the bell',solo:true,room:4.3,inside:2.5,wide:2.65,back:[3.8,3.4],apart:[6.6,5.6],lump:1450},
    near:p=>b.state==='court' && distance(p)<3.2,
    bodies:()=>b.state==='fled'||b.state==='bare'?empty:body,
    push(p,r) {
      if(!boss.bodies().length)return;
      const d=distance(p),gap=MASTER.radius+r-d;
      if(gap>0)world.move(p,d?gap*(p.x-b.x)/d:0,d?gap*(p.z-b.z)/d:gap);
    },
    overlap(x,z,r,{dir,arc=Math.PI}={}) {
      const dx=b.x-x,dz=b.z-z,d=Math.hypot(dx,dz);
      if(!b.up||d>=MASTER.radius+r)return empty;
      return !dir||d<MASTER.radius||dx*dir.x+dz*dir.z>=d*Math.cos(arc)?targets:empty;
    },
    raycast(o,d,far=30,r=0) {
      if(!b.up)return null;
      ray.set(o,d);sphere.radius=MASTER.radius+r;
      const point=ray.intersectSphere(sphere,new THREE.Vector3());
      return point && point.distanceTo(o)<=far ? {point,mob:b}:null;
    },
    update(dt,p) { brain.update(dt,p); boss.draw(dt); },
    draw(dt) {
      const mix=T.twMix.value;
      view.object.visible=b.state!=='fled' && (mix.x>.5||mix.y>.5);
      motes.begin();
      if(view.object.visible) { view.animate(dt,b); motes.simulate(dt); }
      motes.end();
    },
    dispose() {
      scene.remove(view.object,motes.mesh);view.dispose();motes.mesh.geometry.dispose();motes.mesh.material.dispose();
    }
  };
  return boss;
}
