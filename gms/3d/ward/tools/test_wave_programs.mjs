// Disposable Chrome profile, dev server on 8815. Count actual WebGL links during startup and switches.
import {openPage} from './lib_cdp.mjs';
import assert from 'node:assert/strict';
const p=await openPage(+(process.argv[2]||9244),{w:384,h:692,dpr:1.5});
try {
  await p.before(`window.links=[];const proto=WebGL2RenderingContext.prototype,link=proto.linkProgram;
    proto.linkProgram=function(...args){links.push(performance.now());return link.apply(this,args)}`);
  for(const place of (process.argv[3]||'home').split(',')){
    await p.go('index.html?fresh=1&story=off&quality=medium&place='+place);
    assert(await p.until('window.__ready',60000),p.log.join());
    console.log(place,await p.ev(`(()=>{const w=__ward;w.game.episode.auto=false;w.game.thin.enabled=false;
      const marks=Object.fromEntries(performance.getEntriesByType('mark').map(m=>[m.name.slice(5),Math.round(m.startTime)]));
      const programs=w.renderer.info.programs;
      return {links:links.length,live:programs.length,variants:programs.filter(p=>p.cacheKey.includes('|wave')).length,
        waveLinks:links.filter(t=>t>=marks.finished&&t<marks.waves).length,marks}})()`));
    // Unit currently has no magic skin.
    const hasSkin=await p.ev('!!__ward.stage.place.skin');
    for(const world of hasSkin?['magic','real']:[]){
      const start=await p.ev('links.length');
      await p.ev(`__ward.twin.switchWorld('${world}');1`);
      await p.sleep(800);
      if(process.argv[4])await p.shot(process.argv[4]+'/'+place+'-'+world+'-mid.jpg');
      assert(await p.until(`__ward.twin.world==='${world}'&&!__ward.twin.switching`,10000));
      await p.sleep(200);
      if(process.argv[4])await p.shot(process.argv[4]+'/'+place+'-'+world+'.jpg');
      console.log(world,'new links',await p.ev('links.length')-start);
      assert.equal(await p.ev('__ward.renderer.getContext().getError()'),0);
    }
    assert.deepEqual(p.log.filter(l=>/EXCEPTION|^error|GL_INVALID|Shader Error/.test(l)),[]);
  }
} finally {await p.close()}
