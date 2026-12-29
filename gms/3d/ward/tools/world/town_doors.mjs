// The town's doors follow the story. PORT=... node tools/world/town_doors.mjs [CHROME port]      without a port only the rules, in Node; with one also a visit to the town in the middle of the story and with old saves. OUT=folder for pictures
import { registerHooks } from 'node:module'; import { reach, outOf } from '../../js/game/reach.js';
const three = new URL('../../../../lib/three/0.160.0/three.module.js', import.meta.url).href; registerHooks({ resolve: (id, c, next) => id === 'three' ? { url: three, shortCircuit: true } : next(id, c) }); const { SHUT } = await import('../../js/world/notes.js'), { DOORS } = await import('../../js/world/map.js');
let bad = 0, n = 0; const ok = (m, v, x = '') => { n++; if (!v) bad++; if (!v || process.env.ALL) console.log(v ? 'ok  ' : 'FAIL', m, typeof x === 'string' ? x : JSON.stringify(x)); };
const ALL = ['home', 'ward', 'station', 'unit', 'road', 'park', 'bush'], open = D => ALL.filter(to => reach(D, to, false)).join();
const S = (home, walks, places = []) => ({ story: { done: true, home: { done: Object.fromEntries(home.split(' ').filter(Boolean).map(k => [k, 1])) }, ...(walks === null ? {} : { walks: { done: Object.fromEntries(walks.split(' ').filter(Boolean).map(k => [k, 1])) } }) }, places: Object.fromEntries(places.map(p => [p, {}])) });
for (const [what, D, want] of [
  ['no story: everything', { places: {} }, ALL.join()], ['still in the ward', S('leave', null, ['ward']), 'ward'], ['just home', S('leave ride door', null, ['ward', 'home']), 'home'], ['Dad has said his piece', S('leave ride door gate', null, ['ward', 'home']), 'home,park,bush'],
  ['found', S('leave ride door found', null, ['home']), 'home,ward'], ['the garden gate is open', S('leave ride door found gate walk', '', ['home']), 'home,ward,bush'], ['the park is spoken of', S('leave ride door found gate walk', 'gate call thursday air', ['home', 'bush']), 'home,ward,park,bush'], ['the park is known', S('leave ride door found gate walk', 'gate call thursday air merv', ['home', 'bush', 'park']), 'home,ward,road,park,bush'],
  ['been to the station', S('leave ride door found gate walk', 'air', ['home', 'station']), 'home,ward,station,park,bush'], ['been everywhere', S('leave ride door found gate walk', 'air', ['home', ...ALL]), ALL.join()], ['an old save with nothing but done', { story: { done: true, tone: {} }, places: { home: {} } }, 'home'],
]) ok(what, open(D) === want, `open: ${open(D)}, wanted: ${want}`);
// whatever the save says, one door is open, and he can leave every place he was let into
const H = ['leave', 'ride', 'door', 'found', 'gate', 'walk'], W = ['air', 'merv'], P = ALL; let shut = 0, stuck = 0, all = 0;
for (const done of [true, false]) for (let a = 0; a < 1 << H.length; a++) for (let b = -1; b < 1 << W.length; b++) for (let c = 0; c < 1 << P.length; c++) { const D = S(H.filter((_, i) => a >> i & 1).join(' '), b < 0 ? null : W.filter((_, i) => b >> i & 1).join(' '), P.filter((_, i) => c >> i & 1)); D.story.done = done; all++; const l = ALL.filter(to => reach(D, to, false)); if (!l.length) shut++; for (const to of l) if (done && to !== 'home' && to !== 'ward' && !outOf(D, to, false)) stuck++; }
ok('never shut in the town', !shut && all > 30000, `${shut} of ${all}`); ok('never shut in behind a door of the town', !stuck, `${stuck}`); ok('a line for every door', DOORS.length === 7 && DOORS.every(d => SHUT[d.id]?.say.length > 1 && /^Try the/.test(SHUT[d.id].text)), Object.keys(SHUT));
if (process.argv[2]) {
  const { open: page, sleep } = await import('../story/lib.mjs'), out = process.env.OUT || '/tmp', G = '__ward.game', at = p => `window.__ready===true&&__ward.stage?.place.id==='${p}'`;
  const g = await page({ port: process.argv[2], out, who: 'man', way: 'portrait', tag: 'doors', dpr: 1 }), { ev, until, play, shot } = g, J = async x => JSON.parse(await ev(`JSON.stringify((${x})??null)`) || 'null');
  // stands at each door of the town: what the button says, and what comes of it where the door is shut
  async function round(name, want) {
    ok(name + ': in the town', await until(at('town') + '&&!!__ward.wild', 120000)); await sleep(600); const got = [];
    for (const d of DOORS) {
      await ev(`__ward.pose({x:${d.x + (d.sx - d.x) * 0.3},z:${d.z + (d.sz - d.z) * 0.3},yaw:${d.yaw + Math.PI}})`); await ev('__town.whole().then(()=>1)'); await sleep(350); const o = await J(`${G}.offer&&{text:${G}.offer.text,door:${G}.offer.doors?.map(q=>q.to)}`); if (o?.door?.includes(d.to)) { got.push(d.to); continue; }
      ok(`${name}: ${d.id} says something`, /^Try the/.test(o?.text || ''), o); if (!/^Try the/.test(o?.text || '')) continue; await g.tap('#bUse', 220); const line = await until("document.querySelector('#line').classList.contains('on')&&document.querySelector('#line').textContent", 4000); ok(`${name}: ${d.id} says why`, !!line, line || 'nothing'); console.log(`     ${d.id}: ${line}`); if (process.env.OUT) await shot(`${name.replace(/\W+/g, '_')}_${d.id}`); ok(`${name}: ${d.id} stays shut`, await ev(at('town')));
    }
    ok(`${name}: the open ones`, ALL.filter(q => got.includes(q)).join() === want, `open: ${ALL.filter(q => got.includes(q)).join()}, wanted: ${want}`);
  }
  const through = async to => { await ev(`(()=>{const d=__ward.stage.place.doors.find(d=>d.to==='${to}'&&!${G}.after.bars(d));if(!d)return 0;__ward.pose({x:d.x,z:d.z});return 1})()`); await sleep(500); return ev(`(()=>{const l=${G}.offer?.doors,d=l?.find(d=>d.to==='${to}');if(!d)return 0;__ward.go(d.to,d.at);return 1})()`); };
  // the first afternoon at home, then the third chapter
  for (const [scene, want, next] of (process.env.SCENES || 'walk:home,ward:home;merv:home,ward,road,park,bush:park').split(';').map(q => q.split(':'))) {
    await g.go(`scene=${scene}&town=1`); ok(scene + ': it starts', await until('window.__ward&&__ward.stage?.place.doors.length', 120000)); await play(`window.__ready===true&&!__ward.story.running&&__ward.stage.place.doors.length>0`, { skip: true, ms: 60000 }); const from = await ev('__ward.stage.place.id'), done = await J('__ward.story.home?.rec.done');
    ok(`${scene}: out into the street from ${from}`, await through('town'), done); await round(scene, want); const before = await J('__ward.game.save.data.story');
    ok(`${scene}: on to ${next}`, await through(next)); ok(`${scene}: there`, await until(at(next), 120000)); await sleep(2500); await play('!__ward.story.running', { skip: true, ms: 60000 }); const after = await J('__ward.game.save.data.story'), lost = [['home'], ['walks']].flatMap(([k]) => Object.keys(before[k]?.done || {}).filter(q => !after[k]?.done?.[q])); ok(`${scene}: nothing of the story is lost`, !lost.length, lost); ok(`${scene}: a way out again`, await ev(`__ward.stage.place.doors.some(d=>d.to&&!${G}.after.bars(d))`));
  }
  // a save made in the town, by somebody who should not have been there yet
  await g.go('scene=walk&town=1'); await until('window.__ready===true', 120000); const D = await J(`${G}.save.data`);
  for (const [name, change, want] of [['old save', d => { d.story = { hero: 'man', done: true, tone: {} }; d.places = { ward: d.places.ward || {} }; }, 'ward'], ['save after the ride', d => { d.story.home = { done: { leave: 1, ride: 1, door: 1 }, tone: {} }; delete d.story.walks; delete d.story.nights; d.places = { home: d.places.home || {} }; }, 'home']]) {
    const d = structuredClone(D); d.place = 'town'; d.at = { x: 150, z: -300, yaw: 0 }; d.world = 'real'; delete d.story.scene; change(d); await g.put(d); await g.nav('?town=1&me=man'); await until("document.querySelector('.card button, #cards button, dialog button')||window.__seen", 60000); for (let i = 0; i < 4 && !await ev('window.__seen'); i++) { await ev("[...document.querySelectorAll('button')].find(b=>/Carry on|Continue/.test(b.textContent)&&b.getClientRects().length)?.click()"); await sleep(900); } await g.at(195, 250); await round(name, want);
  }
  ok('no errors on the page', !g.errors.filter(e => !/ERR_|Failed to load/.test(e)).length, g.errors.slice(0, 3)); await g.send('Page.close');
}
console.log(bad ? `${bad} FAILED of ${n}` : `ALL PASSED ${n}`); process.exit(bad ? 1 : 0);
