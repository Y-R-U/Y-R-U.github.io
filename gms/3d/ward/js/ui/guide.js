// The book's opinion of each skill. Only ever read in the magical world. Spells are added by themselves from js/spells/defs.js.
// at: [level, what you get]; stuck: a page that will not open yet, shown without saying what is on it.
import { SPELLS } from '../spells/defs.js';
import { UNLOCKS } from '../game/bag.js';
import { TUNE } from '../game/tuning.js';
import { STEPS } from '../game/figures.js';
const tier = (l, t) => [l, t, STEPS.edge[l]];
export const GUIDE = {
  shaping: { line: 'Persuading one lump to be everything else.', does: 'Decides how good your tool is, whatever it is being today, and how much of a backpack you can talk it into.', grows: 'Grows with everything you do with the tool. The lump likes attention.', at: [[1, 'A tool. Technically'], tier(12, 'The tool stops looking homemade'), tier(30, 'The tool starts to show off'), tier(55, 'The tool has a glow and an attitude'), tier(80, 'The tool is insufferable, and right to be'), ...TUNE.bag.pack.map(([l, n]) => [l, `Backpack holds ${n} places`])] },
  striking: { line: 'The ancient art of the firm hello.', does: 'Every level makes each blow land harder and gives you a little more health.', grows: 'Grows when you hit creatures. Hitting the furniture is only practice.', at: [[1, 'Two quick, one heavy. The third one knocks them back']] },
  warding: { line: 'Keeping your outside on the outside.', does: 'More health with every level, and shields that take the insult for you.', grows: 'Grows when a shield is hit and when a blow misses you. Being hit teaches nothing. You would think it did.', at: [] },
  embercraft: { line: 'Fire: warm, friendly, not to be cuddled.', does: 'Sparks, flames and portable daylight. Hotter with every level.', grows: 'Grows when you cast it. Hitting something counts extra.', at: [] },
  frostcraft: { line: 'Weather, but aimed.', does: 'Ice that hurts, ice that slows and ice that says stay.', grows: 'Grows when you cast it. Dress warmly.', at: [] },
  mending: { line: 'Un-breaking. Harder than breaking, worse stories.', does: 'Heals you, then things. Stronger with every level.', grows: 'Grows when you heal and when you put things back the way they were. With magic or with your hands: a tidy shelf is a tidy shelf.', at: [] },
  gathering: { line: 'Picking things up with confidence.', does: 'Improves finds and unlocks active items. Gathering, Shaping and Warding together raise your stack limit. Extra finds stay on the ground in that zone.', grows: 'Grows with every new find, even if the backpack is full.', at: [[1, 'One active item and a backpack']] },
  beastlore: { line: 'Knowing what bites, and with which end.', does: 'A little more damage to creatures with every level, and what each of them cannot stand.', grows: 'Grows with every creature beaten. They keep a list too.', at: [[1, 'Names. It is only polite'], [5, 'You can tell exactly how much fight is left in them']] },
  will: { line: 'Having a say in it.', does: 'How firmly you are here when you are here.', grows: 'Grows by itself for as long as you are over here. Very good manners.', at: [], stuck: [50, 65] },
};
export function unlocks(id) {
  const g = GUIDE[id], l = [...g.at, ...(STEPS[id] || [])].map(([level, text, more]) => ({ level, text, more })); for (const s of SPELLS) if (s.skill === id) l.push({ level: s.level, text: s.name, more: s.blurb, spell: s.id }); for (const n of g.stuck || []) l.push({ level: n, text: 'These pages refuse to open', stuck: true });
  for (const [skill, level] of UNLOCKS) if (skill === id) l.push({level, text:'One more active inventory slot'});
  return l.sort((a, b) => a.level - b.level);
}
