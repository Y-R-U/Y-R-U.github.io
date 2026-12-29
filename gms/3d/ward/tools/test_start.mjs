// node tools/test_start.mjs [port] [order|storage|lost|all]    The start: what is loaded and in which order, the picture, the switch that waits, storage that is broken.
import { execFileSync } from 'node:child_process';
import { openPage, sleep } from './lib_cdp.mjs';
const [port = '9244', part = 'all'] = process.argv.slice(2), want = p => part === 'all' || part === p; let bad = 0, seen = 0;
const ok = (n, c, i = '') => { seen++; if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', n, typeof i === 'string' ? i : JSON.stringify(i)); }, p = await openPage(+port), W = '__ward';
await p.before('performance.setResourceTimingBufferSize(2000)');       // the browser's own list ends at 250 files
const marks = async () => Object.fromEntries(JSON.parse(await p.ev(`JSON.stringify(performance.getEntriesByType('mark').filter(m=>m.name.startsWith('ward:')).map(m=>[m.name.slice(5),m.startTime]))`)));
const files = async before => JSON.parse(await p.ev(`JSON.stringify(performance.getEntriesByType('resource').filter(e=>e.startTime<${before}).map(e=>e.name.replace(/^.*\\/ward\\//,'')))`));
const picture = () => p.ev(`document.querySelector('#lidT').style.backgroundImage.match(/start\\/(\\w+)-/)[1]`);
if (want('order')) {
  await p.go('about:blank'); await p.wipe(); await p.go('index.html?story=off&fresh=1'); await p.until(`performance.getEntriesByName('ward:modules').length||document.querySelector('#stepText')`); ok('the picture is there before the game is', await picture() === 'ward' && !await p.ev('!!window.__seen'));
  await p.until('window.__seen'); const early = await p.ev(`(async()=>{const t=${W}.twin,open=t.open,p=t.switchWorld('magic');await new Promise(r=>setTimeout(r,60));window.__p=p;return [open,t.world,!!t.switching].join()})()`);
  ok('a switch asked for too early does not begin', early === 'false,real,false', early); await p.until('window.__ready'); const m = await marks(), row = ['rooms', 'things', 'ready', 'seen', 'people', 'grown', 'waves', 'open', 'settled', 'next'];
  ok('step by step', row.every((k, i) => m[k] !== undefined && (!i || m[k] >= m[row[i - 1]])), row.map(k => k + ' ' + Math.round(m[k])).join(', ')); ok('it does come, once that world is whole', await p.ev(`window.__p.then(()=>${W}.twin.world)`) === 'magic');
  const first = await files(m.seen), not = /king|thorn|rat\.|mouse|fight|mobs\/(?!nav)|ui\/book|guide|choose|opening|music|voice|form\.js|places\/(home|bush)\/|people\/|\.mp3|\.m4a|\.ogg/i, wrong = first.filter(f => not.test(f) && !/people\/index/.test(f)); ok('nothing is fetched for the first view that it does not show', !wrong.length, wrong.length ? wrong : `${first.length} files`);
  const whole = await files(1e9), other = whole.filter(f => /places\/(home|bush)\//.test(f)); ok('the check can fail: those files do come later', whole.some(f => /mouse/i.test(f)) && whole.some(f => /fight\.js/.test(f)) && other.length > 0);
  const king = whole.filter(f => /king|thorn/i.test(f) && !/moves_/.test(f)); ok('the shapes of creatures of other places are not fetched at all', !king.length, king.join());
  const lateOther = JSON.parse(await p.ev(`JSON.stringify(performance.getEntriesByType('resource').filter(e=>/places\\/home\\//.test(e.name)).map(e=>e.startTime))`)); ok('the next place comes last', Math.min(...lateOther) >= m.settled); ok('nothing on the console', !p.log.length, p.log.slice(0, 3));
  await p.ev(`${W}.twin.switchWorld('real')`); await p.ev(`${W}.go('home','start').then(()=>1)`); await p.ev(`${W}.twin.save()`); await p.go('about:blank'); await p.go('index.html?story=off'); await p.until(`document.querySelector('#lidT')?.style.backgroundImage`); ok('the picture is of the place in the save', await picture() === 'home'); await p.until('window.__seen'); ok('and so is the game', await p.ev(`${W}.stage.place.id`) === 'home');
  try { console.log(execFileSync('node', [new URL('./start_files.mjs', import.meta.url).pathname, port, 'check'], { encoding: 'utf8' }).trim()); } catch (e) { bad++; console.log(String(e.stdout).trim()); }
}
if (want('storage')) {
  const run = async (name, before, q = 'index.html?story=off') => { const s = await openPage(+port); if (before) await s.before(before); await s.go(q); const r = await s.until('window.__ready'); ok(name, r && await s.ev(`${W}.twin.open&&${W}.stage.place.id==='ward'`) === true && !s.log.length, s.log.slice(0, 3)); await s.close(); };
  await p.go('about:blank'); await p.wipe(); await run('starts and keeps the light', '', 'index.html?story=off&fresh=1'); await p.go('assets/icon.svg'); await sleep(3500);
  await run('a kept light that was damaged is made again', `{const l=JSON.parse(localStorage.getItem('ward.light')||'{}');for(const k in l)l[k].d='AAAA'+l[k].d.slice(4);localStorage.setItem('ward.light',JSON.stringify(l))}`);
  await run('a kept light that is nonsense', `localStorage.setItem('ward.light','[{')`); await run('a save that is nonsense', `localStorage.setItem('ward.world','{"version":2,"pla')`);
  await run('no storage at all', `Object.defineProperty(window,'localStorage',{get(){throw new DOMException('no','SecurityError')}})`); await run('full storage', `Storage.prototype.setItem=function(){throw new DOMException('full','QuotaExceededError')}`);
  await run('no workers', `window.Worker=undefined`); await run('workers that break', `window.Worker=class{postMessage(){setTimeout(()=>this.onerror({}),5)}}`);
}
if (want('lost')) {
  await p.go('about:blank'); await p.wipe(); await p.go('index.html?story=off&fresh=1&npc=mobs&place=home'); await p.until('window.__ready'); await p.ev(`${W}.pose({x:${W}.player.pos.x+.2});window.__x=${W}.player.pos.x;localStorage.removeItem('ward.world');${W}.renderer.forceContextLoss();1`); await sleep(400);
  ok('a lost picture says so', await p.ev(`!document.querySelector('#lost').hidden`)); const s = JSON.parse(await p.ev(`JSON.stringify({s:JSON.parse(localStorage.getItem('ward.world')||'null'),x:window.__x})`)); ok('and everything is saved', s.s?.place === 'home' && Math.abs(s.s.at.x - s.x) < 0.3);
  await p.ev(`document.querySelector('#lost button').click()`).catch(() => {}); await sleep(1500); ok('reload brings the player back', await p.until(`window.__seen&&${W}.stage.place.id==='home'`) && Math.abs(await p.ev(`${W}.player.pos.x`) - s.x) < 0.3);
}
if (!seen) { bad++; console.log('FAIL no such part:', part); }
console.log(bad ? bad + ' FAILED' : 'ALL PASSED'); await p.close(); process.exit(bad ? 1 : 0);
