// node tools/mobs/test.mjs     brain and numbers, without a browser
import './three.mjs';
import { createBrain, wrap } from '../../js/mobs/brain.js';
import { KINDS, LEVEL, LOOKS, stats } from '../../js/mobs/data.js';
import { createWorld, toWorldRect } from '../../js/engine/collide.js';
import { createSim, itemsFrom, placeRect } from '../../js/twin/sim.js';
import { KINDS as THINGS } from '../../js/twin/kinds.js';
import { ROOM, PLACEMENTS, SPAWN } from '../../js/layout.js';
import { KINDS_HOME } from '../../js/places/home/kinds.js';
import { PLACEMENTS as HOME, AFTERMATH } from '../../js/places/home/layout.js';
import { BOUNDS, solids } from '../../js/places/home/plan.js';
import { applyState } from '../../js/places/state.js';
let fails = 0; const ok = (n, c, i = '') => { if (!c) fails++; console.log(c ? 'ok  ' : 'FAIL', n, i); }, rng = n => () => (n = n * 16807 % 2147483647) / 2147483647;
Object.assign(THINGS, KINDS_HOME);
function place(which) {
  const home = which === 'home', B = home ? BOUNDS : ROOM, fixed = home ? solids().map(c => toWorldRect(c, undefined, c.tag)) : [], sim = createSim({ items: itemsFrom(home ? HOME : PLACEMENTS, which), bounds: B, fixed: [...fixed], seed: 3 }), rects = [...fixed], own = new Map();
  for (const e of sim.list()) { const l = e.base.concat([0, 0]).map(() => { const r = { x: 999, z: 999, hw: 0, hd: 0, s: 0, c: 1, tag: e.id }; rects.push(r); return r; }); own.set(e.id, l); }
  const sync = e => own.get(e.id).forEach((s, i) => Object.assign(s, e.footprint[i] ? placeRect(e.footprint[i], e) : { x: 999, z: 999, hw: 0, hd: 0 })); sim.list().forEach(sync); sim.on(ev => { if (ev.type === 'load') sim.list().forEach(sync); else if (ev.entity) sync(ev.entity); });
  return { sim, world: createWorld(rects, B.w / 2, B.d / 2, 0.24), B };
}
const kinds = Object.keys(KINDS);

// numbers
ok('health, damage and size only grow with level', kinds.every(k => { for (let l = 2; l <= 20; l++) { const a = stats(k, l - 1), b = stats(k, l); if (!(b.hp > a.hp && b.dmg > a.dmg && b.size > a.size && b.wind < a.wind)) return false; } return true; }), kinds.map(k => `${k} hp ${stats(k, 1).hp}-${stats(k, 20).hp} size ${stats(k, 1).size.toFixed(2)}-${stats(k, 20).size.toFixed(2)}`).join(', '));
ok('every warning lasts at least 0.32 s at level 20', kinds.every(k => Object.values(KINDS[k].attacks).every(a => a.wind * LEVEL.wind(20) >= 0.32)));
ok('each has two attacks or more at level 1', kinds.every(k => Object.values(KINDS[k].attacks).filter(a => !(a.from > 1)).length >= 2) && kinds.every(k => LOOKS[k].variants.length));

// 200 random starts: send one from anywhere to anywhere and see that it arrives
function routes(which, n, broken = false) {
  const { sim, world, B } = place(which), R = rng(which === 'home' ? 11 : 5), bad = [], times = []; if (which === 'home' && n > 100) applyState(sim, AFTERMATH); const b = createBrain({ world, sim }); const dt = 1 / 30; let deep = 0, unstuck = 0;
  const start = SPAWN.z && which === 'ward' ? SPAWN : { x: -1, z: -5.4 };
  const real = b.nav.step, blind = s => { s.done = true; s.path = [[s.x1, s.z1]]; return 1; };       // straight at it, whatever is in between
  for (let i = 0; i < n; i++) {
    b.nav.step = real; const kind = kinds[i % 3], pick = r => { for (let k = 0; k < 400; k++) { const x = (R() - 0.5) * B.w, z = (R() - 0.5) * B.d; if (b.nav.room(x, z) > r && b.nav.path(start.x, start.z, x, z, r).reached) return { x, z }; } throw new Error('no free spot'); }, big = KINDS[kind].radius * stats(kind, 1 + i % 20).size, from = pick(big + 0.01), to = pick(big + 0.01), m = b.spawn(kind, { ...from, level: 1 + i % 20, home: to, seed: i + 1 }); if (broken) b.nav.step = blind;
    m.state = 'return'; m.act = 'move'; m.t = 0; let t = 0; while (m.state === 'return' && t < 38) { b.update(dt, null); t += dt; deep = Math.max(deep, m.radius - b.nav.room(m.x, m.z)); } if (Math.hypot(m.x - to.x, m.z - to.z) > 0.8) bad.push([i, kind, from.x.toFixed(2), from.z.toFixed(2), to.x.toFixed(2), to.z.toFixed(2), m.x.toFixed(2), m.z.toFixed(2)].join(' ')); unstuck += m.unstuck || 0; times.push(t); b.remove(m);
  }
  return { bad, deep, unstuck, mean: times.reduce((a, c) => a + c, 0) / n };
}
for (const w of ['ward', 'home']) { const r = routes(w, 200); ok(`${w}: 200 random starts all get home`, !r.bad.length, `mean ${r.mean.toFixed(1)} s, rescued ${r.unstuck}, ${r.bad.slice(0, 3).join(' | ')}`); ok(`${w}: never deeper than 2 cm in anything`, r.deep < 0.02, r.deep.toFixed(4)); }
{ const r = routes('home', 40, true); ok('  (check can fail) without path-finding they do get stuck', r.bad.length > 0, `${r.bad.length} of 40 stuck`); }

// every thing that can be a twin: whoever comes out of it can walk to the middle of the place
for (const w of ['ward', 'home']) { const { sim, world } = place(w), b = createBrain({ world, sim }), mid = w === 'ward' ? { x: 0.6, z: 1.3 } : { x: 1.2, z: 3.4 }, bad = []; let n = 0; for (const e of sim.list()) for (const k of kinds) if (KINDS[k].twins.includes(e.kind)) { const m = b.spawn(k, { twin: e.id, level: 20 }); n++; if (!b.nav.path(m.x, m.z, mid.x, mid.z, m.radius).reached || Math.hypot(m.x - e.x, m.z - e.z) > 2) bad.push(k + ':' + e.id); b.remove(m); } ok(`${w}: whatever a creature's twin is, it can get out`, n > 5 && !bad.length, `${n} twins ${bad.join(' ')}`); }

// a proper fight: furniture gets broken, nobody gets stuck, only so many attack at once
function brawl(which, { seed = 1, n = 6, secs = 60, level = 3, hold = false, cheat = false } = {}) {
  const { sim, world } = place(which), log = [], hurt = [], R = rng(seed + 3), b = createBrain({ world, sim, seed, out: { attack: i => hurt.push(i), entity: (id, a, d, i) => { log.push(id); sim.hit(id, a, d, i.mob.name); }, event: e => { if (e.type === 'wind') winds.push(e.attack); } } }), winds = [];
  const twins = sim.list().filter(e => ['armchair', 'cabinet', 'chair', 'pot', 'plant', 'bush', 'gardenchair'].includes(e.kind)), p = { ...(which === 'ward' ? { x: 0.6, z: 1.3 } : { x: 1.2, z: 3.4 }), r: 0.24, speed: 0, vx: 0, vz: 0 };
  for (let i = 0; i < n; i++) { const e = twins[(i * 5 + seed) % twins.length], a = i / n * 6.28, m = b.spawn(kinds[i % 3], { x: p.x + Math.sin(a) * 2.6, z: p.z + Math.cos(a) * 2.6, level, twin: twins.some(q => q === e) && ![...sim.mobs.values()].some(q => q.twin === e.id) ? e.id : null, seed: seed * 100 + i }); void m; }
  if (cheat) LEVEL.attackers = () => 99; let most = 0, deep = 0, t = 0, still = new Map(), worst = 0, trace = ''; const dt = 1 / 60, goal = { x: p.x, z: p.z };
  for (; t < secs; t += dt) {
    if (!hold) { if (Math.hypot(goal.x - p.x, goal.z - p.z) < 0.2) { goal.x += (R() - 0.5) * 3; goal.z += (R() - 0.5) * 3; } const d = Math.hypot(goal.x - p.x, goal.z - p.z) || 1, q = { x: p.x, z: p.z }; world.move(p, (goal.x - p.x) / d * 1.5 * dt, (goal.z - p.z) / d * 1.5 * dt); if (Math.hypot(p.x - q.x, p.z - q.z) < 0.004) { goal.x = p.x + (R() - 0.5) * 3; goal.z = p.z + (R() - 0.5) * 3; } }
    b.update(dt, p); most = Math.max(most, b.mobs.filter(m => m.attack).length);
    for (const m of b.mobs) { if (!m.up) continue; { const q = m.state === 'shift' ? 0 : m.radius - b.nav.room(m.x, m.z); m.inside = q > 0.02 ? (m.inside || 0) + dt : 0; if (m.inside > 0.5) deep = Math.max(deep, q); } const s = still.get(m) || { x: m.x, z: m.z, t }; if (Math.hypot(s.x - m.x, s.z - m.z) > 0.15 || m.act !== 'move') { s.x = m.x; s.z = m.z; s.t = t; } still.set(m, s); worst = Math.max(worst, t - s.t); }
    if ((t * 60 | 0) % 60 === 0) trace += b.mobs.map(m => m.x.toFixed(3) + m.z.toFixed(3) + m.state).join();
  }
  return { b, sim, log, hurt, most, deep, worst, trace, winds };
}
const w = brawl('ward'), h = brawl('home', { seed: 2 });
ok('they do attack, in more than one way', w.hurt.length > 3 && new Set(w.winds).size >= 4, `${w.hurt.length} blows landed in 60 s, ${[...new Set(w.winds)].join(' ')}`);
{ const l = [1, 2, 3, 4, 5, 6].map(seed => brawl('ward', { seed })), n = l.map(q => q.sim.list().filter(e => e.step).length); ok('missed blows wreck furniture: visible damage in five minutes out of six, or better', n.filter(Boolean).length >= 5, `things damaged per minute ${n.join(' ')}, blows ${l.map(q => q.log.length).join(' ')}`); }
ok('one attacker at a time at level 3', w.most === 1 && h.most <= 1, `${w.most}, ${h.most}`);
ok('nobody hangs in one place while hunting', w.worst < 4 && h.worst < 4, `${w.worst.toFixed(1)} s, ${h.worst.toFixed(1)} s`);
ok('nobody stays inside furniture that fell on them (half a second)', w.deep < 0.12 && h.deep < 0.12, `${w.deep.toFixed(3)}, ${h.deep.toFixed(3)}`);
ok('same seed, same fight', brawl('ward', { secs: 20 }).trace === brawl('ward', { secs: 20 }).trace); ok('  (check can fail) another seed, another fight', brawl('ward', { secs: 20 }).trace !== brawl('ward', { secs: 20, seed: 9 }).trace);
{ const keep = LEVEL.attackers, c = brawl('ward', { cheat: true, secs: 40 }); LEVEL.attackers = keep; ok('  (check can fail) without the rule they pile in', c.most > 1, c.most); }

// twins
{ const { sim, world } = place('ward'), seen = [], b = createBrain({ world, sim, out: { defeat: m => seen.push(m.name) } }), m = b.spawn('mouse', { twin: 'armchair1', level: 2 });
  b.hit(m, m.max * 0.5, { x: 1, z: 0 }); const half = sim.get('armchair1').health / sim.get('armchair1').max; ok('damage to it is damage to its twin', Math.abs(half - 0.5) < 0.02, half); b.hit(m, 999, { x: 1, z: 0 }); ok('beaten: twin wrecked, told once', sim.get('armchair1').step === 3 && seen.length === 1 && !m.up && !m.link.up);
  for (let i = 0; i < 200; i++) b.update(1 / 30, null); ok('it goes away', m.state === 'gone'); sim.repair('armchair1'); ok('repaired: it is back at full health', m.up && m.health === m.max && m.state === 'arrive'); for (let i = 0; i < 90; i++) b.update(1 / 30, null); ok('and carries on', m.state === 'idle'); sim.hit('armchair1', 999, { x: 0, z: 1 }); ok('wreck the twin and it falls', !m.up && m.state === 'defeat'); }
{ const { sim, world } = place('ward'), b = createBrain({ world, sim }), m = b.spawn('mouse', { x: 0, z: 0, level: 1 }), r = b.raycast({ x: 0, y: 1.5, z: 4 }, { x: 0, y: -0.2425, z: -0.9701 }, 20); ok('a ray finds it', r?.mob === m && r.distance > 2.5, r?.distance?.toFixed(2)); ok('a ray over its head does not', !b.raycast({ x: 0, y: 1.9, z: 4 }, { x: 0, y: 0, z: -1 })); ok('a swing finds it, a swing the other way does not', b.overlap(0, 1.2, 1.2, { dir: { x: 0, z: -1 }, arc: 0.8 }).length === 1 && !b.overlap(0, 1.2, 1.2, { dir: { x: 0, z: 1 }, arc: 0.8 }).length); }
{ const { sim, world } = place('home'), ev = [], b = createBrain({ world, sim, out: { event: e => ev.push(e.type) } }), k = b.spawn('king', { twin: 'bbq1', level: 5 }), p = { x: 3, z: 5, r: 0.24 }; let far = 0; for (let i = 0; i < 60 * 40; i++) { b.update(1 / 60, p); far = Math.max(far, k.radius - b.nav.room(k.x, k.z)); } const n1 = ev.filter(e => e === 'strike').length; b.hit(k, k.max * 0.55, { x: 0, z: -1 }); ok('the boss changes at half health', k.stage === 2 && k.state === 'shift'); for (let i = 0; i < 60 * 30; i++) b.update(1 / 60, p); ok('and fights on in both parts', n1 > 3 && ev.filter(e => e === 'strike').length > n1 + 3, `${n1} then ${ev.filter(e => e === 'strike').length - n1}`); ok('the boss fits the garden', far < 0.05, far.toFixed(3)); }
{ const { sim, world } = place('ward'), b = createBrain({ world, sim }), m = b.spawn('rat', { x: 0, z: 3, level: 1 }), p = { x: 0, z: 0, r: 0.24, speed: 1 }; for (let i = 0; i < 300; i++) b.update(1 / 60, p); const on = m.aware; for (let i = 0; i < 60 * 25; i++) b.update(1 / 60, null); ok('it gives up and goes home when you are gone', on && !m.aware && Math.hypot(m.x - m.home.x, m.z - m.home.z) < 2.6, m.state); }
for (const w of ['ward', 'home']) { const { sim, world } = place(w), b = createBrain({ world, sim }), p = w === 'ward' ? { x: 0.5, z: 1.3, r: 0.24, speed: 1 } : { x: 1.2, z: 3.4, r: 0.24, speed: 1 }; for (let i = 0; i < 8; i++) b.spawn(kinds[i % 3], { x: p.x + Math.sin(i) * 3, z: p.z + Math.cos(i) * 3, level: 8 }); const T = []; for (let i = 0; i < 3000; i++) { p.x += Math.sin(i * 0.01) * 0.01; const a = performance.now(); b.update(1 / 60, p); if (i > 600) T.push(performance.now() - a); } T.sort((a, c) => a - c); console.log(`     ${w}: 8 mobs, brain mean ${(T.reduce((a, c) => a + c) / T.length).toFixed(3)} ms, 99% ${T[T.length * 0.99 | 0].toFixed(3)} ms, worst ${T.at(-1).toFixed(2)} ms (this computer)`); }
// somebody who only stands there is attacked all the same, from every distance
{ const lazy = []; for (const k of kinds) for (const d of [1.3, 1.5, 1.7, 2.0, 2.6]) { const { sim, world } = place('home'), hits = [], b = createBrain({ world, sim, out: { attack: i => hits.push(i) } }), p = { x: 1.2, z: 6, r: 0.24, speed: 0 }, m = b.spawn(k, { x: p.x, z: p.z - d, level: 1, seed: 5 }); m.aware = 1; for (let i = 0; i < 60 * 20; i++) b.update(1 / 60, p); if (hits.length < 2) lazy.push(`${k} from ${d}: ${hits.length}`); } ok('standing still is no protection', !lazy.length, lazy.join(', ')); }
// two of a kind at a higher level: the hero stands and looks one way
{ const run = (level, seed) => { const { world } = { world: createWorld([], 12, 12, 0.24) }, n = { behind: 0, all: 0, feint: 0, twice: 0 }; let lastEnd = -9, w, o; const b = createBrain({ world, out: { event: e => { if (e.mob !== w && e.mob !== o) return; if (e.type === 'feint') n.feint++; if (e.mob === w && e.type === 'recover') lastEnd = b.t; if (e.mob === w && e.type === 'wind' && b.t - lastEnd < 1.35) n.twice++; } } }), p = { x: 0, z: 0, r: 0.24, speed: 0, face: { x: 0, z: -1 } }; w = b.spawn('mouse', { x: 0.6, z: -3, level, seed }); o = b.spawn('mouse', { x: -0.8, z: -3, level, seed: 5 }); w.aware = o.aware = 1; for (let i = 0; i < 60 * 60; i++) { b.update(1 / 60, p); if (!w.attack) { n.all++; if (w.z > p.z) n.behind++; } } return { ...n, temper: w.temper, share: n.behind / n.all }; };
  const sum = seeds => seeds.map(s => run(9, s)).reduce((a, r) => ({ share: a.share + r.share / seeds.length, feint: a.feint + r.feint, twice: a.twice + r.twice }), { share: 0, feint: 0, twice: 0 }), sly = sum([3, 6, 9, 12, 15, 18]), bold = sum([4, 7, 10, 13, 16, 19]), plain = sum([5, 8, 11, 14, 17, 20]), low = run(3, 3);
  ok('the sly ones get behind the hero, the others do not', sly.share > plain.share + 0.2, [sly.share.toFixed(2), bold.share.toFixed(2), plain.share.toFixed(2)]); ok('the bold ones go twice', bold.twice > plain.twice * 1.5, [sly.twice, bold.twice, plain.twice]); ok('a warning is broken off now and then', sly.feint + bold.feint + plain.feint > 5, [sly.feint, bold.feint, plain.feint]); ok('low ones have no such manners', low.temper === '' && !low.feint, low); }
void wrap; console.log(fails ? `${fails} FAILED` : 'ALL PASSED'); process.exit(fails ? 1 : 0);
