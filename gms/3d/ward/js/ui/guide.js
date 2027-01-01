// The book's opinion of each skill. Spells are added by themselves from js/spells/defs.js.
// at: [level, what you get]; sealed: pages that levels do not open, shown without saying what is on them. Open once D.pages[skill] is set.
import { SPELLS } from '../spells/defs.js';
import { UNLOCKS, SELL_LEVEL } from '../game/bag.js';
import { TUNE } from '../game/tuning.js';
import { STEPS } from '../game/figures.js';
const tier = (l, t) => [l, t, STEPS.edge[l]];
const SEALED = 999;      // after everything a level can bring
export const GUIDE = {
  shaping: { line: 'Weapon reach and backpack space', does: 'Improve your weapon and carry more stacks. Shaping also raises the stack limit and unlocks active slots.', grows: 'Deal damage with your weapon or spells to earn Shaping experience.', at: [[1, 'A tool. Technically'], tier(12, 'The tool stops looking homemade'), tier(30, 'The tool starts to show off'), tier(55, 'The tool has a glow and an attitude'), tier(80, 'The tool is insufferable, and right to be'), ...TUNE.bag.pack.map(([l, n]) => [l, `Backpack holds ${n} places`])] },
  striking: { line: 'Melee damage and maximum health', does: 'Your first two swings are quick. The third hits hardest. Keep attacking to finish the combo.', grows: 'Hit creatures with your weapon to train Striking.', at: [[1, 'Two quick, one heavy. The third one knocks them back']] },
  warding: { line: 'Protection and evasion', does: 'Increase maximum health, strengthen shields and unlock more active gear.', grows: 'Hop away from a blow at the last moment, step out of its way, or let a shield take it.', at: [], sealed: 1 },
  embercraft: { line: 'Fire damage and light', does: 'Rapid sparks hit individual targets. Fireballs burn an area. Flame waves sweep through groups.', grows: 'Cast Embercraft spells. Hitting creatures earns extra experience.', at: [], sealed: 1 },
  frostcraft: { line: 'Ice damage and crowd control', does: 'Hit a single enemy with a shard, slow a crowd with a ring or freeze a charging enemy.', grows: `Hit with frost, then finish the creature within ${TUNE.teach.still} seconds for bonus XP. The last blow can be a weapon strike.`, at: [] },
  mending: { line: 'Healing and repairs', does: 'Restore health, recover faster after combat and repair damaged objects.', grows: `Tidy up or mend broken objects. Healing below ${Math.round(TUNE.teach.low * 100)}% health earns extra XP once, then you need another victory to earn that bonus again.`, at: [], sealed: 1 },
  gathering: { line: 'Better loot and higher sale prices', does: 'Earn more coins, find extra items and unlock more active slots. Gathering, Shaping and Warding together raise your stack limit.', grows: 'Earn experience from new finds, even with a full backpack.', at: [[1, 'One active item and a backpack'], [SELL_LEVEL, 'Sell finds for coins', 'Open any item in Inventory. Each further Gathering level adds 2% of its base price.']] },
  beastlore: { line: 'Enemy weaknesses and damage', does: 'Learn which attacks work best on each creature. Every level increases your damage against creatures.', grows: 'Defeat creatures to earn Beastlore experience.', at: [[1, 'Names. It is only polite'], [5, 'You can tell exactly how much fight is left in them']] },
  will: { line: 'Time in the magical world', does: 'Gain more control over when you enter and leave magic. Higher levels unlock new ways to stay longer.', grows: 'Earn experience by spending time in the magical world.', at: [], sealed: 2 },
};
export function unlocks(id) {
  const g = GUIDE[id], l = [...g.at, ...(STEPS[id] || [])].map(([level, text, more]) => ({ level, text, more })); for (const s of SPELLS) if (s.skill === id) l.push({ level: s.level, text: s.name, more: s.blurb, spell: s.id }); for (let i = 0; i < (g.sealed || 0); i++) l.push({ level: SEALED, text: 'These pages refuse to open', stuck: true, sealed: true });
  for (const [skill, level] of UNLOCKS) if (skill === id) l.push({level, text:'One more active inventory slot'});
  return l.sort((a, b) => a.level - b.level);
}
