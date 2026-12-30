// node tools/game/sim_rounds.mjs [rounds shown]: the loop in numbers along the first path, hospital, house, park: tidy, cross over, fight whoever comes, come back. Who comes is the game's own choice (js/game/cast.js); seconds per point of damage come from the scripted players (bots.js)
import { company, heroLevel, learnRate } from '../../js/game/cast.js';
import { createSkills } from '../../js/game/skills.js';
import { KINDS, LEVEL } from '../../js/mobs/data.js';
import { TUNE } from '../../js/game/tuning.js';
const N = +process.argv[2] || 10, P = { careful: { tap: 0.75, hit: 0.72, walk: 5 }, usual: { tap: 0.5, hit: 0.85, walk: 3.5 }, quick: { tap: 0.36, hit: 0.95, walk: 2.5 } };
let seed = 5; const R = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const PLACES = {
  ward: { mobs: [['mouse', 'armchair', 1], ['rat', 'plant', 1], ['mouse', 'bins', 2]], minutes: 12, loop: 0.45 },
  home: { mobs: [['rat', 'pot', 1], ['thorn', 'bush', 1], ['mouse', 'gardenchair', 1]], minutes: 60, loop: 0.6 },
  park: { mobs: [['rat', 'litterbin', 3], ['thorn', 'rose', 3], ['mouse', 'parkbench', 4]], minutes: 45, loop: 0.6 },
  later: { as: 'park', minutes: 240, loop: 0.6 },
};
// loop: how much of the time somebody really spends going round; the rest is talking, looking, getting lost
const setup = id => { id = PLACES[id].as || id; const M = PLACES[id].mobs.map(([kind, k, level]) => ({ kind, twin: k + 0, level })), T = []; for (let i = 0; i < (id === 'ward' ? 9 : 40); i++) T.push({ id: M[i % 3].twin.slice(0, -1) + (i / 3 | 0), kind: M[i % 3].twin.slice(0, -1), x: 18 * R() - 9, z: 12 * R() - 6, step: 0 }); return { M, T }; };
const fails = []; let r = 0;
for (const [who, p] of Object.entries(P)) {
  let ups = 0; const s = createSkills(null, () => ups++), beaten = {}, ends = {}; let last = [], clock = 0, over = 0, saw = 1; const will = []; r = 0; console.log(`\n${who}\n| round | place | creatures | minutes | Striking xp | Striking | levels, all skills |\n|---|---|---|---|---|---|---|`);
  for (const [stage, Z] of Object.entries(PLACES)) {
    const place = Z.as || stage, { M, T } = setup(stage), stop = clock + Z.minutes; last = []; while (clock < stop) {
      const l = company({ things: T, mobs: M, at: { x: 0, z: 0 }, place, beaten: beaten[place] || 0, last, hero: heroLevel(s.level), random: R }), u0 = ups; last = l.map(m => m.twin); beaten[place] = (beaten[place] || 0) + l.length; let t = 0, xp = 0;
      for (const m of l) { const hp = KINDS[m.kind].hp * LEVEL.hp(m.level), blow = (TUNE.strike.base + TUNE.strike.perLevel * s.level('striking')) * 1.25; t += hp / blow * p.tap / p.hit + p.walk; const x = learnRate(s.level('striking')) * hp; xp += x; s.gain('striking', x); s.gain('shaping', hp * 0.5); s.gain('beastlore', hp * 0.9); s.gain('warding', 12 * l.length); }
      const fixed = 3 + 1.2 * l.length; for (let i = 0; i < fixed; i++) s.gain('mending', TUNE.teach.tidy); const min = (t + fixed * 3 + TUNE.thin.stand + TUNE.episode.after + TUNE.episode.afterWarn + 2 * TUNE.episode.seconds + 15) / 60; clock += min / Z.loop; r++; const there = t + TUNE.episode.after + TUNE.episode.afterWarn; over += there; s.gain('will', there * TUNE.will); while (saw < s.level('will')) will.push([++saw, Math.round(clock), r]);
      if (r <= N && !Z.as) console.log(`| ${r} | ${place} | ${l.map(m => m.kind + m.level).sort().join(' ')} | ${min.toFixed(1)} | ${Math.round(xp)} | ${s.level('striking')} | +${ups - u0} |`);
    } ends[stage] = [r, Math.round(clock), s.level('striking'), Math.round(heroLevel(s.level)), s.level('will')];
  }
  for (const [k, [n, m, l, h, w]] of Object.entries(ends)) console.log(`leaving ${k}: ${n} rounds, ${m} minutes, Striking ${l}, overall ${h}, Will ${w}`);
  console.log('Will level: minute (round)  ' + will.map(q => `${q[0]}: ${q[1]} (${q[2]})`).join('  '));
  if (ends.ward[2] < 3 || ends.ward[2] > 7) fails.push(who + ': hospital ' + ends.ward[2]); if (ends.home[2] < 11 || ends.home[2] > 22) fails.push(who + ': house ' + ends.home[2]); if (ends.park[2] < 14 || ends.park[2] >= TUNE.keeper.challenge) fails.push(who + ': park ' + ends.park[2]);
}
console.log(fails.length ? 'FAILED ' + fails.join('; ') : 'ALL PASSED'); process.exit(fails.length ? 1 : 0);
