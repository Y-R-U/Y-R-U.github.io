// node tools/game/sim_shop.mjs [players]: what a player has earned by minute 40, 60, 80, 100, and what Merv's crate asks for it.
// How many finds by when comes from docs/PLAYTEST_5.md (Gathering 8 at the gate, minute 83, is about 75 finds); which ones is the game's own choice (js/game/bag.js).
import { createBag, loot, ITEMS } from '../../js/game/bag.js';
import { createSkills } from '../../js/game/skills.js';
const N = +process.argv[2] || 2000, WHEN = [[40, 28], [60, 50], [80, 75], [100, 100]], WEAR = { 40: 1, 60: 2, 80: 4, 100: 4 };
let seed = 7; const R = () => (seed = seed * 16807 % 2147483647) / 2147483647, KINDS = ['mouse', 'rat', 'thorn'];
const rows = {}; for (const [m] of WHEN) rows[m] = { all: [], doubles: [] };
for (let i = 0; i < N; i++) {
  const s = createSkills(), bag = createBag(null, s), got = []; let k = 0;
  for (const [m, n] of WHEN) {
    while (k < n) { k++; got.push(loot(KINDS[R() * 3 | 0], false, s.level('gathering'), R)); s.gain('gathering', 9); }
    const price = id => bag.price(id), sum = l => l.reduce((a, id) => a + price(id), 0), kinds = [...new Set(got)].sort((a, b) => ITEMS[b].tier - ITEMS[a].tier), best = kinds.slice(0, WEAR[m] + 2), rest = [...got]; for (const id of best) rest.splice(rest.indexOf(id), 1);
    rows[m].all.push(sum(rest)); const twice = [...got]; for (const id of kinds) twice.splice(twice.indexOf(id), 1); rows[m].doubles.push(sum(twice));
  }
}
const q = (l, p) => [...l].sort((a, b) => a - b)[Math.floor(l.length * p)];
console.log('| minute | finds | sells all but the best few: usual (one in ten less than, more than) | sells only what he has twice |\n|---|---|---|---|');
for (const [m, n] of WHEN) console.log(`| ${m} | ${n} | ${q(rows[m].all, 0.5)} (${q(rows[m].all, 0.1)}, ${q(rows[m].all, 0.9)}) | ${q(rows[m].doubles, 0.5)} |`);
