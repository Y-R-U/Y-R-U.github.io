import { MILESTONES } from '../data/endless.js';
import { zoneIlvl } from '../data/items.js';
import { beginRun, keep, give, gainTitle, checkTitles } from './meta.js';
import { rollItem } from './items.js';

// Endless runs. meta.endlessRun = { depth, boons } between depths (it survives the reload into the next city);
// endlessBest = the deepest depth cleared; endlessPaid = milestone depths already paid.
export function beginEndless(m) { m.endlessRun = { depth: 1, boons: [] }; m.endlessRuns++; return m.endlessRun; }
export function endlessLoadout(m) { const L = beginRun(m); L.boons = m.endlessRun?.boons || []; L.survivors = null; L.loot.first = false; return L; }
export function onEndlessClear(m, S, rand = Math.random) {
  keep(m, S); const r = m.endlessRun || { depth: 1 }, d = r.depth; m.stats.wins++; m.stats.bosses++;
  m.endlessBest = Math.max(m.endlessBest, d); const paid = [];
  for (const k of Object.keys(MILESTONES).map(Number)) if (k <= m.endlessBest && !m.endlessPaid.includes(k)) paid.push(payMilestone(m, k, rand));
  m.endlessRun = { depth: d + 1, boons: S.run.boons.map((b) => ({ id: b.id, tier: b.tier })) }; checkTitles(m);
  return { depth: d, next: d + 1, best: m.endlessBest, paid, coins: S.run.coins, loot: S.run.loot || [], time: S.time };
}
export function payMilestone(m, k, rand = Math.random) {
  const M = MILESTONES[k]; m.endlessPaid.push(k); m.coins += M.coins || 0; m.potions += M.potions || 0; m.anchors = Math.min(3, m.anchors + (M.anchors || 0));
  const item = M.r ? give(m, rollItem(rand, { r: M.r, ilvl: zoneIlvl(10, 6) })) : null; if (M.title) gainTitle(m, M.title);
  return { depth: k, coins: M.coins || 0, item, title: M.title || '' };
}
export function onEndlessDeath(m, S) { keep(m, S); m.deaths++; const d = m.endlessRun?.depth || 1; m.endlessRun = null; return { depth: d, best: m.endlessBest }; }
export function leaveEndless(m) { m.endlessRun = null; }
