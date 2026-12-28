// Repeat an identical launch. Verify that cached assets no longer hit the server.
import assert from 'node:assert/strict';
import {openPage} from './lib_cdp.mjs';
const p=await openPage(+(process.argv[2]||9461));
try {
  for(let i=0;i<2;i++){
    await p.go('index.html?fresh=1&story=off&quality=medium&place=home');
    assert(await p.until('window.__ready',60000),p.log.join());
    const assets=await p.ev(`performance.getEntriesByType('resource').filter(r=>r.name.includes('/assets/people/')).map(r=>[r.name,r.transferSize])`);
    const bytes=assets.reduce((s,[,b])=>s+b,0);
    console.log('launch',i+1,'files',assets.length,'wire bytes',bytes);
    assert(assets.length && assets.every(([url])=>url.includes('?v=')));
    if(i)assert.equal(bytes,0);
    assert.deepEqual(p.log.filter(l=>/^EXCEPTION|^error/.test(l)),[]);
  }
  await p.sleep(1600);
  assert(await p.ev("__ward.go('ward','start').then(Boolean)"));
  assert(await p.until('window.__ready',60000),p.log.join());
  const n=await p.ev('__ward.stage.prepared');
  console.log('hospital props ready',n);
  assert(n>0);
  assert.deepEqual(p.log.filter(l=>/^EXCEPTION|^error/.test(l)),[]);
} finally {await p.close()}
