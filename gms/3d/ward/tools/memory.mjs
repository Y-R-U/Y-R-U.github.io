// node tools/memory.mjs [port] [rounds] [npc] [pair,pair ...|none|only]    What the graphics card is asked to hold: per place and world and the most while changing places; then to and fro between every two places
// that have a way between them, over to the other world there with a fight each time: the last visit may not hold more than the fullest one before it (at least 3 rounds; up to 5 more if it still grows). E.g. memory.mjs 9244 5 on road-ward (`only`: just the list of places).
// LEAK=1 leaves two small textures behind on every journey: the test has to fail then.
// Counted at the WebGL calls: textures with their levels, buffers, what is drawn into. The screen itself (three copies with antialiasing) comes on top.
import { openPage, sleep } from './lib_cdp.mjs';
import { COUNT } from './lib_mem.mjs';
const [port = '9244', rounds = '4', npc = 'on', pairs = ''] = process.argv.slice(2), p = await openPage(+port, { w: 384, h: 692, dpr: 2.8125 }), MB = b => (b / 1048576).toFixed(1); let bad = 0;
const ok = (n, c, i = '') => { if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', n, i); };
await p.before(COUNT);
const mem = async () => JSON.parse(await p.ev('JSON.stringify(__mem)')), all = m => m.tex + m.buf + m.rb, say = (n, m) => console.log(`${n.padEnd(16)} ${MB(all(m)).padStart(6)} MB   textures ${MB(m.tex)} (${m.n.tex})  shapes ${MB(m.buf)} (${m.n.buf})  targets ${MB(m.rb)}  programs ${m.n.prog}`);
const open = async place => { await p.go(`index.html?story=off&fresh=1${process.env.EXTRA || ''}&place=${place}${npc === 'on' ? '' : '&npc=' + npc}`); await sleep(500); await p.until('window.__ready', 90000); await p.ev('__ward.game.episode.auto=false;__ward.game.thin.enabled=false;1'); }, err = []; await open('ward');
const go = async to => { await p.ev(`__mem.most=0;__ward.go('${to}','start').then(()=>1)`); await p.until('window.__ready', 60000); if (process.env.LEAK) await p.ev(`(async()=>{const T=await import('three'),r=__ward.renderer;for(let i=0;i<2;i++){const t=new T.DataTexture(new Uint8Array(64*64*4),64,64);t.needsUpdate=true;r.initTexture(t)}})()`); await sleep(400); };
const ALL = ['ward', 'home', 'bush', 'park', 'road', 'station', 'unit', 'site','docks'], over = w => p.ev(`__ward.twin.open&&!__ward.twin.never&&__ward.twin.switchWorld('${w}').then(()=>true)`);
if (!pairs || pairs === 'only') for (const pl of ALL) {
  if (pl !== 'ward') await go(pl); const m = await mem(); say(pl + ' real', m); if (pl !== 'ward') console.log(' '.repeat(16), `most on the way here ${MB(m.most)} MB`);
  if (await over('magic')) { await p.ev(`__ward.setView('third')`); await sleep(900); say(pl + ' magic', await mem()); await p.ev(`__ward.setView('first');1`); await over('real'); } console.log(' '.repeat(16), await p.ev('__mem.big()'));
}
// Over there: everybody comes, whoever sleeps is woken, sword and every spell; then back, and all is put right, so that two visits can be compared
const fight = async lost => {
  if (!await over('magic')) return false; await p.ev(`(async()=>{const W=__ward,G=W.game,F=G.fight,p=W.player.pos,b=F.keeper;G.unlock('all');W.setView('third');F.populate({});for(const k of ['rat','mouse','thorn']){const q=W.world.nearestFree(p.x+1.4,p.z+1);F.mobs.spawn(k,{x:q.x,z:q.z,level:3})}
    try{if(b?.mob){const q=W.world.nearestFree(b.mob.x+1.6,b.mob.z+1.6);p.x&&W.player.teleport(q.x,q.z);b.wake?.()}}catch(e){console.error(e)}for(let i=0;i<14;i++){F.fill();if(i%3===0)for(let s=0;s<4;s++)F.cast(s);else F.attack();await new Promise(r=>setTimeout(r,130))}F.mobs.clear();W.setView('first');${lost ? "W.game.faint.fell(false)" : ''}})().then(()=>1)`);
  if (lost) { await p.until("__ward.stage?.place.id==='ward'", 60000); await p.until('window.__ready&&!__ward.game.faint.on', 60000); await sleep(400); return true; }
  await over('real'); await p.ev(`__ward.twin.repairAll('story');1`); await sleep(300); return false;
};
// doors, and the ways nobody chooses: waking up in the ward, being fetched, being let out
const WAYS = pairs && !['none', 'only'].includes(pairs) ? pairs.split(',') : pairs ? [] : ['ward-home', 'home-bush', 'home-park', 'home-road', 'bush-park', 'bush-ward', 'park-ward', 'road-ward', 'station-home', 'station-park', 'station-road', 'station-bush', 'station-ward', 'unit-home', 'unit-ward'], less = { tex: 0, buf: 0, rb: 0, prog: 3 };
for (const w of WAYS) {
  const two = w.split('-'), log = {}, kinds = {}; err.push(...p.log); await open(two[0]); let there = true;      // a page of its own: what the first place leaves in shared materials counts
  let i = 0; const visit = async () => { const to = two[i % 2]; if (!there) await go(to); const m = await mem(), k = JSON.parse(await p.ev('JSON.stringify(__mem.kinds())')); (log[to] ||= []).push(m); (kinds[to] ||= []).push(k); there = await fight(two[1] === 'ward' && !/station|unit/.test(two[0]) && i % 2 === 0); i++; };
  const grown = to => { const l = log[to], m = l.slice(0, -1), b = l.at(-1), n = Object.keys(less).filter(q => b.n[q] > Math.max(...m.map(a => a.n[q])) + less[q]); return n.length || all(b) >= Math.max(...m.map(all)) + 2e5 ? n : null; };
  // a kept place holds a little more whenever something in it is drawn or broken for the first time; that comes to an end, a leak does not
  while (i < +rounds * 2 || i < +rounds * 2 + 10 && two.some(grown)) await visit();
  for (const to of two) { const l = log[to], more = grown(to); ok(`${w}: nothing is left behind in ${to}`, !more, `${l.map(m => MB(all(m))).join(' ')} MB, textures ${l.map(m => m.n.tex).join(' ')}, shapes ${l.map(m => m.n.buf).join(' ')}, programs ${l.map(m => m.n.prog).join(' ')}`); const x = kinds[to].at(-2), y = kinds[to].at(-1); if (more) for (const k in y) if (y[k] > (x[k] || 0) && more.includes(k.startsWith('shape') ? 'buf' : 'tex')) console.log('      ', x[k] || 0, '->', y[k], k.slice(0, 260)); }
  await go(two[0]); const a = log[two[0]][0], q = await p.ev('__ward.kept.ids.join()'); await p.ev('__ward.kept.clear()'); await sleep(300); const b = await mem(); ok(`${w}: ${q || 'nothing'} let go of, ${two[0]} is as heavy as at first`, all(b) < all(a) * 1.12 + 6e6 && b.n.tex <= a.n.tex + 12, `${MB(all(a))} -> ${MB(all(b))} MB, textures ${a.n.tex} -> ${b.n.tex}, shapes ${a.n.buf} -> ${b.n.buf}, programs ${a.n.prog} -> ${b.n.prog}`);
}
ok('no errors', !err.concat(p.log).length, err.concat(p.log).slice(0, 3).join('\n')); console.log(bad ? bad + ' FAILED' : 'ALL PASSED'); await p.close(); process.exit(bad ? 1 : 0);
