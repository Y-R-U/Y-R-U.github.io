// Which buttons the hero has met. One at a time: the story hands them over with unlock(name), and whatever it leaves out comes by itself when there is a use for it.
//   names: sword, spark_bolt, ice_shard, bubble_shield, heal_swirl (the four spell buttons, in that order after the sword), tool (the sword may be other things), book
import { TUNE } from './tuning.js';
export const NAMES = ['sword', 'spark_bolt', 'ice_shard', 'bubble_shield', 'heal_swirl', 'tool', 'book'], BUTTONS = ['spark_bolt', 'ice_shard', 'bubble_shield', 'heal_swirl'];
const SAY = { spark_bolt: 'New button: a spark. Point, press, stand well back', heal_swirl: 'New button: the heart. It fixes most of you', bubble_shield: 'New button: a bubble. Up before the teeth, not after', ice_shard: 'New button: ice. For those who need to calm down', book: 'A book. It has been taking notes about you', tool: 'The sword may be other things from now on. It was shy' };
const Q = TUNE.unlock;

// old: this save is from before there was anything to unlock; it keeps everything. show(name): the button appears.   No page here: Node can test it
export function createUnlocks({ data, old, show = () => {}, note = () => {}, sound = () => {} }) {
  const U = data.unlocks ||= old ? { got: Object.fromEntries(NAMES.map(n => [n, 1])), visits: 9, wounds: 9 } : { got: { sword: 1 }, visits: 0, wounds: 0 }; let since = 0, wait = 0;
  const api = {
    has: n => !!U.got[n], get got() { return U.got; }, spell: id => !BUTTONS.includes(id) || !!U.got[id], button: i => !!U.got[BUTTONS[i]],
    // quiet: no words and no flourish. Returns whether it was news
    give(n, { quiet = false } = {}) { if (n === 'all') { for (const q of NAMES) api.give(q, { quiet: true }); return true; } if (!NAMES.includes(n) || U.got[n]) return false; U.got[n] = 1; since = 0; show(n, !quiet); if (!quiet) { if (SAY[n]) note(SAY[n]); sound('unlock', { name: n }); } return true; },
    visit() { U.visits++; since = 99; wait = 0; }, wound() { U.wounds++; if (U.got.heal_swirl) U.after = (U.after || 0) + 1; },
    // over there, while no scene is running. s: { place, hp 0..1, engaged, level(skill), beat: how many were beaten on this visit }
    need(dt, s) {
      since += dt; wait += dt; if (wait < 1.2) return null; const g = U.got, low = s.hp < Q.wound, v = U.visits;
      if (!g.heal_swirl && low && since > 6) return 'heal_swirl'; if (since < Q.gap) return null;
      if (!g.spark_bolt && (s.place !== 'ward' || v > 1)) return 'spark_bolt';
      if (!g.book && !s.engaged && s.level > 1 && v > 0 && (s.beat ?? 1)) return 'book';
      if (!g.bubble_shield && g.heal_swirl && (U.after || 0) >= Q.shield && v > 2 && s.hp < 0.9 && (s.hp < Q.wound || !s.engaged && (s.beat ?? 1))) return 'bubble_shield';
      if (!g.ice_shard && g.spark_bolt && g.book && (s.ember >= Q.ice || v > 5)) return 'ice_shard';
      if (!g.tool && g.book && !s.engaged && s.shaping >= Q.tool && v > 3) return 'tool';
      return null;
    },
    toJSON: () => U,
  };
  return api;
}
