// node tools/test_twin.mjs                      simulation only
// node tools/test_twin.mjs browser [port] [out] drives the real page (Chrome already running with --use-angle=metal)
import fs from 'node:fs';
import { createSim, itemsFrom, overlap, footprint, placeRect, VERSION } from '../js/twin/sim.js';
import { KINDS, PLACES } from '../js/twin/kinds.js';
import { PLACEMENTS, ROOM } from '../js/layout.js';
let fails = 0; const ok = (name, c, info = '') => { if (!c) fails++; console.log(c ? 'ok  ' : 'FAIL', name, info); };
// proves a check can fail: runs it against something deliberately wrong
const mustFail = (name, check) => ok('  (check can fail) ' + name, !check());
if (process.argv[2] === 'browser') await browser(process.argv[3] || '9244', process.argv[4] || '.');
else simulation();
console.log(fails ? `${fails} FAILED` : 'ALL PASSED'); process.exit(fails ? 1 : 0);

function simulation() {
  const make = (o = {}) => createSim({ items: itemsFrom(PLACEMENTS), bounds: ROOM, seed: 7, ...o });
  const J = s => JSON.stringify(s.toJSON()), rng = n => () => (n = n * 16807 % 2147483647) / 2147483647;
  const batter = (s, n, seed = 3) => { const r = rng(seed), l = s.list(); for (let i = 0; i < n; i++) { s.hit(l[r() * l.length | 0].id, 5 + r() * 40, { x: r() * 2 - 1, z: r() * 2 - 1 }); s.tick(r() * 0.5); } return s; };

  let s = make();
  ok('every placement becomes one entity', s.list().length === PLACEMENTS.length && new Set(s.list().map(e => e.id)).size === PLACEMENTS.length, s.list().length);
  ok('every kind in the ward is described', s.list().every(e => KINDS[e.kind]));

  const steps = []; let h = 0; for (let i = 0; i < 12; i++) { const r = s.hit('armchair1', 10); if (r) steps.push(r.to); h = s.get('armchair1').health; }
  ok('steps only go up and end wrecked', h === 0 && steps.at(-1) === 3 && steps.every((x, i) => !i || x >= steps[i - 1]) && new Set(steps).size === 4, steps.join(''));
  ok('log adds up to the health lost', s.log.filter(l => l.id === 'armchair1').reduce((a, l) => a + l.amount, 0) === KINDS.armchair.hp);
  ok('log says what, where, when, who, which world', s.log.every(l => l.id && l.place === 'ward' && Number.isFinite(l.t) && l.by && l.world === 'real'));
  ok('a wreck takes no more damage', s.hit('armchair1', 10) === null);
  s.setWorld('magic'); s.hit('plant', 99, { x: 0, z: 1 }); ok('damage remembers the other world', s.log.at(-1).world === 'magic');

  s = make(); const before = JSON.stringify(s.get('armchair1').footprint); s.hit('armchair1', 60, { x: 1, z: 0 });
  ok('toppling changes the footprint', s.get('armchair1').fall >= 0 && JSON.stringify(s.get('armchair1').footprint) !== before, JSON.stringify(s.get('armchair1').footprint));
  s.hit('curtain1', 99); ok('a curtain on the floor no longer blocks', s.get('curtain1').footprint.length === 0);

  // nothing leaves the room or lands in something it was not touching before
  const clean = s => { let worst = 0, out = 0; const o = make(), L = s.list();
    const f = (S, e) => footprint(S.get(e.id), true).map(r => placeRect(r, S.get(e.id)));
    const deep = (A, B) => A.reduce((m, a) => Math.max(m, ...B.map(b => overlap(a, b))), 0);
    for (const a of L) for (const r of f(s, a)) for (const [p, u, v, lim] of [[r.x, r.c, r.s, ROOM.w / 2], [r.z, r.s, r.c, ROOM.d / 2]]) { const e = Math.abs(p) + Math.abs(r.hw * u) + Math.abs(r.hd * v) - lim; if (e > 0.12) out = Math.max(out, e); }
    for (let i = 0; i < L.length; i++) for (let j = 0; j < i; j++) worst = Math.max(worst, deep(f(s, L[i]), f(s, L[j])) - deep(f(o, L[i]), f(o, L[j])));
    return { worst: +worst.toFixed(3), out: +out.toFixed(3), ok: worst < 0.1 && out === 0 }; };
  let bad = null, fell = 0, topple = 0; for (let k = 1; k <= 40; k++) { const t = batter(make({ seed: k }), 150, k * 31), c = clean(t); if (!c.ok) bad = { k, ...c }; for (const e of t.list()) if (KINDS[e.kind].mode === 'topple' && e.step >= 2) { topple++; if (e.fall >= 0) fell++; } }
  ok('40 wrecked rooms: all inside, nothing inside anything else', !bad, JSON.stringify(bad));
  ok('most things find room to fall over', fell / topple > 0.8, `${fell}/${topple}`);
  mustFail('nothing inside anything else', () => { const t = make(); Object.assign(t.get('cabinet1'), { x: t.get('bed1').x, z: t.get('bed1').z }); return clean(t).ok; });
  const near = make({ avoid: () => [{ x: 0.3, z: -3.2, r: 0.4 }, { x: 2.35, z: -3.3, r: 0.35 }] }); near.hit('plant', 30, { x: 0, z: 1 });
  ok('nothing lands on a person', near.rectsOf(near.get('plant'), true).every(r => overlap(r, { x: 2.35, z: -3.3, hw: 0.35, hd: 0.35, s: 0, c: 1 }) < 0.01), 'fell ' + near.get('plant').fall);
  s = make(); s.hit('bed3', 80, { x: 0, z: 1 }); ok('a broken bed bowls over the table standing across it', s.get('overbed3').step === 2 && s.log.some(l => l.id === 'overbed3' && l.by === 'bed3'));

  const same = (a, b) => J(a) === J(b);
  ok('same blows, same result', same(batter(make(), 200), batter(make(), 200)));
  mustFail('same blows, same result', () => same(batter(make(), 200), batter(make(), 200, 4)));

  // save and load
  const a = batter(make(), 120), text = J(a), b = make(); ok('save loads', b.load(text) && J(b) === text);
  ok('version is in the save', JSON.parse(text).version === VERSION);
  batter(a, 50, 9); batter(b, 50, 9); ok('a loaded world carries on exactly like the original', same(a, b));
  const c = make(), c0 = J(c), broken = JSON.parse(text); Object.values(broken.entities)[0].x = null;
  ok('newer, damaged or empty saves are refused and change nothing', !c.load({ ...JSON.parse(text), version: VERSION + 1 }) && !c.load(broken) && !c.load('{oops') && !c.load(null) && J(c) === c0);
  const gone = JSON.parse(text); gone.entities.unicorn = { ...Object.values(gone.entities)[0] }; ok('things that no longer exist are skipped', make().load(gone));

  // repair, respawn
  s = make(); s.addMob({ id: 'rat', twin: 'plant' }); const seen = []; s.on(e => seen.push(e.type));
  s.hit('plant', 20); ok('a hurt mob stands', s.mobs.get('rat').up); s.hit('plant', 99); ok('a wrecked thing means the mob is down', !s.mobs.get('rat').up);
  const wait = PLACES.ward.after; s.tick(wait - 1); ok('not repaired early', s.get('plant').step === 3); s.tick(2);
  ok('the cleaner repairs it and the mob is back', s.get('plant').step === 0 && s.mobs.get('rat').up && s.log.at(-1).by === 'cleaner' && seen.includes('respawn'), s.log.at(-1).by);
  ok('back in its exact place', ['x', 'z', 'rot'].every(k => s.get('plant')[k] === s.get('plant').home[k]) && s.get('plant').health === KINDS.plant.hp);
  s.hit('plant', 99); ok('the player can do it at once', s.repair('plant') && s.mobs.get('rat').up && !s.repair('plant'));
  s = make(); s.hit('plant', 99); s.tick(wait - 5); s.hit('sidetable', 99); s.tick(6); ok('each thing has its own clock', s.get('plant').step === 0 && s.get('sidetable').step === 3);
  s = make(); s.hit('plant', 99); s.hit('sidetable', 99); s.tick(wait + 1); ok('one helper, one job at a time', s.list().filter(e => e.step).length === 1);
  s = make(); s.hit('plant', 99); s.tick(wait + 1, () => true); ok('not while someone is watching', s.get('plant').step === 3); s.tick(61, () => true); ok('but not for ever', s.get('plant').step === 0);
  let who = []; s = make({ avoid: () => who }); s.hit('armchair1', 99, { x: 1, z: 0 }); const hm = s.get('armchair1').home; who = [{ x: hm.x - 0.05, z: hm.z, r: 0.24 }];
  const inOld = s.rectsOf(s.get('armchair1')).some(r => overlap(r, { x: hm.x - 0.05, z: hm.z, hw: 0.24, hd: 0.24, s: 0, c: 1 }) > 0);
  ok('never put back on top of somebody', inOld || !s.repair('armchair1')); who = []; ok('and possible once they have moved', s.repair('armchair1'));
  const yard = createSim({ items: [{ id: 'pot', kind: 'plant', place: 'yard', x: 0, z: 0 }], seed: 1 }); yard.hit('pot', 99); yard.tick(PLACES.ward.after + 1); const early = yard.get('pot').step; yard.tick(PLACES.yard.after); ok('places have their own helper and pace', early === 3 && yard.get('pot').step === 0 && yard.log.at(-1).by === 'parent');
  let clean0 = true; for (let k = 1; k <= 20; k++) { const t = batter(make({ seed: k }), 120, k * 17); t.repairAll(); clean0 &&= !Object.keys(t.toJSON().entities).length; } ok('repairing everything restores the room exactly', clean0);

  // animals
  s = createSim({ items: [{ id: 'bear', kind: 'animal', place: 'bush', x: 3, z: 1, den: { x: 40, z: -20 } }], seed: 1 }); s.addMob({ id: 'boss', twin: 'bear', boss: true });
  s.hit('bear', 30); s.hit('bear', 99); let bear = s.get('bear');
  ok('a beaten animal goes home, unhurt', bear.state === 'away' && bear.x === 40 && bear.z === -20 && bear.step === 0 && bear.health === bear.max && s.log.every(l => l.amount === 0) && !s.mobs.get('boss').up);
  ok('cannot be hit while away', s.hit('bear', 10) === null); const mid = createSim({ items: [{ id: 'bear', kind: 'animal', place: 'bush', x: 3, z: 1, den: { x: 40, z: -20 } }], seed: 1 }); mid.addMob({ id: 'boss', twin: 'bear', boss: true });
  ok('away survives a save', mid.load(J(s)) && mid.get('bear').state === 'away' && !mid.mobs.get('boss').up);
  s.tick(KINDS.animal.away - 1); const still = bear.state; s.tick(1.5); ok('returns, and the boss is ready again', still === 'away' && bear.state === 'here' && bear.x === 3 && s.mobs.get('boss').up);
}

async function browser(port, out) {
  const base = `http://127.0.0.1:${process.env.PORT || 8815}/gms/3d/ward/`, t = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json();
  const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const wait = new Map(), said = [];
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id) { wait.get(m.id)?.(m); wait.delete(m.id); } else if (m.method === 'Runtime.exceptionThrown') said.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text); else if (m.method === 'Runtime.consoleAPICalled') said.push(m.params.args.map(a => a.value ?? a.description).join(' ')); };
  const send = (method, params = {}) => new Promise(r => { wait.set(++id, r); ws.send(JSON.stringify({ id, method, params })); }), sleep = ms => new Promise(r => setTimeout(r, ms));
  const ev = async e => { const r = (await send('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true })).result; if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
  const load = async q => { await send('Page.navigate', { url: 'about:blank' }); await send('Page.navigate', { url: base + '?quality=high&' + q }); for (let i = 0; i < 300; i++) { if (await ev('window.__ready===true').catch(() => false)) { await sleep(700); return; } await sleep(150); } throw new Error('page did not start'); };
  const shot = async n => fs.writeFileSync(`${out}/${n}.png`, Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).result.data, 'base64'));
  for (const m of ['Runtime', 'Page', 'Network']) await send(m + '.enable'); await send('Network.setCacheDisabled', { cacheDisabled: true });
  await send('Emulation.setDeviceMetricsOverride', { width: 844, height: 390, deviceScaleFactor: 2, mobile: true }); await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  // frames: longest gap between two frames and shaders compiled while fn runs
  const timed = body => ev(`(async()=>{const w=__ward,t=w.twin,g=[];let last=0,on=true;const f=n=>{if(last)g.push(n-last);last=n;if(on)requestAnimationFrame(f)};requestAnimationFrame(f);const p0=w.renderer.info.programs.length,t0=performance.now();${body};const ms=performance.now()-t0;on=false;g.sort((a,b)=>b-a);return{ms:Math.round(ms),frames:g.length,worst:+g[0].toFixed(1),third:+(g[2]||0).toFixed(1),shaders:w.renderer.info.programs.length-p0}})()`);
  const VERTS = `(()=>{let h=0,n=0;for(const w of ['real','magic'])for(const x of __ward.twin.handles[w].values())for(const c of x.chunks){const p=c.mesh.geometry.attributes.position.array;for(let i=c.start*3;i<(c.start+c.count)*3;i++){h=(h*31+Math.round(p[i]*2000))|0;n++}}return h+':'+n})()`;

  await load('npc=off&fresh=1'); await ev('localStorage.removeItem("ward.world")');
  const boxes = await ev('__ward.registry.map(p=>({type:p.type,variant:p.variant||1,c:p.colliders}))');
  ok('footprints in kinds.js match the props', boxes.every(b => { const r = KINDS[b.type].rects(b.variant); return r.length === b.c.length && r.every((q, i) => ['x', 'z', 'w', 'd'].every(k => Math.abs(q[k] - b.c[i][k]) < 1e-6)); }), boxes.filter(b => { const r = KINDS[b.type].rects(b.variant); return r.length !== b.c.length || r.some((q, i) => ['x', 'z', 'w', 'd'].some(k => Math.abs(q[k] - b.c[i][k]) > 1e-6)); }).map(b => b.type + b.variant).join());
  const words = await ev('document.body.innerText+[...document.querySelectorAll("*")].map(e=>(e.title||"")+(e.getAttribute("aria-label")||"")).join(" ")');
  ok('no debug tools or hidden rules in the normal game', !/safe zone|trust|attention|damage|score|switch world|repair/i.test(words) && !await ev('!!document.querySelector("#dev")'));
  const fresh = await ev(VERTS), pose = `__ward.pose({x:.2,z:2.6,yaw:.45,pitch:-.15,view:'first'})`; await ev(pose); await sleep(500);
  const realCalls = await ev('__ward.stats()');

  const sw1 = await timed(`await t.switchWorld('magic',{reason:'test'})`); await sleep(700); const magicCalls = await ev('__ward.stats()');
  ok('switch takes 1.5-2.5 s', sw1.ms > 1400 && sw1.ms < 2700, JSON.stringify(sw1)); ok('no shader is compiled during it', sw1.shaders === 0);
  const p0 = await ev('({...__ward.player.pos})');
  // damage of every size, all of it done in the magical world
  const hits = await timed(`let k=0;for(const e of t.sim.list()){for(let i=0;i<(k%4);i++)t.hit(e.id,e.max*.34,{x:Math.sin(k),z:Math.cos(k)});k++;if(k%6===0)await new Promise(r=>setTimeout(r,250))}await new Promise(r=>setTimeout(r,1500))`);
  console.log('     smashing up the room, real frames:', JSON.stringify(hits)); ok('no shader is compiled by damage', hits.shaders === 0);
  await ev('__ward.twin.settle()'); const magic = await ev(`__ward.twin.describe('magic')`); await shot('twin_magic'); const p1 = await ev('({...__ward.player.pos})');
  const sw2 = await timed(`await t.switchWorld('real')`); await ev('__ward.twin.settle()'); await sleep(300); const real = await ev(`__ward.twin.describe('real')`), p2 = await ev('({...__ward.player.pos})'); await shot('twin_real');
  const sim = await ev('Object.fromEntries(__ward.twin.sim.list().map(e=>[e.id,{step:e.step,x:e.x,z:e.z,rot:e.rot}]))'), ids = Object.keys(sim);
  const same = (a, b) => Object.keys(a).join() === Object.keys(b).join() && Object.keys(a).every(i => a[i].step === b[i].step && ['x', 'z', 'rot'].every(k => Math.abs(a[i][k] - b[i][k]) < 1e-6));
  const spread = [0, 1, 2, 3].map(s => ids.filter(i => sim[i].step === s).length);
  ok('both worlds hold the same ids, steps and positions as the simulation', same(magic, sim) && same(real, sim) && spread.every(n => n > 3), 'steps 0-3: ' + spread);
  mustFail('same ids, steps and positions', () => { const w = structuredClone(real); w.bed1.x += 0.01; return same(w, sim); }); mustFail('steps', () => { const w = structuredClone(real); w.plant.step ^= 1; return same(w, sim); });
  const off = ids.filter(i => magic[i].own && magic[i].kind !== 'curtain').map(i => { const a = magic[i].box, b = real[i].box; return { i, step: sim[i].step, d: +Math.hypot((a[0] + a[3] - b[0] - b[3]) / 2, (a[2] + a[5] - b[2] - b[5]) / 2).toFixed(3), h: +(a[4] - b[4]).toFixed(2) }; });
  ok('drawn shapes stand in the same spot, similar height', off.every(o => o.d < 0.16 && Math.abs(o.h) < 0.3), JSON.stringify(off.sort((a, b) => b.d + Math.abs(b.h) - a.d - Math.abs(a.h)).slice(0, 4)));
  ok('the player has not moved by switching', Math.hypot(p2.x - p1.x, p2.z - p1.z) < 1e-9); ok('nobody was knocked away', Math.hypot(p1.x - p0.x, p1.z - p0.z) < 1e-9);
  ok('colliders follow the simulation', await ev(`(()=>{const w=__ward,t=w.twin;return t.sim.list().every(e=>{const have=w.world.rects.filter(r=>r.tag===e.id&&r.x<900),want=t.sim.rectsOf(e);return have.length===want.length&&want.every((q,i)=>Math.abs(q.x-have[i].x)<1e-9&&Math.abs(q.hw-have[i].hw)<1e-9)})})()`));
  ok('damage was remembered as done in the other world', await ev(`__ward.twin.sim.log.every(l=>l.world==='magic')`));

  // save, reload
  await sleep(1300); const saved = await ev('localStorage.getItem("ward.world")!==null'); await load('npc=off'); const again = await ev(`__ward.twin.describe('real')`);
  ok('a reload finds the room as it was left', saved && same(again, sim)); await ev('__ward.twin.sim.repairAll();__ward.twin.settle()'); const back = await ev(VERTS);
  ok('after repair every vertex is back', back === fresh); mustFail('every vertex is back', () => back === fresh + '0');

  // the feeling beforehand
  const f = await timed(`const h=t.foreshadow(1,.8);await new Promise(r=>setTimeout(r,1300));window._u=t.unease;h.cancel(.6);await new Promise(r=>setTimeout(r,900));window._v=t.unease`);
  ok('foreshadow builds and can be cancelled', await ev('_u>.6&&_v===0&&!__ward.twin.air.edge.visible'), JSON.stringify(f)); ok('foreshadow compiles nothing', f.shaders === 0);
  await ev(`__ward.twin.foreshadow(.6,.8,{then:'magic'})`); await sleep(3600); ok('foreshadow flows into the switch and is gone after it', await ev(`__ward.twin.world==='magic'&&__ward.twin.unease===0`));

  await load('npc=off&fresh=1&dev=1'); await ev(`__ward.pose({x:0,z:-2,yaw:0,pitch:-.35,view:'first'})`); await sleep(100);
  await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 430, y: 190, id: 1 }] }); await sleep(60); await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await sleep(100);
  ok('with ?dev=1 a tap hits what is under it', await ev(`__ward.twin.sim.log.length>0&&__ward.twin.sim.log[0].id==='radiator'`), await ev(`JSON.stringify(__ward.twin.sim.log.map(l=>l.id))`)); await ev('__ward.twin.clearSave()');
  console.log('     real ', realCalls.calls, 'draws', realCalls.triangles, 'tris   magic', magicCalls.calls, 'draws', magicCalls.triangles, 'tris'); console.log('     back to real:', JSON.stringify(sw2));
  ok('draw calls within budget in both worlds', realCalls.calls <= 120 && magicCalls.calls <= 120); ok('nothing said on the console', !said.length, [...new Set(said)].slice(0, 5).join(' | ').slice(0, 600));
  await fetch(`http://127.0.0.1:${port}/json/close/${t.id}`);
}
