// Disposable Chrome, Ward on 8815. Same camera, cache budget and route on both passes.
import { openPage } from './lib_cdp.mjs';
import { COUNT } from './lib_mem.mjs';
import assert from 'node:assert/strict';
const p=await openPage(+(process.argv[2]||9461),{w:384,h:692,dpr:2.8125});
try {
  await p.before(COUNT);
  await p.go('index.html?fresh=1&story=off&place=home&quality=medium&cacheMiB=1024'+(process.argv[3]||''));
  const route=['home','ward','park','road','bush','station','unit','home'];
  for(const [i,id] of route.entries()){
    const t=Date.now();
    if(i)assert.equal(await p.ev("__ward.go('"+id+"','start').then(Boolean)"),true);
    assert(await p.until('window.__ready',60000),p.log.join());
    const ready=Date.now()-t;
    await p.ev('__ward.game.episode.auto=false;__ward.game.thin.enabled=false;1');
    await p.sleep(450);
    const data=await p.ev(`(()=>{
      const w=__ward,s=w.stats(),r=w.renderer,g=r.getContext(),seen=new Set(),sizes={};
      w.scene.traverse(o=>{const geo=o.geometry;if(!geo||seen.has(geo))return;seen.add(geo);
        for(const [k,v] of Object.entries(geo.attributes))sizes[k]=(sizes[k]||0)+v.array.byteLength;});
      return [s.place,s.calls,s.triangles,s.programs,Math.round((__mem.tex+__mem.buf+__mem.rb)/1048576),w.lighting.info?.bakeMs,
        w.lighting.info?.prebaked,w.stage.prepared||0, Object.entries(sizes).filter(([,b])=>b>500000).map(([k,b])=>k+':'+Math.round(b/1024)).join(','),g.getError()];
    })()`);
    console.log(ready, ...data);
    assert.equal(data[0],id);assert.equal(data.at(-1),0);
    if(process.argv[4])await p.shot(process.argv[4]+'/'+id+'.jpg');
  }
  assert.deepEqual(p.log.filter(l=>/EXCEPTION|^error|GL_INVALID|Shader Error/.test(l)),[]);
} finally {await p.close()}
