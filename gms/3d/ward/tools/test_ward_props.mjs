// Node 24. Run from the Ward directory. Optionally pass a single prop type.
import {registerHooks} from 'node:module';
import assert from 'node:assert/strict';
import {PLACEMENTS, ROOM} from '../js/layout.js';
import {createSim, itemsFrom} from '../js/twin/sim.js';
const url = new URL('../../../lib/three/0.160.0/three.module.js',import.meta.url).href;
registerHooks({resolve:(id,c,next)=>id==='three'?{url,shortCircuit:true}:next(id,c)});
// Geometry and damage tests only. Atlas painting is exercised in the browser.
const ctx = new Proxy(()=>ctx,{get:(o,k)=>k==='width'?10:ctx,apply:()=>ctx});
globalThis.document={createElement:()=>({getContext:()=>ctx})};
globalThis.ImageData=class{};
const {Group}=await import('three');
const {buildProp}=await import('../js/props/index.js');
const {buildReal}=await import('../js/twin/real.js');
const {mergeTracked,write}=await import('../js/twin/batch.js');
const quality=process.env.QUALITY || 'high';
function inspect(p,original) {
  const sim=createSim({items:itemsFrom([p]),bounds:ROOM,seed:7});
  const e=sim.list()[0], root=new Group();
  const {object,colliders}=buildProp(p.type,{variant:p.variant,quality,original});
  let tris=0;
  object.traverse(m=>{
    if(!m.isMesh)return;
    const g=m.geometry;
    assert(g.index.array.every(i=>i<g.attributes.position.count));
    for(const [key,a] of Object.entries(g.attributes))if(key!=='normal'||!original)assert(a.array.every(Number.isFinite),e.id+' '+key);
    tris+=g.index.count/3;
  });
  if(process.env.MATS&&!original){const by={};object.traverse(m=>{if(m.isMesh)by[m.name]=(by[m.name]||0)+m.geometry.index.count/3}); console.log('MATS',e.id,JSON.stringify(by))}
  if(p.type==='curtain')object.remove(object.getObjectByName('track'));
  root.add(object);
  const real=buildReal(e,object,{floorFree:()=>true});
  const h=mergeTracked(root,new Map([[e.id,object]])).get(e.id);
  real.attach(h);
  for(const step of [1,2,3,0]){
    e.step=step;
    if(p.type==='bed')e.spill=step>=2?1:0;
    real.setStep(step,{animate:false});
    real.update(1);
    root.updateMatrixWorld(true);
    write(h);
    for(const c of h.chunks)assert(c.mesh.geometry.attributes.position.array.every(Number.isFinite),e.id+' pose '+step);
  }
  const parts=[...new Set(h.chunks.flatMap(c=>c.groups.map(g=>g.node.name)))].sort();
  if(process.env.PARTS)for(const part of real.rig.parts.values())if(part.w)console.log(e.id,original,part.name,part.pivot.toArray().concat(part.w).map(n=>Math.round(n*1000)).join(' '));
  return {tris,parts,colliders,interactive:object.userData.interactive};
}
let before=0,after=0;
for(const p of PLACEMENTS){
  if(process.argv[2]&&p.type!==process.argv[2])continue;
  const a=inspect(p,true), b=inspect(p,false), id=p.type+(p.bay||'');
  assert.deepEqual(a.colliders,b.colliders);
  assert.equal(a.interactive,b.interactive);
  before+=a.tris;after+=b.tris;
  console.log(id,a.tris,b.tris,Math.round(100-100*b.tris/a.tris)+'%',b.parts.join(','));
  assert.deepEqual(b.parts,a.parts,id+' damage groups');
  assert(b.tris<a.tris,id+' reduction');
}
console.log('Total',before,after,(100-100*after/before).toFixed(1)+'%');
