// Campaign bot: many players replaying Dimension 1 with the Sanctum in between (shop, smith, equip, salvage).
//   node tools/econ.mjs [--c 12 campaigns] [--n 12 runs each] [--from 1] [--perday 3] [--shop 1]
// Prints, per run number: win rate, coins earned in the run, coins spent after it, level, gear score.
import { generateZone } from '../js/world/generate.js';
import { createSim } from '../js/sim/sim.js';
import { createBot } from '../js/sim/bot.js';
import { computeStats } from '../js/sim/stats.js';
import { SLOTS } from '../js/data/items.js';
import { UPGRADES } from '../js/data/progress.js';
import * as M from '../js/meta/meta.js';
import * as E from '../js/meta/economy.js';
import { itemMods, slotOf, classOf, setSources } from '../js/meta/items.js';

const A = {}; for (let i = 2; i < process.argv.length; i += 2) A[process.argv[i].slice(2)] = process.argv[i + 1];
const C = +(A.c || 12), N = +(A.n || 12), PER = +(A.perday || 3), SHOP = A.shop !== '0', med = (a) => (a.length ? a.slice().sort((x, y) => x - y)[a.length >> 1] : 0);
const zones = new Map(), zoneFor = (s) => { const k = s % 8; if (!zones.has(k)) zones.set(k, generateZone(1, 1000 + k)); return zones.get(k); };

// One number for "how strong is this setup": damage per second x effective life.
export function power(meta) { const st = computeStats({ attributes: M.attributesAt(meta, meta.level), sources: [...M.equipped(meta).map((it) => ({ mods: itemMods(it) })), ...setSources(M.equipped(meta)).map((s) => ({ mods: s.def.mods?.() || [] }))] }); const dps = st.power * st.atkSpeed * (1 + st.crit * (st.critMul - 1)), ehp = st.maxHp / (1 - st.armour / (st.armour + 60)); return Math.sqrt(dps * ehp); }
const tryOn = (m, it) => { const s = slotOf(it), old = m.eq[s], p0 = power(m); m.eq[s] = it.uid; const p1 = power(m) + (it.u ? 0.6 : 0); if (p1 <= p0) { if (old) m.eq[s] = old; else delete m.eq[s]; return false; } return true; };
const melee = (it) => slotOf(it) !== 'weapon' || classOf(it) !== 'staff';
function sanctum(m, day, log) {
  for (const it of m.inv) if (!M.isWorn(m, it) && melee(it)) tryOn(m, it);
  log.salv += E.salvageBelow(m, 3).n; for (const it of m.inv.slice()) if (!M.isWorn(m, it) && it.r >= 4) E.salvage(m, it.uid);
  if (!SHOP) return;
  const c0 = m.coins;
  if (m.anchors < 1) E.buySupply(m, 'anchor');
  E.refreshStock(m, day);
  m.shop.stock.forEach((it, i) => { if (m.shop.sold.includes(i) || !melee(it) || E.stockPrice(m, it) > m.coins * 0.7) return; const s = slotOf(it), old = m.eq[s], p0 = power(m), tmp = { ...it, uid: -1 }; m.inv.push(tmp); m.eq[s] = -1; const p1 = power(m); m.inv.pop(); if (old) m.eq[s] = old; else delete m.eq[s]; if (p1 > p0 * 1.03 && E.buyStock(m, i)) tryOn(m, m.inv[m.inv.length - 1]); });
  for (const s of ['weapon', 'chest', 'helm']) { const it = M.byUid(m, m.eq[s]); if (it && it.r >= 1) while (E.upgradeCost(m, it) && E.upgradeCost(m, it).coins < m.coins * 0.5 && E.upgrade(m, it.uid)) log.ups++; }
  const cheap = Object.keys(UPGRADES).filter((id) => UPGRADES[id].mods && (m.upgrades[id] || 0) < UPGRADES[id].max).sort((a, b) => E.upgradePrice(m, a) - E.upgradePrice(m, b))[0]; if (cheap && E.upgradePrice(m, cheap) < m.coins * 0.6) E.buyUpgrade(m, cheap);
  if (m.potions < 1 && m.coins > 120) E.buySupply(m, 'potion');
  log.spent += c0 - m.coins;
}
function play(m, seed) {
  const L = M.beginRun(m), sim = createSim({ seed, zone: zoneFor(seed), loadout: L }), bot = createBot(sim, { mode: 'player', seed }), S = sim.state, o = {}; let items = 0;
  while (!S.over || S.overT < 3.5) { sim.step(bot(o)); for (const e of sim.drainEvents()) { if (e.t === 'loot') { M.onLoot(m, e.item); items++; } if (e.t === 'potion') M.onPotion(m); } if (S.time > 900) break; if (S.over && S.pickups.every((p) => p.kind !== 'item') && S.overT > 0.5) break; }
  const won = S.over === 'won', coins = S.run.coins;
  if (won) { const r = M.onComplete(m, S); if (r.relics.length) M.chooseRelic(m, r.relics[0]); } else M.onDeath(m, S, m.anchors > 0);
  return { won, coins, items, t: S.time, cause: S.run.cause };
}

const rows = Array.from({ length: N }, () => ({ won: 0, coins: [], spent: [], lvl: [], pow: [], items: [], bank: [], t: [] })); const t0 = performance.now(); let allCoins = 0, allSpent = 0, allItems = 0;
for (let c = 0; c < C; c++) {
  const m = M.createMeta();
  for (let k = 0; k < N; k++) {
    const log = { spent: 0, salv: 0, ups: 0 }, seed = +(A.from || 1) * 1000 + c * 97 + k * 13;
    if (k) sanctum(m, `2027-01-${String(1 + Math.floor(k / PER)).padStart(2, '0')}`, log);
    const r = play(m, seed), row = rows[k]; row.won += r.won; row.coins.push(r.coins); row.spent.push(log.spent); row.lvl.push(m.level); row.pow.push(power(m)); row.items.push(r.items); row.bank.push(m.coins); row.t.push(r.t);
    allCoins += r.coins; allSpent += log.spent; allItems += r.items;
  }
}
console.log(`campaigns ${C} x ${N} runs, shop ${SHOP ? 'on' : 'off'}, ${((performance.now() - t0) / 1000).toFixed(0)} s`);
console.log('run | win  | coins earned | spent before | level | power | items | bank after | time');
rows.forEach((r, i) => console.log(`${String(i + 1).padStart(3)} | ${String(r.won).padStart(2)}/${C} | ${String(med(r.coins)).padStart(12)} | ${String(med(r.spent)).padStart(12)} | ${String(med(r.lvl)).padStart(5)} | ${med(r.pow).toFixed(1).padStart(5)} | ${String(med(r.items)).padStart(5)} | ${String(med(r.bank)).padStart(10)} | ${(med(r.t) / 60).toFixed(1)}m`));
console.log(`mean coins per run ${(allCoins / C / N).toFixed(0)}, mean spent per run ${(allSpent / C / N).toFixed(0)}, items per run ${(allItems / C / N).toFixed(2)}`);
