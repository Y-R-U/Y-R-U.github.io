// Disposable Chrome only. Compare first movement with and without covered warmup.
import assert from 'node:assert/strict';
import {openPage} from './lib_cdp.mjs';
const p=await openPage(+(process.argv[2]||9244),{w:384,h:692,dpr:2.8125});
try {
  await p.before(`requestAnimationFrame(function sample(t){
    if(!window.__seen)return requestAnimationFrame(sample);
    window.opened=t;window.gaps=[];let last=t;
    requestAnimationFrame(function frame(now){
      gaps.push(now-last);last=now;
      if(!window.__ready||now-opened<2000)requestAnimationFrame(frame);
    });
  })`);
  for(const mode of ['early','warm']){
    await p.go('index.html?quality=medium&story=off&fresh=1&place=home&startup='+mode);
    assert(await p.until('window.__ready && window.opened && performance.now()-opened>2100',60000),p.log.join());
    const result=await p.ev(`({opened,settled:performance.getEntriesByName("ward:settled")[0]?.startTime,
      slow:gaps.filter(t=>t>50).length,worst:Math.round(Math.max(...gaps)),open:__ward.twin.open})`);
    console.log(mode,result);
    assert(result.open && result.settled);
    if(mode==='warm')assert(result.settled<=result.opened+20);
    assert.deepEqual(p.log.filter(l=>/^EXCEPTION|^error/.test(l)),[]);
  }
} finally {await p.close()}
