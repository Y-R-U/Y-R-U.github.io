// Run against disposable Chrome with node tools/test_street_budget.mjs 9474
import assert from 'node:assert/strict';
import {openPage} from './lib_cdp.mjs';
import {createKept} from '../js/places/kept.js';

for (const limit of [0, 120, 200, 210, 1024]) {
  const cache = createKept({limit, quality:'medium', free() {}});
  for (const id of ['town', 'drive']) assert.equal(cache.fits(id, 'home'), false);
  assert.equal(cache.fits('home', 'town'), limit >= 200);
}
const p = await openPage(+(process.argv[2] || 9474), {w:692, h:384, dpr:2});
try {
  for (const original of [true, false]) {
    await p.go('index.html?place=town&fresh=1&quality=medium&story=off&propTextures=' + (original ? 'original' : 'lite'));
    assert.ok(await p.until('window.__ready', 90000), 'Town ready');
    const dims = await p.ev(`(async () => {
      const a = await import('./js/world/pixels.js');
      return [await a.paintStack(), await a.paintLeaves(), a.paintSigns()].map(({image:i})=>[i.width,i.height,i.depth||1]);
    })()`);
    const n = original ? 512 : 256;
    assert.deepEqual(dims, [[n,n,13],[2*n,2*n,1],[1024,2048,1]]);
    assert.ok(!p.log.some(s => s.startsWith('EXCEPTION')), p.log.join('\n'));
  }
  await p.ev('window.w=__ward;w.game.episode.auto=w.game.thin.enabled=false;w.kept.limit=210');
  for (const id of ['home','town','home']) {
    await p.sleep(500);
    const result = await p.ev(`(async () => {
      const t=performance.now(), ok=await w.go('${id}','start');
      return [ok,w.stage.place.id,w.kept.ids,Math.round(performance.now()-t)];
    })()`);
    console.log(result);
    assert.deepEqual(result.slice(0,3), [true,id,id==='town'?['home']:[]]);
    if (id==='home') assert.ok(await p.ev('window.firstTwin ??= w.stage.twin; firstTwin === w.stage.twin'), 'Home reused its twin');
  }
  assert.ok(!p.log.some(s => s.startsWith('EXCEPTION')), p.log.join('\n'));
} finally { await p.close(); }
