// What the hero carries: the tool in one hand, the other hand, two pockets, and later a backpack that Shaping makes. No page, no three.js.
import { TUNE } from './tuning.js';
const B = TUNE.bag;
export const ITEMS = {
  fluff: { name: 'Suspicious Fluff', from: 'mouse', blurb: 'Still warm. Best not to ask.', use: 'Stuff it in: heals a bit' },
  goo: { name: 'Bottled Grudge', from: 'rat', blurb: 'The rat wants it back. The rat may not have it back.', use: 'Dab it on: venom slides off for a while' },
  leaf: { name: 'Offended Leaf', from: 'thorn', blurb: 'Rustles whenever you say "salad".', use: 'Crush it: every spell is ready again' },
  coal: { name: 'Royal Briquette', from: 'king', blurb: 'By appointment to His Majesty, who would like a word.', use: 'Rub it on the tool: the next blows hit harder' },
  hat: { name: 'Hard Hat', from: 'foreman', blurb: 'One careful owner. Smells of Mondays.', use: 'Put it on: the next six blows count half' },
  // to keep: it does nothing, cannot be left behind and is given once
  acorn: { name: "Grumblewood's Acorn", from: 'keeper', blurb: 'It fell off somebody in the spring. Do not plant it indoors.', use: null, keep: true },
};
export const DROPS = Object.fromEntries(Object.entries(ITEMS).map(([id, i]) => [i.from, id]));
export function createBag(saved, skills) {
  const slots = {}; for (const k in saved || {}) { const s = saved[k]; if (s && ITEMS[s.id] && s.n > 0) slots[k] = { id: s.id, n: Math.min(B.stack, s.n | 0) }; }
  const api = {
    slots, get pack() { let n = 0; for (const [l, c] of B.pack) if (skills.level('shaping') >= l) n = c; return n; }, get nextPack() { return B.pack.find(([l]) => skills.level('shaping') < l) || null; },
    get places() { return ['pocketL', 'pocketR', 'hand', ...Array.from({ length: api.pack }, (_, i) => 'pack' + i)]; },
    add(id) { const l = api.places, k = l.find(p => slots[p]?.id === id && slots[p].n < B.stack) || l.find(p => !slots[p]); if (!k) return null; if (slots[k]) slots[k].n++; else slots[k] = { id, n: 1 }; return k; },
    take(k) { const s = slots[k]; if (!s) return null; if (--s.n <= 0) delete slots[k]; return s.id; }, drop(k) { if (!ITEMS[slots[k]?.id]?.keep) delete slots[k]; },
    move(a, b) { if (a === b || !slots[a] || !api.places.includes(b)) return; const x = slots[a], y = slots[b]; if (y?.id === x.id) { const n = Math.min(B.stack - y.n, x.n); y.n += n; x.n -= n; if (x.n <= 0) delete slots[a]; if (n) return; } if (y) slots[a] = y; else delete slots[a]; slots[b] = x; },
    toJSON: () => structuredClone(slots),
  };
  return api;
}
