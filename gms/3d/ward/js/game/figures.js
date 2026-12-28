// What the skills are worth, in one place: the fight counts with these, and the book shows them. No three.js, no page: Node can test it.
// Everywhere l is a function: id of a skill -> level
import { TUNE } from './tuning.js';
import { FEELS } from './feels.js';
const S = TUNE.steps, { strike: K, hero: H, bag: B, spells: Q } = TUNE, lerp = (v, p) => Array.isArray(v) ? v[0] + (v[1] - v[0]) * p : v ?? 0;
const at = (list, level, none) => { let v = none; for (let i = 0; i < list.length; i++) if (level >= list[i][0]) v = list[i][1]; return v; };
export const step = (l, skill, name, none = 0) => at(S[skill][name], l(skill), none);
// 0..1: how strong something learnt at `from` has become
export const power = (level, from = 1) => Math.max(0, Math.min(1, 0.12 + (level - from) / 45));

export const most = (l, gear) => Math.round(Math.round(H.health + H.perLevel * (l('striking') + l('warding') - 2)) * (1 + (gear?.life || 0)));
export const lore = l => 1 + TUNE.lore.perLevel * (l('beastlore') - 1);
// n: 0 1 2, which blow of the three
export const blow = (l, n) => (K.base + K.perLevel * l('striking')) * lore(l) * (1 + step(l, 'shaping', 'edge')) * K.chain[n].k * (K.chain[n].heavy ? 1 + step(l, 'striking', 'third') : 1);
export const weaponBoost = (gear, heavy) => (1 + (gear?.melee || 0)) * (heavy ? 1 + (gear?.heavy || 0) : 1);
export const usual = (l, gear) => K.chain.reduce((a, s, n) => a + blow(l, n) * weaponBoost(gear, s.heavy), 0) / K.chain.length;
export const reach = l => K.reach + step(l, 'shaping', 'reach');
export const ELEMENT = { embercraft: 'fire', frostcraft: 'frost', striking: 'steel' };
// more or less of an element for this creature, as a share: 0.2 = a fifth more
export function minds(l, kind, element) { const v = FEELS[kind]?.[element] || 0; return v > 0 ? v + step(l, 'beastlore', 'weak') : v; }
const PLAIN = new Set(['block', 'heal', 'shield', 'mend', 'light']);
export const spellPower = (l, d) => power(l(d.skill), d.level);
export const extra = (l, d) => ELEMENT[d.skill] && d.skill !== 'striking' ? 1 + step(l, d.skill, 'more') : 1;
export const spell = (l, d) => lerp(d.power.amount, spellPower(l, d)) * (PLAIN.has(d.effect) ? 1 : lore(l) * extra(l, d));
export const spellTime = (l, d) => lerp(d.linger?.time, spellPower(l, d));
export const TICK = 0.15;
export const burn = l => step(l, 'embercraft', 'burn', 1);
export const cool = (l, d) => { const c = Q.cool[d.id] || d.cooldown; return d.id === 'bubble_shield' ? step(l, 'warding', 'bubble', c) : d.id === 'heal_swirl' ? step(l, 'mending', 'heart', c) : S[d.skill]?.ready ? c * step(l, d.skill, 'ready', 1) : c; };
export const far = (l, d) => lerp(d.travel.range, spellPower(l, d));
export const taken = l => H.taken * step(l, 'warding', 'taken', 1);
export const second = l => l('gathering') < S.gathering.second ? 0 : Math.min(S.gathering.most, S.gathering.chance * l('gathering'));
export const stack = l => Math.min(999, B.stack + Math.floor(994 * ((l('shaping') + l('warding') + l('gathering') - 3) / 197) ** 1.25));
export const staying = level => Math.min(TUNE.ladder.stay.most, TUNE.ladder.stay.base + TUNE.ladder.stay.per * (level - TUNE.ladder.stay.level));

// ---- what is known of a creature: 0 nothing, 1 what it dislikes, 2 how much. met: { kind: how many were beaten }, seen: { kind: 1 }
export function known(l, kind, met = {}, seen = {}) { const b = l('beastlore'), T = S.beastlore; if (!FEELS[kind] || b < T.vague || !(met[kind] > 0 || b >= T.strangers && seen[kind])) return 0; return b >= T.figures ? 2 : 1; }
const pct = v => `${v < 0 ? '−' : '+'}${Math.round(Math.abs(v) * 100)} %`, cap = s => s[0].toUpperCase() + s.slice(1);
export function tells(l, kind, how) {
  if (!how) return ''; const e = ['fire', 'frost', 'steel'].map(n => [n, minds(l, kind, n)]).filter(q => q[1]).sort((a, b) => b[1] - a[1]); if (how > 1) return cap(e.map(([n, v]) => `${n} ${pct(v)}`).join(', '));
  const up = e.filter(q => q[1] > 0).map(q => q[0]), down = e.filter(q => q[1] < 0).map(q => q[0]); return [up.length && `Dislikes ${up.join(' and ')}`, down.length && `${up.length ? 'hardly' : 'Hardly'} minds ${down.join(' or ')}`].filter(Boolean).join(', ');
}
// the same from the other side: whom an element suits. names: { kind: name }
export function suits(l, skill, names, met, seen) {
  const n = ELEMENT[skill], good = [], bad = []; if (!n) return null; for (const k in names) { const how = known(l, k, met, seen), v = how && minds(l, k, n); if (v) (v > 0 ? good : bad).push(names[k] + (how > 1 ? ` ${pct(v)}` : '')); } return good.length || bad.length ? { good, bad } : null;
}

// ---- the page of a skill: [what, figure]. spells: those the hero knows of this skill; will: { stay, hold, call, sense, map }
const n0 = v => String(Math.max(1, Math.round(v))), n1 = v => String(Math.round(v * (v < 1 ? 100 : 10)) / (v < 1 ? 100 : 10)), sec = v => v < 60 ? `${n1(v)} s` : `${Math.floor(v / 60)} min${Math.round(v % 60) ? ` ${Math.round(v % 60)} s` : ''}`;
function cast(l, d, gear) {
  const stat = PLAIN.has(d.effect) ? d.effect : 'magic';
  const amount = spell(l,d) * (1 + (gear[stat] || 0));
  const a = n0(amount), t = spellTime(l, d); switch (d.effect) {
    case 'heal': return [d.name, `gives back ${a}, every ${sec(cool(l, d) * (1 - (gear.haste || 0)))}`]; case 'shield': return [d.name, `takes ${a} for you, up to ${sec(t)}, every ${sec(cool(l, d) * (1 - (gear.haste || 0)))}`]; case 'light': return [d.name, `burns ${sec(Math.round(t))}`]; case 'move': return [d.name, `${n1(far(l, d))} m`]; case 'mend': return [d.name, `one thing every ${sec(cool(l, d) * (1 - (gear.haste || 0)))}`];
    case 'freeze': return [d.name, `${a}, and holds them ${sec(t)}`]; case 'block': return [d.name, `${a}, and stands ${sec(t)}`]; case 'chill': return [d.name, `${a}, and slows them ${pct(-TUNE.chill.ring_slow).slice(1)} for ${sec(TUNE.chill.ring * step(l, 'frostcraft', 'long', 1))}`];
    default: { const slow = d.id === 'ice_shard' && step(l, 'frostcraft', 'slow'); if (d.id === 'fireball') { const n = Math.floor(t / d.linger.tick + 1e-6); return [d.name, `${a}, then ${n} times ${n1(amount * TICK * burn(l))}`]; } return [d.name, slow ? `${a}, and slows them ${pct(slow).slice(1)}` : a]; }
  }
}
export function now(l, skill, { spells = [], will = null, met = {}, gear = {} } = {}) {
  const r = [], T = TUNE; switch (skill) {
    case 'striking': r.push(['Biggest hit, the third', n0(blow(l, 2) * weaponBoost(gear,true))], ['Usual hit', n0(usual(l,gear))], ['Your health', String(most(l,gear))]); break;
    case 'warding': r.push(['Your health', String(most(l,gear))], ['Blows you take', `${pct(taken(l) * (1 - (gear.armour || 0)) / H.taken - 1).replace('+0 %', 'as they come')}`], ['Venom lasts', gear.venom ? pct(step(l, 'warding', 'venom', 1) * (1 - gear.venom) - 1) + ' time' : step(l, 'warding', 'venom', 1) < 1 ? 'half as long' : 'as long as it likes'], ['Hop back again after', sec(step(l, 'warding', 'hop', T.hop.cool))]); break;
    case 'shaping': r.push(['Your tool adds to a blow', step(l, 'shaping', 'edge') ? pct(step(l, 'shaping', 'edge')) : 'nothing yet'], ['It reaches', `${n1(reach(l))} m`], ['Backpack', String(at(B.pack, l('shaping'), 0) || 'none yet').replace(/^(\d+)$/, '$1 places')], ['Of a kind in one place', String(stack(l))]); break;
    case 'mending': r.push(['Health comes back after', `${sec(step(l, 'mending', 'after', H.regenAfter))} of peace`], ['And then', `${n1(step(l, 'mending', 'regen', H.regen) * (1 + (gear.regen || 0)))} a second`], ['Tidying up takes', step(l, 'mending', 'hands', 1) < 1 ? `${pct(step(l, 'mending', 'hands', 1) - 1)} time` : 'as long as it takes']); break;
    case 'gathering': r.push(['Coin value', l('gathering')<2 ? 'Unlocks at level 2' : (100 + (l('gathering')-2)*2) + '%'], ['A second find', second(l) ? `${n1(second(l) * 100)} times in 100` : 'never yet'], ['Finds do', step(l, 'gathering', 'finds', 1) > 1 ? `${pct(step(l, 'gathering', 'finds', 1) - 1)} more`.replace('+', '') : 'what it says on them'], ['Picking one up', step(l, 'gathering', 'good') ? `gives back ${step(l, 'gathering', 'good')} health` : 'is its own reward']); break;
    case 'beastlore': r.push(['Damage to creatures', pct(lore(l) - 1).replace('+0 %', 'nothing extra yet')], ['Beaten so far', String(Object.values(met).reduce((a, b) => a + b, 0))]); if (step(l, 'beastlore', 'notice', 1) < 1) r.push(['They notice you', `${pct(step(l, 'beastlore', 'notice', 1) - 1).slice(1)} later`]); break;
    case 'will': r.push(['Once it is quiet you stay', sec(TUNE.episode.after + (will?.stay ? staying(l('will')) : 0))]); if (will?.hold) r.push(['Not yet holds', sec(T.ladder.hold.most * (will.firm ? T.ladder.firm.most : 1))]); if (will?.call) r.push(['Go over again after', sec(will.firm ? T.ladder.firm.cool : T.ladder.call.cool)]); break;
  }
  for (const d of spells) r.push(cast(l, d, gear)); return r;
}

// ---- the steps in words, for the guide. Every number comes from TUNE
const st = (skill, name, f) => S[skill][name].map(([lv, v]) => [lv, ...[f(v)].flat()]), pc = v => `${Math.round(Math.abs(v) * 100)} %`;
export const STEPS = {
  shaping: [...st('shaping', 'reach', v => `The tool reaches ${Math.round(v * 100)} cm further`)], edge: Object.fromEntries(S.shaping.edge.map(([lv, v]) => [lv, `Blows ${pc(v)} harder`])),
  striking: [...st('striking', 'wait', () => 'The third blow waits a little longer for you'), ...st('striking', 'third', v => `The third blow lands ${pc(v)} harder`), ...st('striking', 'daze', v => `It dazes whoever has less than ${pc(v)} left`), ...st('striking', 'breath', () => 'Less puffing after the third blow')],
  warding: [...st('warding', 'pushed', () => 'Blows push you about less'), ...st('warding', 'venom', () => 'Venom gives up in half the time'), ...st('warding', 'hop', v => `You can hop back again after ${v} s`), ...st('warding', 'bubble', v => `The bubble is back after ${v} s`), ...st('warding', 'taken', v => `Blows take ${pc(1 - v)} less out of you`)],
  embercraft: [...st('embercraft', 'burn', v => v === 2 ? 'What the fireball leaves burns twice as hot' : 'What the fireball leaves burns half as hot again'), ...st('embercraft', 'ready', v => `Everything fiery is ready ${pc(1 - v)} sooner`), ...st('embercraft', 'more', v => `All fire is ${pc(v)} hotter`)],
  frostcraft: [...st('frostcraft', 'slow', v => `Icicles slow people down by ${pc(v)}`), ...st('frostcraft', 'ready', v => `Everything cold is ready ${pc(1 - v)} sooner`), ...st('frostcraft', 'long', () => 'The cold stays in their legs half as long again'), ...st('frostcraft', 'brittle', v => `Whoever is cold feels everything ${pc(v)} more`), ...st('frostcraft', 'more', v => `All ice is ${pc(v)} colder`)],
  mending: [...st('mending', 'hands', v => `Tidying by hand takes ${pc(1 - v)} less time`), ...st('mending', 'clean', () => 'The heart takes all the venom out as well'), ...st('mending', 'after', v => `Your health comes back after ${v} s of peace`), ...st('mending', 'heart', v => `The heart is ready again after ${v} s`), ...st('mending', 'regen', v => `And it comes back faster: ${v} a second`)],
  gathering: [[S.gathering.second, 'Now and then there are two of it'], ...st('gathering', 'finds', v => `What you find does ${pc(v - 1)} more good`), ...st('gathering', 'good', v => `Picking something up gives you ${v} health. It is the bending`), ...st('gathering', 'crown', () => 'Whoever is in charge always leaves two')],
  beastlore: [[S.beastlore.vague, 'What they dislike, once you have beaten one'], [S.beastlore.figures, 'How much they dislike it, in figures'], [S.beastlore.strangers, 'The same for people you have only looked at'], ...st('beastlore', 'notice', v => `They notice you ${pc(1 - v)} later`), ...st('beastlore', 'weak', v => `What they dislike hurts another ${pc(v)} more`)],
};
