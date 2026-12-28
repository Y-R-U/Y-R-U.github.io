// Run with disposable Chrome. Usage: node tools/test_zone_cache.mjs 9244 medium
import assert from 'node:assert/strict';
import {openPage} from './lib_cdp.mjs';
import {COUNT} from './lib_mem.mjs';
const p=await openPage(+(process.argv[2]||9244),{w:384,h:692,dpr:2.8125});
try {
  await p.before(COUNT);
  await p.go('index.html?quality='+(process.argv[3]||'medium')+'&story=off&fresh=1&place=home&cacheMiB=1024');
  assert(await p.until('window.__ready',60000),p.log.join());
  await p.ev('__ward.game.episode.auto=false;__ward.game.thin.enabled=false;1');
  const route=['ward','road','park','bush','station','unit','home'];
  for(let round=0;round<2;round++)for(const id of route){
    const data=await p.ev(`(async()=>{const w=__ward,t=performance.now(),cached=w.kept.has('${id}'),ok=await w.go('${id}','start');return {cached,ok,ms:Math.round(performance.now()-t)}})()`);
    assert(data.ok && (!round||data.cached),JSON.stringify(data));
    assert(await p.until('window.__ready',45000));
    const state=await p.ev(`(()=>{const w=__ward;return [w.stage.place.id,Math.round(w.kept.mb),Math.round((__mem.tex+__mem.buf+__mem.rb)/1048576),w.renderer.getContext().getError()]})()`);
    console.log(round,id,data.ms,...state.slice(1));
    assert.equal(state[0],id);assert.equal(state[3],0);
    if(round && process.argv[4])await p.shot(process.argv[4]+'/'+id+'.jpg');
  }
  assert.deepEqual(p.log.filter(l=>/^EXCEPTION|^error/.test(l)),[]);
}finally{await p.close()}
