import { zoneData } from '../data/zones.js';

// What outlives a run. In memory only: lane 4 replaces load()/save() and fills gear, shop and attributes.
// A run is started from loadout(meta) and hands itself back through onDeath / onComplete.
export function createMeta() {
  return { level: 1, xp: 0, coins: 0, anchors: 1, relics: [], titles: [], gear: [], sources: [], attributes: null, weapon: 'sword', skills: ['pulse', 'swallows'], zone: 1, entryBoons: [], cleared: {}, runs: 0, deaths: 0 };
}
// -> the `loadout` argument of createSim
export const loadout = (m) => ({ weapon: m.weapon, skills: m.skills, gear: m.gear, sources: m.sources, relics: m.relics, attributes: m.attributes, boons: m.entryBoons, level: m.level, xp: m.xp, coins: m.coins });
const keep = (m, S) => { const p = S.player; m.level = p.level; m.xp = p.xp; m.coins = p.coins; m.runs++; };
// Death keeps level, gear, coins, relics and secrets. A Soul Anchor also keeps the dimension and the boons you entered it with.
export function onDeath(m, S, useAnchor) {
  keep(m, S); m.deaths++;
  if (useAnchor && m.anchors > 0) { m.anchors--; return { zone: m.zone, anchored: true }; }
  m.zone = 1; m.entryBoons = []; return { zone: 1, anchored: false };
}
export function onComplete(m, S) {
  keep(m, S); const z = zoneData(m.zone), best = m.cleared[m.zone]; m.cleared[m.zone] = Math.min(best || 1e9, S.time);
  const first = !m.relics.includes(z.relic); if (first) m.relics.push(z.relic); m.entryBoons = S.run.boons.map((b) => ({ id: b.id, tier: b.tier })); return { relic: z.relic, first };
}
