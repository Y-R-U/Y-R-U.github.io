// Script time per person per frame, before and after, and what the movement layer leaves for the garbage collector (bytes per frame, by file).   node tools/people_move/cost.mjs PORT
import { openPage } from '../lib_cdp.mjs';
const p = await openPage(process.argv[2] || '9271', { w: 300, h: 300, dpr: 1 }); await p.cache(false);
for (const act of ['turn', 'walk', 'sit', 'lie']) {
  await p.go(`dev_people_move.html?still=1&bare=1&act=${act}`); await p.until('window.__ready', 60000);
  await p.ev(`window.loop=(m,n)=>{__act(m);const l=${act === 'turn' ? 20 : act === 'walk' ? 18 : 24};let k=0;const t=performance.now();for(let i=0;i<n;i++){if(__clock()>l)__reset();__drive(1/60)}return (performance.now()-t)/n};loop('before',3000);loop('after',3000)`);
  const t = {}; for (const m of ['before', 'after', 'before', 'after']) t[m] = Math.min(t[m] ?? 9, await p.ev(`loop('${m}',6000)`));
  const mem = {}; await p.send('HeapProfiler.enable'); for (const m of ['before', 'after']) { await p.send('HeapProfiler.startSampling', { samplingInterval: 4096, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true }); await p.ev(`loop('${m}',6000)`); const { profile } = await p.send('HeapProfiler.stopSampling'), by = {}; const walk = n => { if (n.selfSize) { const u = n.callFrame.url.split('/').slice(-2).join('/') || 'native'; by[u] = (by[u] || 0) + n.selfSize; if (/people\/move|move\//.test(n.callFrame.url)) by['  ' + n.callFrame.functionName + ':' + n.callFrame.lineNumber] = (by['  ' + n.callFrame.functionName + ':' + n.callFrame.lineNumber] || 0) + n.selfSize; } n.children.forEach(walk); }; walk(profile.head); mem[m] = Object.fromEntries(Object.entries(by).map(([k, v]) => [k, Math.round(v / 6000)]).filter(e => e[1] > 3).sort((a, b) => b[1] - a[1])); }
  console.log(act.padEnd(5), 'ms per frame: before', t.before.toFixed(4), 'after', t.after.toFixed(4)); console.log('   bytes per frame, before', JSON.stringify(mem.before)); console.log('                    after', JSON.stringify(mem.after));
}
if (p.log.length) console.log(p.log.join('\n').slice(0, 800)); await p.close(); process.exit();
