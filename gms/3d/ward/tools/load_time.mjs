// node tools/load_time.mjs [port] [ward,home,bush] [slow,...]   How long the start takes, step by step, and how smooth the game is while the rest gets ready behind it.
// slow: how many times slower the processor is made (1, 4). Use a quiet machine; nothing else in the same Chrome.
import { openPage, sleep } from './lib_cdp.mjs';
const [port = '9244', places = 'ward', slows = '1,4'] = process.argv.slice(2), p = await openPage(+port);
await p.before(`window.__gaps=[];(()=>{let l=0;const f=n=>{if(l)__gaps.push([Math.round(n),+(n-l).toFixed(1)]);l=n;requestAnimationFrame(f)};requestAnimationFrame(f)})();addEventListener('load',()=>{});new PerformanceObserver(l=>{for(const e of l.getEntries())(window.__lt||=[]).push([Math.round(e.startTime),Math.round(e.duration)])}).observe({type:'longtask',buffered:true});`);
const run = async (name, q, slow, ready = 'window.__ready') => {
  await p.slow(slow); await p.go(q); const ok = await p.until(ready, 90000); await sleep(300);
  const r = JSON.parse(await p.ev(`JSON.stringify({fcp:Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime||0),pic:Math.round(performance.getEntriesByType('resource').find(e=>/start\\//.test(e.name))?.responseEnd||0),m:performance.getEntriesByType('mark').filter(m=>m.name.startsWith('ward:')).map(m=>[m.name.slice(5),Math.round(m.startTime)]),g:__gaps,lt:window.__lt||[]})`)), at = Object.fromEntries(r.m), seen = at.seen || 0, end = at.next || 1e9;
  const g = r.g.filter(([t]) => t > seen + 150 && t < end), bad = g.filter(x => x[1] > 27), kb = Math.round(p.net.reduce((s, x) => s + x.bytes, 0) / 1024);
  console.log(`\n${name}, ${slow}x${ok ? '' : ' (NOT READY)'}: first paint ${r.fcp}, picture ${r.pic}, ROOM ${seen} ms | ${p.net.length} files, ${kb} KB\n  ${r.m.map(x => x.join(' ')).join(' > ')}`);
  console.log(`  behind the game: ${g.length} frames, ${bad.length} over 27 ms, worst ${Math.max(0, ...g.map(x => x[1]))} ms  ${bad.slice(0, 14).map(([t, d]) => { const s = r.m.filter(m => m[1] < t).at(-1); return `${d}@${s?.[0]}+${t - (s?.[1] || 0)}`; }).join(' ')}`);
  if (p.log.length) console.log('  ', p.log.slice(0, 5).join('\n   ')); return seen;
};
for (const pl of places.split(',')) for (const s of slows.split(',').map(Number)) { await p.go('about:blank'); await p.wipe(); await run(`${pl}, first visit`, `index.html?story=off&fresh=1&place=${pl}`, s); await run(`${pl}, second visit`, `index.html?story=off&fresh=1&place=${pl}`, s); }
if (places.includes('ward')) for (const s of slows.split(',').map(Number)) { await p.go('about:blank'); await p.wipe(); await run('new game, to the first card', 'index.html?fresh=1', s, `document.querySelector('#storycard')`); await run('new game, to the choice', 'index.html?fresh=1', s, `(document.querySelector('#storycard button')&&(()=>{const b=document.querySelector('#storycard button');const r=b.getBoundingClientRect();b.dispatchEvent(new PointerEvent('pointerdown',{pointerId:3,bubbles:true}));b.dispatchEvent(new PointerEvent('pointerup',{pointerId:3,clientX:r.x+5,clientY:r.y+5,bubbles:true}));return 0})(),window.__choosing)`); }
await p.slow(1); await p.close(); process.exit();
