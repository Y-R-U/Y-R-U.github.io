// Disposable Chrome only. Compare first movement with and without covered warmup.
import assert from 'node:assert/strict';
import {openPage} from './lib_cdp.mjs';
const p=await openPage(+(process.argv[2]||9244),{w:384,h:692,dpr:2.8125});
try {
  await p.before(`window.steps=[];
    new MutationObserver(()=>{const text=document.getElementById("stepText")?.textContent;
      if(text && text!==steps.at(-1))steps.push(text);
    }).observe(document,{subtree:true,childList:true});
    requestAnimationFrame(function sample(t){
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
  await p.ev("__ward.twin.switchWorld('magic').then(()=>true)");
  assert(await p.until("__ward.twin.world==='magic' && !__ward.twin.switching",10000));
  await p.ev('__ward.twin.save();1');
  await p.go('index.html?quality=medium&story=off');
  assert(await p.until('window.__ready && window.opened',60000),p.log.join());
  const magic=await p.ev(`({world:__ward.twin.world,steps,opened,warning:document.getElementById('troubleTitle').textContent})`);
  console.log(magic);
  assert.equal(magic.world,'magic');
  for(const step of ['Preparing the other world','Preparing the lighting','Preparing transitions','Preparing effects'])assert(magic.steps.includes(step),step);
  assert.equal(magic.warning,'');
  assert.deepEqual(p.log.filter(l=>/^EXCEPTION|^error/.test(l)),[]);
} finally {await p.close()}
