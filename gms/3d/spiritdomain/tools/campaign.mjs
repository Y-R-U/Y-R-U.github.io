// node tools/campaign.mjs [--n 4] [--runs 30] [--asc 0|2] [--from 1] [--v 1]
// A whole career played by the bot through the real meta: every run starts from what the last one left (level, gear it
// picked up, coins spent on Soul Anchors and upgrades, relics). Death without an Anchor goes back to Dimension 1.
// With --asc N it ascends (up to N times) when stuck: three failed runs in a row at the same dimension.
// Prints where each career got to, and the level it had when it first walked into each dimension (tools/bands.mjs LEVEL).
import { generateZone } from '../js/world/generate.js';
import { createSim } from '../js/sim/sim.js';
import { createBot } from '../js/sim/bot.js';
import * as M from '../js/meta/meta.js';
import * as A from '../js/meta/ascend.js';
import * as E from '../js/meta/economy.js';
import { slotOf } from '../js/meta/items.js';
import { RARITY } from '../js/data/items.js';
import { ASC_NODES } from './bands.mjs';
const O = {}; for (let i = 2; i < process.argv.length; i += 2) O[process.argv[i].slice(2)] = process.argv[i + 1];
const N = +(O.n || 4), RUNS = +(O.runs || 30), ASC = +(O.asc || 0), score = (it) => it.ilvl * RARITY[it.r].mult * (1 + 0.06 * (it.plus || 0)) + (it.u || it.set ? 6 : 0);
const BUY = ['b1', 'w1', 'b2', 'w2', 'b3', 'w3', 'r1', 'b4', 'w4', 'b6', 'w6', 'w5', 'b5', 'w7', 'r2', 'f1', 'f3'];
const all = [];
for (let c = +(O.from || 1); c < +(O.from || 1) + N; c++) {
  const m = M.createMeta(); m.seenIntro = true; let best = 0, fails = 0, failAt = 0, asc = 0; const first = {}, log = [];
  for (let r = 0; r < RUNS; r++) {
    const dim = m.zone; first[dim] ??= m.level;
    const L = M.beginRun(m), zone = generateZone(dim, c * 100 + r), sim = createSim({ seed: c * 100 + r, zone, dim, loadout: L }), bot = createBot(sim, { mode: 'player', seed: c * 7 + r }), o = {}, S = sim.state;
    let ticks = 0;
    while (S.time < 900 && !S.over && ++ticks < 900 * 80) { sim.step(bot(o)); for (const e of sim.drainEvents()) { if (e.t === 'loot') M.onLoot(m, e.item); else if (e.t === 'potion') M.onPotion(m); } }
    const won = S.over === 'won'; if (!S.over && S.time < 900 && O.v) console.log('\nSTALL', dim, S.time.toFixed(1), JSON.stringify({ choice: S.choice && { kind: S.choice.kind, n: S.choice.options?.length, keys: Object.keys(S.choice) }, cine: S.cine, calm: S.calm, boons: S.run.boons.length }));
    if (won) { const res = M.onComplete(m, S); if (res.relics.length) M.chooseRelic(m, res.relics[0]); best = Math.max(best, dim); fails = 0; }
    else { M.onDeath(m, S, m.anchors > 0); if (dim === failAt) fails++; else { failAt = dim; fails = 1; } }
    log.push(`${won ? 'W' : 'x'}${dim}`); if (O.v) process.stdout.write(`${won ? 'W' : 'x'}${dim}(L${m.level},${Math.round(S.time)}s${won ? "" : "," + S.over + ":" + S.run.cause}) `);
    // Between runs: wear the best of each slot, buy what a sensible person buys.
    for (const it of m.inv) { const cur = M.byUid(m, m.eq[slotOf(it)]); if (!cur || score(it) > score(cur)) M.equip(m, it.uid); }
    E.buySupply(m, 'anchor'); for (const id of ['whetstone', 'thickSkin']) E.buyUpgrade(m, id); E.buySupply(m, 'potion');
    if (asc < ASC && fails >= 3 && A.canAscend(m)) {
      const keep = M.equipped(m).filter((it) => !it.bound).sort((a, b) => score(b) - score(a)); for (const it of keep) M.toggleBind(m, it.uid);
      A.ascend(m); asc++; fails = 0; log.push(`^${asc}`);
      for (let k = 0; k < 40; k++) for (const id of BUY) if ((m.asc.nodes[id] || 0) < Math.min(ASC_NODES[id] ?? 5, 5)) A.buyNode(m, id);
    }
  }
  all.push({ best, first, asc });
  console.log(`career ${c}: best Dimension ${best}${ASC ? `, ascended ${asc}` : ''}, level ${m.level}, echoes spent ${Object.entries(m.asc.nodes).reduce((a, [id, n]) => a + n, 0)} nodes | entry levels ${JSON.stringify(first)}${O.v ? '\n  ' + log.join(' ') : ''}`);
}
console.log(`best dimension reached in ${RUNS} runs: ${all.map((a) => a.best).join(', ')}`);
