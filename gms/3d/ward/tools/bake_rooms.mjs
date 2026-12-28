// Node 24. Run after changing rooms, openings, lights or the radiosity solver.
import {registerHooks} from 'node:module';
import {writeFile,readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {hash,pack} from '../js/engine/keep.js';
const url = new URL('../../../lib/three/0.160.0/three.module.js',import.meta.url).href;
registerHooks({resolve:(id,c,next)=>id==='three'?{url,shortCircuit:true}:id.startsWith('three/addons/')?{url:new URL('./addons/'+id.slice(13),url).href,shortCircuit:true}:next(id,c)});
const {roomLight,readLight,lightKey}=await import('../js/places/light/radiance.js');
for (const zone of ['home','station','unit']) {
  const {default:place}=await import('../js/places/'+zone+'/index.js');
  const live=roomLight(place), rooms={};
  for (const [id,{texture,mean}] of Object.entries(live)) {
    const pixels=pack(texture.image.data);
    rooms[id]={pixels,mean,check:hash(pixels+JSON.stringify(mean))};
  }
  const path=new URL('../js/places/light/'+zone+'.json',import.meta.url);
  const json=JSON.stringify({key:lightKey(place),rooms},null,2)+'\n';
  if(process.argv.includes('--check')) assert((await readFile(path,'utf8'))===json,zone+' lighting needs rebuilding');
  else await writeFile(path,json);
  const saved=readLight(place,JSON.parse(json));
  for(const [id,{texture,mean}] of Object.entries(live)){
    assert.deepEqual(saved[id].texture.image.data,texture.image.data);
    assert.deepEqual(saved[id].mean,mean);
  }
  assert.equal(readLight({...place,sun:null},JSON.parse(json)),null);
  console.log(zone,Object.keys(rooms).length,json.length);
}
