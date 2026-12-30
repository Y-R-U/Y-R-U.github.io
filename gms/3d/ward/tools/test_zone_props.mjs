// Node 24. Run from the Ward directory. Optionally pass comma-separated zone names.
import {registerHooks} from 'node:module';
import assert from 'node:assert/strict';
import {createSim, itemsFrom} from '../js/twin/sim.js';
const url = new URL('../../../lib/three/0.160.0/three.module.js',import.meta.url).href;
registerHooks({resolve:(id,c,next)=>id==='three'?{url,shortCircuit:true}:id.startsWith('three/addons/')?{url:new URL('./addons/'+id.slice(13),url).href,shortCircuit:true}:next(id,c)});
// Geometry and damage tests only. Atlas painting is exercised in the browser.
const data = new Uint8ClampedArray(1024*1024*4);
const ctx = new Proxy(()=>ctx,{get:(o,k)=>k==='width'?10:k==='data'?data:ctx,apply:()=>ctx});
// Keep turn.js on its Node path even with the canvas shim below.
await import('../js/engine/turn.js');
globalThis.document={createElement:()=>({getContext:()=>ctx})};
globalThis.ImageData=class{};
const {Group}=await import('three');
const {propBuilder}=await import('../js/places/kit.js');
const {buildPlaceReal,defineKinds}=await import('../js/places/real.js');
const {mergeTracked,write}=await import('../js/twin/batch.js');
for(const zone of (process.argv[2]||'home,station,unit,bush,park,road,site,docks').split(',')){
 const base='../js/places/'+zone+'/';
 const {default:place}=await import(base+"index.js");
 const {PROPS,COARSE}=await import(base+'props.js');
 const mod=await import(base+'kinds.js'), kinds=mod.KINDS_ALL||mod['KINDS_'+zone.toUpperCase()];
 defineKinds(kinds,PROPS);
 const make=propBuilder(PROPS,kinds),list=place.placements;
 let a=0,b=0;const rows=[];
 for(const p of list){
  if(process.env.TRACE) console.log(zone,p.type,p.bay);
  function count(original){
   const quality=COARSE?.has(p.type)?'medium':'high';
   const {object,colliders}=make(p.type,{variant:p.variant,quality,original});
   let n=0;
   object.traverse(o=>{if(o.isMesh){
    n+=o.geometry.index.count/3;
    if(!original)for(const [key,v] of Object.entries(o.geometry.attributes))assert(v.array.every(Number.isFinite),zone+' '+p.type+' '+key);
   }});
   const parts=Object.keys(object.userData.parts);
   if(!original){
    const e=createSim({items:itemsFrom([p]),bounds:{w:200,d:200},seed:7}).list()[0];
    const root=new Group();root.add(object);
    const real=buildPlaceReal(e,object,{floorFree:()=>true});
    const h=mergeTracked(root,new Map([[e.id,object]])).get(e.id);real.attach(h);
    for(const step of [1,2,3,0]){
     e.step=step;real.setStep(step,{animate:false});real.update(1);root.updateMatrixWorld(true);write(h);
     for(const c of h.chunks)assert(c.mesh.geometry.attributes.position.array.every(Number.isFinite),e.id+' '+step);
    }
   }
   return {n,parts,colliders};
  }
  const x=count(true),y=count(false);
  assert.deepEqual(y.parts,x.parts,p.type);assert.deepEqual(y.colliders,x.colliders);
  rows.push([p.type+(p.bay||''),x.n,y.n]);a+=x.n;b+=y.n;
 }
 assert(b<a,zone);
 console.log(zone,list.length,a,b,(100-100*b/a).toFixed(1)+'%');
 console.log(rows.sort((a,b)=>b[2]-a[2]).slice(0,10).map(r=>r.join('/')).join(' '));
}
