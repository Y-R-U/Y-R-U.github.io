// Home from hospital in Dad's car, with real touches.   node tools/story/test_ride.mjs <port> <out> <part> [man|woman] [portrait|landscape]
//   ride: awake, to the end of the talk in the hall    nap    skip    reload: loaded again on the ward and in the car    old: saves from before there was a ride
import { open, sleep } from './lib.mjs';
import { CAR as RIDES } from '../../js/story/home/scenes.js';      // false: straight home, no car
const [port = '9242', out = process.env.TMPDIR || '/tmp', part = 'ride', who = 'man', way = 'portrait'] = process.argv.slice(2), g = await open({ port, out, who, way, tag: `ride_${part}_${who}_${way}` }), { ok, ev, until, shot, st } = g, S = '__ward.story', H = `${S}.home`;
const DAD = `(()=>{const c=${H}&&${H}.crew,n=c&&c.of('dad');return n&&n.here?{x:n.def.x,z:n.def.z}:null})()`, HOME = "!!window.__ward&&__ward.stage&&__ward.stage.place.id==='home'", CAR = `!!(${H}&&${H}.drive&&${H}.drive.on)`, begun = `${S}.running&&${S}.state.scene==='ride'`;
const door = async () => { ok('at home, in the hall', await until(`${HOME}&&${S}.running&&${S}.state.scene==='door'`, 60000)); await sleep(1700); await shot('hall0'); await sleep(1500); await shot('hall1'); ok('Dad and Mum are both there, and the car is gone', await ev(`!!${H}.family.of('mum').here&&${H}.family.of('dad').here&&!document.querySelector('#drive')`)); };
const save = (done, more = {}) => ({ version: 2, place: 'ward', world: 'real', clock: 300, places: {}, story: { hero: who, done: true, tone: {}, home: { done, tone: {}, at: 100, ...more } } });
const meet = async () => { ok('Dad waits by the doors', await until(DAD, 40000)); await sleep(1500); await ev(`(()=>{const d=${DAD},p=__ward.player.pos;__ward.rig.yaw=Math.atan2(p.x-d.x,p.z-d.z)})()`); await sleep(500); await shot('ward'); ok('one can walk up to him', await g.walk(DAD, 1.7, begun)); ok('and he takes the hero home', await until(begun, 9000)); };

const noCar = `!document.querySelector('#drive')`;
if (!RIDES && part === 'ride') {
  await g.put(save({})); await g.nav(); await until('window.__seen', 90000); await until(`!!${H}`, 40000); await sleep(2500); await ev(`(()=>{const q=${H}.rec.rest;q.t=131})()`); ok('Dr Bello comes', await until(`${S}.state.scene==='leave'`, 20000)); await g.play(`!!${H}.rec.done.leave`, { hold: 0 }); await meet(); const T = Date.now(); let car = false;
  const t0 = Date.now(); while (Date.now() - t0 < 60000 && !(await ev(HOME))) { car ||= !(await ev(noCar)); const w = await g.said(); if (w) g.heard.push(...Object.keys(g.all).filter(k => g.all[k].text === w)); await sleep(120); }
  console.log('     from Dad to the front door', ((Date.now() - T) / 1000).toFixed(0), 's'); ok('no car on the way', !car); g.want('r_come r_heat'); ok('nobody speaks from a car', !g.heard.some(k => k.startsWith('r_') && !['r_come', 'r_heat'].includes(k)), g.heard); await door(); await g.play(`!!${H}.rec.done.door&&!${S}.running`, { hold: 200 }); g.want('h_early h_floor h_kettle'); await sleep(500); ok('free', await ev(`!__ward.player.hold`));
} else if (!RIDES && part === 'reload') {
  // a save from the middle of the old ride: at home, not in a car
  for (const mark of ['car', 'road', 'works']) { await g.put(save({ leave: 1 }, { scene: 'ride', mark })); await g.nav(); await until('window.__seen', 90000); await door(); }
} else if (part === 'ride') {
  // from the talk with Dr Bello on
  await g.put(save({})); await g.nav(); await until('window.__seen', 90000); await until(`!!${H}`, 40000); await sleep(2500); await ev(`(()=>{const q=${H}.rec.rest;q.t=131})()`); ok('Dr Bello comes', await until(`${S}.state.scene==='leave'`, 20000)); await g.play(`!!${H}.rec.done.leave`, { hold: 0, pics: { l_doors: 'doors' } }); await meet(); const T = Date.now(); await g.frames();
  const shots = (async () => { for (const [name, ms] of [['bush', 3600], ['bike', 2600], ['park', 3600], ['works', 4600]]) { if (!(await until(`!!document.querySelector('#drive [data-name=${name}]')`, 60000))) return ok('one sees: ' + name, false); await sleep(ms); await shot(name); if (name === 'works') { await until(`${H}.drive.speed>0.6`, 20000); await sleep(1100); await shot('cat'); } } })();
  let asked = 0; const t0 = Date.now(); while (Date.now() - t0 < 200000 && !(await ev(HOME))) { const s = await st(); if (s?.asking) { await sleep(300); await shot('ask' + asked++); if (process.env.SILENT) await g.tap('#answers button:last-child'); else await g.tap(`#answers button:nth-child(${asked === 1 ? 2 : who === 'man' ? 1 : 3})`); await sleep(500); } const w = await g.said(); if (w) g.heard.push(...Object.keys(g.all).filter(k => g.all[k].text === w)); await sleep(150); }
  console.log('     from Dad to the front door', ((Date.now() - T) / 1000).toFixed(0), 's'); ok('two real answers', asked === 2, asked); g.want('r_come r_heat r_mum r_nap r_ask r_hole r_here r_sit'); await door(); await shots; await g.play(`!!${H}.rec.done.door&&!${S}.running`, { hold: 200, pics: { h_floor: 'floor' } }); g.want('h_early h_floor h_kettle'); await g.report();
} else if (RIDES && part === 'nap') {
  await g.go('scene=ride'); await meet(); const T = Date.now(); await g.play(HOME, { hold: 900, answer: 0 }); g.want('r_h_nap r_r_nap r_here'); ok('no talk while he sleeps', !g.heard.includes('r_ask')); console.log('     with a nap', ((Date.now() - T) / 1000).toFixed(0), 's'); await door();
} else if (part === 'skip') {
  await g.go('scene=ride'); await meet(); await sleep(600); ok('Skip is there', await g.tap('#bSkip')); await door(); await g.blank(); await ev('localStorage.clear()');
  if (RIDES) { await g.go('scene=ride'); await meet(); await g.play(`${CAR}&&${S}.state.mark==='works'`, { hold: 0, answer: 1 }); await sleep(2500); ok('Skip is there in the car', await g.tap('#bSkip')); await door(); }
} else if (part === 'reload') {
  await g.go('scene=ride'); await until(DAD, 40000); await sleep(1200); await g.nav(); await until('window.__seen', 60000); await meet(); await g.play(`${CAR}&&${S}.state.mark==='road'`, { hold: 0, answer: 1 }); await sleep(1500);
  await g.nav(); await until('window.__seen', 60000); await shot('again0'); ok('loaded again: in the car', await until(CAR, 40000), await st()); await sleep(3000); await shot('again1'); await g.play(`${S}.state.mark==='works'`, { hold: 0, answer: 9 }); await g.nav(); ok('and later in the car', await until(CAR, 60000)); await g.play(HOME, { hold: 0, answer: 9 }); await door();
  await g.nav(); ok('and in the hall', await until(`${HOME}&&${S}.running&&${S}.state.scene==='door'`, 60000));
} else if (part === 'old') {
  await g.put(save({ leave: 1 })); await g.nav(); await until('window.__seen', 90000); await meet(); await (RIDES ? g.play(CAR, { hold: 0 }) : door());
  const o = save({ leave: 1, door: 1, living: 1 }); o.places = { ward: { left: 200 }, home: { left: 100 } }; await g.put(o); await g.nav(); await until('window.__ready', 90000); await until(`!!${H}`); await sleep(1500); ok('has been driven before: no Dad, open doors', await ev(`!${DAD}&&__ward.stage.place.doors.some(d=>d.to==='home')`));
  await g.put({ ...save({ leave: 1 }), place: 'home' }); await g.nav(); ok('on the way when the game was changed: the hall', await until(`${HOME}&&${S}.running&&${S}.state.scene==='door'`, 60000));
}
await g.end();
