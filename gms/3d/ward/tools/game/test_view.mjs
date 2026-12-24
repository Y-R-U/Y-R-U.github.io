// node tools/game/test_view.mjs [port] [out] [places]: the view button works with a real touch in both worlds, also during the first lesson, on a small phone screen
import { player, sleep } from './lib.mjs';
const [port = '9242', out = '.', which = 'ward,home,bush,park,station,road'] = process.argv.slice(2); let bad = 0;
const say = (n, v, x = '') => { if (!v) bad++; console.log(v ? 'ok  ' : 'FAIL', n, x); };
for (const place of which.split(',')) {
  const g = await player({ port, out, w: 384, h: 692, query: `fresh=1&story=off&npc=mobs&place=${place}` }), { ev, until } = g, view = () => ev('__ward.rig.view');
  await until('window.__ready===true&&__ward.twin.open', 45000); await ev('__ward.game.episode.auto=false;1');
  const hit = () => ev(`(()=>{const b=document.querySelector('#bView'),r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2,t=document.elementFromPoint(x,y);return JSON.stringify({x,y,seen:getComputedStyle(b).visibility+' '+getComputedStyle(b).display,top:t?.closest('button')?.id||t?.id||t?.tagName})})()`);
  const twice = async w => { for (const k of [1, 2]) { const a = await view(), h = JSON.parse(await hit()); await g.press('#bView'); await sleep(450); const b = await view(); say(`${place} ${w}: press ${k}`, a !== b, `${a}>${b} ${h.top} ${h.seen}`); } };
  await twice('reality'); await ev(`__ward.game.episode.call('magic',{}).then(()=>1)`); await until(`__ward.twin.world==='magic'&&!__ward.twin.switching`, 15000); await sleep(900); await twice('magic');
  if (place === 'ward') { for (const k of ['walk', 'hit', 'spell']) { await ev(`document.documentElement.dataset.known='${k}';1`); await twice('first lesson, ' + k); } await ev(`document.documentElement.dataset.known='look';1`); say('ward first lesson, look: hidden', JSON.parse(await hit()).seen.startsWith('hidden')); await ev(`delete document.documentElement.dataset.known;1`); }
  await g.shot('view_' + place); say(`${place}: no errors`, g.errors.length === 0, JSON.stringify(g.errors)); await g.close?.();
}
console.log(bad ? 'FAILED ' + bad : 'ALL PASSED'); process.exit(bad ? 1 : 0);
