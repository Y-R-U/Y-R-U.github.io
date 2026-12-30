// node tools/game/sim_skills.mjs: Warding, Frostcraft and Mending at the gate of the flats (minute 83), before and after TUNE.teach. An estimate, no page:
// what playtest 5 really had there (docs/PLAYTEST_5.md), plus what the same way through the evening gives more by the new numbers: fights and bosses measured in the real game by measure_skills.mjs, things tidied from the old number
import { TABLE, levelFor } from '../../js/game/skills.js';
import { TUNE } from '../../js/game/tuning.js';
// playtest 5, run A at the gate
const HAD = { beastlore: 33, shaping: 28, striking: 23, warding: 11, frostcraft: 7, mending: 9 }, BOSSES = 3;
// more experience for one fight against two or three creatures, and for one boss: the mean of all rows of measure_skills.mjs (bush, road; careful, middling, quick; log and Foreman)
const MORE = { warding: { fight: 15, boss: 200 }, frostcraft: { fight: 90, boss: 600 } }, BEAST = { fight: 470, boss: 2900 };
const xp = id => TABLE[HAD[id]], fights = Math.max(0, xp('beastlore') - BOSSES * BEAST.boss) / BEAST.fight, own = { warding: 1, frostcraft: 0 };
// the bots use ice more than that player did: his share is what he had over what they would have had
own.frostcraft = xp('frostcraft') / (fights * 36 + BOSSES * 200);
const now = { warding: xp('warding') + fights * MORE.warding.fight + BOSSES * MORE.warding.boss, frostcraft: xp('frostcraft') + own.frostcraft * (fights * MORE.frostcraft.fight + BOSSES * MORE.frostcraft.boss) };
// nine tenths of Mending came from tidying
now.mending = xp('mending') * (0.1 + 0.9 * TUNE.teach.tidy / 5);
console.log(`fights of the stretch: ${fights.toFixed(0)}, share of ice: ${own.frostcraft.toFixed(2)}`); let bad = 0;
for (const id of ['warding', 'frostcraft', 'mending']) { const l = levelFor(now[id]), ok = l >= 14 && l < 19; if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', id, 'before', HAD[id], 'after', +l.toFixed(1)); }
process.exit(bad ? 1 : 0);
